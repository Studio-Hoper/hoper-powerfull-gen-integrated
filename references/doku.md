# DOKU — integrasi pembayaran (hanya `mode: toko`)

File ini satu-satunya rujukan DOKU untuk `hoper-powerfull-gen-integrated`. Tidak berlaku untuk `profil-katalog` atau `profil` (jangan pasang cart/checkout/DOKU palsu di mode itu).

## Prinsip

- **Kode DOKU berada di addon persisten** (`hoper_doku` atau di dalam `hoper_theme_<slug>`) di folder addons yang ter-mount; tidak bergantung pada `ubk_probe`/`bjac_store`. Semua config di Odoo DB per tenant (volume persisten), bukan hanya env/shell.
- **Sandbox dulu**; produksi butuh kredensial/aktivasi klien. Jangan menaruh client secret di repo, log, screenshot, atau changelog.
- Bahasa/format mengikuti klien; DOKU hanya untuk transaksi **IDR/Indonesia**. Untuk negara/currency lain jangan paksa DOKU—pilih gateway yang didukung atau sepakati manual transfer dan catat sebagai gap.
- Guest checkout default; `/pesanan` memakai session guest; portal login hanya bila diminta.
- **Kontrak API DOKU wajib diverifikasi dari dokumentasi resmi/SDK dan respons sandbox sebelum coding.** Jangan mengarang endpoint, nama field, urutan signature, atau format ACK dari ingatan. Bagian yang belum diverifikasi ditandai `VERIFY`.

## Konfigurasi per tenant (DB)

Bootstrap nilai sandbox dari master/env per klien (lihat `references/env.md`), lalu **simpan ke record Odoo DB milik tenant** (model/parameter DOKU sendiri di addon persistif, mis. record `hoper.doku.config`). Jangan memakai model milik `ubk_probe`/`bjac_store`.

Field minimum:
- `environment`: sandbox | production
- `client_id`, `secret_key` (field sensitif; restricted group, mask UI, jangan log)
- `base_url` (sandbox/production, `VERIFY` URL resmi)
- `public_base` = `https://<SITE_DOMAIN>` tenant
- `notification_url` = `https://<SITE_DOMAIN>/doku/notification`
- `enabled`, `updated_at`, `updated_by`, `key_fingerprint` (hash non-rahasia untuk mendeteksi config basi/mismatch, bukan secret)

**Draft vs production** (`references/env.md`):
- **Draft**: `node scripts/new-env.mjs <slug>` menyalin key **sandbox bersama** dari master ke `.env` klien (`~/Documents/imports/<slug>/.env`, chmod 600). Semua draft memakai key sandbox yang sama; jangan buat key sandbox per klien. **Risiko yang harus diverifikasi (M3)**: satu akun sandbox DOKU mungkin membatasi callback URL per merchant/domain; bila tidak mendukung banyak `public_base`, catat blokir dan pilih fallback yang sah (akun sandbox terpisah per draft atau mekanisme callback resmi yang didukung DOKU) sebelum mengklaim checkout berjalan.
- **Setelah deal**: edit `.env` klien itu saja — `SITE_STAGE=production`, `DOKU_ENV=production`, `DOKU_BASE_URL` production, `DOKU_CLIENT_ID`/`DOKU_SECRET_KEY` milik klien — lalu **sinkronkan ke record `hoper.doku.config` tenant**. Jangan menaruh key production di master atau menyalinnya ke `.env` klien lain.
- **Runtime membaca DB tenant, bukan `.env`**. Mengedit `.env` tidak mengubah situs live; wajib sync ke Odoo DB lalu uji. Record DB bertahan setelah restart.
- Jangan mencampur: transaksi nyata tidak boleh memakai key sandbox; draft tidak boleh memakai key production. Sebelum mengaktifkan: cek `SITE_STAGE`, `DOKU_ENV`, fingerprint key, `public_base`, `notification_url`, environment DB.

## Kontrak API — VERIFY terhadap dokumentasi resmi + sandbox

