/* Perawatan spreadsheet dari menu: periksa data, rapikan tabel, cadangkan. */

const FORMAT_RP_ = '"Rp"#,##0';
const WARNA_STATUS_ = { Baru: '#F9B3C8', Diproses: '#FFF0F5', Selesai: '#DDF3E4', Batal: '#EFEFEF' };

/** Lebar kolom dalam piksel; uang, centang, pilihan, bungkus, dan sembunyi memuat nama kolom. */
const TATA_ = {
  'Produk': {
    lebar: { id: 110, nama: 180, kategori: 110, harga: 110, deskripsi: 320, foto: 160, dibuat: 150, diubah: 150 },
    uang: ['harga'], centang: ['unggulan', 'tampil'], bungkus: ['deskripsi'], pilihan: { kategori: function () { return KATEGORI_.map(function (k) { return k.id; }); } },
  },
  'Pesanan': {
    lebar: { id: 130, waktu: 150, nama: 170, whatsapp: 130, alamat: 280, total: 110, status: 100, diubah: 150 },
    uang: ['total'], bungkus: ['alamat'], sembunyi: ['kunci'], pilihan: { status: function () { return STATUS_; } },
  },
  'Rincian Pesanan': { lebar: { pesanan_id: 130, produk_id: 110, nama: 180, harga: 110, subtotal: 110 }, uang: ['harga', 'subtotal'] },
  'Paket': { lebar: { nama: 170, teks: 300, isi: 220 }, centang: ['tampil'], bungkus: ['teks'], sembunyi: ['id'] },
  'Pengaturan': { lebar: { kunci: 130, nilai: 280, keterangan: 340 }, bungkus: ['nilai', 'keterangan'] },
};

function gayaKepala_(rentang) {
  return rentang.setFontWeight('bold').setBackground('#F9B3C8').setFontColor('#5E1B39');
}

/** Hanya tampilan. Isi yang berubah cuma teks seperti "ya" di kolom centang, yang menjadi TRUE. */
function rapikan_() {
  kunciTulis_(function () {
    aturBahasa_(SpreadsheetApp.getActiveSpreadsheet());
    Object.keys(TATA_).forEach(function (nama) { rapikanTab_(baca_(nama), TATA_[nama]); });
  });
}

function rapikanTab_(tabel, tata) {
  const lembar = tabel.lembar;
  const nomor = function (k) { return tabel.kepala.indexOf(k) + 1; };
  /* Sampai baris paling bawah lembar, supaya baris yang datang nanti ikut rapi. */
  const kolom = function (k) { return lembar.getRange(2, nomor(k), Math.max(1, lembar.getMaxRows() - 1), 1); };
  gayaKepala_(lembar.getRange(1, 1, 1, tabel.kepala.length));
  lembar.setFrozenRows(1);
  lembar.getRange(2, 1, Math.max(1, lembar.getMaxRows() - 1), tabel.kepala.length).setVerticalAlignment('top');
  Object.keys(tata.lebar).forEach(function (k) { lembar.setColumnWidth(nomor(k), tata.lebar[k]); });
  (tata.uang || []).forEach(function (k) { kolom(k).setNumberFormat(FORMAT_RP_); });
  (tata.bungkus || []).forEach(function (k) { kolom(k).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP); });
  (tata.sembunyi || []).forEach(function (k) { lembar.hideColumns(nomor(k)); });
  Object.keys(tata.pilihan || {}).forEach(function (k) {
    kolom(k).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(tata.pilihan[k](), true).setAllowInvalid(true).build());
  });
  if (tabel.baris.length) {
    const akhir = lembar.getLastRow();
    (tata.centang || []).forEach(function (k) {
      /* insertCheckboxes() bisa mengosongkan isinya, jadi yang dipasang hanya aturan centangnya. */
      const rentang = lembar.getRange(2, nomor(k), akhir - 1, 1);
      const berisi = new Map(tabel.baris.map(function (r) { return [r._n, benar_(r[k], k === 'tampil')]; }));
      rentang.setValues(rentang.getValues().map(function (v, i) { return [berisi.has(i + 2) ? berisi.get(i + 2) : v[0]]; }));
      rentang.setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
    });
  }
  if (tata.pilihan && tata.pilihan.status) warnaiStatus_(lembar, nomor('status'), kolom('status'));
}

/** Aturan warna buatan pemilik di kolom lain tetap ada. */
function warnaiStatus_(lembar, n, rentang) {
  const lain = lembar.getConditionalFormatRules().filter(function (a) {
    return !a.getRanges().every(function (r) { return r.getColumn() === n && r.getLastColumn() === n; });
  });
  lembar.setConditionalFormatRules(lain.concat(STATUS_.map(function (s) {
    return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(s).setBackground(WARNA_STATUS_[s]).setFontColor('#5E1B39').setRanges([rentang]).build();
  })));
}

