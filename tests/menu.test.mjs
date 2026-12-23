import test from 'node:test';
import assert from 'node:assert/strict';
import { buatGas } from './gas-palsu.mjs';

const potret = (gas) => JSON.stringify([...gas.lembar].map(([n, l]) => [n, l.isi]));
const dataJendela = (h) => JSON.parse(/const DATA_MENU = (.*);<\/script>/.exec(h.jendela.html)[1]);

/** Toko dengan nomor WhatsApp dan tiga pesanan di baris 2 sampai 4. */
function siap({ jam } = {}) {
  const gas = buatGas({ jam });
  gas.panggil('ambilToko');
  const { token, isi } = dataJendela(gas.jalankanMenu('menuPengaturan'));
  const admin = (aksi, data) => gas.panggil('adminPanggil', token, aksi, data);
  admin('simpanPengaturan', { ...isi.pengaturan, whatsapp: '081234567890' });
  const pesan = (n = 1, nama = 'Siti') => gas.panggil('buatPesanan', {
    kunci: 'kunci-' + Math.random().toString(36).slice(2).padEnd(14, '0'), nama, wa: '081311112222', alamat: 'Timika', isi: [{ id: 'teko', n }], total: 129000 * n,
  }).id;
  const ids = [pesan(1), pesan(2, 'Budi'), pesan(3, 'Ani')];
  return { gas, admin, token, pesan, ids };
}
const status = (gas) => gas.baris('Pesanan').map((p) => p.status);

test('setiap perintah menu punya fungsi, dan tidak satu pun bisa dijalankan pengunjung', () => {
  const { gas } = siap();
  gas.pilih('Pesanan', [2, 4]);
  const menu = gas.bukaMenu();
  assert.ok(menu.length >= 18, String(menu.length));
  assert.ok(menu.some((m) => m.judul === 'Pengaturan toko'));
  const sebelum = potret(gas);
  for (const { fungsi } of menu) {
    assert.equal(typeof gas.konteks[fungsi], 'function', fungsi);
    assert.throws(() => gas.panggil(fungsi), /getUi/, fungsi);
  }
  assert.equal(potret(gas), sebelum);
  assert.equal(gas.cadangan.length, 0);
});

test('status banyak pesanan sekaligus, baris tersembunyi dan judul tidak ikut', () => {
  const { gas } = siap();
  gas.lembar.get('Pesanan').tersembunyi.add(3);
  gas.pilih('Pesanan', [1, 900]);
  const h = gas.jalankanMenu('menuPesananSelesai');
  assert.match(h.kotak[0], /2 pesanan/);
  assert.deepEqual(status(gas), ['Selesai', 'Baru', 'Selesai']);
  assert.match(h.kabar.at(-1), /2 pesanan/);
});

test('konfirmasi ditolak: tidak ada yang berubah', () => {
  const { gas } = siap();
  gas.pilih('Pesanan', [2, 3], [4, 4]);
  gas.jalankanMenu('menuPesananBatal', { setuju: false });
  assert.deepEqual(status(gas), ['Baru', 'Baru', 'Baru']);
});

test('satu baris langsung diubah; tab yang salah atau tanpa pilihan hanya memberi petunjuk', () => {
  const { gas } = siap();
  gas.pilih('Pesanan', [3, 3]);
  assert.equal(gas.jalankanMenu('menuPesananDiproses').kotak.length, 0);
  assert.deepEqual(status(gas), ['Baru', 'Diproses', 'Baru']);
  gas.pilih('Produk', [2, 2]);
  assert.match(gas.jalankanMenu('menuPesananSelesai').kotak[0], /tab Pesanan/);
  gas.pilih('Pesanan', [1, 1]);
  assert.match(gas.jalankanMenu('menuPesananSelesai').kotak[0], /tab Pesanan/);
  assert.deepEqual(status(gas), ['Baru', 'Diproses', 'Baru']);
});

