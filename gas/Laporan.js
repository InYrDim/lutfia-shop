/* Hitungan penjualan untuk dashboard, ringkasan menu, dan laporan bulanan. */

const BULAN_ = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

function hariIni_() { return formatWaktu_(new Date()).slice(0, 10); }

/** Tanggal ditulis yyyy-MM-dd dan dihitung sebagai UTC, supaya tidak bergeser oleh zona waktu. */
function geserTanggal_(tanggal, hari) {
  const b = tanggal.split('-').map(Number);
  return new Date(Date.UTC(b[0], b[1] - 1, b[2] + hari)).toISOString().slice(0, 10);
}

function sumberPenjualan_() { return { pesanan: baca_('Pesanan').baris, rincian: baca_('Rincian Pesanan').baris }; }

function penjualanTerakhir_(hari, sumber) {
  const kini = hariIni_();
  return hitungPenjualan_(geserTanggal_(kini, 1 - hari), kini, sumber || sumberPenjualan_());
}

/**
 * Dari tanggal sampai tanggal, keduanya ikut. Omzet, harian, dan barang hanya dari pesanan Selesai;
 * masuk = semua kecuali Batal; baru = semua pesanan Baru tanpa melihat tanggal.
 */
function hitungPenjualan_(dari, sampai, sumber) {
  const hasil = { omzet: 0, selesai: 0, masuk: 0, batal: 0, baru: 0, harian: [], barang: [] };
  for (let t = dari; t <= sampai; t = geserTanggal_(t, 1)) hasil.harian.push({ tanggal: t, omzet: 0, pesanan: 0 });
  const perTanggal = new Map(hasil.harian.map(function (h) { return [h.tanggal, h]; }));
  const selesai = new Set();
  sumber.pesanan.forEach(function (r) {
    if (r.status === 'Baru') hasil.baru += 1;
    const h = perTanggal.get(teksWaktu_(r.waktu).slice(0, 10));
    if (!h) return;
    if (r.status === 'Batal') { hasil.batal += 1; return; }
    hasil.masuk += 1;
    if (r.status !== 'Selesai') return;
    const total = angka_(r.total);
    hasil.selesai += 1;
    hasil.omzet += total;
    h.omzet += total;
    h.pesanan += 1;
    selesai.add(r.id);
  });
  const barang = new Map();
  sumber.rincian.forEach(function (r) {
    if (!selesai.has(r.pesanan_id)) return;
    const b = barang.get(r.produk_id) || { id: String(r.produk_id), nama: '', jumlah: 0, omzet: 0 };
    b.nama = String(r.nama);
    b.jumlah += angka_(r.jumlah);
    b.omzet += angka_(r.subtotal);
    barang.set(r.produk_id, b);
  });
  hasil.barang = Array.from(barang.values()).sort(function (a, b) { return b.jumlah - a.jumlah || b.omzet - a.omzet; });
  return hasil;
}

function namaBulan_(kode) { return BULAN_[Number(kode.slice(5)) - 1] + ' ' + kode.slice(0, 4); }

/** Bulan yang punya pesanan, ditambah bulan ini. Terbaru dulu. */
function daftarBulan_() {
  const kode = new Set([hariIni_().slice(0, 7)]);
  baca_('Pesanan').baris.forEach(function (r) {
    const b = teksWaktu_(r.waktu).slice(0, 7);
    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(b)) kode.add(b);
  });
  return Array.from(kode).sort().reverse().map(function (k) { return { kode: k, nama: namaBulan_(k) }; });
}

/** Mengembalikan ada: true, tanpa mengubah apa pun, bila laporannya sudah ada dan belum boleh ditimpa. */
function adminBuatLaporan_(data) {
  const bulan = String(data.bulan);
  const kini = hariIni_();
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(bulan) || bulan > kini.slice(0, 7)) throw new Error('Pilih bulan laporan.');
  const nama = 'Laporan ' + bulan;
  const akhir = new Date(Date.UTC(Number(bulan.slice(0, 4)), Number(bulan.slice(5)), 0)).toISOString().slice(0, 10);
  const h = hitungPenjualan_(bulan + '-01', akhir < kini ? akhir : kini, sumberPenjualan_());
  return kunciTulis_(function () {
    const buku = SpreadsheetApp.getActiveSpreadsheet();
    let lembar = buku.getSheetByName(nama);
    if (lembar && data.timpa !== true) return { nama: nama, ada: true };
    if (lembar) lembar.clear();
    else lembar = buku.insertSheet(nama, buku.getNumSheets());
    tulisLaporan_(lembar, bulan, h);
    return { nama: nama, ada: false };
  });
}

function tulisLaporan_(lembar, bulan, h) {
  const ringkas = [['Omzet', h.omzet], ['Pesanan selesai', h.selesai], ['Pesanan masuk', h.masuk], ['Pesanan batal', h.batal],
    ['Rata-rata per pesanan', h.selesai ? Math.round(h.omzet / h.selesai) : 0]];
  const baris = [['Laporan penjualan ' + namaBulan_(bulan)], ['Dibuat ' + formatWaktu_(new Date()).slice(0, 16) + '. Omzet dan barang hanya dari pesanan Selesai.'], []]
    .concat(ringkas, [[], ['Tanggal', 'Pesanan selesai', 'Omzet', '', 'Barang', 'Terjual', 'Omzet']]);
  const kepala = baris.length;
  for (let i = 0; i < Math.max(h.harian.length, h.barang.length); i += 1) {
    const d = h.harian[i], b = h.barang[i];
    baris.push((d ? [d.tanggal, d.pesanan, d.omzet] : ['', '', '']).concat([''], b ? [b.nama, b.jumlah, b.omzet] : ['', '', '']));
  }
  const isi = baris.map(function (b) { return [0, 1, 2, 3, 4, 5, 6].map(function (i) { return sel_(b[i]); }); });
  lembar.getRange(1, 1, isi.length, 7).setValues(isi).setVerticalAlignment('top');
  lembar.getRange(1, 1, 1, 1).setFontWeight('bold').setFontSize(14);
  [[4, 2], [8, 2]].forEach(function (s) { lembar.getRange(s[0], s[1], 1, 1).setNumberFormat(FORMAT_RP_); });
  [1, 5].forEach(function (k) { gayaKepala_(lembar.getRange(kepala, k, 1, 3)); });
  [3, 7].forEach(function (k) { lembar.getRange(kepala + 1, k, Math.max(1, isi.length - kepala), 1).setNumberFormat(FORMAT_RP_); });
  [170, 130, 130, 30, 220, 90, 130].forEach(function (l, i) { lembar.setColumnWidth(i + 1, l); });
}
