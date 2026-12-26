---
name: hoper-powerfull-gen-integrated
description: "Gabungan hoper-template (taste, gate acuan, arah, wireframe, audit, anti-slop; tanpa skill style terpisah) + arsitektur Odoo 19 untuk company profile dengan katalog produk/layanan, stok, pajak, DOKU, ongkir, dan addon persisten restart-safe. Triggers: \"/generate-new-integrated\", \"company profile + katalog Odoo 19\", \"gabung hoper-template dan generate-new\"."
---

# Hoper Powerfull Gen Integrated — company profile + katalog produk di Odoo 19

Skill gabungan untuk **membuat company profile beserta katalog produk/layanan yang benar-benar terhubung ke Odoo 19** (tenant baru, data nyata, stok, harga, bahasa/currency/PKP, dan checkout bila diminta).

Gunakan saat user meminta:
- company profile / profil perusahaan + katalog produk di Odoo 19;
- `/generate-new-integrated`;
- situs dari Google Maps/Instagram/TikTok/Threads/Shopee/website lama yang harus tampil sebagai company profile dengan katalog + Odoo;
- "gabungkan hoper-template dan generate-new".

Skill ini **tidak memakai skill style terpisah**. Seluruh tampilan, komposisi, tipografi, warna, foto, gerak, copy, dan gate desain mengikuti **`skill://hoper-template`**. Arsitektur Odoo 19, data, keamanan tenant, deploy, dan operasional mengikuti skill ini.

## Bacaan

| Berkas | Untuk |
| --- | --- |
| `skill://hoper-template` (SKILL.md + `references/` yang ditunjuk: `taste-profile.md`, `lantai-dan-eksplorasi.md`, `direction.md`, `composition.md`, `typography.md`, `color-shape.md`, `layout.md`, `imagery.md`, `motion.md`, `anti-slop.md`, `critique.md`, `riwayat.md`, `profil/jalur.md`, `toko/commerce.md`, `sections/*`) | Satu-satunya sumber taste, gate acuan, arah, page map, wireframe, komposisi, copy pelanggan, motion, audit, kritik, dan data `acuan-art-director.md`/`koreksi-art-director.md` |
| `references/odoo-architecture.md` | Tenant/DB, modul per mode, addon theme QWeb, katalog Odoo 19, produk/stok/pajak, persistensi restart, deploy |
| `references/odoo-theme-qweb.md` | Pemetaan mekanik hoper-template ke QWeb/Odoo (preloader, Lenis, kontrol kustom, ikon, route per mode, marker audit, ukur metrik) |
| `references/qa.md` | Matriks penerimaan per mode, negative tests, checklist handoff, draft → production |
| `references/env.md` | Satu file `.env` per klien (duplikat/isi), nilai bersama vs per klien, key sandbox DOKU/RajaOngkir untuk draft, switch production setelah deal, `env.example` + `scripts/new-env.mjs` |
| `references/doku.md` | Pembayaran DOKU (hanya `mode: toko`): config DB, checkout, signature, notification, status sync, invoice paid, sanitasi payload, WAF, verifikasi |
| `references/rajaongkir.md` | Ongkir RajaOngkir/Komerce (hanya `mode: toko` dan bila pengiriman dipakai): config, endpoint, header, whitelist, alur ongkir, berat/fallback, verifikasi |
| `CHANGELOG.md` | Riwayat feedback pemilik dan perubahan aturan skill (terbaru di atas) |
| `env.example`, `scripts/new-env.mjs` | Template `.env` per klien dan pembuatnya (menyalin nilai bersama dari master tanpa mencetak secret) |
| `~/.config/hoper/generate-new.env` | Master sumber nilai bersama (server/SSH/DB/Cloudflare/SMTP + key sandbox DOKU/RajaOngkir); hanya dibaca saat membuat `.env`; jangan mencetak/menulis secret ke log/repo |

Aturan perubahan skill: setiap feedback pemilik yang mengubah aturan **dicatat dulu inti-nya di `CHANGELOG.md`** (tanggal, inti feedback, perubahan, berkas), lalu SKILL.md/referensi terkait diperbarui. Umpan balik operasional proyek (bukan aturan skill) dicatat di `design/brief.md` proyek.