test('WhatsApp pesanan terpilih', () => {
  const { gas, ids } = siap();
  gas.pilih('Pesanan', [2, 3]);
  const { isi } = dataJendela(gas.jalankanMenu('menuPesananWhatsapp'));
  assert.deepEqual(isi.daftar.map((p) => p.id), ids.slice(0, 2));
  assert.ok(isi.daftar[1].tautan.startsWith('https://wa.me/6281311112222?text=Halo%20Budi'));
});

test('produk terpilih: sembunyikan, tampilkan, unggulan, dan toko langsung ikut', () => {
  const { gas } = siap();
  const ada = (id) => gas.panggil('ambilToko').produk.find((p) => p.id === id);
  gas.pilih('Produk', [2, 3]);
  gas.jalankanMenu('menuProdukSembunyi');
  assert.ok(!ada('teko') && !ada('lipstik') && ada('minyak'));
  gas.jalankanMenu('menuProdukTampil');
  gas.pilih('Produk', [6, 6]);
  gas.jalankanMenu('menuProdukUnggul');
  assert.equal(ada('panci').unggulan, true);
  gas.jalankanMenu('menuProdukBiasa');
  assert.equal(ada('panci').unggulan, false);
  assert.ok(ada('teko'));
});

test('jendela menu bekerja sebelum kata sandi ada, dan sesinya bisa dicabut', () => {
  const { gas, admin, token } = siap();
  assert.equal(gas.properti.has('sandi_admin'), false);
  assert.equal(admin('awal').pengaturan.whatsapp, '6281234567890');
  gas.jalankanMenu('menuKeluarkanSemua', { setuju: false });
  assert.ok(admin('awal'));
  gas.jalankanMenu('menuKeluarkanSemua');
  assert.throws(() => gas.panggil('adminPanggil', token, 'awal'), /SESI/);
});

test('jendela yang hanya menampilkan data tidak membawa sesi', () => {
  const { gas } = siap();
  for (const f of ['menuTautan', 'menuRingkasan', 'menuPeriksa', 'menuCadangkan']) assert.equal(dataJendela(gas.jalankanMenu(f)).token, undefined, f);
});

test('jendela menu aman dari isi tabel yang berbahaya', () => {
  const { gas, pesan } = siap();
  pesan(1, '</script><script>alert(1)</script>');
  gas.pilih('Pesanan', [5, 5]);
  assert.ok(!gas.jalankanMenu('menuPesananWhatsapp').jendela.html.includes('</script><script>alert(1)'));
});

test('tautan: admin dibuka langsung di Apps Script, bukan lewat halaman coating', () => {
  const { gas } = siap();
  const { isi } = dataJendela(gas.jalankanMenu('menuTautan'));
  assert.ok(isi.toko.startsWith('https://'));
  assert.match(isi.admin, /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec\?hal=admin$/);
});

test('paket: baris lama mendapat id, lalu tambah, ubah, hapus', () => {
  const { gas, admin } = siap();
  const awal = dataJendela(gas.jalankanMenu('menuPaket')).isi.paket;
  assert.equal(awal.length, 3);
  assert.ok(awal.every((p) => p.id));
  assert.equal(new Set(awal.map((p) => p.id)).size, 3);
  const baru = { nama: 'Sarapan', teks: 'Untuk pagi.', isi: ['telur', 'mug', 'beras'], tampil: true };
  const { paket } = admin('simpanPaket', baru);
  const p = paket.at(-1);
  assert.ok(gas.panggil('ambilToko').paket.some((x) => x.nama === 'Sarapan'));
  admin('simpanPaket', { ...p, nama: 'Sarapan pagi', tampil: false });
  assert.ok(!gas.panggil('ambilToko').paket.some((x) => x.nama.startsWith('Sarapan')));
  assert.equal(gas.baris('Paket').at(-1).nama, 'Sarapan pagi');
  assert.equal(admin('hapusPaket', { id: p.id }).paket.length, 3);
  assert.throws(() => admin('hapusPaket', { id: p.id }), /tidak ditemukan/i);
  assert.throws(() => admin('simpanPaket', { ...baru, nama: ' ' }), /nama/i);
  for (const isi of [['telur'], ['telur', 'telur', 'mug'], ['telur', 'mug', 'tidak-ada'], null, 'telur,mug,beras']) assert.throws(() => admin('simpanPaket', { ...baru, isi }), /3 barang/i);
});

