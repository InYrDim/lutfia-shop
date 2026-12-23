---
name: Lutfia Shop
description: Halaman putih tenang dengan satu pita kado pink pastel
colors:
  kertas: "#FFFFFF"
  lembut: "#FFF0F5"
  pita: "#F9B3C8"
  pita-tua: "#F493B1"
  pita-tepi: "#FFD5E1"
  tinta: "#5E1B39"
  tinta-2: "#84385A"
typography:
  display:
    fontFamily: "Gabarito, Figtree, sans-serif"
    fontSize: "clamp(2.6rem, 6.4vw, 6rem)"
    fontWeight: 700
    lineHeight: 0.98
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Gabarito, Figtree, sans-serif"
    fontSize: "clamp(2.3rem, 5vw, 4.25rem)"
    fontWeight: 700
    lineHeight: 1.08
  title:
    fontFamily: "Gabarito, Figtree, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
  body:
    fontFamily: "Figtree, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
rounded:
  petak: "1.25rem"
  kontrol: "1.5rem"
  dialog: "2rem"
components:
  button-primary:
    backgroundColor: "{colors.pita}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.kontrol}"
    padding: ".7rem 1.4rem"
  button-primary-hover:
    backgroundColor: "{colors.pita-tua}"
  chip:
    backgroundColor: "{colors.lembut}"
    textColor: "{colors.tinta}"
  chip-active:
    backgroundColor: "{colors.pita}"
    textColor: "{colors.tinta}"
---

# Design System: Lutfia Shop

## Overview
**Creative North Star: "Satu pita kado"**

Halaman putih memberi ruang untuk foto barang. Satu pita pink pipih berujung gunting, sebahan dengan logo LS, membawa pesan, barang terpilih, dan tombol beli; bagian lain sengaja tenang. Pola kertas dihapus karena pemilik toko merasa tampilannya terlalu ramai.

**Key Characteristics:**
- Putih sebagai dasar, pink pastel sebagai aksen.
- Foto barang menjadi pusat perhatian: tegak, bersudut lembut, tanpa bingkai.
- Pita bersimpul adalah satu-satunya hiasan.
- Dirancang untuk ponsel lebih dulu.

## Colors
Putih, satu aksen pink pastel, dan tinta plum.
### Primary
- **Pita** (#F9B3C8): aksen untuk pita, tombol utama, pilihan aktif, dan jumlah keranjang. **Pita tua** (#F493B1) untuk hover.
### Neutral
- **Kertas** (#FFFFFF): dasar halaman. **Lembut** (#FFF0F5): kontrol sekunder.
- **Tinta plum** (#5E1B39), **Tinta kedua** (#84385A): teks dan garis fokus.
### Named Rules
**The Tinta Rule.** Teks selalu plum, termasuk di atas tombol pink; tidak pernah putih, abu-abu, atau hitam.

## Typography
**Display:** Gabarito, berat 700, untuk judul dan nama barang; geometris dan hangat, seirama dengan huruf logo. **Body:** Figtree, untuk harga, tombol, dan keterangan.

## Layout
Tepi samping clamp(1rem, 4vw, 4rem). Kisi barang 4 kolom, 3 di bawah 900px, 2 di bawah 700px; satu barang unggulan per kategori memakai petak besar. Tautan kategori di kepala hanya tampil di atas 1100px.

**Ponsel (di bawah 700px):** kepala satu baris 4rem; deretan kategori menempel di bawahnya dan digeser menyamping; barang unggulan digeser menyamping agar kartu di atasnya tetap terlihat; rincian barang menjadi lembar bawah; total dan tombol pesan menempel di dasar keranjang. Sasaran sentuh minimal 2.75rem (44px).

## Elevation & Depth
Permukaan datar. Foto terpilih mendapat tepi pink.

## Shapes
Sudut lembut: foto 1.25rem (1rem di ponsel), dialog 2rem, kontrol berbentuk pil.

## Components
- **Logo:** satu pita pipih yang menulis "LS" tanpa putus (assets/logo/lambang.svg): ujungnya bergunting, belokan bawah L menyambung ke S, sisi belakang pita lebih tua. Nama "Lutfia Shop" digambar sendiri dari garis geometris setebal pita, tanpa font; titik huruf i adalah potongan pita. Bukan gaya tulisan tangan. Tersedia versi satu warna dan putih.
- **Tombol utama:** pil pink pastel dengan teks plum; hover lebih tua, tekan mengecil 3%, fokus garis luar 3px.
- **Chip kategori:** pil lembut; aktif menjadi pink pastel.
- **Petak barang:** foto, nama, harga, dan tombol ikon + yang berubah menjadi centang setelah diketuk.
- **Kartu paket:** latar bagian pita-tepi (#FFD5E1), satu kartu putih per paket, tiga foto menyatu di atas, satu harga dan satu tombol. Pembeda dari daftar barang satuan yang berlatar putih tanpa kartu.
- **Pita dan label kado:** pita melintang penuh dengan label putih bersimpul; motif yang diketuk berpindah ke label.

## Do's and Don'ts
### Do:
- **Do** biarkan foto menjadi hal paling berwarna di daftar barang.
- **Do** periksa setiap perubahan di lebar 320px dan 375px lebih dulu.
- **Do** tandai produk dan harga contoh sampai data asli masuk.
### Don't:
- **Don't** kembali ke huruf bergaya tulisan tangan atau pita bergaris pena; pemilik memilih bentuk geometris.
- **Don't** tambahkan pola, bingkai, atau hiasan selain pita.
- **Don't** jadikan pink pastel dasar seluruh halaman; perannya aksen.
- **Don't** potong foto sampai badan barang tidak terlihat; atur titik fokusnya di FOKUS (products.js).
