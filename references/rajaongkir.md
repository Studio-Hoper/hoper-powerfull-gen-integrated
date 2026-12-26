# RajaOngkir / Komerce — ongkir (hanya `mode: toko`, bila pengiriman dipakai)

File ini satu-satunya rujukan ongkir untuk `hoper-powerfull-gen-integrated`. `profil-katalog` dan `profil` tidak memakai ongkir/checkout.

## Prinsip

- Ongkir hanya dihitung server-side dan ditampilkan/dipilih **sebelum** tombol bayar. Jangan mengarang tarif, jangan gratis diam-diam, jangan lanjut bayar bila API gagal.
- Kode integrasi di addon persisten (`hoper_kirim` atau di dalam `hoper_theme_<slug>`) di folder addons yang ter-mount; tidak bergantung pada `ubk_probe`/`bjac_store`.
- API key, origin, label origin, dan opsi kurir disimpan **di Odoo DB per tenant** (volume persisten), bukan hardcode di repo; env hanya bootstrap awal. API key tidak pernah dikirim ke browser (proxy server-side).
- **Draft vs production** (`references/env.md`): draft memakai `RAJAONGKIR_API_KEY` bersama dari master yang disalin ke `.env` klien lewat `scripts/new-env.mjs <slug>` (semua draft berbagi key draft; origin/label selalu per klien). Setelah deal, ganti `.env` klien itu saja (key production klien, origin/label gudang klien), lalu **sinkronkan ke record Odoo DB tenant** (`hoper.kirim.config`); jangan menaruh key klien di master atau `.env` klien lain. Runtime membaca DB, bukan `.env`.
- Bila klien tidak butuh pengiriman (pickup/ambil sendiri, jasa), jangan pasang ongkir dan catat pilihan itu di `brief.md`/handoff.

## Konfigurasi (DB tenant)

Field minimum (model/parameter addon, mis. `hoper.kirim.config`):
- `api_key` (sensitif; group terbatas; mask UI; jangan log)
- `origin_id` dan `origin_label` — validasi terhadap data destination API; harus mewakili gudang klien, bukan origin tenant lain
- `base_url` = `https://rajaongkir.komerce.id/api/v1` (**VERIFY** apakah masih berlaku; jangan andalkan ingatan)
- `enabled`, daftar kurir yang dipakai, `fallback_weight_kg` (default 1), `updated_at`, `key_fingerprint`
- origin/label diverifikasi dan whitelist IP VPS/egress dicek di dashboard Komerce.

Config bertahan setelah restart karena ada di DB. Env hanya bootstrap. Mengedit `.env` tidak mengubah situs live—sync ke DB lalu uji.

## Kontrak API — VERIFY terhadap dokumentasi resmi

Jangan implementasi dari ingatan. Sebelum coding, kumpulkan dari dokumentasi resmi + respons sandbox (tanpa secret) dan simpan di `design/qa.md`:
1. **Destination search**: endpoint, method, query (format kode pos/kota, limit/offset, search), header, response field (id, label, tipe district/subdistrict), error shape.
2. **Calculate cost**: endpoint, method, content-type, field wajib (origin, destination, weight, courier — satuan berat? gram/kg?), format kurir (satu atau multi), response per layanan (`service`, `description`, `cost`, `etd`), error/`meta` status.
3. **Rate limit/quota & timeout**; apakah ada sandbox/test key; status 403/1010; retry semantics.
4. **Fixture**: satu request + respons nyata destinasi dan satu perhitungan biaya, disimpan sebagai acuan test. Tanpa ini jangan klaim integrasi teruji.

## Berat kirim — formula

- `weight_g = ceil(Σ(weight_kg_product × qty) × 1000)` untuk produk fisik di cart; gunakan berat varian bila varian punya berat berbeda; `uom_id` harus kg (konversi bila UoM lain—`VERIFY`).
- Produk jasa/digital tidak dihitung. Produk dengan `weight=0` → fallback 1 kg per item, tambahkan flag di perhitungan + catat di handoff. Batas berat maksimum API: cek dan tampilkan error jelas bila melebihi.
- Berat dihitung ulang saat qty/varian berubah; jangan pakai berat statis dari session lama.

## Quote, cache, dan revalidasi server-side

