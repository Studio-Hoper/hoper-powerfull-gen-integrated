# Env per klien — satu `.env` untuk semuanya

## Prinsip

- **Satu file per klien**: `~/Documents/imports/<slug>/.env` (local-only; jangan disimpan di server/imports atau rsync). Berisi identitas proyek, konfigurasi server/Odoo, DOKU, RajaOngkir, Cloudflare, SMTP — semua yang dibutuhkan alur ini.
- **Bisa diduplikasi dari template**: `env.example` di folder skill adalah template; jalankan `node scripts/new-env.mjs <slug> [dest-dir] [--domain domain]` untuk membuat `.env` baru berisi nilai bersama dari `~/.config/hoper/generate-new.env` (chmod 600), lalu isi `SITE_*`. **Jangan menyalin `.env` milik klien lain** (terutama yang `SITE_STAGE=production`) sebagai titik awal: file production membawa key production klien itu. Script menolak menimpa `.env` yang sudah ada, menolak tujuan di dalam folder skill/git repo, dan hanya membaca nilai bersama dari master (tidak fallback ke `process.env`).
- **Local-only, jangan ke server/rsync**: file berisi semua kunci (server/SSH, admin Odoo, Cloudflare, SMTP, DOKU, RajaOngkir) sesuai permintaan pemilik—blast radius besar. Simpan hanya di mesin lokal `~/Documents/imports/<slug>/.env` (dir 700/file 600), jangan unggah ke `/home/stampl/imports`, jangan masukkan ke rsync/sumber deploy; bila perlu bootstrap di server, kirim nilai via SSH stdin/Odoo shell dan simpan di DB, bukan file di server. Jika rsync folder import, pakai `--exclude='.env'`. Jangan pernah print/copy isi `.env` ke chat/log/screenshot/git/handoff.
- **Master tetap sumber nilai bersama**: `~/.config/hoper/generate-new.env` (chmod 600) menyimpan server/SSH/DB/container/Odoo admin/Cloudflare/SMTP serta **key sandbox DOKU + RajaOngkir yang sama untuk semua draft**. Jangan menaruh key production klien di master.
- **Draft pertama**: semua klien memakai key sandbox DOKU (`DOKU_ENV=sandbox`, `DOKU_BASE_URL` sandbox, `DOKU_CLIENT_ID`, `DOKU_SECRET_KEY`) dan key draft RajaOngkir (`RAJAONGKIR_API_KEY`, origin/label boleh disesuaikan gudang klien) yang disalin dari master. Tidak ada key sandbox per klien.
- **Setelah deal → production**: edit `.env` klien itu saja: `SITE_STAGE=production`, `DOKU_ENV=production`, `DOKU_BASE_URL` production, `DOKU_CLIENT_ID`/`DOKU_SECRET_KEY` milik klien, `RAJAONGKIR_API_KEY` milik klien (bila klien punya/rencana produksi), origin/label sesuai gudang klien. Jangan menyalin/database bersama. Untuk `profil-katalog`/`profil` tanpa commerce, DOKU/ongkir tidak diaktifkan walau variabel ada di `.env`.
- **Runtime tetap di Odoo DB**: `.env` adalah bootstrap/konfigurasi proyek. Setelah nilai dimasukkan ke record Odoo DB tenant (`hoper.doku.config`, `hoper.kirim.config`), **DB adalah sumber runtime**. Mengedit `.env` tidak otomatis mengubah situs live; sinkronkan ke DB lalu uji. Sebaliknya, data DB tetap ada saat restart walau `.env` tidak dibaca runtime.
- **Jaga sinkron**: `SITE_DOMAIN` dipakai untuk `public_base` DOKU; pastikan sama dengan domain Odoo/nginx. Key sandbox master bisa berotasi: `new-env.mjs` tidak menimpa `.env` lama; perbarui manual bila key sandbox berubah.

## Pembuatan .env

```sh
node ~/.omp/agent/managed-skills/hoper-powerfull-gen-integrated/scripts/new-env.mjs <slug> [dest-dir] [--domain <domain>]
# hasil: ~/Documents/imports/<slug>/.env (chmod 600), default domain <slug>.vastro.id
node ~/.omp/agent/managed-skills/hoper-powerfull-gen-integrated/scripts/check-env.mjs <slug>
# preflight: stage/mode vs key; tidak mencetak nilai secret
```