## Kontrak command

```
/generate-new-integrated
brand: <nama perusahaan/toko>
domain: <domain, mis. brand.vastro.id>
mode: profil-katalog | toko | profil | auto   (default auto)
google_maps: <url, opsional>
instagram: <url, opsional>
tiktok: <url, opsional>
threads: <url, opsional>
shopee: <url, opsional>
website: <url situs lama, opsional>
country: <ISO, mis. ID>
language: <mis. id / en>
currency: <mis. IDR / USD>
template_ref: <id template di apps/library/templates, opsional>
pkp: true | false
tax_mode: inclusive | exclusive
npwp: <wajib bila pkp true di Indonesia>
initial_stock: from_reference | <angka>   (opsional; default from_reference, bila tak tercatat: 10 sebagai default demo dan dicatat di handoff)
modules: <opsional; comma-separated; jangan menebak nama modul>
notes: <opsional>
```

### Mode

- **`profil-katalog` (default untuk "company profile + katalog produk")**: beranda company profile + profil/layanan/proses/bukti/kontak + **katalog produk/layanan dinamis dari Odoo 19** (`/katalog`, `/produk/<slug>`), filter/kategori/pencarian, harga, varian, ketersediaan. **Tanpa cart/checkout**; CTA WhatsApp/permintaan penawaran. Produk fisik tetap stok-tracked di Odoo; layanan tanpa stok. Tidak memasang `website_sale` tanpa alasan.
- **`toko`**: semua di atas + cart, checkout, DOKU, ongkir, `/pesanan`, invoice/order. Wajib mekanik commerce (`website_sale`) + `references/doku.md`; ongkir mengikuti `references/rajaongkir.md` bila dipakai.
- **`profil`**: company profile/jasa tanpa katalog produk/keranjang; layanan + portofolio + kontak/WA/booking.
- **`auto`**: company profile dengan daftar produk → `profil-katalog`; sumber menyebut beli/keranjang/checkout/ongkir → `toko`; usaha jasa tanpa daftar barang → `profil`. Catat pilihan + alasan di `brief.md`.
- Checkout hanya sah di `mode: toko`; jangan membuat tombol/route cart/checkout palsu di mode lain. Bila pemilik ingin checkout dari `profil-katalog`, ubah ke `toko` dan penuhi seluruh syarat commerce.

Jalur hoper-template:
- `profil-katalog`: jalur utama **profil** (`references/profil/jalur.md`) + pola katalog/PDP dari `references/toko/commerce.md` dan section katalog; catat sebagai jalur utama profil dengan katalog Odoo pendukung.
- `toko`: jalur **toko** penuh.
- `profil`: jalur **profil** saja.

## Artefak dan lokasi kerja

- Sumber & ledger: `~/Documents/imports/<slug>/` (server `/home/stampl/imports/<slug>/`): `sources.jsonl`, `README.md`, folder per sumber, `images/`, `CREDITS.json`.
- Desain & gate: `~/Documents/imports/<slug>/design/`: `brief.md` (brief + kontrak desain + mode + asumsi), `acuan/`, `direction.md`, `page-map.md`, `wireframe.svg`/`wireframe.html`, `qa.md`, `screenshots/`.
- Env per klien: `~/Documents/imports/<slug>/.env` (chmod 600, local-only, jangan di-commit/print/rsync ke server; dibuat dari `env.example` lewat `node scripts/new-env.mjs <slug>`; jangan menyalin `.env` klien lain; detail `references/env.md`). Berisi `SITE_*` klien + semua kunci bersama; draft memakai key sandbox DOKU/RajaOngkir bersama, production klien hanya setelah deal.
- Odoo: DB `<slug>`, addon `hoper_theme_<slug>` (+ `hoper_doku`/`hoper_kirim` bila perlu) di folder addons persisten; semua config/data di DB/filestore.
- Bila bekerja di `hoper-platform` dan pemilik juga minta versi template library: tambahkan `apps/library/templates/<id>/` sesuai hoper-template sebagai deliverable tambahan; jangan menggantikan situs Odoo. Update `references/acuan-art-director.md`/`koreksi-art-director.md` bila keputusan desain milik pemilik dicatat di sana; jangan mencatat secret/ops di riwayat template.
- Jangan menaruh secret di repo, log, screenshot, atau handoff.

