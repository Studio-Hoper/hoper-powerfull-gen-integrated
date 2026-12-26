# Theme QWeb — pemetaan aturan hoper-template ke Odoo 19

Dipakai saat `mode` apa pun. Semua tampilan/gate tetap mengikuti `skill://hoper-template`; file ini hanya menerjemahkan mekanik yang di hoper-template ditulis untuk React/Library ke theme QWeb Odoo.

## Route per mode (kanonik, hindari duplikat)

| Mode | Route wajib | Route terlarang / 404 |
| --- | --- | --- |
| `profil-katalog` | `/`, `/tentang`, `/layanan`, `/proses`, `/katalog`, `/produk/<slug>`, `/kontak`, `/legal/privacy`, `/legal/terms` | `/keranjang`, `/checkout`, `/pesanan`, `/doku/return`, route add-to-cart |
| `toko` | semua `profil-katalog` + `/keranjang`, `/checkout`, `/pesanan`, `/doku/return` (cart/checkout memakai `website_sale`) | — |
| `profil` | `/`, `/tentang`, `/layanan` (+ detail layanan bila ada), `/proses`, `/kontak`, `/legal/*` | `/katalog`, `/produk/*`, `/keranjang`, `/checkout`, `/pesanan`, `/doku/return` |

- Bila `website_sale` memakai `/shop`, `/shop/cart`, `/shop/checkout`: pilih **satu** URL kanonik (mis. `/katalog` → `/shop` atau alias `/keranjang` → `/shop/cart`); redirect 301 dari alias lain, jangan dua URL terindeks duplikat. Catat keputusan di `page-map.md`.
- `/produk/<slug>` hanya untuk record published; unpublished → 404. Route gambar hanya untuk record published.
- Halaman transaksi (`/keranjang`, `/checkout`, `/pesanan`, `/doku/return`) `noindex`.
- `profil` tidak punya route katalog/cart (mengembalikan 404), meski addon tetap terpasang.

## Pemetaan mekanik hoper-template → QWeb

