# Lutfia Shop

Toko online Lutfia Shop, Jalan Kartini, Timika: alat rumah tangga, kebutuhan harian, kosmetik, dan dekorasi rumah.

Toko berjalan di Google Apps Script. Data ada di Google Spreadsheet, foto produk di Google Drive. Pembeli membuka toko lewat https://lutfiashop.web.id/. Halaman itu membingkai toko di Apps Script, supaya pemberitahuan "Aplikasi ini dibuat oleh pengguna Google Apps Script" tidak tampil. Admin dibuka langsung di Apps Script; alamatnya ada di menu **Lutfia Shop > Buka toko dan admin**.

## Untuk pemilik toko

Semua ada di spreadsheet toko, menu **Lutfia Shop**. Menu ini hanya muncul di komputer, tidak di aplikasi Sheets untuk HP.

| Menu | Gunanya |
| :--- | :--- |
| Buka toko dan admin | Alamat toko dan admin, siap dibuka atau disalin |
| Ringkasan penjualan | Omzet dan pesanan hari ini, 7 hari, dan 30 hari |
| Pesanan terpilih | Mengubah status pesanan yang diblok, atau menghubungi pembelinya |
| Produk terpilih | Menampilkan, menyembunyikan, atau menjadikan unggulan barang yang diblok |
| Pengaturan toko | Nomor WhatsApp, alamat, daerah kirim, dan info ongkos kirim |
| Atur paket | Memilih tiga barang untuk tiap paket |
| Buat laporan bulanan | Tab baru berisi omzet per hari dan barang yang terjual |
| Periksa data | Mencari harga kosong, kategori salah, atau paket rusak. Tidak mengubah apa pun |
| Rapikan tabel | Format rupiah, pilihan status, dan warna. Kolom teknis disembunyikan |
| Cadangkan data | Salinan spreadsheet di Drive, tanpa foto |
| Keamanan | Membuat kata sandi admin baru, atau mengeluarkan semua perangkat |

- **Menerima pesanan:** isi nomor WhatsApp di Pengaturan toko. Selama kosong, toko tidak menerima pesanan.
- **Omzet:** hanya menghitung pesanan berstatus Selesai.
- **Paket:** tidak tampil bila salah satu barangnya tidak ada atau disembunyikan.
- Perubahan yang diketik langsung di spreadsheet tampil di toko dalam satu menit. Jangan mengganti judul kolom.

## Untuk pengembang

Butuh Node 20 atau lebih baru. Tidak ada paket yang perlu dipasang.

    node dev.mjs --isi   # toko dan admin lokal dengan pesanan rekaan, http://localhost:4174
    npm test             # merakit halaman lalu menguji kode server

| Folder | Isi |
| :--- | :--- |
| `gas/` | Kode server Apps Script |
| `src/toko/`, `src/admin/`, `src/menu/` | Halaman toko, admin, dan jendela menu spreadsheet |
| `src/bersama/` | Bagian yang dipakai lebih dari satu halaman |
| `index.html` | Halaman coating di GitHub Pages, yang membingkai toko |
| `build.mjs` | Menggabungkan halaman, gaya, huruf, dan logo menjadi berkas HTML di `gas/`, dan menulis alamat toko ke `gas/Alamat.js` |
| `tests/` | Tes, dan layanan Google tiruan yang juga dipakai `dev.mjs` |
| `prototipe/` | Prototipe awal, tidak terhubung ke toko |
| `CNAME` | Domain toko untuk GitHub Pages |

`styles.css`, `products.js`, dan `assets/` dipakai bersama. `products.js` menjadi isi awal toko saat spreadsheet masih kosong.

Hanya halaman toko yang boleh dibingkai situs lain. Admin sengaja tidak, lihat `gas/Kode.js`.

`.clasp.json` dan `gas.config.json` tidak ikut commit karena memuat akun dan ID proyek. Simpan salinannya: tanpa `deploymentId`, deploy berikutnya membuat link baru.

Fungsi di `gas/` yang namanya tidak berakhiran `_` bisa dipanggil siapa pun yang membuka toko. Fungsi menu harus memanggil `SpreadsheetApp.getUi()` di baris pertama, karena panggilan itu gagal di luar spreadsheet.

Jendela menu bisa dilihat tanpa spreadsheet, misalnya `http://localhost:4174/?menu=menuPaket` atau `?menu=menuPesananWhatsapp&tab=Pesanan&baris=2-4`.

## Pindah ke akun Google lain

1. Di akun baru, buat salinan spreadsheet toko. Kodenya ikut tersalin.
2. Login dengan `clasp login --user <nama>`, lalu ganti `scriptId` dan `parentId` di `.clasp.json`, serta `account`, `claspUser`, dan `deploymentId` (kosongkan) di `gas.config.json`.
3. Deploy dua kali, karena alamat toko di menu baru terisi pada deploy kedua. Lalu buat kata sandi admin dari menu spreadsheet yang baru.
4. Ganti alamat `/exec` di `index.html`, lalu push. Link untuk pembeli tetap sama.
5. Unggah ulang foto produk lewat admin sebelum foto di akun lama dihapus.

## Kredit

Foto contoh dari Unsplash. Huruf Gabarito dan Figtree memakai SIL Open Font License.