Sebelum menulis kode integrasi, kumpulkan dan simpan contoh nyata (tanpa secret) di `design/qa.md` atau docs internal:
1. **Checkout create**: endpoint, method, path, versi, header wajib, bentuk body (minimal `order.invoice_number`, `order.amount`, `channel`), format nominal/currency, field customer/items, response (`payment_url`/token), error shape. `VERIFY`.
2. **Signature**: komponen yang ditandatangani, urutan, encoding, algoritma (`HMACSHA256=...`), `Request-Target`, `Digest` (bila dipakai), `Client-Id`, `Request-Id`, `Request-Timestamp` format/timezone. Signature status API tanpa Digest. `VERIFY`.
3. **Notification**: method/path, header signature, payload schema, invoice/amount/currency fields, status name, body ACK yang diwajibkan, retry behavior. `VERIFY`.
4. **Status API**: `GET <base_url>/orders/v1/status/{invoice}` — method/headers/signature, response schema (`transaction.status == SUCCESS` dan status lain), error shape. `VERIFY`.
5. **Fixture**: satu request bertanda tangan + respons sandbox yang sudah diverifikasi, disimpan (tanpa secret) sebagai acuan test. Tanpa fixture ini, jangan klaim signature/notifikasi benar.

## State payment, idempotensi, dan konkurensi

Model/record pembayaran sendiri (contoh `hoper.doku.payment`; boleh di addon yang sama, jangan di model legacy):
- field: `sale_order_id`, `order_ref`, `invoice_number` **unik**, `request_id`, `amount` (Decimal/currency), `currency`, `environment`, `state` (`pending|paid|failed|expired|cancelled`), `attempt`/versi, `raw_hash` (hash payload saja, bukan raw secret), `created_at`, `updated_at`, `paid_at`.
- **Satu invoice_number = satu payment**; unique constraint DB. Simpan attempt baru bila checkout diulang (cart berubah/double submit) dengan `invoice_number` baru; order lama yang sudah punya attempt tidak boleh diubah diam-diam. Order/amount diambil dari `sale.order.amount_total` (Decimal) saat attempt dibuat; jangan pakai nominal kiriman klien.
- **Locking**: notification dan `/doku/return` status sync bisa bersamaan → lakukan di satu transaksi DB dengan row lock (`SELECT ... FOR UPDATE` / setara Odoo) pada record payment/order sebelum membaca/menulis status; cek status di dalam lock.
- **Transisi**: `pending → paid|failed|expired|cancelled`; status final tidak boleh kembali ke `pending`; notifikasi/retry untuk state final tetap sukses (ACK) tanpa dobel. Out-of-order diabaikan/di-log (`paid` tidak ditimpa `expired`). Status tak dikenal → log, jangan ubah order.
- **Pembayaran valid**: verifikasi signature + invoice + amount + currency + environment cocok dengan payment/order; amount parsial/kurang/lebih → jangan tandai paid; catat pengecualian untuk rekonsiliasi. `failed/expired/cancelled` tidak boleh dianggap paid; customer boleh mencoba attempt baru.
- **Invoice/payment Odoo**: setelah paid, buat invoice persis sekali (idempotent; cek `invoice_origin`/relasi order) tanpa menduplikasi; bila sudah ada, pakai itu. Post invoice bila belum; `account.payment.register` sejumlah persis yang dibayar (bank journal), sehingga invoice `payment_state` = `paid`/`in_payment`—bukan hanya flag order. Rekonsiliasi amount/currency/ref.
- **Retry / replay**: notification diulang → ACK 2xx tanpa membuat invoice/payment kedua. Jangan 500 untuk replay valid. Jangan `action_confirm` dua kali tanpa guard.

## Alur checkout (mode toko)