## Fase 0 — intake, mode, brief, kontrak desain

1. Siapkan `.env` klien: `node <skill-dir>/scripts/new-env.mjs <slug>` (membaca `env.example` + master `~/.config/hoper/generate-new.env`, menyalin nilai bersama + key sandbox DOKU/RajaOngkir tanpa mencetak secret; default `~/Documents/imports/<slug>/.env`; opsi `--domain`). **Jangan menyalin `.env` klien lain** (terutama yang production); selalu mulai dari template + master. Isi `SITE_BRAND`, `SITE_DOMAIN`, `SITE_MODE`, `SITE_COUNTRY/LANGUAGE/CURRENCY`, `SITE_PKP/TAX_MODE/NPWP`, `SITE_INITIAL_STOCK`, `SITE_TEMPLATE_REF`; chmod 600; local-only (jangan di server/rsync/repo); jangan print. Jalankan `node <skill-dir>/scripts/check-env.mjs <slug>`. Source **per-client `.env`**, bukan master (detail: `references/env.md`). Baca `skill://hoper-template` + referensi yang ditunjuk sebelum menentukan apa pun.
2. Parse command. Tanyakan **hanya** field yang tidak bisa diinfer: domain, brand, negara/bahasa/currency, akses data/izin foto, izin deploy, kredensial pembayaran. Jangan tanya ulang data yang ada di link/env/repo.
3. Tulis `design/brief.md`:
   - Brief `workflow.md` bagian 6 + data Odoo (`mode`, `pkp/tax_mode`, `initial_stock`) + data yang belum ada sebagai asumsi.
   - Kontrak desain 8–12 baris mengikuti hoper-template: mode, konsep 1 kalimat, 5 detik, font + skala, palet + satu aksen, grid/tepi, rasio foto, navbar/hero/footer, satu momen khas, larangan.
   - 2–3 template rujukan dari daftar hoper-template; pelajari hanya lewat berkas yang diizinkan hoper-template (baris `riwayat.md`, audit/perbandingan, brief/peta bila memang diizinkan—**jangan membuka `index.tsx`/`styles.css` template lain sebagai titik awal**). Catat apa yang diambil (sistem/komposisi) dan apa yang tidak diambil (warna, font, susunan, copy).
4. Bila di `hoper-platform`, patuhi AGENTS.md. `/generate-new-integrated` yang meminta deploy adalah izin untuk tenant slug ini saja, bukan tenant lain atau resource global.

## Fase 1 — sumber data & aset (gate)

- Sumber: Google Maps, Instagram, TikTok, Threads, Shopee, website lama. Utamakan link publik/API resmi; bila butuh login/2FA gunakan tab browser user (jangan menavigasi tab milik user tanpa izin; jangan klik beli/follow/order); bila tetap terblokir → gate manual: buat folder import + `README.md` dengan kolom CSV minimum `sku,name,category,price,compare_price,currency,description,variants,stock,weight,uom,image_1,image_2,image_3,source_url,source,type` (`variants` JSON; kosongkan price/stock bila tidak disebut; `type`=product|service), minta file, jangan lanjut dengan data dummy.
- Setiap produk, layanan, harga, alamat, jam buka, nomor, rating, ulasan, foto, dan legalitas harus punya `source_url` di `sources.jsonl` (`field | value | source_url | tanggal | izin/evidence`). **Jangan mengarang.**
- Ulasan/testimoni hanya kutipan nyata (nama + tanggal + sumber); tanpa izin/kutipan nyata, hapus section testimoni.
- Foto hanya milik klien atau stok berlisensi jelas; catat izin/kredit di `CREDITS.json`. Jangan pakai poster crop, screenshot UI, ilustrasi buatan sendiri, gambar AI, atau placeholder sebagai foto produk. Foto produk ≥800px, satu rasio per koleksi, simpan lokal/optimalkan; jangan hotlink CDN kedaluwarsa.
- Harga tidak disebut → jangan isi 0 palsu; tampilkan "Minta penawaran/Hubungi untuk harga" dan tandai. Stok tidak disebut → `initial_stock` eksplisit; default 10 ditandai "default demo, bukan data sumber". Berat tidak disebut → 0 + fallback ongkir 1 kg dan catat di handoff.

