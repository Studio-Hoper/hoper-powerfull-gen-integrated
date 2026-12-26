# Changelog — hoper-powerfull-gen-integrated

Terbaru di atas. Setiap feedback pemilik yang mengubah aturan skill dicatat di sini: tanggal, inti feedback, perubahan, dan berkas. Jangan menaruh secret di changelog.

## 2026-12-26 — v1.4

**Feedback pemilik:** hapus `hoper-powerfull-generate-new` dan `hoper-powerfull-style` beserta repo GitHub-nya; pakai `hoper-powerfull-gen-integrated` saja; push skill baru ke Studio-Hoper.

**Perubahan:**
- Managed skill `hoper-powerfull-style` dan `hoper-powerfull-generate-new` dihapus dari `~/.omp/agent/managed-skills/`; repo GitHub `Studio-Hoper/hoper-powerfull-style` dan `Studio-Hoper/hoper-powerfull-generate-new` dihapus.
- Referensi di managed skill `hoper-powerfull-redesign` diarahkan ke `hoper-template` (taste) dan `hoper-powerfull-gen-integrated` (DB/produk baru).
- Skill baru dipublikasikan ke https://github.com/Studio-Hoper/hoper-powerfull-gen-integrated (branch `main`), berisi `SKILL.md`, `README.md`, `CHANGELOG.md`, `env.example`, `references/*`, `scripts/new-env.mjs`, `scripts/check-env.mjs`.
- Verifikasi: file master `~/.config/hoper/generate-new.env` mode 600 dan di luar repo; pemindaian nilai secret di folder skill/repo = 0 hit; test `new-env.mjs`/`check-env.mjs` OK; skill list hanya `hoper-powerfull-gen-integrated`.

## 2026-12-26 — v1.3

**Feedback/permintaan pemilik:** minta skill dikritisi oleh agent (spawn reviewer) dan perbaiki yang kurang; key/env dijadikan satu `.env` per klien (draft memakai key sandbox DOKU + RajaOngkir bersama, production setelah deal); UI/taste tetap `hoper-template`; tanpa `ubk_probe`/`bjac_store`; persistensi restart; DOKU & RajaOngkir punya berkas referensi sendiri; changelog.

**Temuan agent `SkillCritic` (reviewer, read-only) dan tindakan:**
- **B1** duplikasi `.env` klien lama bisa membawa key production → dihapus dari SKILL/env.example/env.md; selalu dari `env.example` + master lewat `new-env.mjs`; script menolak menimpa; `.env` production tidak boleh disalin.
- **B2** `.env` berisi semua kunci (permintaan pemilik) berisiko tinggi → ditegaskan **local-only** (tidak di server `/home/stampl/imports`, tidak di rsync; `--exclude='.env'`), master harus 600, script menolak tujuan di git/skill dir, tidak fallback `process.env`; bootstrap server via SSH stdin/Odoo DB.
- **B3/H1/H2/H3/H4** DOKU kurang kontrak & keamanan → `references/doku.md` ditulis ulang: bagian kontrak API wajib diverifikasi (checkout/signature/notification/status + fixture), model payment/idempotensi/row-lock/state machine, invoice/payment idempoten, sanitizer algoritmik + batas field/unit test, rate limit/CSRF/size/timestamp/constant-time/audit/guest token, WAF `starts_with /doku/` (bukan contains) + rateLimit/zone token, checklist draft→production & production test.
- **B4/H16** runbook restart belum menjamin layanan → `references/odoo-architecture.md`: layanan tenant harus disupervisi (systemd/compose restart policy) + port stabil, bukan `docker exec -d` + log `/tmp`; data/filestore/session dir persisten; `--max-cron-threads=0`; `proxy_mode`, `web.base.url` freeze, `website.domain`; uji restart + session `/pesanan` + aset; restore test backup; manifest/`-i`/`-u`/asset regenerate; DB fresh (tanpa clone legacy).
- **H5/H6/H7** RajaOngkir kurang kontrak/weight/cache → `references/rajaongkir.md`: kontrak API wajib diverifikasi + fixture, formula berat (`ceil(Σ kg×qty×1000)`), origin per klien, quote/cache/TTL/revalidasi server-side, larangan key di browser, timeout/retry/debounce/rate limit, test gagal API & double-submit.
- **H8/H9** aturan beda sumbu/font dan gate acuan bertabrakan dengan hoper-template → SKILL memakai aturan rotasi badan halaman hoper-template; huruf/suhu kertas tidak dipaksa beda; acuan/PDF pemilik menggantikan papan; jangan buka kode template lain sebagai titik awal; hentikan bila browser/gambar tak tersedia.
- **H10/K** mekanik hoper-template tidak dipetakan ke QWeb → ditambah `references/odoo-theme-qweb.md` (route per mode, `<Select>/<Check>`, Heroicons, preloader, Lenis official bundle override, marker audit di brief/qa, `measure-page.js` via URL, rotasi, form penawaran).
- **H11** script env punya celah injeksi/fallback → `scripts/new-env.mjs` ditulis ulang: tidak fallback `process.env`, quoting shell aman, hanya master, cek mode master 600, tolak git/skill dir, `--domain`/`--help`, cek required keys; ditambah `scripts/check-env.mjs` (stage/mode vs key tanpa print secret).
- **H12/H14/H17** QA belum per mode, field Odoo 19 perlu verifikasi, peta pajak kurang → ditambah `references/qa.md` (matriks per mode + route 404 + negative tests + handoff); odoo-architecture menambah catatan VERIFY field Odoo 19 & tabel peta tax/NPWP/bahasa/currency.
- **H15** changelog/env belum tercatat → entri v1.2/v1.3 ini; versi tidak ditambahkan di frontmatter (format managed skill hanya name/description).
- **Sisa/belum ditutup** (dicatat jujur): H13 skill lama `hoper-powerfull-style` dan `hoper-powerfull-generate-new` masih ada dan bisa terpilih lewat `/generate-new` (perlu keputusan pemilik untuk hapus/deprecate); M3 dukungan satu akun sandbox DOKU untuk banyak domain wajib diverifikasi ke DOKU; kontrak API DOKU/RajaOngkir masih `VERIFY` sampai fixture resmi diambil; hoper-template source import/measure script tidak bisa langsung mengaudit QWeb; test suite/implementasi nyata belum dijalankan untuk skill ini.