1. Cart/checkout memakai mekanik `website_sale`/Odoo yang terpasang (jangan buat cart palsu). Customer isi data kirim; ongkir bila dipakai dihitung lewat `references/rajaongkir.md` sebelum bayar.
2. Buat `sale.order` (invoice dibuat saat paid, atau sesuai alur yang disepakati) dari cart; total server-side = subtotal + pajak (`tax_mode`) + ongkir. Jangan percaya total dari klien.
3. Buat record payment attempt (state pending, invoice_number unik) dan payload DOKU tersanitasi. Simpan `request_id`. Redirect ke DOKU; jangan tandai paid di sini.
4. Kegagalan membuat/menghubungi DOKU: attempt tetap pending/failed dengan pesan aman; jangan buat order second tanpa menutup attempt lama; customer bisa mengulang.
5. `/doku/return` dan `/doku/notification` menyelesaikan status (lihat bawah).

## Sanitasi payload DOKU (algoritma)

DOKU menolak karakter tertentu (`HTTP 400 Invalid character`). Terapkan **satu sanitizer** untuk semua field string DOKU (name, sku, category, customer/address/phone/email, dll), **hanya pada payload**, bukan mengubah DB:
1. Normalisasi Unicode ke ASCII yang aman (NFKD/transliterasi; karakter non-ASCII diganti/diambil dasarnya; emoji/control/newline dihapus/diganti spasi).
2. Map karakter umum: `&` → `dan`/`and` sesuai bahasa, `–/—/‒/−` → `-`, smart quote `“”‘’` → `'`, garis miring nyasar → spasi; semua di luar whitelist dihapus/diganti spasi.
3. Whitelist final: `A-Za-z0-9-._/+,=:'@%()` dan spasi.
4. Collapse spasi ganda, trim, batasi panjang per field sesuai batas DOKU (`VERIFY` batas tiap field).
5. Log hanya nama field/record yang berubah (tanpa PII/secret); unit test: `[Promo] – "Set"`, `A & B`, emoji, newline, nama sangat panjang, alamat multi-baris.
6. Nama di UI/DB tetap asli; bila disanitasi di payload, tidak ada mismatch untuk invoice (nomor invoice memakai ID internal/ref yang aman).

## Notification `POST /doku/notification`

- Hanya izinkan method POST, batasi ukuran body; verifikasi signature terhadap **raw body** (komponen persis sesuai dokumen DOKU) + timestamp tolerance (mis. tolak selisih waktu berlebih; `VERIFY` aturan DOKU), constant-time compare. Signature tidak valid → 4xx, jangan proses.
- Parse; temukan payment/order/invoice. Validasi invoice, amount, currency, environment sesuai record; jangan percaya nominal dari body.
- Idempotent + lock seperti bagian state; sukses → selesaikan payment/invoice/payment register dalam satu transaksi; commit; lepas cart/session; ACK sesuai format DOKU.
- Error internal dicatat tanpa secret; replay valid tetap ACK; response selain ACK sesuai dokumentasi.
- Rate limit/abuse handling di app/nginx; endpoint webhook dikecualikan CSRF tetapi wajib signature verification.

## `/doku/return`, status sync, dan `/pesanan`

- Selalu lepas session cart setelah checkout; cart header 0; order paid tidak tampil sebagai draft cart.
- Tampilkan status aman. Bila payment/order masih `pending`: panggil **status API** (headers/signature status tanpa Digest) — minimal interval/debounce per order (mis. 5–10 detik), maksimum attempts/backoff; bila `SUCCESS`, jalankan penyelesaian idempotent yang sama dengan notification (lock, paid, invoice, payment register).
- Auto-refresh pending boleh ±10 detik, berhenti setelah batas waktu/ketika final; jangan loop tak terbatas.
- `/pesanan`: daftar order guest memakai token order yang tidak bisa ditebak + terikat session (bukan sekadar id berurutan); jangan membocorkan order sesi lain. Bila session hilang setelah restart, order tetap di backend/admin; guest bisa memakai link/token dari halaman konfirmasi—catat sebagai known gap bila belum.
- `/pesanan` dan halaman pembayaran tidak diindeks mesin pencari.

## Keamanan & abuse

- Secret DOKU hanya di DB/config internal (field termask, akses group terbatas), tidak pernah di browser/JS/log/error message/screenshot. Jangan tampilkan `client_id`/`secret` di UI publik.
- Rate limit status sync, return, notification; validasi input; batasi body; timeout HTTP ke DOKU (connect rendah, read wajar); retry terbatas untuk status GET (bukan POST create) dengan backoff.
- Audit log transisi payment (order/ref, status, waktu, sumber notification/return, tanpa secret).
- Jangan aktifkan mode production untuk draft; jangan sebaliknya. Wajib cek fingerprint/env.

