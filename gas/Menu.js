/* Menu "Lutfia Shop" di spreadsheet.
   Google hanya bisa memanggil fungsi yang namanya terbuka, jadi pengunjung toko juga bisa mencobanya.
   Karena itu SpreadsheetApp.getUi() selalu di baris pertama: dari web app panggilan itu gagal,
   sehingga sisanya tidak pernah berjalan. tests/menu.test.mjs memeriksa setiap perintah. */

function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('Lutfia Shop')
    .addItem('Buka toko dan admin', 'menuTautan')
    .addItem('Ringkasan penjualan', 'menuRingkasan')
    .addSeparator()
    .addSubMenu(ui.createMenu('Pesanan terpilih')
      .addItem('Tandai Diproses', 'menuPesananDiproses')
      .addItem('Tandai Selesai', 'menuPesananSelesai')
      .addItem('Tandai Batal', 'menuPesananBatal')
      .addSeparator()
      .addItem('Hubungi lewat WhatsApp', 'menuPesananWhatsapp'))
    .addSubMenu(ui.createMenu('Produk terpilih')
      .addItem('Tampilkan di toko', 'menuProdukTampil')
      .addItem('Sembunyikan dari toko', 'menuProdukSembunyi')
      .addSeparator()
      .addItem('Jadikan unggulan', 'menuProdukUnggul')
      .addItem('Batalkan unggulan', 'menuProdukBiasa'))
    .addSeparator()
    .addItem('Pengaturan toko', 'menuPengaturan')
    .addItem('Atur paket', 'menuPaket')
    .addSeparator()
    .addItem('Buat laporan bulanan', 'menuLaporan')
    .addItem('Periksa data', 'menuPeriksa')
    .addItem('Rapikan tabel', 'menuRapikan')
    .addItem('Cadangkan data', 'menuCadangkan')
    .addSeparator()
    .addSubMenu(ui.createMenu('Keamanan')
      .addItem('Atur kata sandi admin', 'aturSandiAdmin')
      .addItem('Keluarkan semua perangkat', 'menuKeluarkanSemua'))
    .addToUi();
}

/* ---------- Jendela ---------- */

/** bisaSimpan: jendela mendapat sesi admin, supaya bisa memanggil adminPanggil. */
function jendela_(ui, judul, mode, isi, tinggi, bisaSimpan) {
  const data = { mode: mode, isi: isi };
  if (bisaSimpan) data.token = buatSesi_();
  const html = HtmlService.createHtmlOutputFromFile('menu').getContent().replace('"__DATA_MENU__"', function () { return jsonHalaman_(data); });
  ui.showModalDialog(HtmlService.createHtmlOutput(html).setWidth(580).setHeight(tinggi), judul);
}

function kabari_(teks) { SpreadsheetApp.getActiveSpreadsheet().toast(teks, 'Lutfia Shop', 6); }

function yakin_(ui, judul, teks) { return ui.alert(judul, teks, ui.ButtonSet.YES_NO) === ui.Button.YES; }

function menuTautan() {
  const ui = SpreadsheetApp.getUi();
  const aplikasi = alamatAplikasi_();
  jendela_(ui, 'Buka toko dan admin', 'tautan', { toko: alamatToko_(), admin: aplikasi && aplikasi + '?hal=admin' }, 300);
}

function menuRingkasan() {
  const ui = SpreadsheetApp.getUi();
  const sumber = sumberPenjualan_();
  const rentang = [['Hari ini', 1], ['7 hari', 7], ['30 hari', 30]].map(function (r) {
    const h = penjualanTerakhir_(r[1], sumber);
    return { nama: r[0], omzet: h.omzet, selesai: h.selesai, masuk: h.masuk, barang: h.barang, baru: h.baru };
  });
  jendela_(ui, 'Ringkasan penjualan', 'ringkasan', {
    baru: rentang[0].baru, terlaris: rentang[2].barang.slice(0, 5),
    rentang: rentang.map(function (r) { return { nama: r.nama, omzet: r.omzet, selesai: r.selesai, masuk: r.masuk }; }),
  }, 480);
}

function menuPengaturan() {
  const ui = SpreadsheetApp.getUi();
  jendela_(ui, 'Pengaturan toko', 'pengaturan', { pengaturan: bacaPengaturan_() }, 620, true);
}

function menuPaket() {
  const ui = SpreadsheetApp.getUi();
  const produk = bacaProduk_().map(function (p) { return { id: p.id, nama: p.nama, kategori: p.kategori, harga: p.harga, tampil: layakTampil_(p) }; });
  jendela_(ui, 'Atur paket', 'paket', { paket: bacaPaket_(), produk: produk, kategori: KATEGORI_ }, 560, true);
}

function menuLaporan() {
  const ui = SpreadsheetApp.getUi();
  jendela_(ui, 'Buat laporan bulanan', 'laporan', { bulan: daftarBulan_() }, 320, true);
}

function menuPeriksa() {
  const ui = SpreadsheetApp.getUi();
  jendela_(ui, 'Periksa data', 'periksa', { masalah: periksaData_() }, 480);
}

