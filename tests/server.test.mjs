import test from 'node:test';
import assert from 'node:assert/strict';
import { buatGas } from './gas-palsu.mjs';

const SANDI = 'sandi-uji-lokal';
const FOTO_KECIL = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString('base64');

function siap({ wa = '0812-3456-7890', ...opsi } = {}) {
  const gas = buatGas(opsi);
  gas.aturSandi(SANDI);
  const { token } = gas.panggil('adminMasuk', SANDI);
  const admin = (aksi, data) => gas.panggil('adminPanggil', token, aksi, data);
  if (wa) admin('simpanPengaturan', { ...admin('awal').pengaturan, whatsapp: wa });
  return { gas, admin, token };
}
const pesanan = (ubah = {}) => ({
  kunci: 'kunci-' + Math.random().toString(36).slice(2).padEnd(12, '0'), nama: 'Siti', wa: '0813 1111 2222', alamat: 'Jalan Cenderawasih 1, Timika',
  isi: [{ id: 'teko', n: 2 }, { id: 'minyak', n: 1 }], total: 278000, ...ubah,
});

test('isi awal: 20 produk, 6 unggulan, 3 paket, pemesanan tertutup', () => {
  const t = buatGas().panggil('ambilToko');
  assert.equal(t.produk.length, 20);
  assert.equal(t.produk.filter((p) => p.unggulan).length, 6);
  assert.equal(t.paket.length, 3);
  assert.equal(t.toko.nama, 'Lutfia Shop');
  assert.equal(t.toko.wilayah, 'Timika');
  assert.equal(t.toko.contoh, true);
  assert.equal(t.toko.bisaPesan, false);
  assert.deepEqual(t.kategori.map((k) => k.id), ['rumah', 'dapur', 'kosmetik', 'dekor']);
});

test('isi awal tidak dibuat ulang setelah semua produk dihapus', () => {
  const { gas, admin } = siap();
  for (const p of admin('awal').produk) admin('hapusProduk', { id: p.id });
  assert.equal(gas.panggil('ambilToko').produk.length, 0);
});

test('halaman memuat data awal dan tidak bisa ditembus lewat nama produk', () => {
  const { gas, admin } = siap();
  admin('simpanProduk', { nama: '</script><script>alert(1)</script>', kategori: 'rumah', harga: 1000, tampil: true });
  const html = gas.konteks.doGet({ parameter: {} }).getContent();
  assert.ok(html.includes('"wilayah":"Timika"'));
  assert.ok(!html.includes('</script><script>alert(1)'));
  assert.ok(!gas.konteks.doGet({ parameter: { hal: 'admin' } }).getContent().includes('"wilayah":'));
});

test('hanya halaman toko yang boleh dibingkai situs lain; admin tidak', () => {
  const { gas } = siap();
  const bingkai = (hal) => gas.konteks.doGet({ parameter: hal ? { hal } : {} }).bingkai;
  assert.equal(bingkai(), 'ALLOWALL');
  assert.equal(bingkai('admin'), 'DEFAULT');
});

test('pesanan ditolak selama nomor WhatsApp toko kosong', () => {
  const { gas } = siap({ wa: '' });
  assert.throws(() => gas.panggil('buatPesanan', pesanan()), /belum menerima pesanan/i);
});

test('pesanan tersimpan dengan harga server dan tautan WhatsApp', () => {
  const { gas } = siap({ jam: () => new Date('2026-12-23T05:00:00Z') });
  const h = gas.panggil('buatPesanan', pesanan());
  assert.equal(h.ok, true);
  assert.equal(h.id, 'LS-261223-001');
  assert.equal(h.total, 278000);
  assert.ok(h.tautan.startsWith('https://wa.me/6281234567890?text='));
  assert.ok(decodeURIComponent(h.tautan).includes('LS-261223-001'));
  const [b] = gas.baris('Pesanan');
  assert.equal(b.status, 'Baru');
  assert.equal(b.whatsapp, '6281311112222');
  assert.equal(b.waktu, '2026-12-23 14:00:00');
  assert.deepEqual(gas.baris('Rincian Pesanan').map((r) => [r.produk_id, r.harga, r.jumlah, r.subtotal]), [['teko', 129000, 2, 258000], ['minyak', 20000, 1, 20000]]);
  assert.equal(gas.panggil('buatPesanan', pesanan()).id, 'LS-261223-002');
});

test('kunci yang sama hanya membuat satu pesanan, juga setelah tembolok kosong', () => {
  const { gas } = siap();
  const p = pesanan();
  const a = gas.panggil('buatPesanan', p);
  assert.deepEqual(gas.panggil('buatPesanan', p), a);
  assert.equal(gas.baris('Pesanan').length, 1);
});

