/* Data contoh. Ganti nama, harga, deskripsi, dan gambar dengan produk asli. */
/* Daerah yang dilayani, muncul di semua info pengiriman. Ubah di sini bila daerah kirim bertambah. */
const WILAYAH = 'Timika';

const KATEGORI = {
  rumah: { nama: 'Alat rumah tangga' },
  dapur: { nama: 'Kebutuhan harian' },
  kosmetik: { nama: 'Kosmetik' },
  dekor: { nama: 'Dekorasi rumah' },
};

/* Foto contoh dari Unsplash (lisensi bebas pakai), dimuat langsung dari servernya.
   Untuk foto sendiri: simpan di assets/foto/ lalu tulis alamatnya, misalnya 'assets/foto/teko.jpg'. */
const FOTO = {
  teko: 'https://images.unsplash.com/photo-1633649331263-1231d8eba0b0',
  lipstik: 'https://images.unsplash.com/photo-1591360236480-4ed861025fa1',
  vas: 'https://images.unsplash.com/photo-1617111490936-07b47eafdcd4',
  panci: 'https://images.unsplash.com/photo-1587377224035-72144bf39e53',
  bedak: 'https://images.unsplash.com/photo-1726562450499-a2af14e80f3c',
  lampu: 'https://images.unsplash.com/photo-1669974854657-2df06fd51bfd',
  mug: 'https://images.unsplash.com/photo-1677772554270-9b3768d7f1a6',
  serum: 'https://images.unsplash.com/photo-1741896135512-084b251887f7',
  bantal: 'https://images.unsplash.com/photo-1761206887095-e57f9ae4a06f',
  toples: 'https://images.unsplash.com/photo-1764774089040-28215ecb1abe',
  kuteks: 'https://images.unsplash.com/photo-1692881423829-9a2f80d7a84d',
  lilin: 'https://images.unsplash.com/photo-1787074635318-98a260f5551d',
  spatula: 'https://images.unsplash.com/photo-1520981825232-ece5fae45120',
  kuas: 'https://images.unsplash.com/photo-1620804464794-d0410e95fbe5',
  kelapa: 'https://images.unsplash.com/photo-1560769680-ba2f3767c785',
  minyak: 'https://images.unsplash.com/photo-1720468750623-39e9a09f5067',
  beras: 'https://images.unsplash.com/photo-1705147289789-6df2593f1b1e',
  telur: 'https://images.unsplash.com/photo-1743796384219-39a2ac8fb709',
  bawang: 'https://images.unsplash.com/photo-1501420193726-1f65acd36cda',
  cermin: 'https://images.unsplash.com/photo-1569660106177-82b446b0f610',
};

/* Titik fokus saat foto dipotong (kiri-kanan, atas-bawah). Tanpa isian: tengah. */
const FOKUS = { teko: '50% 88%', vas: '50% 85%', lampu: '50% 45%', spatula: '100% 40%', cermin: '50% 25%', toples: '30% 60%', lilin: '45% 60%' };