test('tab Paket versi lama, tanpa kolom id dan tanpa kolom cadangan, tetap terbaca', () => {
  const { gas } = siap();
  const l = gas.lembar.get('Paket');
  const k = l.isi[0].indexOf('id');
  l.isi.forEach((b) => b.splice(k, 1));
  l.maksKolom = l.isi[0].length;
  const { paket } = dataJendela(gas.jalankanMenu('menuPaket')).isi;
  assert.equal(paket.length, 3);
  assert.ok(paket.every((p) => p.id && p.isi.length === 3));
  assert.deepEqual(l.isi[0], ['nama', 'teks', 'isi', 'tampil', 'id']);
});

test('ringkasan: hari ini, 7 hari, 30 hari', () => {
  let kini = new Date('2026-12-03T03:00:00Z');
  const { gas } = siap({ jam: () => kini });
  gas.pilih('Pesanan', [2, 4]);
  gas.jalankanMenu('menuPesananSelesai');
  kini = new Date('2026-12-23T03:00:00Z');
  const { isi } = dataJendela(gas.jalankanMenu('menuRingkasan'));
  assert.deepEqual(isi.rentang.map((r) => [r.nama, r.omzet, r.selesai]), [['Hari ini', 0, 0], ['7 hari', 0, 0], ['30 hari', 774000, 3]]);
  assert.equal(isi.terlaris[0].nama, 'Teko pink');
});

test('laporan bulanan: isi benar, tidak menimpa tanpa izin', () => {
  let kini = new Date('2026-11-30T16:00:00Z'); /* sudah 1 Desember di Timika */
  const { gas, pesan } = siap({ jam: () => kini });
  gas.pilih('Pesanan', [2, 3]);
  gas.jalankanMenu('menuPesananSelesai');
  gas.pilih('Pesanan', [4, 4]);
  gas.jalankanMenu('menuPesananBatal');
  kini = new Date('2026-12-23T03:00:00Z');
  pesan();
  const { isi, token } = dataJendela(gas.jalankanMenu('menuLaporan'));
  const admin = (aksi, data) => gas.panggil('adminPanggil', token, aksi, data);
  assert.deepEqual(isi.bulan, [{ kode: '2026-12', nama: 'Desember 2026' }]);
  assert.deepEqual(admin('buatLaporan', { bulan: '2026-12' }), { nama: 'Laporan 2026-12', ada: false });
  const l = gas.lembar.get('Laporan 2026-12').isi;
  assert.equal(l[0][0], 'Laporan penjualan Desember 2026');
  const nilai = (t) => l.find((b) => b[0] === t)?.[1];
  assert.equal(nilai('Omzet'), 387000);
  assert.equal(nilai('Pesanan selesai'), 2);
  assert.equal(nilai('Pesanan masuk'), 3);
  assert.equal(nilai('Pesanan batal'), 1);
  assert.equal(nilai('Rata-rata per pesanan'), 193500);
  assert.deepEqual(l.find((b) => b[0] === '2026-12-01').slice(0, 3), ['2026-12-01', 2, 387000]);
  assert.equal(l.filter((b) => /^2026-12-\d\d$/.test(b[0])).length, 23);
  assert.ok(l.some((b) => b[4] === 'Teko pink' && b[5] === 3 && b[6] === 387000));
  l[0][0] = 'Catatan saya';
  assert.deepEqual(admin('buatLaporan', { bulan: '2026-12' }), { nama: 'Laporan 2026-12', ada: true });
  assert.equal(l[0][0], 'Catatan saya');
  admin('buatLaporan', { bulan: '2026-12', timpa: true });
  assert.equal(gas.lembar.get('Laporan 2026-12').isi[0][0], 'Laporan penjualan Desember 2026');
  for (const bulan of ['2026-13', '2027-01', '../x', null]) assert.throws(() => admin('buatLaporan', { bulan }), /bulan/i);
});

