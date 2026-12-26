# Arsitektur Odoo 19 — tenant, katalog, persistensi restart

Berlaku untuk `hoper-powerfull-gen-integrated`. Sumber kredensial/server: master `~/.config/hoper/generate-new.env` (shared) dan `.env` per klien (`references/env.md`); jangan print/cetak secret.

## Prinsip persistensi (tidak boleh hilang saat restart)

1. **Semua kode harus ada di folder addons yang ter-mount persisten** (`/home/stampl/odoo/addons` → container `/mnt/extra-addons`, atau path env yang berlaku). Kode di `/tmp`, patch di memori proses, atau file di luar mount tidak memenuhi syarat.
2. Addon baru **self-contained**: `hoper_theme_<slug>` (wajib) dan, bila mode `toko`, addon pendukung (`hoper_doku`, `hoper_kirim`). Semua dependency di manifest harus tersedia di addons path/installed.
3. **Tidak memakai/mewarisi addon legacy `ubk_probe` atau `bjac_store`.** Tidak perlu memulihkannya untuk tenant baru; jangan menyalin kode/CSS/HTML/mekaniknya. Jangan meng-clone DB legacy (lihat bawah).
4. **Data & konfigurasi persisten di Odoo DB + filestore** (volume persisten): produk/layanan, stok, pajak, konfigurasi DOKU, ongkir, bahasa/currency, halaman/theme record. Config model tinggal di **satu addon permanen** (mis. `hoper.doku.config` di `hoper_doku`, `hoper.kirim.config` di `hoper_kirim`), jangan pindah-pindah addon agar record tidak yatim.
5. **Uji restart wajib**: setelah deploy, restart proses/tenant Odoo (lihat runbook) lalu buka lagi `/` + katalog + detail produk + halaman dengan konfigurasi (DOKU/ongkir) + `/pesanan` + admin. Semua harus tetap ada. Temuan hilang = bug persistensi; perbaiki sebelum lapor selesai.
6. **Env per klien**: satu file `~/Documents/imports/<slug>/.env` (dibuat dari `env.example` dengan `scripts/new-env.mjs`, chmod 600, local-only, jangan commit/rsync ke server/imports) untuk bootstrap. Key sandbox DOKU/RajaOngkir shared untuk semua draft; production klien menggantikan `.env` klien setelah deal lalu **disinkronkan ke record Odoo DB tenant**. Runtime membaca DB. Detail: `references/env.md`.
7. **Runbook layanan tenant** (wajib sebelum klaim restart-safe):
   - Layanan proses Odoo yang melayani tenant harus **disupervisi** (systemd unit/compose dengan `restart: always`, atau layanan terkelola) dengan **port/upstream stabil** (bukan IP container ephemeral + `docker exec -d ... > /tmp/log` sebagai keadaan final). Bila ini belum bisa, catat sebagai blocker/known gap eksplisit.
   - Proses tambahan (bila perlu di samping container bersama) memakai `--max-cron-threads=0`, data dir/filestore/session dir yang sama (`HOPER_GEN_ODOO_DATA_DIR`), log persisten di luar `/tmp`, port tetap yang diarahkan nginx/proxy.
   - Set `proxy_mode = True` untuk di belakang reverse proxy; set `web.base.url` = `https://<domain>` dan `web.base.url.freeze = True`; set `website.domain`; verifikasi link/aset tidak memakai host internal.
   - **Sesi guest `/pesanan`** harus tidak hilang: pastikan session store berada di path persisten (data dir Odoo) atau gunakan signed cookie/token order; uji setelah restart. Asset bundle QWeb harus ter-generate ulang/tersedia setelah restart; cek `HTTP 200` CSS/JS dan halaman.
8. Bila restart container bersama berisiko ke tenant existing, pakai layanan tenant-specific di atas; jangan restart/matikan tenant lain. Jangan pernah `drop` DB atau menimpa filestore tenant lain.
9. Backup DB + filestore ke `$HOPER_GEN_BACKUP_DIR` sebelum perubahan; **uji restore** ke DB/filestore sementara (atau minimal verifikasi dump) sebelum menyatakan backup siap.

## Tenant, DB, modul