/* Ilustrasi cadangan bila foto gagal dimuat, viewBox 0 0 120 120 */
const MOTIF = {
  kelapa: `<circle cx="60" cy="62" r="46" fill="#84385A"/><circle cx="60" cy="62" r="37" fill="#fff"/><circle cx="60" cy="62" r="23" fill="#FFE3EC"/>`,
  minyak: `<rect x="50" y="8" width="20" height="14" rx="4" fill="#C93B72"/><path d="M52 22h16v16c12 6 18 14 18 26v38c0 6-4 10-10 10H44c-6 0-10-4-10-10V64c0-12 6-20 18-26z" fill="#FFF3CC"/><path d="M34 62h52v40c0 6-4 10-10 10H44c-6 0-10-4-10-10z" fill="#E9B44C"/>`,
  beras: `<path d="M24 60c6-30 66-30 72 0z" fill="#fff"/><path d="M42 48l6-5M58 42l7-3M74 50l5 5M54 55l7-2" stroke="#F4C6D5" stroke-width="4" stroke-linecap="round"/><path d="M14 58h92c0 28-18 46-46 46S14 86 14 58z" fill="#F08CAE"/>`,
  telur: `<path d="M42 34c12 0 22 20 22 36 0 14-10 22-22 22S20 84 20 70c0-16 10-36 22-36z" fill="#FFD5E1"/><path d="M78 40c12 0 22 20 22 36 0 14-10 22-22 22S56 90 56 76c0-16 10-36 22-36z" fill="#F9B9CD"/>`,
  bawang: `<path d="M60 10c2 18 8 24 22 34 24 18 14 60-22 60S14 62 38 44c14-10 20-16 22-34z" fill="#fff" stroke="#F4C6D5" stroke-width="4"/><path d="M60 40c-16 18-16 44 0 62 16-18 16-44 0-62z" fill="#FFE3EC"/>`,
  teko: `<path d="M86 56c20-6 24 26 2 32" fill="none" stroke="#C93B72" stroke-width="7" stroke-linecap="round"/><path d="M34 62C20 62 20 44 8 42l-2 7c8 4 8 28 28 32z" fill="#F08CAE"/><path d="M28 70c0-22 14-32 32-32s32 10 32 32-12 34-32 34-32-12-32-34z" fill="#F08CAE"/><path d="M40 102h40l3 7H37z" fill="#C93B72"/><path d="M40 41c2-9 10-13 20-13s18 4 20 13z" fill="#C93B72"/><circle cx="60" cy="22" r="6" fill="#FFE08A"/><g fill="#fff"><circle cx="60" cy="61" r="7"/><circle cx="69" cy="68" r="7"/><circle cx="66" cy="79" r="7"/><circle cx="54" cy="79" r="7"/><circle cx="51" cy="68" r="7"/></g><circle cx="60" cy="71" r="5" fill="#FFE08A"/><path d="M36 60c2-7 6-11 11-13" fill="none" stroke="#FFD5E1" stroke-width="4" stroke-linecap="round"/>`,
  panci: `<path d="M22 58H9v13h13M98 58h13v13H98" fill="none" stroke="#6B1E3F" stroke-width="6" stroke-linejoin="round"/><path d="M20 50h80v36c0 11-7 18-18 18H38c-11 0-18-7-18-18z" fill="#FFE3EC"/><path d="M20 50h80v12H20z" fill="#C93B72"/><path d="M24 46c2-15 17-21 36-21s34 6 36 21z" fill="#F08CAE"/><rect x="17" y="44" width="86" height="8" rx="4" fill="#C93B72"/><rect x="52" y="14" width="16" height="11" rx="5" fill="#6B1E3F"/><g fill="#F08CAE"><circle cx="36" cy="76" r="4"/><circle cx="52" cy="88" r="4"/><circle cx="60" cy="74" r="4"/><circle cx="76" cy="88" r="4"/><circle cx="85" cy="75" r="4"/><circle cx="33" cy="93" r="3"/></g>`,
  toples: `<rect x="26" y="34" width="68" height="74" rx="15" fill="#DDF0F2"/><path d="M32 60h56v34c0 5-4 9-9 9H41c-5 0-9-4-9-9z" fill="#FFF3CC"/><g fill="#E9B44C"><circle cx="45" cy="90" r="11"/><circle cx="68" cy="91" r="11"/><circle cx="56" cy="73" r="11"/><circle cx="78" cy="75" r="9"/></g><g fill="#6B1E3F"><circle cx="42" cy="87" r="2"/><circle cx="48" cy="93" r="2"/><circle cx="65" cy="88" r="2"/><circle cx="71" cy="95" r="2"/><circle cx="53" cy="70" r="2"/><circle cx="59" cy="76" r="2"/><circle cx="79" cy="74" r="2"/></g><rect x="22" y="18" width="76" height="20" rx="7" fill="#8FD3BA"/><path d="M34 18v20M46 18v20M58 18v20M70 18v20M82 18v20" stroke="#fff" stroke-width="4" opacity=".7"/><path d="M34 48v22" stroke="#FFD5E1" stroke-width="5" stroke-linecap="round"/>`,
  mug: `<path d="M84 56c22-4 22 32-1 31" fill="none" stroke="#9A82D8" stroke-width="8" stroke-linecap="round"/><path d="M22 44h64v44c0 11-7 18-18 18H40c-11 0-18-7-18-18z" fill="#BBA6EA"/><ellipse cx="54" cy="44" rx="32" ry="8" fill="#EDE5FC"/><ellipse cx="54" cy="45" rx="25" ry="5" fill="#8C4A3C"/><path d="M54 93C38 82 40 68 48 68c4 0 6 4 6 6 0-2 2-6 6-6 8 0 10 14-6 25z" fill="#fff"/><path d="M43 30c-6-7 5-10 0-18M62 30c-6-7 5-10 0-18" fill="none" stroke="#D9CBF2" stroke-width="5" stroke-linecap="round"/>`,
  spatula: `<path d="M44 66 32 34M60 66V30M76 66l12-30" stroke="#C98A4B" stroke-width="6" stroke-linecap="round"/><ellipse cx="29" cy="24" rx="10" ry="15" transform="rotate(-20 29 24)" fill="#E2A866"/><path d="M50 8h20v24c0 5-4 8-10 8s-10-3-10-8z" fill="#C93B72"/><path d="M56 14v16M64 14v16" stroke="#F9B9CD" stroke-width="3" stroke-linecap="round"/><path d="M84 12c4-6 18 0 17 8-1 9-9 20-15 18s-6-19-2-26z" fill="#E2A866"/><path d="M30 60h60l-6 42c-1 5-4 7-8 7H44c-4 0-7-2-8-7z" fill="#8FD3BA"/><path d="M29 58h62v9H29z" fill="#5FB598"/><path d="M42 78h36M43 88h33" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 8"/>`,
  lipstik: `<g transform="rotate(-12 45 60)"><path d="M34 46V24c0-6 14-16 20-14v36z" fill="#C93B72"/><path d="M34 26c4-10 14-16 20-16v8c-7 0-14 6-20 14z" fill="#E8719A"/><rect x="31" y="44" width="26" height="20" fill="#FFE08A"/><rect x="26" y="62" width="36" height="46" rx="4" fill="#6B1E3F"/><rect x="26" y="68" width="36" height="5" fill="#E9B44C"/><path d="M34 80v20" stroke="#A3476F" stroke-width="4" stroke-linecap="round"/></g><g transform="rotate(14 88 84)"><rect x="74" y="54" width="30" height="50" rx="5" fill="#6B1E3F"/><rect x="74" y="94" width="30" height="6" fill="#E9B44C"/><path d="M82 62v24" stroke="#A3476F" stroke-width="4" stroke-linecap="round"/></g>`,
  bedak: `<circle cx="60" cy="38" r="31" fill="#C93B72"/><circle cx="60" cy="38" r="24" fill="#E4F4F6"/><path d="M46 44 64 22M56 50l18-22" stroke="#fff" stroke-width="5" stroke-linecap="round"/><rect x="48" y="66" width="24" height="7" rx="3" fill="#E9B44C"/><ellipse cx="60" cy="90" rx="42" ry="19" fill="#C93B72"/><ellipse cx="60" cy="86" rx="42" ry="18" fill="#F08CAE"/><ellipse cx="60" cy="85" rx="33" ry="12" fill="#FBD9BF"/><path d="M60 77v16M44 82l32 7M76 81l-32 8" stroke="#EDBB9A" stroke-width="3" stroke-linecap="round"/>`,
  kuteks: `<rect x="47" y="8" width="26" height="48" rx="6" fill="#6B1E3F"/><path d="M54 16v30" stroke="#A3476F" stroke-width="4" stroke-linecap="round"/><rect x="44" y="52" width="32" height="8" rx="2" fill="#E9B44C"/><path d="M44 60h32c14 4 20 14 20 28 0 14-7 21-18 21H42c-11 0-18-7-18-21 0-14 6-24 20-28z" fill="#E8719A"/><path d="M34 84c0-8 3-13 9-16" fill="none" stroke="#FFD5E1" stroke-width="6" stroke-linecap="round"/><rect x="46" y="78" width="30" height="16" rx="3" fill="#fff"/><path d="M52 86h18" stroke="#E8719A" stroke-width="3" stroke-linecap="round"/>`,
  serum: `<path d="M51 26c0-16 18-16 18 0z" fill="#C93B72"/><rect x="51" y="25" width="18" height="11" fill="#C93B72"/><rect x="44" y="34" width="32" height="14" rx="3" fill="#FFE3EC"/><path d="M50 37v8M56 37v8M62 37v8M68 37v8" stroke="#F4C6D5" stroke-width="2"/><path d="M46 48h28c10 4 14 9 14 18v32c0 7-4 11-11 11H43c-7 0-11-4-11-11V66c0-9 4-14 14-18z" fill="#FFD27A"/><path d="M32 76h56v22c0 7-4 11-11 11H43c-7 0-11-4-11-11z" fill="#F4B04E"/><rect x="57" y="48" width="6" height="42" rx="3" fill="#fff" opacity=".75"/><rect x="40" y="72" width="40" height="26" rx="4" fill="#fff"/><path d="M60 77c5 6 7 9 7 12a7 7 0 0 1-14 0c0-3 2-6 7-12z" fill="#E8719A"/>`,
  kuas: `<g transform="rotate(35 60 60)"><path d="M55 58h10l3 48c0 8-16 8-16 0z" fill="#C93B72"/><path d="M52 98h16v7c0 8-16 8-16 0z" fill="#E9B44C"/><path d="M47 42h26l-6 22H53z" fill="#FFE08A"/><path d="M50 50h20" stroke="#E9B44C" stroke-width="3"/><path d="M47 42C32 26 44 4 60 0c16 4 28 26 13 42z" fill="#6B1E3F"/><path d="M41 22C44 9 52 2 60 0c8 2 16 9 19 22-12 6-26 6-38 0z" fill="#F08CAE"/><path d="M53 36c-3-6-3-12-1-17M67 36c3-6 3-12 1-17M60 37V18" stroke="#A3476F" stroke-width="2.5" stroke-linecap="round"/></g>`,
  vas: `<path d="M60 66V28M56 66C54 50 44 44 36 40M64 66c2-14 12-20 20-24" fill="none" stroke="#5FB598" stroke-width="5" stroke-linecap="round"/><path d="M60 54c10-2 14-10 14-16-9 1-14 7-14 16z" fill="#8FD3BA"/><path d="M48 8c5 0 8 4 12 8 4-4 7-8 12-8 2 14-2 26-12 26S46 22 48 8z" fill="#C93B72"/><path d="M22 22c5-2 9 1 13 4 2-5 4-9 9-11 6 12 4 24-5 28s-17-7-17-21z" fill="#E8719A"/><path d="M98 24c-5-2-9 1-13 4-2-5-4-9-9-11-6 12-4 24 5 28s17-7 17-21z" fill="#FFE08A"/><path d="M46 60h28c-2 10 14 16 14 32 0 12-8 18-28 18s-28-6-28-18c0-16 16-22 14-32z" fill="#EDE5FC"/><path d="M33 86c9 6 18-6 27 0s18 6 27 0l1 6c0 12-8 18-28 18s-28-6-28-18z" fill="#BBA6EA"/><rect x="43" y="57" width="34" height="7" rx="3.500" fill="#BBA6EA"/>`,
  lilin: `<path d="M60 6c10 12 13 18 13 25a13 13 0 0 1-26 0c0-7 3-13 13-25z" fill="#FFD27A"/><path d="M60 20c5 6 6 9 6 12a6 6 0 0 1-12 0c0-3 1-6 6-12z" fill="#fff"/><path d="M60 40v14" stroke="#6B1E3F" stroke-width="4" stroke-linecap="round"/><path d="M26 54h68v44c0 7-4 11-11 11H37c-7 0-11-4-11-11z" fill="#F9B9CD"/><ellipse cx="60" cy="54" rx="34" ry="8" fill="#FFE3EC"/><rect x="38" y="70" width="44" height="27" rx="4" fill="#fff"/><path d="M60 92V79M60 88c-7 0-9-4-9-8 6 0 9 3 9 8zM60 85c7 0 9-4 9-8-6 0-9 3-9 8z" fill="#5FB598" stroke="#5FB598" stroke-width="2" stroke-linejoin="round"/>`,
  cermin: `<path d="M40 98 30 112M80 98l10 14" stroke="#C98A4B" stroke-width="6" stroke-linecap="round"/><path d="M26 104V44C26 22 40 8 60 8s34 14 34 36v60z" fill="#E9B44C"/><path d="M34 96V45c0-17 11-29 26-29s26 12 26 29v51z" fill="#E4F4F6"/><path d="M44 66 70 32M50 82l28-36" stroke="#fff" stroke-width="7" stroke-linecap="round"/><g fill="#E8719A"><circle cx="84" cy="93" r="6"/><circle cx="93" cy="93" r="6"/><circle cx="96" cy="101" r="6"/><circle cx="88" cy="106" r="6"/><circle cx="81" cy="101" r="6"/></g><circle cx="88.500" cy="98.500" r="4.500" fill="#FFE08A"/>`,
  lampu: `<path d="M38 12h44l20 46H18z" fill="#FFE08A"/><path d="M46 12 34 58M55 12l-5 46M65 12l5 46M74 12l12 46" stroke="#E9B44C" stroke-width="3"/><path d="M16 56h88v7H16z" fill="#C93B72"/><path d="M39 9h42v6H39z" fill="#C93B72"/><path d="M56 63h8v8h-8z" fill="#6B1E3F"/><path d="M60 70c14 0 20 8 18 17-1 7-8 9-8 14H50c0-5-7-7-8-14-2-9 4-17 18-17z" fill="#8FD3BA"/><rect x="38" y="100" width="44" height="9" rx="4" fill="#5FB598"/><path d="M50 84c0-4 3-6 6-7" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M88 63v16" stroke="#6B1E3F" stroke-width="2"/><circle cx="88" cy="82" r="4" fill="#E9B44C"/>`,
  bantal: `<path d="M20 26c12 6 68 6 80 0 6 0 9 4 7 9-6 14-6 38 0 52 2 5-1 9-7 9-12-6-68-6-80 0-6 0-9-4-7-9 6-14 6-38 0-52-2-5 1-9 7-9z" fill="#BBA6EA"/><path d="M27 37c18 4 48 4 66 0-4 16-4 32 0 48-18-4-48-4-66 0 4-16 4-32 0-48z" fill="#EDE5FC"/><g fill="#E8719A"><circle cx="60" cy="49" r="8"/><circle cx="71" cy="57" r="8"/><circle cx="67" cy="70" r="8"/><circle cx="53" cy="70" r="8"/><circle cx="49" cy="57" r="8"/></g><circle cx="60" cy="61" r="7" fill="#FFE08A"/><g stroke="#C93B72" stroke-width="4" stroke-linecap="round"><path d="M14 27 7 19M106 27l7-8M14 95l-7 8M106 95l7 8"/></g>`,
};