test('periksa data: menemukan masalah tanpa mengubah isi', () => {
  const { gas } = siap();
  assert.deepEqual(dataJendela(gas.jalankanMenu('menuPeriksa')).isi.masalah.map((m) => m.tab), ['Pengaturan'], 'hanya label contoh');
  const produk = gas.lembar.get('Produk').isi, paket = gas.lembar.get('Paket').isi, pesanan = gas.lembar.get('Pesanan').isi;
  const k = (l, n) => l[0].indexOf(n);
  produk[1][k(produk, 'harga')] = '';
  produk[2][k(produk, 'harga')] = 79;
  produk[3][k(produk, 'kategori')] = 'mobil';
  produk[4][k(produk, 'foto')] = '';
  produk[5][k(produk, 'id')] = 'lilin';
  paket[1][k(paket, 'isi')] = 'panci, minyak, hantu';
  pesanan[1][k(pesanan, 'status')] = 'Beres';
  pesanan[2][k(pesanan, 'total')] = 5;
  const sebelum = potret(gas);
  const { masalah } = dataJendela(gas.jalankanMenu('menuPeriksa')).isi;
  const cari = (tab, baris, pola) => assert.ok(masalah.some((m) => m.tab === tab && m.baris === baris && pola.test(m.pesan)), `${tab} ${baris} ${pola}`);
  cari('Produk', 2, /harga/i);
  cari('Produk', 3, /ribuan/i);
  cari('Produk', 4, /kategori/i);
  cari('Produk', 5, /foto/i);
  cari('Produk', 6, /id/i);
  cari('Paket', 2, /hantu/);
  cari('Pesanan', 2, /status/i);
  cari('Pesanan', 3, /total/i);
  assert.equal(potret(gas), sebelum);
});

test('rapikan tabel: tidak mengubah isi selain "ya" menjadi centang', () => {
  const { gas } = siap();
  gas.jalankanMenu('menuPaket');
  const produk = gas.lembar.get('Produk').isi;
  const tampil = produk[0].indexOf('tampil');
  const sebelum = JSON.parse(potret(gas));
  produk[1][tampil] = 'ya';
  produk[2][tampil] = '';
  gas.jalankanMenu('menuRapikan');
  assert.deepEqual(JSON.parse(potret(gas)), sebelum);
  gas.lembar.get('Pesanan').aturan.push({ getRanges: () => [{ getColumn: () => 1, getLastColumn: () => 1 }], milikPemilik: true });
  gas.jalankanMenu('menuRapikan');
  const aturan = gas.lembar.get('Pesanan').aturan;
  assert.equal(aturan.length, 5, 'aturan status tidak bertumpuk');
  assert.ok(aturan.some((a) => a.milikPemilik));
});

test('cadangan: semua tab tersalin ke spreadsheet baru', () => {
  const { gas } = siap();
  const { isi } = dataJendela(gas.jalankanMenu('menuCadangkan'));
  const [b] = gas.cadangan;
  assert.deepEqual([...b.lembar.keys()].sort(), [...gas.lembar.keys()].sort());
  assert.deepEqual(b.lembar.get('Pesanan').isi, gas.lembar.get('Pesanan').isi);
  assert.match(isi.nama, /Cadangan \d{4}-\d\d-\d\d/);
  assert.equal(isi.url, b.getUrl());
});