## Fase 2 — gate desain hoper-template

### Gate 1 — papan acuan (wajib)
- Baca `references/taste-profile.md`, `lantai-dan-eksplorasi.md`, `koreksi-art-director.md`, `acuan-art-director.md` dari hoper-template.
- Bila pemilik sudah memberi 1–3 situs acuan atau PDF analisis: ikuti aturan hoper-template (acuan/PDF pemilik dapat menggantikan papan; pemisahan acuan per aspek diterima); skill **tidak** mengarang kandidat dan **tidak** memaksa papan 6 kandidat bila pemilik sudah memberi arahan. Buka acuan di peramban; bila pencarian/peramban/gambar tidak tersedia, hentikan dan lapor—jangan mengisi kandidat dari ingatan.
- Bila pemilik belum memberi acuan: riset 6 kandidat **rasa** (maks. 2 data lama; min. 4 riset baru lewat pencarian internet + dibuka langsung di peramban) + 1–2 kandidat **fungsi** industri klien. Tampilkan papan lengkap (nama, URL, negara, industri, jenis, screenshot/angka ukur, lima baris struktur, ambil maks. 3/nanti, kecocokan fungsi & foto, penilaian jujur). Catat semua kandidat di `acuan-art-director.md`.
- **Berhenti, tunggu pilihan pemilik** (satu utama, boleh satu kedua). Jika pemilik mendelegasikan eksplisit, pilih dengan alasan, catat kalimat delegasi di `brief.md` + `koreksi-art-director.md`; jangan mengaku ditinjau bila belum.

### Gate 2 — arah, peta halaman, wireframe (wajib)
- `direction.md`: merek, konsep, 5 detik, acuan + 2–3 prinsip + **apa yang diubah dari acuan**, pilihan tiap sumbu variabel beralasan, font/palet/rasio foto, satu momen khas, perbandingan dengan template terdekat + situs/tenant terakhir pada **badan halaman** (hero, momen khas, alat di luar kolom, pembuka, urutan seksi, FAQ/testimoni/penutup/preloader/kontrol/foto) sesuai rotasi hoper-template. Huruf dan suhu kertas **tidak wajib berbeda** (koreksi hoper-template 9 Des 2026); jangan memaksa ganti font/grid yang melanggar acuan pemilik.
- `page-map.md` memakai kolom hoper-template (tugas, bentuk isi, komposisi K, arah/wadah/tepi, pembuka, lebar, tinggi). `profil-katalog` minimal: Beranda company profile (hero, layanan/produk unggulan, bukti/kepercayaan, proses, lokasi/kontak), Katalog Odoo (kategori/filter/search), Detail produk Odoo (galeri, harga, varian, ketersediaan, CTA WA/penawaran), Profil/Tentang, Layanan/Proses, FAQ, Kontak/lokasi/peta, Legal. Hapus halaman tanpa isi nyata.
- Pilih bentuk FAQ Q1–Q9 (tanpa Q3), testimoni T1–T13, penutup P1–P13, preloader, kontrol dari katalog hoper-template sesuai isi; catat kode di `brief.md`/`direction.md`; jangan mengulang bentuk yang dilarang rotasi/lima terakhir.
- Buat wireframe abu-abu 1440px satu halaman penuh, periksa siluet dengan `critique.md` butir 11–12.
- **Berhenti dan tunggu persetujuan pemilik sebelum menulis kode frontend/QWeb/theme.** Delegasi dicatat jujur.

## Fase 3 — Odoo 19: tenant & data