Script membaca master env, mengganti token `@KEY@` di `env.example` dengan nilai bersama, mengisi `SITE_SLUG` dan `SITE_DOMAIN` (`<slug>.vastro.id`), tidak mencetak secret, dan hanya melaporkan nama variable yang kosong. Selanjutnya isi bagian **1** (`SITE_*`) untuk klien:

| Variable | Isi |
| --- | --- |
| `SITE_SLUG` | slug DB/addon (label pertama domain) |
| `SITE_BRAND` | nama merek/perusahaan |
| `SITE_DOMAIN` | domain final klien |
| `SITE_MODE` | `profil-katalog` / `toko` / `profil` |
| `SITE_STAGE` | `draft` → `production` setelah deal |
| `SITE_COUNTRY`, `SITE_LANGUAGE`, `SITE_CURRENCY` | ISO/mis. `ID`, `id`, `IDR` |
| `SITE_PKP`, `SITE_TAX_MODE`, `SITE_NPWP` | setting pajak klien |
| `SITE_INITIAL_STOCK` | `from_reference` atau angka; bila tak tercatat default demo 10 ditandai |
| `SITE_TEMPLATE_REF`, `SITE_MODULES`, `SITE_NOTES` | rujukan template / modul tambahan / catatan |

Saat menjalankan perintah proyek, source **per-client `.env`** (jangan mencampur dengan master):

```sh
set -a; . ~/Documents/imports/<slug>/.env; set +a
```

`HOPER_GEN_EXISTING_TENANTS` tetap dipakai untuk guard; `DOKU_*`/`RAJAONGKIR_*` dipakai sebagai bootstrap config Odoo; `CF_VSTRO_*` untuk domain `<slug>.vastro.id` atau token zone domain klien. Ganti token Cloudflare bila domain klien bukan zone yang tokennya ada.

## Draft → production (setelah deal)

Checklist bergerbang (hanya relevan untuk `mode: toko`/commerce):
1. Pastikan deal/izin klien & data production tersedia (DOKU production client aktif, key RajaOngkir production bila ada).
2. Edit `.env` klien: `SITE_STAGE=production`, `DOKU_ENV=production`, `DOKU_BASE_URL`, `DOKU_CLIENT_ID`, `DOKU_SECRET_KEY`, `RAJAONGKIR_API_KEY` (+ origin/label gudang klien bila berbeda).
3. Validasi: jalankan `node scripts/check-env.mjs <slug>`. `SITE_STAGE=production` hanya boleh dengan `DOKU_ENV=production` dan client id/secret bukan nilai sandbox master (script gagal bila sama/kosong); draft harus sandbox. Jangan mencampur sandbox untuk transaksi nyata.
4. Sinkronkan ke record Odoo DB tenant (`hoper.doku.config`, `hoper.kirim.config`) lewat UI/script admin; update `public_base`/`notification_url`, fingerprint, `updated_at`; jangan hardcode di kode. Uji environment DB = `production` (mode toko).
5. Uji satu transaksi nyata terkontrol (nominal kecil) + verifikasi invoice paid; pantau; simpan bukti tanpa secret.
6. Jangan menyalin key production ke master atau `.env` klien lain. Key sandbox master tetap dipakai draft berikutnya.
7. Jika key sandbox dirotasi: perbarui master; untuk draft lama, perbarui `.env` draft terkait secara manual atau buat ulang dengan aman. Jangan menimpa file production; rotasi production ditangani langsung dengan klien.
8. File draft yang `SITE_STAGE=draft` boleh disalin manual sebagai draft baru **hanya bila** tetap memakai key sandbox bersama dan `SITE_STAGE=draft` (lebih disarankan regenerasi dari template agar tidak membawa sisa data produksi); file production tidak boleh disalin ke klien lain. Jalankan `check-env.mjs` setelahnya.

## Larangan

- Jangan commit/push `.env`, master env, atau secret ke repo/docs/handoff/changelog.
- Jangan share `.env` antar klien atau memakai production key untuk draft/klien lain.
- Jangan mengandalkan `.env` sebagai sumber runtime setelah deploy; konfigurasi live harus ada di Odoo DB + addon persisten (uji restart).
- Jangan mencetak isi `.env`/master ke terminal output yang tersimpan di log; bila perlu cek nama variable saja (`cut -d= -f1`).