| Aturan hoper-template | Implementasi QWeb/Odoo |
| --- | --- |
| CSS/selector di-scope | Scope ke wrapper theme `[data-site="<slug>"]` (atau wrapper setara yang membungkus semua halaman publik); jangan menimpa admin/Odoo core. |
| Token & sistem gaya dulu | Satu blok custom property di `theme.css`; komponen memakai token; tidak angka/warna liar. |
| `<Picture>`/gambar | `<img>` responsif dengan `width/height`, `loading="lazy"` kecuali hero, `alt` bahasa klien, `object-position`; tidak ada `<picture>` khusus Next. |
| Ikon Heroicons | Inline SVG resmi Heroicons (path dari paket resmi) dengan `aria-hidden`; logo merek/WhatsApp memakai aset resmi (`whatsapp.svg`) dan penanda; jangan gambar ikon sendiri/emoji/panah karakter. |
| `<Select>` kustom | Komponen JS/CSS sendiri (trigger + listbox, keyboard support, `ChevronDownIcon`/`CheckIcon`) — bukan `<select>` tampilan OS; field aktif tanpa outline glow. |
| `<Check>` kustom | Checkbox/radio dengan input asli tersembunyi + kotak/tanda dari Heroicons; fokus terlihat; tema satu bentuk kontrol. |
| Preloader | Implementasi JS/CSS vanilla dari varian katalog hoper-template (nama merek, ≤2,5 dtk, tanpa logo/foto, skip `prefers-reduced-motion`, sekali per load; jangan loop). Pilihan varian dicatat di `brief.md` (`hoper-preloader: <varian>`), tidak mengulang 3 terakhir. |
| Lenis/gulir halus | **Override Odoo**: pustaka resmi Lenis di-bundle di aset theme (lerp 0.08, allowNestedScroll), bukan menulis ulang dari nol; matikan saat reduced motion; jangan scroll-jack. Library hoper-template `smooth-scroll.ts` tidak bisa diimpor langsung ke QWeb. |
| Momen khas | Satu interaksi atas konten nyata (mis. pembanding sebelum/sesudah, pemilih produk/varian) di build vanilla theme. |
| FAQ/testimoni/penutup/kontrol | Pilih Q/T/P/shape dari katalog hoper-template sesuai isi; catat kode di `brief.md` (`hoper-faq`, `hoper-testi`, `hoper-penutup`, `hoper-shape`) dan hindari bentuk berulang. |
| Audit template (`audit-template.mjs`) | Tidak bisa langsung mengaudit QWeb. Bila output juga didaftarkan sebagai template library, jalankan skripnya; untuk situs Odoo lakukan pemeriksaan setara: family/berat/ukuran/warna/radius/garis/bayangan/ikon/kontrol/dilarang di `critique.md` + cek statis HTML/CSS. Catat di `design/qa.md`. |
| `measure-page.js` | Jalankan lewat browser pada URL live/staging (viewport 1440×900), simpan metrik di `design/qa.md`; bandingkan dengan `taste-profile.md`/`critique.md`. Jangan hanya ukur template library. |
| Review/rotasi template | Baca `riwayat.md`/`acuan-art-director.md` sesuai aturan hoper-template; **jangan membuka kode template lain sebagai titik awal**; template rujukan hanya dipakai untuk sistem/komposisi yang diizinkan. Bandingkan dengan situs/tenant terakhir; rotasi badan halaman (hero, momen khas, alat luar kolom, pembuka, FAQ/testi/penutup/preloader/kontrol/foto); huruf dan suhu kertas tidak wajib berbeda (koreksi 9 Des 2026). |
| Gate acuan | Gate 1 & 2 hoper-template berlaku. Pemilik boleh memberi 1–3 acuan/PDF analisis sendiri; menurut koreksi hoper-template, acuan/PDF pemilik menggantikan papan bila memang itu instruksinya; jangan mengarang kandidat bila browser/pencarian tidak tersedia—hentikan dan lapor. Delegasi eksplisit dicatat. |
| WhatsApp float | Wajib sesuai `references/whatsapp-float.md`; ikon resmi; posisi pojok kanan bawah; tidak menutupi footer; kecuali pemilik minta tidak (dicatat). |
| Formulir/quote | Untuk `profil-katalog`/`profil`, permintaan penawaran pakai WhatsApp atau form singkat server-side: label, validasi, CSRF, honeypot/rate limit, tujuan email/WA tersimpan; jangan membuat checkout palsu. Tampilkan pesan sukses/gagal yang jelas. |
| Data pelanggan/kontak | Alamat/telepon/jam dari `sources.jsonl`; jangan mengarang jam buka/legal. |

## Commerce QWeb (khusus `toko`)

- Gunakan mekanik `website_sale` untuk cart/checkout/order/return; theme hanya override QWeb/CSS/JS agar memakai sistem hoper-template, jangan menulis ulang cart dan jangan menyalin theme tenant lain.
- Detail produk: varian, stok, harga, pajak, add-to-cart menghormati stok; harga/currency mengikuti Odoo.
- Cart/checkout: baris Ongkos Kirim (bila ada) tunggal dan dihitung ulang; total server-side; DOKU sesuai `references/doku.md`; order sukses melepas cart.
- Bila `website_sale` punya route/komponen default yang tidak dipakai (mis. wishlist/comparison), jangan aktifkan tanpa diminta.

## Aksesibilitas & responsif

- Uji 360/390, 768, 1440, 1920, 740×340; tanpa overflow horizontal; hero & footer muat satu layar; menu HP aksesibel (fokus, Escape), target sentuh ≥44px, kontras AA, `prefers-reduced-motion`.
- FAQ `<details>` + ikon plus/minus Heroicons; track ulasan manual (bukan autoplay); semua kontrol keyboard-friendly.