test('harga berubah atau barang hilang: pesanan tidak dibuat, data terbaru dikirim', () => {
  const { gas, admin } = siap();
  const teko = admin('awal').produk.find((p) => p.id === 'teko');
  admin('simpanProduk', { ...teko, harga: 150000 });
  const ubah = gas.panggil('buatPesanan', pesanan());
  assert.equal(ubah.ok, false);
  assert.match(ubah.pesan, /harga/i);
  assert.equal(ubah.data.produk.find((p) => p.id === 'teko').harga, 150000);
  admin('hapusProduk', { id: 'teko' });
  const hilang = gas.panggil('buatPesanan', pesanan());
  assert.equal(hilang.ok, false);
  assert.match(hilang.pesan, /tidak tersedia/i);
  assert.equal(gas.lembar.get('Pesanan').getLastRow(), 1);
});

test('isian pesanan yang salah ditolak', () => {
  const { gas } = siap();
  const tolak = (ubah, pola) => assert.throws(() => gas.panggil('buatPesanan', pesanan(ubah)), pola);
  tolak({ nama: '  ' }, /nama/i);
  tolak({ wa: '123' }, /whatsapp/i);
  tolak({ alamat: '' }, /alamat/i);
  tolak({ isi: [] }, /keranjang/i);
  tolak({ isi: [{ id: 'teko', n: 0 }] }, /jumlah/i);
  tolak({ isi: [{ id: 'teko', n: 1.5 }] }, /jumlah/i);
  tolak({ isi: [{ id: 'teko', n: 100 }] }, /jumlah/i);
  tolak({ isi: [{ id: 'teko', n: 60 }, { id: 'teko', n: 60 }] }, /jumlah/i);
  tolak({ kunci: '' }, /muat ulang/i);
  tolak({ nama: 'a'.repeat(101) }, /nama/i);
  assert.throws(() => gas.panggil('buatPesanan', null), /tidak valid/i);
});

test('isian berawalan "=" tersimpan sebagai teks', () => {
  const { gas } = siap();
  gas.panggil('buatPesanan', pesanan({ nama: '=IMPORTXML("x")' }));
  assert.equal(gas.baris('Pesanan')[0].nama, '=IMPORTXML("x")');
});

test('banjir pesanan dibatasi', () => {
  const { gas } = siap();
  for (let i = 0; i < 40; i += 1) gas.panggil('buatPesanan', pesanan());
  assert.throws(() => gas.panggil('buatPesanan', pesanan()), /ramai/i);
});

test('nomor WhatsApp dirapikan ke bentuk yang sama', () => {
  const { gas } = siap();
  for (const n of ['081234567890', '+62 812-3456-7890', '6281234567890', 81234567890, '0062 81234567890']) {
    assert.equal(gas.konteks.rapikanWa_(n), '6281234567890', String(n));
  }
  assert.equal(gas.konteks.rapikanWa_('halo'), '');
});

test('login: sandi salah ditolak, terkunci setelah 10 kali, terbuka dengan sandi baru', () => {
  const gas = buatGas();
  assert.throws(() => gas.panggil('adminMasuk', 'apa saja'), /belum dibuat/i);
  gas.aturSandi(SANDI);
  for (let i = 0; i < 10; i += 1) assert.throws(() => gas.panggil('adminMasuk', 'salah'), /salah/i);
  assert.throws(() => gas.panggil('adminMasuk', SANDI), /terlalu banyak/i);
  gas.aturSandi('sandi-baru-123');
  assert.ok(gas.panggil('adminMasuk', 'sandi-baru-123').token);
});

test('sandi tidak tersimpan apa adanya dan tidak boleh pendek', () => {
  const gas = buatGas();
  gas.aturSandi('pendek');
  assert.throws(() => gas.panggil('adminMasuk', 'pendek'), /belum dibuat/i);
  gas.aturSandi(SANDI);
  assert.ok(![...gas.properti.values()].some((v) => v.includes(SANDI)));
});

test('aksi admin butuh sesi yang sah; ganti sandi dan keluar mengakhiri sesi', () => {
  const { gas, admin, token } = siap();
  for (const t of [null, '', 'ngawur', {}]) assert.throws(() => gas.panggil('adminPanggil', t, 'awal'), /SESI/);
  assert.throws(() => admin('constructor'), /tidak dikenal/i);
  assert.throws(() => admin('hapusSemua'), /tidak dikenal/i);
  gas.aturSandi('sandi-baru-123');
  assert.throws(() => gas.panggil('adminPanggil', token, 'awal'), /SESI/);
  const t2 = gas.panggil('adminMasuk', 'sandi-baru-123').token;
  gas.panggil('adminPanggil', t2, 'keluar');
  assert.throws(() => gas.panggil('adminPanggil', t2, 'awal'), /SESI/);
});