Detail lengkap: **`references/odoo-architecture.md`**. Ringkas:
- Source env, cek tenant existing; **jangan sentuh tenant lain**; DB `<slug>` = label pertama domain; `dbfilter=^%d$`; backup dulu.
- Modul per mode di `references/odoo-architecture.md`; `profil-katalog` tanpa `website_sale`; `toko` memakai `website_sale`; `profil` tanpa cart. Cek ketersediaan modul sebelum `-i`; jangan mengarang nama modul.
- **Persistensi restart**: semua kode di addon folder mount persisten (`hoper_theme_<slug>`, + `hoper_doku`/`hoper_kirim` bila perlu); data/config di DB + filestore; **tidak memakai/mewarisi `ubk_probe` atau `bjac_store`**; tidak ada kode di `/tmp`/memori. Uji restart sebelum menyatakan selesai.
- Produk/layanan dari Odoo: produk fisik `is_storable=True`, stok per varian (`stock.quant`), laporan per varian; layanan `service` tanpa stok; harga hanya dari sumber; varian/atribut; publish; gambar; `source_url` di ledger. Initial stock: dari sumber atau `initial_stock` eksplisit (default 10 ditandai demo); jangan oversell.
- Pajak: `pkp: true` → PPN dari `l10n_id`/`account.tax` (jangan hardcode tarif), `tax_mode inclusive|exclusive` memengaruhi pajak & tampilan harga; `pkp: false` → tanpa PPN; non-ID ikuti VAT/GST negara; currency/bahasa sesuai klien.
- Addon theme melakukan katalog/PDP dari Odoo: `profil-katalog` menyediakan route gambar publik sendiri (cek published, `sudo` baca record, `Content-Type` gambar) karena `/web/image/product...` di luar `website_sale` bisa placeholder; jangan hardcode produk di QWeb.

## Fase 4 — bangun theme QWeb & halaman

- Ikuti `hoper-template`: scope CSS ke wrapper theme/site; sistem gaya dulu (token), lalu komponen dan halaman; lantai wajib (family/porsi teks, berat, ukuran tipe maks., aksen, radius gambar 0, garis hanya data, warna teks terbatas, bentuk kontrol satu pilihan) dan variasi komposisi (bukan satu `SectionHead` untuk semua seksi; wadah/tepi berganti; minimal tiga alat di luar kolom; FAQ/testimoni/penutup dari katalog yang tidak berulang; copy dilarang slogan/AI-slop).
- Hero, navbar, footer, tombol/aksi, kontrol formulir, bukti, foto, copy mengikuti `hoper-template` dan hasil pilihan gate pengguna. Tidak ada skill style lain; jangan menambah reveal/inertia/footer/tipografi dari aturan lain yang tidak ada di hoper-template.
- Motion: ikuti `hoper-template/references/motion.md` — Lenis/gulir halus (pakai pustaka resmi, jangan scroll-jack), preloader nama merek (varian katalog; ≤2,5 detik; skip reduced motion), satu momen khas atas konten nyata, tanpa fade-up semua elemen. **Override Odoo yang dinyatakan di `references/odoo-theme-qweb.md`**: bundel pustaka resmi Lenis di aset theme dengan pengaturan standar (lerp 0.08, allowNestedScroll) + hormati reduced motion; preloader/kontrol/ikon diadaptasi ke QWeb; jangan menulis ulang dari nol. Commerce `toko` memakai `website_sale` + DOKU (override explicit terhadap aturan cart localStorage/pustaka hoper-template).
- Foto produk nyata dari Odoo; alt bahasa klien; lazy load kecuali hero; rasio per koleksi; tidak ada placeholder/gambar buatan sendiri.
- Ikon: Heroicons resmi (inline SVG dari pustaka) untuk ikon UI; logo merek/WhatsApp memakai aset resmi (`skill://hoper-template/assets/whatsapp.svg`); dilarang panah karakter teks, ikon buatan tangan, `<select>`/checkbox/radio tampilan bawaan tanpa tema.
- Tombol WhatsApp melayang wajib di semua halaman (kecuali pemilik menyatakan tidak; catat di brief) sesuai `references/whatsapp-float.md` hoper-template.
- Aksesibilitas: kontras AA, target sentuh ≥44px di HP, focus keyboard, `prefers-reduced-motion`; semua teks/format/error/email mengikuti `language`/`country`; tidak ada copy internal ("Odoo", "database", "admin", "panel", "API", "sinkron").
- Halaman `profil-katalog`: `/katalog` (grid + filter kategori + search GET, empty state), `/produk/<slug>` (galeri, harga, varian, ketersediaan, deskripsi, CTA WhatsApp/penawaran; tanpa add-to-cart), `/`, `/tentang`, `/layanan`, `/proses`, `/kontak`, `/legal/*`. `toko` menambah `/keranjang`, `/checkout`, `/pesanan`, `/doku/return`. `profil` tanpa katalog.
- SEO dasar: title/meta/canonical per halaman & produk; heading benar; sitemap bila diminta (otherwise catat gap).

