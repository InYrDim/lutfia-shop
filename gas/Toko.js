/* Yang boleh dipanggil pengunjung toko: ambilToko dan buatPesanan. */

const KATEGORI_ = [
  { id: 'rumah', nama: 'Alat rumah tangga' },
  { id: 'dapur', nama: 'Kebutuhan harian' },
  { id: 'kosmetik', nama: 'Kosmetik' },
  { id: 'dekor', nama: 'Dekorasi rumah' },
];
const STATUS_ = ['Baru', 'Diproses', 'Selesai', 'Batal'];
const PESANAN_PER_JAM_ = 40;

const PENGATURAN_ = {
  nama_toko: ['Lutfia Shop', 'Nama toko'],
  alamat: ['Jalan Kartini, Timika', 'Alamat toko'],
  whatsapp: ['', 'Nomor WhatsApp toko. Pemesanan aktif setelah ini diisi'],
  instagram: ['', 'Nama akun Instagram tanpa @'],
  wilayah: ['Timika', 'Daerah yang dilayani pengiriman'],
  info_ongkir: ['', 'Keterangan ongkos kirim'],
  label_contoh: [true, 'TRUE selama produk dan harga masih contoh'],
};

/** Isi awal tab yang baru dibuat. DATA_CONTOH_ dirakit build.mjs dari products.js. */
function isiAwal_(tab) {
  const kini = formatWaktu_(new Date());
  if (tab === 'Produk') return DATA_CONTOH_.produk.map(function (p) { return Object.assign({ tampil: true, dibuat: kini, diubah: kini }, p); });
  if (tab === 'Paket') return DATA_CONTOH_.paket.map(function (p) { return Object.assign({ tampil: true }, p); });
  if (tab === 'Pengaturan') {
    return Object.keys(PENGATURAN_).map(function (k) { return { kunci: k, nilai: PENGATURAN_[k][0], keterangan: PENGATURAN_[k][1] }; });
  }
  return [];
}

/** Data yang tampil di toko. Tidak memuat data pembeli. */
function ambilToko() {
  const tembolok = CacheService.getScriptCache();
  const simpan = tembolok.get('toko');
  if (simpan) return JSON.parse(simpan);
  const data = susunToko_();
  try {
    tembolok.put('toko', JSON.stringify(data), 60);
  } catch (e) {
    /* Lebih dari 100 KB: toko tetap jalan, hanya tanpa tembolok. */
  }
  return data;
}

function lupakanToko_() { CacheService.getScriptCache().remove('toko'); }

function susunToko_() {
  const atur = bacaPengaturan_();
  const produk = bacaProduk_().filter(layakTampil_).map(function (p) {
    return { id: p.id, nama: p.nama, kat: p.kategori, harga: p.harga, desk: p.deskripsi, foto: p.foto, fokus: p.fokus, unggulan: p.unggulan };
  });
  const ada = new Set(produk.map(function (p) { return p.id; }));
  const paket = bacaPaket_().filter(function (p) {
    return p.tampil && p.nama && p.isi.length && p.isi.every(function (id) { return ada.has(id); });
  }).map(function (p) { return { nama: p.nama, teks: p.teks, isi: p.isi }; });
  return {
    toko: {
      nama: atur.nama_toko, alamat: atur.alamat, whatsapp: atur.whatsapp, instagram: atur.instagram, wilayah: atur.wilayah,
      infoOngkir: atur.info_ongkir, contoh: atur.label_contoh, bisaPesan: atur.whatsapp !== '',
    },
    kategori: KATEGORI_,
    produk: produk,
    paket: paket,
  };
}

function layakTampil_(p) { return p.tampil && p.nama !== '' && p.kategori !== '' && p.harga > 0; }

function bacaPengaturan_() {
  const isi = {};
  baca_('Pengaturan').baris.forEach(function (r) { isi[r.kunci] = r.nilai; });
  const ambil = function (k) { return isi[k] === undefined ? PENGATURAN_[k][0] : isi[k]; };
  return {
    nama_toko: String(ambil('nama_toko')) || PENGATURAN_.nama_toko[0],
    alamat: String(ambil('alamat')),
    whatsapp: rapikanWa_(ambil('whatsapp')),
    instagram: rapikanInstagram_(ambil('instagram')),
    wilayah: String(ambil('wilayah')),
    info_ongkir: String(ambil('info_ongkir')),
    label_contoh: benar_(ambil('label_contoh'), false),
  };
}

function rapikanInstagram_(v) {
  const nama = String(v).trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '');
  return /^[\w.]{1,30}$/.test(nama) ? nama : '';
}

function bacaProduk_() { return bacaDenganId_('Produk', 'p').baris.map(rapikanProduk_); }

