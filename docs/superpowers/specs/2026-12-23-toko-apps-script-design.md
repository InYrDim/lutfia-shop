# Rancangan: Lutfia Shop di Google Apps Script

Status: disetujui pemilik proyek, 23 Desember 2026.

## Tujuan

Prototipe menjadi toko sungguhan yang diurus pemilik tanpa menyentuh kode. Data di Google Spreadsheet, foto di Google Drive.

Berhasil bila pembeli bisa mengirim pesanan dari ponsel, dan pemilik bisa melihat penjualan, mengelola produk, dan mengubah info toko dari satu halaman admin.

## Batasan

- Apps Script hanya menyajikan satu berkas HTML per halaman, jadi gaya, skrip, huruf, dan logo digabung saat build.
- Aplikasi berjalan sebagai akun pemilik dan terbuka untuk siapa pun. Google tidak memberi tahu email pengunjung, jadi admin memakai kata sandi.
- Repo ini publik: email akun, ID skrip, dan ID deployment tidak ikut commit.
- Prototipe di folder utama tetap tayang di GitHub Pages dan tidak diubah.
- Tampilan mengikuti `DESIGN.md` dan `PRODUCT.md`.

## Pendekatan

| | Kelebihan | Kekurangan |
| :--- | :--- | :--- |
| **Semua di Apps Script (dipilih)** | Satu tempat, satu akun, mudah disalin ke akun lain | Ada pemberitahuan Google di atas halaman |
| Halaman di GitHub Pages, Apps Script sebagai API | Tanpa pemberitahuan, muat lebih cepat | Dua tempat deploy; tidak sesuai permintaan |

Skrip menempel pada spreadsheet. Menyalin spreadsheet di akun lain ikut menyalin kodenya, jadi pindah akun cukup: salin, deploy, unggah ulang foto.

## Toko

- Tampilan sama dengan prototipe. Data toko ikut terkirim bersama halaman.
- Pesanan: nama, WhatsApp, alamat, isi keranjang. Server menghitung harga dari spreadsheet. Bila harga atau barang sudah berubah, pembeli melihat keranjang terbaru dulu sebelum memesan ulang.
- Setelah tersimpan, pembeli menekan tombol untuk membuka WhatsApp toko dengan pesan berisi nomor pesanan. Ongkir dan pembayaran disepakati di sana.
- Pemesanan baru aktif setelah nomor WhatsApp toko diisi.
- 20 produk contoh dan 3 paket menjadi isi awal, dengan label contoh yang bisa dimatikan di Pengaturan.

## Admin (`?hal=admin`)

- **Masuk:** satu kata sandi, dibuat lewat menu "Lutfia Shop" di spreadsheet. Sesi 6 jam. Salah 10 kali dalam 10 menit mengunci login; membuat kata sandi baru membuka kunci.
- **Dashboard:** 7, 30, atau 90 hari. Omzet, pesanan selesai, pesanan masuk, pesanan baru, grafik omzet harian, produk terlaris. Omzet dan terlaris hanya dari pesanan selesai.
- **Pesanan:** daftar terbaru, saring status, ubah status (Baru, Diproses, Selesai, Batal), hubungi pembeli lewat WhatsApp.
- **Produk:** tambah, ubah, hapus, sembunyikan, unggulan, unggah foto. Foto dikecilkan di ponsel sebelum dikirim.
- **Pengaturan:** nama toko, alamat, WhatsApp, Instagram, daerah kirim, info ongkir, label contoh.

## Data

| Tab | Kolom |
| :--- | :--- |
| Produk | id, nama, kategori, harga, deskripsi, foto, fokus, unggulan, tampil, dibuat, diubah |
| Pesanan | id, waktu, nama, whatsapp, alamat, total, status, diubah |
| Rincian Pesanan | pesanan_id, produk_id, nama, harga, jumlah, subtotal |
| Paket | nama, teks, isi, tampil |
| Pengaturan | kunci, nilai, keterangan |

`foto` berisi alamat https atau `drive:<id berkas>`. Foto produk dibagikan "siapa pun yang punya link" supaya tampil di toko. Izin Drive dibatasi ke berkas yang dibuat aplikasi ini (`drive.file`).

## Tidak termasuk

Hitungan stok, pembayaran otomatis, ongkir otomatis, banyak akun admin, ubah paket lewat admin (lewat spreadsheet).

## Tambahan: menu Lutfia Shop di spreadsheet

Disetujui 23 Desember 2026, dengan tambahan pengaturan toko dari pemilik proyek.

Menu melengkapi halaman admin untuk pekerjaan yang lebih praktis di spreadsheet: tautan toko dan admin, ringkasan penjualan, ubah banyak baris pesanan atau produk yang diblok, pengaturan toko, atur paket tanpa mengetik id, laporan bulanan, periksa data, rapikan tabel, cadangan, dan keamanan.

- Baris yang tersembunyi oleh filter tidak ikut berubah. Mengubah lebih dari satu baris selalu meminta konfirmasi.
- Paket selalu berisi tiga barang, sesuai judul "Paket isi tiga" di toko.
- Laporan bulan yang sudah ada tidak ditimpa tanpa persetujuan.
- Periksa data tidak mengubah isi. Cadangan dibuat sebagai spreadsheet baru tanpa kode, privat di Drive pemilik.
- Setiap fungsi menu memanggil `getUi()` di baris pertama, yang selalu gagal dari web app. Jendela yang menyimpan data memakai sesi admin dari `adminPanggil`.
- Tidak menambah izin Google. Email otomatis tidak termasuk karena butuh izin baru.
