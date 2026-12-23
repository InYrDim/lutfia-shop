# Lutfia Shop di Apps Script: rencana kerja

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Langkah memakai kotak centang.

**Goal:** Toko publik dan halaman admin yang berjalan di Apps Script dengan Sheets dan Drive.

**Architecture:** Kode server di `gas/` menempel pada spreadsheet. Halaman ditulis di `src/` dan digabung `build.mjs` menjadi `gas/index.html` dan `gas/admin.html`. `dev.mjs` menjalankan kode server yang sama secara lokal dengan layanan Google tiruan.

**Tech Stack:** Apps Script V8, HTML/CSS/JS tanpa framework, Node 20+ (`node --test`), clasp 3.

**Spec:** `docs/superpowers/specs/2026-12-23-toko-apps-script-design.md`

## Global Constraints

- Fungsi server tanpa akhiran `_` bisa dipanggil siapa pun. Hanya: `doGet`, `onOpen`, `aturSandiAdmin`, `ambilToko`, `buatPesanan`, `adminMasuk`, `adminPanggil`.
- Teks dari pengguna ditulis ke sheet dengan awalan `'`, dan ditampilkan di halaman lewat pelarian HTML.
- Zona waktu `Asia/Jayapura`. Hasil server tidak boleh memuat `Date`.
- Prototipe di folder utama tidak berubah.

## Review Focus

- Produk dihapus saat masih ada di keranjang pembeli: pembeli diberi tahu, bukan pesanan gagal tanpa alasan.
- Tombol pesan ditekan dua kali atau jaringan putus: hanya satu pesanan.
- Nama pembeli diawali `=` atau berisi `<script>`: tersimpan sebagai teks biasa.
- Nomor `0812`, `+62 812`, dan `812` (nol hilang di sheet): menjadi nomor WhatsApp yang sama.
- Baris diketik langsung di spreadsheet tanpa id, atau harga kosong: tidak merusak toko.

### Task 1: Server
**Files:** `gas/appsscript.json`, `gas/Tabel.js`, `gas/Toko.js`, `gas/Masuk.js`, `gas/Admin.js`, `gas/Foto.js`, `gas/Kode.js`; tes `tests/gas-palsu.mjs`, `tests/server.test.mjs`
**Produces:**
- `ambilToko() -> { toko, kategori, produk[], paket[] }`
- `buatPesanan({ kunci, nama, wa, alamat, isi: [{id, n}], total }) -> { ok: true, id, total, tautan } | { ok: false, pesan, data }`
- `adminMasuk(sandi) -> { token }`
- `adminPanggil(token, aksi, data)`; aksi: `awal`, `dashboard {hari}`, `pesanan {status, lewati}`, `ubahStatus {id, status}`, `simpanProduk`, `hapusProduk {id}`, `simpanPengaturan`, `keluar`
- [ ] Tes gagal, implementasi, tes lulus (`node --test tests/`)

### Task 2: Build dan server lokal
**Files:** `build.mjs`, `dev.mjs`, `package.json`, `.claude/launch.json`
- [ ] `npm run build` menghasilkan dua halaman tanpa rujukan ke `assets/`
- [ ] `npm run dev` membuka toko dan admin dengan server asli dan layanan tiruan

### Task 3: Halaman toko
**Files:** `src/toko/index.html`, `src/toko/app.js`, `src/toko/toko.css`
- [ ] Katalog dari server, pesanan tersimpan, tombol WhatsApp; periksa 320, 375, dan 1280 px

### Task 4: Halaman admin
**Files:** `src/admin/index.html`, `src/admin/admin.js`, `src/admin/admin.css`
- [ ] Masuk, dashboard, pesanan, produk dengan foto, pengaturan; periksa 320, 375, dan 1280 px

### Task 5: Deploy
- [ ] Proyek dan spreadsheet baru, `deploy.mjs`, pemilik memberi izin dan membuat kata sandi, uji link yang tayang, perbarui `README.md` dan `PRODUCT.md`