## Fase 5 — commerce (hanya `mode: toko`)

- **DOKU** seluruh aturan ada di `references/doku.md`: config per tenant di Odoo DB, checkout server-side, signature/headers, notification terverifikasi + idempoten, status sync di `/doku/return`, **invoice `paid`/`in_payment`** lewat `account.payment.register`, sanitasi payload (hanya `A-Za-z0-9-._/+,=:'@%()` + spasi; `[ ] – "` ditolak DOKU), WAF skip `/doku/` hanya bila bukti, verifikasi & known gaps. Kode/config tidak boleh bergantung `ubk_probe`; bertahan setelah restart.
- **Ongkir** seluruh aturan ada di `references/rajaongkir.md` (hanya bila pengiriman dipakai): config di DB tenant, endpoint Komerce/RajaOngkir, header `key` (bukan `x-api-key`) + User-Agent + whitelist IP, hitung berat asli/fallback 1 kg, tampil sebelum bayar, baris Ongkos Kirim masuk order/invoice/DOKU, gagal API = jangan lanjut bayar.
- **Kredensial draft vs production**: draft memakai key **sandbox DOKU + RajaOngkir bersama** dari master (disalin ke `.env` klien oleh `new-env.mjs`; semua draft sama). Setelah deal, edit `.env` klien itu saja ke production klien (`SITE_STAGE=production`, `DOKU_ENV=production`, base URL + client id/secret DOKU klien, key/origin RajaOngkir klien) lalu **sinkronkan ke record Odoo DB tenant**; runtime membaca DB, mengedit `.env` saja tidak mengubah situs live. Jangan menaruh key production di master atau `.env` klien lain. Detail: `references/env.md`.
- `profil-katalog` dan `profil`: jangan pasang DOKU/cart/checkout/ongkir; bila pemilik minta checkout → ubah mode ke `toko`.

## Fase 6 — deploy

- Hanya deploy tenant slug ini; jangan deploy bila pemilik hanya minta desain; jangan sentuh tenant lain atau security global.
- Ikuti `references/odoo-architecture.md`: backup DB+filestore; pastikan addon ada di mount persisten (self-contained, tanpa legacy addon); `rsync` + `-u` yang perlu; restart proses tenant (jangan restart container bersama tanpa alasan; proses Odoo kedua bila perlu); DNS/TLS/nginx vhost sesuai env; health check.
- **Uji restart**: restart proses Odoo tenant lalu buka ulang halaman/catalog/config DOKU/ongkir; harus tetap utuh. Bila hilang, perbaiki sumber persistensi sebelum lapor.
- Catat URL, admin, DB, addon, backup, known gaps di handoff. Jangan menaruh secret di handoff.

## Fase 7 — verifikasi, kritik, handoff

Wajib semua sebelum selesai (sebutkan blokir bila ada; jangan klaim "belum diperiksa" diam-diam):

**Desain & taste (hoper-template):**
- Rubrik `critique.md` 1–12 semua ≥4; iterasi maks. 3 putaran; lihat screenshot (bukan kode saja).
- Screenshot 360, 768, 1440, 1920, 740×340 + full-page setelah scroll (gambar lazy termuat); hero & footer muat satu layar; tanpa overflow horizontal; tanpa error konsol.
- Ukur metrik hoper-template (family/weight/sizes/colors/radius/lines/gap/paragraph measure/footer mark) dan catat di `design/qa.md`; bentuk FAQ/testimoni/penutup/preloader/kontrol tidak berulang dan badan halaman berbeda dari template rujukan + tenant terakhir sesuai rotasi hoper-template (huruf/suhu kertas tidak dipaksa berbeda). Catat kode bentuk di `brief.md`/`qa.md`; catat juga override QWeb/Odoo (Lenis, commerce).
- Mobile menu/akses, target sentuh ≥44px, kontras AA, keyboard/focus, reduced motion; preloader/Lenis/WhatsApp float berfungsi; copy pelanggan, faktual, tanpa klaim karangan.