test('hanya fungsi yang disepakati bisa dipanggil pengunjung', () => {
  const { gas } = siap();
  const terbuka = Object.getOwnPropertyNames(gas.konteks).filter((n) => typeof gas.konteks[n] === 'function' && !n.endsWith('_') && !['Date'].includes(n)
    && !(n in globalThis));
  const menu = gas.bukaMenu().map((m) => m.fungsi);
  assert.deepEqual(terbuka.sort(), ['adminMasuk', 'adminPanggil', 'ambilToko', 'buatPesanan', 'doGet', 'onOpen', ...menu].sort());
});

test('produk: tambah dengan foto, sembunyikan, ganti foto, hapus', () => {
  const { gas, admin } = siap();
  const dasar = { nama: 'Wajan', kategori: 'rumah', harga: 90000, deskripsi: '', unggulan: false, tampil: true };
  const p = admin('simpanProduk', { ...dasar, fotoBaru: { tipe: 'image/jpeg', data: FOTO_KECIL } });
  assert.match(p.foto, /^drive:/);
  const idFoto = p.foto.slice(6);
  assert.deepEqual(gas.berkas.get(idFoto).izin, [{ role: 'reader', type: 'anyone' }]);
  assert.ok(gas.panggil('ambilToko').produk.some((x) => x.id === p.id));
  admin('simpanProduk', { ...p, tampil: false });
  assert.ok(!gas.panggil('ambilToko').produk.some((x) => x.id === p.id));
  const q = admin('simpanProduk', { ...p, fotoBaru: { tipe: 'image/png', data: Buffer.from([0x89, 0x50, 0x4e, 0x47, 1]).toString('base64') } });
  assert.notEqual(q.foto, p.foto);
  assert.equal(gas.berkas.get(idFoto).trashed, true);
  admin('hapusProduk', { id: p.id });
  assert.equal(gas.berkas.get(q.foto.slice(6)).trashed, true);
  assert.throws(() => admin('hapusProduk', { id: p.id }), /tidak ditemukan/i);
});

test('produk: isian salah dan berkas bukan foto ditolak', () => {
  const { gas, admin } = siap();
  const dasar = { nama: 'Wajan', kategori: 'rumah', harga: 90000, tampil: true };
  assert.throws(() => admin('simpanProduk', { ...dasar, nama: '' }), /nama/i);
  assert.throws(() => admin('simpanProduk', { ...dasar, kategori: 'mobil' }), /kategori/i);
  for (const harga of [-1, 0, 1.5, 'abc', null]) assert.throws(() => admin('simpanProduk', { ...dasar, harga }), /harga/i);
  assert.throws(() => admin('simpanProduk', { ...dasar, fotoBaru: { tipe: 'text/html', data: FOTO_KECIL } }), /foto/i);
  assert.throws(() => admin('simpanProduk', { ...dasar, fotoBaru: { tipe: 'image/jpeg', data: Buffer.from('<html>').toString('base64') } }), /foto/i);
  assert.equal(gas.berkas.size, 0);
  assert.throws(() => admin('simpanProduk', { ...dasar, id: 'tidak-ada' }), /tidak ditemukan/i);
});

test('foto lewat isian "foto" biasa diabaikan', () => {
  const { admin } = siap();
  const teko = admin('awal').produk.find((p) => p.id === 'teko');
  assert.equal(admin('simpanProduk', { ...teko, foto: 'javascript:alert(1)' }).foto, teko.foto);
});

test('paket hilang dari toko bila salah satu barangnya disembunyikan', () => {
  const { gas, admin } = siap();
  const panci = admin('awal').produk.find((p) => p.id === 'panci');
  admin('simpanProduk', { ...panci, tampil: false });
  assert.deepEqual(gas.panggil('ambilToko').paket.map((p) => p.nama), ['Meja rias', 'Malam tenang']);
});

