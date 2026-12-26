# hoper-powerfull-gen-integrated

Skill omp untuk **membuat company profile + katalog produk/layanan yang benar-benar terhubung ke Odoo 19** — tenant baru, data nyata, stok, harga, bahasa/currency/PKP, dan checkout (DOKU) bila diminta.

- **Tampilan, taste, komposisi, motion, copy, dan gate desain:** sepenuhnya mengikuti [`hoper-template`](https://github.com/Studio-Hoper/hoper-template). Tidak ada skill style terpisah.
- **Arsitektur & operasional:** Odoo 19, addon persisten restart-safe, katalog, stok, pajak, DOKU, RajaOngkir, deploy, verifikasi.

## Isi

| Berkas | Isi |
| --- | --- |
| `SKILL.md` | Ringkasan, kontrak command `/generate-new-integrated`, mode, alur fase, prinsip |
| `references/odoo-architecture.md` | Tenant/DB, modul, addon persistent, katalog, stok, pajak, restart/backup/deploy |
| `references/odoo-theme-qweb.md` | Pemetaan aturan hoper-template ke theme QWeb/Odoo dan route per mode |
| `references/env.md` | Satu `.env` per klien; nilai bersama/draft vs production; keamanan |
| `references/doku.md` | Integrasi DOKU (`mode: toko`): kontrak API, state/idempotensi, sanitasi, WAF, verifikasi |
| `references/rajaongkir.md` | Ongkir RajaOngkir/Komerce: kontrak API, berat, cache/quote, error, verifikasi |
| `references/qa.md` | Matriks penerimaan per mode, negative tests, handoff, checklist production |
| `env.example` | Template `.env` per klien (tanpa secret) |
| `scripts/new-env.mjs` | Buat `.env` klien dari template + master bersama (chmod 600), tanpa print secret |
| `scripts/check-env.mjs` | Preflight stage/mode vs key (tanpa print secret) |
| `CHANGELOG.md` | Riwayat feedback pemilik dan perubahan aturan skill |

## Alur singkat

1. Baca `SKILL.md` dan `skill://hoper-template` (wajib untuk tampilan/gate).
2. Undang skill ke `~/.omp/agent/managed-skills/hoper-powerfull-gen-integrated` (folder ini) atau salin ke sana.
3. Buat `.env` klien (master `~/.config/hoper/generate-new.env`, chmod 600):

```sh
node scripts/new-env.mjs <slug> --domain <domain>
node scripts/check-env.mjs <slug>
```

4. Isi `SITE_*` di `~/Documents/imports/<slug>/.env`; `.env` local-only, jangan commit/rsync.
5. Jalankan `/skill:hoper-powerfull-gen-integrated` dengan command `/generate-new-integrated` (lihat `SKILL.md`).
6. Draft memakai key sandbox DOKU + RajaOngkir bersama dari master; setelah deal ganti `.env` klien ke production, sync ke Odoo DB tenant, uji.

## Keamanan

- Jangan pernah commit `.env`, master env, atau secret.
- Kontrak API DOKU/RajaOngkir ditandai `VERIFY` sampai diverifikasi dengan dokumentasi resmi dan fixture sandbox.
- Skill ini tidak memakai/mewarisi addon legacy `ubk_probe`/`bjac_store`.