- Destination search di-proxy lewat server; cache hasil normalisasi (TTL pendek, mis. 10–15 menit) tanpa meng-cache error.
- Tarif: cache TTL pendek (mis. 5–15 menit) berdasarkan kunci hash `(origin, destination, weight_g, courier set, produk/qty)`; jangan cache respons error/timeout.
- **Quote tersimpan**: buat record quote (`quote_id`, hash isi cart/alamat/berat/tarif terpilih, layanan, biaya, TTL). Browser hanya menerima `quote_id` + tampilan; server memvalidasi quote saat checkout/order. Jangan percaya harga dari klien.
- Invalidasi/recompute bila isi cart, qty, varian, alamat, kurir, atau berat berubah; harga lama tidak boleh dipakai. Sebelum membuat `sale.order` dan sebelum memanggil DOKU, **revalidasi** quote (ulang API atau cek cache valid) dan cocokkan total.
- Cegah double-submit/multi-tab: kunci checkout per order/session; satu order hanya punya satu baris Ongkos Kirim aktif; ganti baris lama saat hitung ulang (bukan menumpuk).
- Timeout connect/read wajar (mis. 3–8 dtk; `VERIFY`), satu retry maksimum hanya untuk GET, backoff pada 429/5xx; rate limit/debounce pencarian destinasi per sesi/IP. Jangan retry agresif.
- Bila API gagal/limit habis: hentikan checkout dengan pesan aman "ongkir belum dapat dihitung"; jangan lanjut bayar dengan tarif karangan/gratis.

## Alur checkout

1. Customer mengisi alamat/kode pos/kota dan memilih kurir (atau kurir yang disepakati).
2. Cari destinasi via server; tampilkan layanan + tarif. Simpan quote beserta hash.
3. Setelah layanan dipilih, tambahkan baris **Ongkos Kirim** (service product/line order) ke sale order; total = subtotal + pajak + ongkir.
4. Total yang sama mengalir ke cart, checkout, invoice, dan payload DOKU (`references/doku.md`). Jangan biarkan DOKU menerima total tanpa ongkir atau berbeda dengan order.
5. Simpan data pengiriman (quote_id, kurir, layanan, tarif, berat, origin/tujuan) di order/DB; bukan hanya session browser.

## Kesalahan & keamanan

- Jangan log API key. Log error HTTP tanpa secret; jangan tampilkan respons mentah API di UI publik.
- Timeout/limit request; jangan loop retry agresif; transaksi checkout tetap utuh jika API gagal.
- 403/1010 → cek header `key` (bukan `x-api-key`), `User-Agent` non-urllib (mis. `HoperPlatform/1.0`), dan whitelist IP/egress VPS. `VERIFY` header/UA persis.
- Data origin/label harus sesuai klien; jangan memakai origin tenant lain.
- Rate limit endpoint quote/destination di app; jangan biarkan endpoint proxy menjadi open proxy ke API.

## Verifikasi ongkir

- [ ] Kontrak API + fixture request/response resmi/sandbox tersimpan; tidak ada asumsi field/satuan.
- [ ] Config ongkir tersimpan di DB tenant; fingerprint cocok; bertahan setelah restart.
- [ ] Cari tujuan kode pos/kota uji berhasil; cache bekerja; error tidak di-cache.
- [ ] Tarif beberapa layanan tampil; pilih layanan → baris Ongkos Kirim muncul satu kali di order.
- [ ] Total cart = order = invoice = payload DOKU (termasuk pajak + ongkir); quote direvalidasi sebelum order/DOKU.
- [ ] Ubah qty/varian/alamat/kurir → baris Ongkos Kirim dihitung ulang, tidak dobel, quote lama ditolak.
- [ ] Berat asli produk dipakai; fallback 1 kg per item tercatat di handoff bila dipakai; batas maksimum ditangani.
- [ ] API gagal/timeout/429 → checkout berhenti dengan pesan; tidak ada tarif karangan; tidak lanjut bayar.
- [ ] Whitelist IP/egress benar; 403/1010 tidak muncul; key tidak pernah di respons browser/log.
- [ ] Double submit/multi-tab tidak membuat dua ongkir/order.

## Known gaps ongkir

Kesepakatan kurir/layanan, tracking number & fulfilment, jadwal pickup, COD, asuransi, pengiriman internasional, multi-gudang, sinkronisasi tarif manual; catat di handoff sesuai kebutuhan klien.