const PRODUK = [
  { id: 'teko', nama: 'Teko pink', kat: 'rumah', harga: 129000, utama: true, desk: 'Teko keramik pink dengan tatakan senada. Cantik juga dijadikan pot bunga kering.' },
  { id: 'lipstik', nama: 'Lipstik fuksia', kat: 'kosmetik', harga: 79000, desk: 'Lipstik warna fuksia terang dalam tabung hitam.' },
  { id: 'minyak', nama: 'Minyak goreng', kat: 'dapur', harga: 20000, desk: 'Minyak goreng untuk masak sehari-hari, isi 1 liter.' },
  { id: 'lilin', nama: 'Lilin wangi', kat: 'dekor', harga: 69000, utama: true, desk: 'Lilin kecil dalam wadah bermotif bunga.' },
  { id: 'panci', nama: 'Panci pink', kat: 'rumah', harga: 185000, desk: 'Panci bertutup warna pink lembut dengan dua pegangan.' },
  { id: 'bedak', nama: 'Bedak padat', kat: 'kosmetik', harga: 89000, desk: 'Bedak padat dalam wadah lipat dengan cermin di tutupnya.' },
  { id: 'kelapa', nama: 'Kelapa tua', kat: 'dapur', harga: 12000, utama: true, desk: 'Kelapa tua untuk santan atau kelapa parut. Harga per butir.' },
  { id: 'vas', nama: 'Vas keramik', kat: 'dekor', harga: 95000, desk: 'Vas keramik putih untuk tulip atau bunga potong lainnya.' },
  { id: 'mug', nama: 'Mug enamel', kat: 'rumah', harga: 45000, desk: 'Mug enamel putih dengan lis perak di bibirnya.' },
  { id: 'serum', nama: 'Serum wajah', kat: 'kosmetik', harga: 119000, utama: true, desk: 'Serum dalam botol pipet, mudah ditakar setetes demi setetes.' },
  { id: 'beras', nama: 'Beras putih', kat: 'dapur', harga: 75000, desk: 'Beras putih, kemasan 5 kg.' },
  { id: 'bantal', nama: 'Bantal bintang', kat: 'dekor', harga: 85000, desk: 'Bantal rajut pink berbentuk bintang untuk sofa atau tempat tidur.' },
  { id: 'toples', nama: 'Toples kaca', kat: 'rumah', harga: 59000, desk: 'Toples kaca pink dengan tutup berukir, untuk permen, kapas, atau kue kecil.' },
  { id: 'kuteks', nama: 'Kuteks pink', kat: 'kosmetik', harga: 35000, desk: 'Cat kuku pink muda dalam botol bening.' },
  { id: 'telur', nama: 'Telur ayam', kat: 'dapur', harga: 28000, desk: 'Telur ayam, isi 10 butir.' },
  { id: 'lampu', nama: 'Lampu meja', kat: 'dekor', harga: 219000, desk: 'Lampu meja putih dengan leher yang bisa diarahkan.' },
  { id: 'spatula', nama: 'Set sendok kayu', kat: 'rumah', harga: 99000, desk: 'Sendok dan spatula kayu untuk memasak, lengkap dengan wadahnya.' },
  { id: 'kuas', nama: 'Kuas perona', kat: 'kosmetik', harga: 49000, desk: 'Kuas berbulu lebat untuk perona pipi dan bedak.' },
  { id: 'bawang', nama: 'Bawang putih', kat: 'dapur', harga: 22000, desk: 'Bawang putih utuh, kemasan 500 gram.' },
  { id: 'cermin', nama: 'Cermin bundar', kat: 'dekor', harga: 249000, desk: 'Cermin bundar berbingkai tipis untuk meja rias.' },
];

/* Enam barang di bagian depan; yang pertama langsung terpilih. */
const UNGGULAN = ['teko', 'minyak', 'lipstik', 'lilin', 'kelapa', 'serum'];

const PADUAN = [
  { nama: 'Masak di rumah', isi: ['panci', 'minyak', 'kelapa'], teks: 'Tinggal tambah bumbu, gulainya jadi.' },
  { nama: 'Meja rias', isi: ['toples', 'lipstik', 'cermin'], teks: 'Toplesnya untuk kapas. Kuenya simpan di dapur.' },
  { nama: 'Malam tenang', isi: ['teko', 'kuteks', 'lilin'], teks: 'Teh panas, kuku rapi, lampu diredupkan.' },
];