test('baris yang diketik langsung di spreadsheet', () => {
  const { gas, admin } = siap();
  const l = gas.lembar.get('Produk');
  const kepala = l.isi[0];
  const tambah = (o) => l.isi.push(kepala.map((k) => o[k] ?? ''));
  tambah({ nama: 'Sapu', kategori: 'Alat rumah tangga', harga: 25000, tampil: 'ya' });
  tambah({ nama: 'Tanpa harga', kategori: 'rumah', tampil: true });
  tambah({});
  gas.kosongkanTembolok();
  const baru = gas.panggil('adminMasuk', SANDI).token;
  const semua = gas.panggil('adminPanggil', baru, 'awal').produk;
  const sapu = semua.find((p) => p.nama === 'Sapu');
  assert.ok(sapu.id);
  assert.equal(sapu.kategori, 'rumah');
  assert.equal(sapu.tampil, true);
  assert.equal(semua.length, 22);
  const toko = gas.panggil('ambilToko').produk;
  assert.ok(toko.some((p) => p.id === sapu.id));
  assert.ok(!toko.some((p) => p.nama === 'Tanpa harga'));
  assert.ok(admin);
});

test('pengaturan: tersimpan, dirapikan, dan divalidasi', () => {
  const { gas, admin } = siap();
  const awal = admin('awal').pengaturan;
  assert.equal(awal.whatsapp, '6281234567890');
  const h = admin('simpanPengaturan', { ...awal, instagram: 'https://instagram.com/lutfia.shop/', info_ongkir: 'Gratis di dalam kota', label_contoh: false });
  assert.equal(h.instagram, 'lutfia.shop');
  const t = gas.panggil('ambilToko').toko;
  assert.equal(t.infoOngkir, 'Gratis di dalam kota');
  assert.equal(t.contoh, false);
  assert.equal(t.bisaPesan, true);
  assert.throws(() => admin('simpanPengaturan', { ...awal, nama_toko: '' }), /nama toko/i);
  assert.throws(() => admin('simpanPengaturan', { ...awal, whatsapp: 'abc' }), /whatsapp/i);
  assert.throws(() => admin('simpanPengaturan', { ...awal, instagram: 'a b<c' }), /instagram/i);
});

test('dashboard: omzet dan terlaris hanya dari pesanan selesai dalam rentang', () => {
  let kini = new Date('2026-12-01T03:00:00Z');
  const { gas, admin } = siap({ jam: () => kini });
  const lama = gas.panggil('buatPesanan', pesanan());
  admin('ubahStatus', { id: lama.id, status: 'Selesai' });
  kini = new Date('2026-12-23T03:00:00Z');
  const token = gas.panggil('adminMasuk', SANDI).token;
  const a2 = (aksi, d) => gas.panggil('adminPanggil', token, aksi, d);
  const a = gas.panggil('buatPesanan', pesanan());
  const b = gas.panggil('buatPesanan', pesanan({ isi: [{ id: 'kelapa', n: 3 }], total: 36000 }));
  gas.panggil('buatPesanan', pesanan());
  a2('ubahStatus', { id: a.id, status: 'Selesai' });
  a2('ubahStatus', { id: b.id, status: 'Batal' });
  const d = a2('dashboard', { hari: 7 });
  assert.equal(d.omzet, 278000);
  assert.equal(d.selesai, 1);
  assert.equal(d.masuk, 2);
  assert.equal(d.baru, 1);
  assert.equal(d.harian.length, 7);
  assert.deepEqual(d.harian.at(-1), { tanggal: '2026-12-23', omzet: 278000, pesanan: 1 });
  assert.deepEqual(d.terlaris.map((t) => [t.nama, t.jumlah]), [['Teko pink', 2], ['Minyak goreng', 1]]);
  assert.equal(a2('dashboard', { hari: 30 }).omzet, 556000);
  assert.throws(() => a2('dashboard', { hari: 9999 }), /rentang/i);
});

test('daftar pesanan: terbaru dulu, bisa disaring, rincian ikut', () => {
  const { gas, admin } = siap();
  const a = gas.panggil('buatPesanan', pesanan());
  const b = gas.panggil('buatPesanan', pesanan({ nama: 'Budi' }));
  admin('ubahStatus', { id: a.id, status: 'Diproses' });
  const semua = admin('pesanan', {});
  assert.deepEqual(semua.daftar.map((p) => p.id), [b.id, a.id]);
  assert.equal(semua.total, 2);
  assert.equal(semua.daftar[0].isi.length, 2);
  assert.deepEqual(admin('pesanan', { status: 'Diproses' }).daftar.map((p) => p.id), [a.id]);
  assert.throws(() => admin('ubahStatus', { id: a.id, status: 'Hilang' }), /status/i);
  assert.throws(() => admin('ubahStatus', { id: 'LS-0', status: 'Baru' }), /tidak ditemukan/i);
});