**Berkas:** `SKILL.md`, `CHANGELOG.md`, `env.example`, `scripts/new-env.mjs`, `scripts/check-env.mjs`, `references/env.md`, `references/odoo-architecture.md`, `references/odoo-theme-qweb.md`, `references/doku.md`, `references/rajaongkir.md`, `references/qa.md`.

## 2026-12-26 — v1.2

**Feedback pemilik:** semua key/konfigurasi dibuat satu file `.env` yang bisa diduplikasi dan diganti isinya per klien; key sandbox DOKU dan RajaOngkir tetap sama untuk semua draft; setelah deal baru diganti key production klien. Minta agent mengkritisi skill.

**Perubahan:**
- Ditambahkan `env.example`, `scripts/new-env.mjs`, dan `references/env.md`: satu `.env` per klien di `~/Documents/imports/<slug>/.env` (chmod 600, tidak di-commit). Script menyalin nilai bersama dari master `~/.config/hoper/generate-new.env` termasuk key sandbox DOKU + RajaOngkir tanpa mencetak secret; klien baru cukup diduplikasi lalu `SITE_*` diisi.
- Draft memakai key sandbox DOKU + RajaOngkir bersama (dari master disalin ke `.env` draft); setelah deal hanya `.env` klien itu yang diganti ke production (`SITE_STAGE=production`, `DOKU_ENV=production`, kredensial & origin klien) lalu disinkronkan ke record Odoo DB tenant. Runtime membaca DB; mengedit `.env` tidak langsung mengubah situs live. Key production tidak boleh masuk master atau `.env` klien lain.
- `SKILL.md` diperbarui: Bacaan (env.md, env.example, script), artefak `.env`, Fase 0 (buat/duplikat `.env`, source per-client `.env`), Fase 5 (draft vs production + sync DB), verifikasi env/secret, prinsip. Alias `style_ref` dihapus dari kontrak command.
- `references/odoo-architecture.md`, `references/doku.md`, `references/rajaongkir.md` diperbarui untuk env per klien, draft vs production, dan runtime DB.
- Kritik agent `SkillCritic` diminta untuk menilai skill; temuan yang diterapkan dicatat pada entri v1.3 (atau rilis berikutnya).

## 2026-12-26 — v1.1

**Feedback pemilik:** "hoper powerfull stylenya ilangin aja, jadi semuanya ngikut ke hoper-template untuk tampilan. trus ubk probe/bjac store ngga usah tidak perlu. buat yang pasti tidak hilang saat restart untuk kedepannya. kemudian definisikan untuk doku gimana jadi 1 file/insight sendiri, raja ongkir gimana, dan buat changelog juga jadi setiap feedback itu dicatat intinya."

**Perubahan:**
- Dihapus seluruh rujukan dan ketergantungan pada `hoper-powerfull-style`/style v2; tampilan, komposisi, tipografi, warna, foto, gerak, copy, dan gate desain sepenuhnya mengikuti `hoper-template`. Tabel otoritas disederhanakan; `style_ref` diganti `template_ref`.
- Ketergantungan/pemulihan `ubk_probe` dan `bjac_store` dihapus; arsitektur tenant baru wajib self-contained di folder addons persisten, config di Odoo DB/filestore, dan wajib uji restart. Referensi: `references/odoo-architecture.md`.
- DOKU dipisah menjadi satu referensi mandiri: `references/doku.md` (config, checkout, signature, notification, status sync, invoice paid, sanitasi payload, WAF, verifikasi, known gaps, persistensi restart).
- RajaOngkir/Komerce dipisah menjadi referensi mandiri: `references/rajaongkir.md` (config, endpoint, header `key`/UA, whitelist, alur cart→ongkir→DOKU, berat/fallback, verifikasi, known gaps).
- `SKILL.md` dirapikan mengikuti pola `hoper-template`: bagian "Bacaan" berupa tabel berkas, alur per fase, aturan inti; detail operasional ada di `references/`.
- Ditambahkan `CHANGELOG.md` ini; feedback berikutnya wajib dicatat di sini (terbaru di atas) dan diikuti perubahan SKILL.md/referensi terkait.
- Catatan: skill lama `hoper-powerfull-generate-new` tidak diubah.

## 2026-12-25 — v1.0

- Dibuat skill gabungan `hoper-template` + `hoper-powerfull-generate-new`: mode `profil-katalog` (company profile + katalog Odoo 19 tanpa cart palsu), `toko`, `profil`; gate desain hoper-template (papan acuan, arah, page map, wireframe); arsitektur Odoo 19, produk/stok/pajak, DOKU, ongkir, deploy, verifikasi.