## WAF Cloudflare (hanya jika ada bukti)

- Gejala notification gagal `403` + error `1010` (Browser Integrity Check) atau WAF blocking. **Jangan menuduh WAF tanpa bukti**: cek Cloudflare firewall events, log Nginx, log Odoo.
- Bila terbukti: buat Ruleset custom fase `http_request_firewall_custom` di zone domain tenant. Ekspresi **persempit**: `starts_with(http.request.uri.path, "/doku/")` (bukan `contains` yang menangkap path lain). Aksi `skip` untuk `bic`, `waf`, `securityLevel`; **pertahankan rate limit** atau tambahkan rate limit app-level—jangan matikan rateLimit global.
- Token zone harus zone domain tenant: untuk `<slug>.vastro.id` gunakan token zone `vastro.id` (env `CF_VSTRO_*`), bukan token zone hoper.id. Uji notification bertanda tangan via curl → harus 200; jangan matikan security global.

## Draft → production (setelah deal)

1. Pastikan deal + kredensial production DOKU klien (client id/secret, base URL production, channel/akun aktif, callback URL didaftarkan/aktif).
2. Edit `.env` klien: `SITE_STAGE=production`, `DOKU_ENV=production`, `DOKU_BASE_URL`, `DOKU_CLIENT_ID`, `DOKU_SECRET_KEY`; jangan menyalin key production ke master/klien lain.
3. Sinkronkan ke `hoper.doku.config` tenant: environment, client_id, secret, base_url, public_base/notification_url; simpan fingerprint; update `updated_at`.
4. Uji di production dengan transaksi kecil yang terkontrol; verifikasi order + invoice paid, notification/status sync, rekonsiliasi; siapkan rencana rollback ke sandbox/nonaktif.
5. Order sandbox lama tidak boleh dianggap paid di production; catat migrasi/penutupan.
6. Verifikasi setelah restart bahwa config production tetap ada di DB (bukan kembali ke sandbox/env).

## Verifikasi DOKU (mode toko)

- [ ] Kontrak API + signature + ACK + status response sudah diverifikasi dari dokumen resmi + fixture sandbox (bukan asumsi).
- [ ] Config DOKU ada di DB tenant; secret tidak di repo/handoff; fingerprint cocok; bertahan setelah restart.
- [ ] Add to cart → checkout → DOKU sandbox; test create/redirect; error create ditangani.
- [ ] Notification valid (atau status sync di return) → order `sale`/confirmed, order paid, invoice `payment_state` `paid`/`in_payment`; satu invoice, satu payment.
- [ ] Replay notification/status tidak menggandakan invoice/payment; concurrent notification+return aman (lock); out-of-order/failed/expired/amount salah tidak menandai paid.
- [ ] Cart header 0 setelah sukses; `/pesanan` menampilkan order guest dengan token aman; admin melihat order + invoice.
- [ ] Produk bernama `[Promo] – "Set"`, `A & B`, emoji/panjang berhasil checkout (payload tersanitasi, DB asli).
- [ ] Return page menangani pending (sync/debounce/auto-refresh berhenti), sukses, gagal; tidak loop.
- [ ] Total cart = order = invoice = amount DOKU (termasuk pajak & ongkir bila ada); currency/format benar.
- [ ] WAF hanya `/doku/` dengan bukti; rate limit tetap ada; zone token benar.
- [ ] **Draft→production checklist**: env, DB sync, fingerprint, callback aktif, test production kecil, rollback.

## Known gaps DOKU (catat di handoff bila belum ada)

Kredensial production/aktivasi, refund/void/rekonsiliasi, e-Faktur, email invoice/konfirmasi (SMTP), rate-limit/anti-fraud lanjutan, multi-currency, shared sandbox multi-domain (bila tidak didukung). Sandbox belum otomatis sama dengan production.