function menuRapikan() {
  SpreadsheetApp.getUi();
  kabari_('Merapikan tabel…');
  rapikan_();
  kabari_('Tabel sudah rapi.');
}

function menuCadangkan() {
  const ui = SpreadsheetApp.getUi();
  kabari_('Membuat cadangan…');
  jendela_(ui, 'Cadangkan data', 'cadangan', cadangkan_(), 280);
}

function menuKeluarkanSemua() {
  const ui = SpreadsheetApp.getUi();
  if (!yakin_(ui, 'Keluarkan semua perangkat?', 'Semua yang sedang masuk di halaman admin harus memasukkan kata sandi lagi. Kata sandinya tidak berubah.')) return;
  akhiriSemuaSesi_();
  kabari_('Semua perangkat sudah dikeluarkan.');
}

/* ---------- Baris yang diblok ---------- */

/** Baris tabel yang diblok pemilik, atau null setelah memberi petunjuk. Baris yang tersembunyi filter tidak ikut. */
function barisTerpilih_(ui, tab) {
  const lembar = SpreadsheetApp.getActiveSheet();
  const nomor = new Set();
  if (lembar.getName() === tab) {
    const daftar = lembar.getActiveRangeList();
    const akhir = lembar.getLastRow();
    (daftar ? daftar.getRanges() : []).forEach(function (r) {
      for (let n = Math.max(2, r.getRow()); n <= Math.min(akhir, r.getLastRow()); n += 1) {
        if (!lembar.isRowHiddenByFilter(n) && !lembar.isRowHiddenByUser(n)) nomor.add(n);
      }
    });
  }
  const dipilih = nomor.size ? baca_(tab).baris.filter(function (r) { return nomor.has(r._n) && r.id !== ''; }) : [];
  if (dipilih.length) return dipilih;
  ui.alert('Buka tab ' + tab + ', blok satu atau beberapa baris, lalu pilih menu ini lagi.');
  return null;
}

function menuPesananDiproses() { tandaiPesanan_(SpreadsheetApp.getUi(), 'Diproses'); }
function menuPesananSelesai() { tandaiPesanan_(SpreadsheetApp.getUi(), 'Selesai'); }
function menuPesananBatal() { tandaiPesanan_(SpreadsheetApp.getUi(), 'Batal'); }

function tandaiPesanan_(ui, status) {
  const dipilih = barisTerpilih_(ui, 'Pesanan');
  if (!dipilih) return;
  const perlu = dipilih.filter(function (r) { return r.status !== status; });
  if (!perlu.length) { kabari_('Pesanan yang dipilih sudah ' + status + '.'); return; }
  if (perlu.length > 1 && !yakin_(ui, 'Tandai ' + status + '?', perlu.length + ' pesanan akan berubah menjadi ' + status + '.')) return;
  const n = ubahStatus_(perlu.map(function (r) { return r.id; }), status);
  kabari_(n + ' pesanan sekarang ' + status + '.');
}

function menuPesananWhatsapp() {
  const ui = SpreadsheetApp.getUi();
  const dipilih = barisTerpilih_(ui, 'Pesanan');
  if (!dipilih) return;
  const toko = bacaPengaturan_().nama_toko;
  const daftar = dipilih.slice(0, 30).map(function (r) {
    const wa = rapikanWa_(r.whatsapp);
    const teks = 'Halo ' + r.nama + ', ini ' + toko + ' tentang pesanan ' + r.id + '.';
    return { id: String(r.id), nama: String(r.nama), status: String(r.status), tautan: wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(teks) : '' };
  });
  jendela_(ui, 'Hubungi pembeli', 'whatsapp', { daftar: daftar, lebih: dipilih.length - daftar.length }, 420);
}

function menuProdukTampil() { ubahProduk_(SpreadsheetApp.getUi(), 'tampil', true, 'ditampilkan di toko'); }
function menuProdukSembunyi() { ubahProduk_(SpreadsheetApp.getUi(), 'tampil', false, 'disembunyikan dari toko'); }
function menuProdukUnggul() { ubahProduk_(SpreadsheetApp.getUi(), 'unggulan', true, 'menjadi unggulan'); }
function menuProdukBiasa() { ubahProduk_(SpreadsheetApp.getUi(), 'unggulan', false, 'bukan unggulan lagi'); }

function ubahProduk_(ui, kolom, nilai, sebutan) {
  bacaProduk_(); /* melengkapi id baris yang baru diketik */
  const dipilih = barisTerpilih_(ui, 'Produk');
  if (!dipilih) return;
  if (dipilih.length > 1 && !yakin_(ui, 'Ubah ' + dipilih.length + ' barang?', dipilih.length + ' barang akan ' + sebutan + '.')) return;
  const ids = dipilih.map(function (r) { return r.id; });
  const isi = { diubah: formatWaktu_(new Date()) };
  isi[kolom] = nilai;
  kunciTulis_(function () {
    const tabel = baca_('Produk');
    ubahBanyak_(tabel, tabel.baris.filter(function (r) { return ids.includes(r.id); }).map(function (r) { return r._n; }), isi);
  });
  lupakanToko_();
  kabari_(dipilih.length + ' barang ' + sebutan + '.');
}