function rapikanProduk_(r) {
  const kat = String(r.kategori).trim().toLowerCase();
  const cocok = KATEGORI_.find(function (k) { return k.id === kat || k.nama.toLowerCase() === kat; });
  const foto = String(r.foto).trim();
  const fokus = String(r.fokus).trim();
  return {
    id: String(r.id), nama: String(r.nama).trim(), kategori: cocok ? cocok.id : '', harga: Math.round(angka_(r.harga)), deskripsi: String(r.deskripsi),
    foto: /^(https:\/\/[^\s"'<>]+|drive:[\w-]{10,})$/.test(foto) ? foto : '',
    fokus: /^\d{1,3}% \d{1,3}%$/.test(fokus) ? fokus : '',
    unggulan: benar_(r.unggulan, false), tampil: benar_(r.tampil, true), dibuat: teksWaktu_(r.dibuat), diubah: teksWaktu_(r.diubah),
  };
}

/* ---------- Pesanan ---------- */

/**
 * data: { kunci, nama, wa, alamat, isi: [{ id, n }], total }
 * kunci: teks acak dari halaman. Kunci yang sama tidak pernah membuat pesanan kedua.
 * total: jumlah yang dilihat pembeli, untuk mendeteksi harga yang berubah.
 */
function buatPesanan(data) {
  if (!data || typeof data !== 'object') throw new Error('Data pesanan tidak valid.');
  const kunci = String(data.kunci || '');
  if (!/^[\w-]{16,64}$/.test(kunci)) throw new Error('Halaman sudah lama terbuka. Muat ulang lalu pesan lagi.');
  const nama = isian_(data.nama, 'Nama penerima', 100, true).replace(/\n/g, ' ');
  const wa = rapikanWa_(isian_(data.wa, 'Nomor WhatsApp', 30, true));
  if (!wa) throw new Error('Nomor WhatsApp belum benar. Contoh: 0812 0000 0000.');
  const alamat = isian_(data.alamat, 'Alamat', 500, true);
  const jumlah = hitungIsi_(data.isi);

  return kunciTulis_(function () {
    const atur = bacaPengaturan_();
    const pesanan = baca_('Pesanan');
    const lama = pesanan.baris.find(function (r) { return r.kunci === kunci; });
    if (lama) return hasilPesanan_(atur, lama, baca_('Rincian Pesanan').baris.filter(function (r) { return r.pesanan_id === lama.id; }));

    if (!atur.whatsapp) throw new Error('Toko belum menerima pesanan lewat halaman ini.');
    const kini = new Date();
    const sejamLalu = formatWaktu_(new Date(kini.getTime() - 3600000));
    if (pesanan.baris.filter(function (r) { return teksWaktu_(r.waktu) > sejamLalu; }).length >= PESANAN_PER_JAM_) {
      throw new Error('Toko sedang ramai sekali. Coba lagi nanti, atau hubungi WhatsApp toko.');
    }

    const produk = new Map(bacaProduk_().filter(layakTampil_).map(function (p) { return [p.id, p]; }));
    const ids = Object.keys(jumlah);
    const hilang = ids.filter(function (id) { return !produk.has(id); });
    if (hilang.length) return pesananBerubah_('Ada barang yang sudah tidak tersedia, jadi dikeluarkan dari keranjang. Periksa lagi sebelum memesan.');
    const rincian = ids.map(function (id) {
      const p = produk.get(id);
      return { produk_id: id, nama: p.nama, harga: p.harga, jumlah: jumlah[id], subtotal: p.harga * jumlah[id] };
    });
    const total = rincian.reduce(function (t, r) { return t + r.subtotal; }, 0);
    if (total !== data.total) return pesananBerubah_('Harga barang baru saja berubah. Periksa keranjang sebelum memesan.');

    const baru = {
      id: idPesanan_(pesanan.baris, kini), waktu: formatWaktu_(kini), nama: nama, whatsapp: wa, alamat: alamat,
      total: total, status: 'Baru', diubah: formatWaktu_(kini), kunci: kunci,
    };
    rincian.forEach(function (r) { r.pesanan_id = baru.id; });
    tambahBaris_(pesanan, [baru]);
    tambahBaris_(baca_('Rincian Pesanan'), rincian);
    return hasilPesanan_(atur, baru, rincian);
  });
}

function hitungIsi_(isi) {
  if (!Array.isArray(isi) || !isi.length) throw new Error('Keranjang masih kosong.');
  if (isi.length > 100) throw new Error('Keranjang terlalu penuh.');
  const jumlah = Object.create(null);
  isi.forEach(function (b) {
    const id = String(b && b.id);
    jumlah[id] = (jumlah[id] || 0) + (b && Number.isInteger(b.n) && b.n > 0 ? b.n : NaN);
    if (!(jumlah[id] <= 99)) throw new Error('Jumlah barang harus 1 sampai 99.');
  });
  return jumlah;
}

function pesananBerubah_(pesan) {
  lupakanToko_();
  return { ok: false, pesan: pesan, data: ambilToko() };
}

/** LS-tahunbulantanggal-urutan, misalnya LS-261223-001. */
function idPesanan_(baris, kini) {
  const depan = 'LS-' + Utilities.formatDate(kini, ZONA_, 'yyMMdd') + '-';
  const akhir = baris.reduce(function (m, r) {
    return String(r.id).startsWith(depan) ? Math.max(m, Number(String(r.id).slice(depan.length)) || 0) : m;
  }, 0);
  return depan + String(akhir + 1).padStart(3, '0');
}

function hasilPesanan_(atur, pesanan, rincian) {
  const barang = rincian.slice(0, 15).map(function (r) { return r.jumlah + ' x ' + r.nama; });
  if (rincian.length > 15) barang.push('dan ' + (rincian.length - 15) + ' barang lain');
  const teks = ['Halo ' + atur.nama_toko + ', saya ' + pesanan.nama + '. Saya baru memesan di toko online.', '',
    'Nomor pesanan: ' + pesanan.id].concat(barang, ['Subtotal: ' + rupiah_(pesanan.total), '', 'Alamat: ' + pesanan.alamat, '',
    'Mohon info ongkos kirim dan cara pembayarannya.']).join('\n');
  return { ok: true, id: pesanan.id, total: pesanan.total, tautan: 'https://wa.me/' + atur.whatsapp + '?text=' + encodeURIComponent(teks) };
}