/** Spreadsheet baru tanpa kode, privat di Drive pemilik. */
function cadangkan_() {
  const buku = SpreadsheetApp.getActiveSpreadsheet();
  const nama = 'Lutfia Shop - Cadangan ' + formatWaktu_(new Date()).slice(0, 16).replace(':', '.');
  const salinan = SpreadsheetApp.create(nama);
  salinan.setSpreadsheetTimeZone(ZONA_);
  aturBahasa_(salinan);
  const kosong = salinan.getSheets()[0].setName('kosong-' + idBaru_(''));
  buku.getSheets().forEach(function (l) { l.copyTo(salinan).setName(l.getName()); });
  salinan.deleteSheet(kosong);
  return { nama: nama, url: salinan.getUrl() };
}

/** Daftar { tab, baris, pesan }. Tidak mengubah isi spreadsheet. */
function periksaData_() {
  const masalah = [];
  const catat = function (tab, baris, pesan) { masalah.push({ tab: tab, baris: baris, pesan: pesan }); };
  const kembar = function (tab, baris) {
    const lihat = new Map();
    baris.forEach(function (r) {
      if (r.id === '') return;
      if (lihat.has(r.id)) catat(tab, r._n, 'ID "' + r.id + '" sama dengan baris ' + lihat.get(r.id) + '. Kosongkan sel ID ini supaya dibuatkan yang baru.');
      else lihat.set(r.id, r._n);
    });
  };

  const produk = baca_('Produk').baris;
  const peta = new Map();
  produk.forEach(function (r) {
    const p = rapikanProduk_(r);
    peta.set(p.id, p);
    if (!p.nama) catat('Produk', r._n, 'Nama barang kosong, jadi tidak tampil di toko.');
    if (p.harga <= 0) catat('Produk', r._n, 'Harga kosong, jadi tidak tampil di toko.');
    else if (p.harga < 1000) catat('Produk', r._n, 'Harganya hanya ' + rupiah_(p.harga) + '. Pastikan titik ribuannya benar.');
    if (!p.kategori) catat('Produk', r._n, 'Kategori tidak dikenal, jadi tidak tampil di toko. Pilih ' + KATEGORI_.map(function (k) { return k.id; }).join(', ') + '.');
    if (!p.foto) catat('Produk', r._n, 'Foto belum ada atau alamatnya salah. Unggah lewat halaman admin.');
  });
  kembar('Produk', produk);

  baca_('Paket').baris.forEach(function (r) {
    const p = rapikanPaket_(r);
    if (!p.nama) catat('Paket', r._n, 'Nama paket kosong, jadi tidak tampil di toko.');
    if (p.isi.length !== ISI_PAKET_) catat('Paket', r._n, 'Isinya ' + p.isi.length + ' barang, seharusnya ' + ISI_PAKET_ + '.');
    p.isi.forEach(function (id) {
      const b = peta.get(id);
      if (!b) catat('Paket', r._n, 'Barang "' + id + '" tidak ada, jadi paket tidak tampil di toko.');
      else if (!layakTampil_(b)) catat('Paket', r._n, (b.nama || id) + ' tidak tampil di toko, jadi paket ini juga tidak tampil.');
    });
  });

  const jumlah = new Map();
  baca_('Rincian Pesanan').baris.forEach(function (r) { jumlah.set(r.pesanan_id, (jumlah.get(r.pesanan_id) || 0) + angka_(r.subtotal)); });
  const pesanan = baca_('Pesanan').baris;
  pesanan.forEach(function (r) {
    if (!STATUS_.includes(r.status)) catat('Pesanan', r._n, 'Status "' + r.status + '" tidak dikenal, jadi tidak terhitung. Pilih ' + STATUS_.join(', ') + '.');
    if (angka_(r.total) !== (jumlah.get(r.id) || 0)) catat('Pesanan', r._n, 'Total tidak sama dengan jumlah rinciannya, ' + rupiah_(jumlah.get(r.id) || 0) + '.');
  });
  kembar('Pesanan', pesanan);

  const barisAtur = new Map(baca_('Pengaturan').baris.map(function (r) { return [r.kunci, r._n]; }));
  const atur = bacaPengaturan_();
  if (!atur.whatsapp) catat('Pengaturan', barisAtur.get('whatsapp') || 0, 'Nomor WhatsApp kosong atau salah, jadi toko tidak menerima pesanan.');
  if (!atur.wilayah) catat('Pengaturan', barisAtur.get('wilayah') || 0, 'Daerah kirim kosong.');
  if (atur.label_contoh) catat('Pengaturan', barisAtur.get('label_contoh') || 0, 'Toko masih menulis bahwa produk dan harga adalah contoh.');
  return masalah;
}
