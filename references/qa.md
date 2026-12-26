# QA, acceptance per mode, dan handoff

## Matriks penerimaan per mode

Tanda `N/A` berarti tidak diuji/dilarang untuk mode itu; jangan menuntut fitur mode lain.

| Area | `profil-katalog` | `toko` | `profil` |
| --- | --- | --- | --- |
| Home company profile, layanan/proses/bukti/kontak/legal | Wajib | Wajib | Wajib |
| Katalog `/katalog` (data Odoo, filter, search, empty state) | Wajib | Wajib | N/A (route 404) |
| Detail `/produk/<slug>` (harga, varian, stok, CTA WA/penawaran) | Wajib, tanpa add-to-cart | Wajib + add-to-cart | N/A |
| Route cart/checkout/pesanan/DOKU | Wajib 404/tidak aktif | Wajib | Wajib 404 |
| Form permintaan penawaran/WA | Wajib berfungsi (jika ada) | N/A (pakai checkout) atau tambahan | Wajib (kontak/WA/booking) |
| Produk fisik stok-tracked di Odoo | Wajib | Wajib | N/A (layanan service) |
| Harga/currency/pajak sesuai `pkp` & `tax_mode` | Wajib (label PPN di katalog) | Wajib (cart/invoice/DOKU) | Wajib bila layanan berharga |
| DOKU sandbox → invoice paid | N/A | Wajib (`references/doku.md`) | N/A |
| Ongkir RajaOngkir | N/A | Wajib bila pengiriman dipakai (`references/rajaongkir.md`) | N/A |
| `/pesanan` guest + token aman | N/A | Wajib | N/A |
| Restart test layanan tenant | Wajib | Wajib | Wajib |
| `.env` draft/production + secret hygiene | Wajib | Wajib | Wajib |
| SEO dasar + noindex halaman transaksi | Wajib | Wajib | Wajib |

## Pemeriksaan teknis wajib

- HTTP 200 untuk semua route wajib; `404` untuk route terlarang (mis. `/katalog` di `profil`, `/keranjang` di `profil-katalog`); unpublished product → 404; image route unpublished → 404.
- Katalog = Odoo: jumlah published = DB; harga/varian/stok/bahasa/currency sesuai `sources.jsonl`; filter/search/empty state; gambar tampil; tidak ada hardcode/placeholder.
- Produk fisik `is_storable` + quant/penjelasan; layanan service tanpa stok; add-to-cart menghormati stok (toko); delivery mengurangi stok; tidak oversell.
- Pajak: test query/total dengan satu produk untuk `pkp:true` inclusive/exclusive dan `pkp:false`; cart/order/invoice/DOKU sama.
- **Negative/security**: route admin tidak berubah; secret/env tidak bocor di HTML/JS/log; image route hanya published; quote/penawaran form/CSRF/rate limit; test double submit/multi-tab toko; guest `/pesanan` tidak membocorkan order sesi lain.
- **Restart**: setelah restart layanan tenant (supervised), ulangi halaman, katalog, gambar, config DB DOKU/ongkir, `/pesanan`/session, asset 200, admin; catat bukti.
- **Restore**: backup DB+filestore diuji minimal verifikasi/drill.
- Mode `toko`: checklist `references/doku.md` + `references/rajaongkir.md` bila ongkir dipakai; test pending/failed/expired/cancel/amount salah/replay/concurrent, cart 0, order/invoice paid, `/pesanan` guest, total konsisten.
- `.env`: chmod 600, tidak di repo/handoff/log; tidak ada production key di master/draft; production key sinkron ke DB tenant; `SITE_STAGE`/`DOKU_ENV` cocok; draft tidak memakai key production.
- Screenshot: 360/390, 768, 1440, 1920, 740×340 + full-page setelah scroll/lazy; hero & footer muat satu layar; tanpa overflow/console error; `design/qa.md` berisi metrik hoper-template + hasil kritik rubrik 1–12 (semua ≥4).

## Acceptance desain (hoper-template)

- Rubrik `critique.md` 1–12 ≥4; iterasi maks. 3 putaran; semua screenshot dilihat.
- Bandingkan dengan template rujukan & situs/tenant terakhir pada **badan halaman** (hero, momen khas, alat di luar kolom, pembuka, urutan seksi, FAQ/testimoni/penutup/preloader/kontrol/foto); jangan memaksa huruf/suhu kertas berbeda (koreksi hoper-template 9 Des 2026). Jika wajah hero + satu seksi tengah terasa lebih jelek/buatan sendiri dari rujukan, iterasi sebelum deploy.
- Copy pelanggan: tidak ada istilah internal (Odoo, database, admin, panel, API, sinkron, data source); copy faktual, tidak ada klaim/testimoni/angka karangan.
- Foto: hanya milik klien/berlisensi; `CREDITS.json`; tidak ada poster crop/screenshot UI/AI/placeholder; rasio konsisten; alt.
- Bentuk FAQ/testimoni/penutup/preloader/kontrol tidak mengulang bentuk terlarang di katalog hoper-template; catat pilihan di `brief.md`/`design/qa.md`.
- Aksesibilitas: kontras AA, fokus keyboard, target sentuh ≥44px, reduced-motion; menu HP berfungsi; WhatsApp float tidak menutupi konten.

## Handoff (template ringkas, tanpa secret)

Tulis di `~/Documents/imports/<slug>/handoff.md` (dan ringkas di chat):

- **Proyek**: brand, domain/URL live, mode, negara/bahasa/currency, PKP/tax_mode, status draf/produksi, `.env` path (tanpa isi secret), `SITE_STAGE`.
- **Odoo**: DB `<slug>`, versi Odoo, addon & versi, modul terpasang, path addons/backup, admin URL (kredensial tidak ditulis di handoff—serahkan lewat kanal aman).
- **Data**: jumlah produk/layanan, stok awal & flag demo, sumber `sources.jsonl`/`CREDITS.json`, foto.
- **Desain**: ringkasan konsep/arah, kode bentuk FAQ/testimoni/penutup/preloader/kontrol, template rujukan, perbandingan dengan tenant terakhir, hasil `critique.md`, metrik `measure-page.js` (di `design/qa.md`), screenshot path.
- **Teknis/verifikasi**: route HTTP 200/404, hasil restart test, hasil restore test, hasil test DOKU/ongkir (mode toko), negative tests, `.env` hygiene.
- **Restart/operasi**: layanan tenant (nama/port/unit), port/upstream nginx, data/filestore/session path, log path, perintah backup/restore, perintah `-u <addon>`.
- **Known gaps per mode**: DOKU production/refund/void/email, SMTP, tracking/fulfillment/ongkir lanjutan, e-Faktur, portal login, sync stok marketplace, analytics/consent, sitemap, backup/monitoring, multi-currency, pelatihan admin, shared sandbox multi-domain (bila belum terselesaikan).

## Checklist draft → production (setelah deal)

- [ ] `.env` klien: `SITE_STAGE=production`, `DOKU_ENV=production`, base URL + client id/secret DOKU klien, key/origin RajaOngkir klien; master tetap sandbox; tidak disalin ke klien lain.
- [ ] Sync ke record DB tenant; fingerprint/environment cocok; restart tetap.
- [ ] Test transaksi production kecil terkontrol; invoice paid; monitoring; rencana rollback.
- [ ] Handoff diperbarui; known gap yang ditutup dicatat.