- DB `<slug>` = label pertama domain tanpa titik (`brand.vastro.id` → `brand`), owner user DB env, `dbfilter = ^%d$`, `list_db = False`, `db_name` tidak diisi.
- Tenant existing (`HOPER_GEN_EXISTING_TENANTS`) tidak disentuh. Satu DB per klien.
- **Buat DB baru (fresh) untuk tenant baru**; jangan clone DB legacy yang membawa referensi modul/theme `ubk_probe`/`bjac_store`. Bila terpaksa clone template bersih, sanitasi modul/theme/data sebelum publish dan catat.
- Modul per mode (cek ketersediaan dulu; jangan install modul yang tidak ada/tidak diminta):
  - `profil-katalog`: `website`, `product`, `stock`, `account`, `l10n_<negara>` (ID: `l10n_id`), `hoper_theme_<slug>`. **Tanpa `website_sale`**.
  - `toko`: `website`, `product`, `stock`, `account`, `l10n_<negara>`, `website_sale`, `sale_management`, `payment`, `delivery` (bila ongkir), `hoper_theme_<slug>` + `hoper_doku`/`hoper_kirim`.
  - `profil`: `website`, `product`, `account` hanya bila invoice/accounting dibutuhkan (`account` boleh dihindari bila tidak ada transaksi—catat), `l10n_<negara>` bila pajak dipakai, `hoper_theme_<slug>`. Tanpa cart/website_sale.
- `modules` tambahan dari command hanya setelah diverifikasi tersedia; biarkan Odoo menarik dependency.

## Manifest, install, upgrade, aset

- Manifest `hoper_theme_<slug>`: `name`, `version`, `depends` **hanya modul yang tersedia**, `data` (QWeb XML/menu/security), `assets` (CSS/JS), `installable`. Jangan menaruh secret/data klien di manifest.
- Siklus: perubahan Python/XML/model/view → `-u <addon>` (setelah `-i` pertama); perubahan CSS/JS static → `-u`/asset regenerate + restart (QWeb asset bundle di-cache di `ir.attachment`; cek halaman benar-benar memuat versi baru). Restart saja tidak selalu cukup untuk XML/model/aset.
- Jangan menjalankan `-u`/restart untuk semua tenant; satu container memengaruhi semua. Jangan `-u` sebelum addon self-contained ada di mount.
- `createdb`/backup via container DB env; backup sebelum/sesudah; restore test minimal sekali.
- Verifikasi Odoo 19: `is_published`, `website_sequence`, `compare_list_price`, `is_storable`, `uom_id`, `type='service'`, `_update_available_quantity`, `account.payment.register`, `action_confirm`, field NPWP `l10n_id` — **cek langsung di DB/Odoo 19 terpasang** sebelum mengandalkan nama field. Bila `is_published`/`website_sequence` tidak tersedia tanpa `website_sale`, definisikan flag/urutan publish di addon theme (model/field sendiri) dan dokumentasikan.

## Addon theme QWeb

Struktur minimum:

```
hoper_theme_<slug>/
  __manifest__.py
  controllers/main.py        # halaman, katalog, detail, filter/search, image route
  views/*.xml                # layout QWeb, halaman, menu, aset
  static/src/css/theme.css   # token + komponen, di-scope ke wrapper theme
  static/src/js/theme.js     # perilaku hoper-template (menu, kontrol, motion)
  data/                      # menu/halaman/data non-rahasia
```

- CSS di-scope ke wrapper theme (`[data-site="<slug>"]` atau setara) agar tidak bocor ke admin/Odoo core.
- Semua teks UI/error/meta/alt/format mengikuti `language`/`country`; currency mengikuti `currency` klien; jangan hardcode `id_ID`/IDR.
- Route dan halaman mengikuti `references/odoo-theme-qweb.md` + `page-map.md`. `toko` memakai mekanik `website_sale` untuk cart/checkout/order/return; `profil-katalog`/`profil` tanpa route cart/checkout aktif (route cart → 404/link keluar aman).

## Katalog Odoo

