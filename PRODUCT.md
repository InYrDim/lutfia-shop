# Product

<!-- impeccable:product-schema 1 -->

> Fakta bertanda **[asumsi]** disimpulkan dari brief, belum dikonfirmasi pemilik toko.

## Platform

web

## Stack
Google Apps Script, dengan Google Spreadsheet sebagai database dan Google Drive untuk foto (permintaan pemilik). HTML/CSS/JS tanpa framework, digabung oleh `build.mjs`. Pembeli membukanya di lutfiashop.web.id, halaman coating di GitHub Pages. Prototipe statis dipindah ke `prototipe/`.

## Users
Pembeli utama adalah wanita. **[asumsi]** Berbahasa Indonesia, berbelanja terutama dari ponsel di waktu senggang, untuk diri sendiri dan rumahnya.

## Product Purpose
Toko online yang menjual berbagai macam barang: alat rumah tangga, kebutuhan harian (minyak, kelapa, dan sejenisnya), kosmetik, dan dekorasi rumah. Berhasil bila pengunjung menemukan barang yang disukai dan memasukkannya ke keranjang.

## Positioning
Kebutuhan rumah dan kebutuhan diri ada dalam satu toko dan satu keranjang.

## Capabilities and Constraints
- Empat kategori: Alat Rumah Tangga, Kebutuhan Harian (nama dipilih pemilik), Kosmetik, Dekorasi Rumah. Pemilik menyebut minyak dan kelapa; beras, telur, dan bawang putih adalah contoh. **[asumsi]**
- Pengiriman hanya di daerah tempat toko berada (keputusan pemilik). Toko di Jalan Kartini, Timika. Daerah kirim ditulis "Timika"; diatur di WILAYAH (products.js).
- Pesanan dicatat di toko, lalu pembeli melanjutkan ke WhatsApp toko untuk ongkos kirim dan pembayaran.
- Admin dengan satu kata sandi: dashboard penjualan, pesanan, produk, dan pengaturan toko. Belum ada hitungan stok atau pembayaran otomatis.
- Produk dan harga masih contoh sampai pemilik menggantinya lewat admin.
- Belum diputuskan: besar ongkos kirim, daftar produk asli, nomor WhatsApp, akun Google tetap.

## Brand Commitments
- Nama toko: "Lutfia Shop" (dikonfirmasi pemilik).
- Binding dari pemilik: pink pastel sebagai warna aksen (diperjelas pemilik), halus, dan terang; menarik bagi wanita; tampilan tetap modern.

## Evidence on Hand
Foto pada prototipe adalah foto stok Unsplash, bukan produk toko. Belum ada foto produk asli, logo, testimoni, harga, atau nomor kontak. Jangan mengarang testimoni, jumlah pelanggan, sertifikasi, atau janji pengiriman. Produk dan harga awal di toko adalah contoh dan harus diberi label contoh.

## Product Principles
- Ponsel lebih dulu: UI/UX harus nyaman di ponsel (permintaan pemilik).
- Tampilan tenang: hiasan tidak boleh bersaing dengan foto barang (permintaan pemilik).
- Rumah dan diri sendiri diperlakukan setara; tidak ada kategori anak tiri.
- Barang dan harga selalu mudah dibaca; suasana tidak boleh menutupi belanja.
- Jujur: yang contoh disebut contoh.