**Odoo, katalog, persistensi:**
- Ikuti matriks penerimaan per mode di `references/qa.md`: HTTP 200 untuk route wajib mode ini; **404** untuk route yang dilarang mode itu (mis. `/katalog` pada `profil`, `/keranjang` pada `profil-katalog`); unpublished product/gambar → 404. `profil-katalog`: home, tentang, layanan, proses, katalog, PDP, kontak, legal; `toko`: tambah cart, checkout, `/pesanan`, `/doku/return`; `profil`: home, tentang, layanan, proses, kontak, legal.
- Kontrak API DOKU/RajaOngkir sudah diverifikasi dari dokumen resmi/sandbox + fixture tersimpan (`references/doku.md`, `references/rajaongkir.md`); tidak ada field/endpoint/satuan/signature yang ditebak.
- Katalog dari Odoo: jumlah published = DB; harga/varian/stok/bahasa/currency sesuai sumber; filter/search; gambar produk tampil; setiap produk punya `source_url` di `sources.jsonl`; tidak ada produk hardcode/placeholder.
- Produk fisik `is_storable` + quant/penjelasan kosong; layanan tanpa stok; stok awal sesuai sumber/flag; add-to-cart menghormati stok (toko).
- Pajak sesuai `pkp` + `tax_mode`; cart/invoice/DOKU konsisten.
- `profil-katalog`: tanpa route cart/checkout aktif; CTA WA/penawaran berfungsi; link tidak mati.
- **Restart**: setelah restart proses tenant, halaman, katalog, gambar, config DOKU/ongkir, admin tetap ada; bukti dicatat.
- **Env & secret**: `.env` per klien ada, chmod 600, tidak ter-commit/tercetak; draft memakai key sandbox DOKU/RajaOngkir bersama; production hanya setelah deal, sesuai `SITE_STAGE`, dan sudah disinkronkan ke DB tenant; tidak ada key production di master/klien lain.
- `toko`: checklist `references/doku.md` (order paid + invoice paid + replay idempoten + sanitasi + cart 0 + `/pesanan`) dan `references/rajaongkir.md` bila ongkir dipakai.
- Source ledger lengkap; izin foto/ulasan tercatat; tidak ada data/tanggapan karangan.
- Screenshot bukti desktop + mobile (390/360) home, katalog, PDP, kontak; toko termasuk cart/checkout/pesanan.
- Handoff: URL live, admin Odoo, DB, addon path, jumlah produk/layanan, stok, sumber, hasil audit/QA, bukti restart, known gaps (DOKU production, SMTP/email, ongkir penuh, e-Faktur, portal login, sinkronisasi stok, legal/SEO/analytics/consent, backup/monitoring, multi-currency, pelatihan admin — yang belum ada).

## Prinsip yang tidak ditawar

- Tampilan, komposisi, gerak, copy, dan gate desain = `hoper-template`; tidak ada skill style lain. Gate 1 (pemilik pilih acuan) dan gate 2 (pemilik setujui arah + peta + wireframe) tidak dilewati diam-diam.
- Arsitektur = skill ini + `references/odoo-architecture.md`; DOKU = `references/doku.md`; ongkir = `references/rajaongkir.md`.
- Tidak memakai/mewarisi `ubk_probe`/`bjac_store`; addon baru self-contained dan persisten di folder mount; config di DB/filestore; wajib uji restart.
- Satu `.env` per klien (`references/env.md`) untuk bootstrap; key sandbox DOKU/RajaOngkir dipakai bersama untuk semua draft; production klien hanya setelah deal dan disinkronkan ke DB tenant. Jangan commit/print secret.
- Data nyata dengan ledger; jangan mengarang produk/harga/stok/ulasan/jam/legalitas; data tidak tersedia = gate manual.
- Semua perubahan aturan skill dari feedback pemilik dicatat di `CHANGELOG.md` (terbaru di atas) sebelum/saat memperbarui SKILL.md/referensi.