- `profil-katalog`: katalog dari `product.template` published; filter kategori (`product.category` / kategori website yang disepakati), search server-side (GET, shareable), empty state. Detail `/produk/<slug>`: galeri, harga, varian, ketersediaan, deskripsi, CTA WhatsApp/penawaran. Tanpa add-to-cart/cart/checkout.
- **Gambar produk publik tanpa `website_sale`**: jangan andalkan `/web/image/product.template/...` (di luar `website_sale` bisa placeholder). Route publik addon, mis. `/hoper_theme_<slug>/image/<id>`, `sudo()` hanya baca record published, validasi id, `Content-Type` gambar, cache header; jangan buka file privat. Hanya record published yang bisa diambil (test unpublished → 404).
- `toko`: `website_sale` untuk katalog/cart/checkout/order/return; theme override QWeb memakai sistem hoper-template; jangan buat cart sendiri; jangan menyalin theme tenant lain.
- `profil`: layanan/jasa dari `product.template` service atau konten QWeb terverifikasi; tanpa stok/keranjang.
- Produk/layanan tidak di-hardcode di QWeb; halaman membaca Odoo (controller/ORM) sehingga perubahan produk/harga/stok di Odoo langsung tampil.

## Produk, stok, pajak, bahasa, currency

- Field standar (cek Odoo 19): `name`, `default_code`/SKU, `categ_id`, `list_price`, `compare_list_price` (bila ada), `description_sale` (copy bersih), `image_1920`, `weight`, `uom_id`, `taxes_id`, `is_published`/flag publish, `website_sequence`/flag urutan. Varian: attribute/value/lines + harga varian bila sumber menyebut.
- Produk fisik (Odoo 19): `is_storable=True`; `tracking='none'` kecuali diminta; `stock.quant` per varian di gudang utama (`_update_available_quantity`/inventory adjustment). Initial stock dari sumber atau `initial_stock` eksplisit; default 10 ditandai demo. Jangan biarkan produk fisik tanpa quant/penjelasan; jangan oversell.
- Layanan/jasa: `type=service`, tanpa stok/quant/tracking; harga hanya bila disebut sumber; bila tidak, `0` + CTA "Minta penawaran".
- Semua produk published harus punya `source_url` di `sources.jsonl` dan foto layak; jangan publish placeholder.
- Pajak (peta ke Odoo; `tax_mode` adalah konsep command, bukan nama field):
  - `SITE_PKP=false`: tidak ada sale tax PPN di produk; katalog/cart/invoice tanpa PPN.
  - `SITE_PKP=true` (Indonesia): aktifkan `l10n_id`, assign PPN dari `account.tax` resmi (jangan hardcode tarif); cari field NPWP/company yang benar di Odoo 19 (`VERIFY`); `SITE_TAX_MODE=inclusive|exclusive` → konfigurasi `price_include`/tampilan pajak (`inclusive`: harga tampil sudah termasuk PPN; `exclusive`: PPN ditambahkan dan tampil terpisah). Untuk `profil-katalog` (tanpa cart) tampilkan label "termasuk PPN"/"belum termasuk PPN".
  - Non-ID: ikuti VAT/GST negara; `pkp` diabaikan.
  - Uji dengan satu produk contoh: subtotal, pajak, total konsisten di katalog, cart, order, invoice, DOKU.
- Language/currency: aktifkan `res.lang` + default website language; aktifkan `res.currency` + company currency + pricelist; format angka/tanggal mengikuti locale. Test tampilan harga & teks di bahasa yang dipilih.

## Deploy, restart, restore test

1. Backup DB + filestore.
2. Pastikan addon ada di folder mount persisten; `rsync` update; `-u` untuk addon yang berubah; restart layanan tenant yang disupervisi.
3. DNS A record + TLS + nginx vhost tenant (env; jangan ubah security global).
4. Health check: `/`, katalog, detail, `/legal/*`, `/pesanan`, admin, asset CSS/JS status 200.
5. **Restart test**: restart layanan tenant (supervised), ulangi health check; bila aman, lakukan simulasi restart container/proses sesuai runbook; bukti (status, HTTP, screenshot) dicatat di `design/qa.md`/handoff. Uji restore backup sekali di lingkungan sementara.
6. Catat URL, admin, DB, addon, backup, hasil restart test, dan known gaps di handoff. Jangan menaruh secret di handoff.
