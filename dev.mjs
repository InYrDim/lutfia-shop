/* Server lokal: menjalankan kode gas/ yang asli dengan layanan Google tiruan. Data hilang saat server berhenti.
   Toko di http://localhost:4174/, admin di http://localhost:4174/?hal=admin dengan kata sandi "lokal-saja".
   Tambahkan --isi untuk mengisi nomor WhatsApp dan pesanan rekaan 80 hari terakhir: node dev.mjs --isi */
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { buatGas } from './tests/gas-palsu.mjs';

const PORT = 4174;
const SANDI_LOKAL = 'lokal-saja';
const rakit = () => execFileSync(process.execPath, ['build.mjs'], { cwd: import.meta.dirname, stdio: 'inherit' });
rakit();
let mundur = 0; /* hari; hanya dipakai saat membuat pesanan rekaan */
const gas = buatGas({ jam: () => new Date(Date.now() - mundur * 86400000) });
gas.aturSandi(SANDI_LOKAL);
if (process.argv.includes('--isi')) isiRekaan();

function isiRekaan() {
  const masuk = () => { const { token } = gas.panggil('adminMasuk', SANDI_LOKAL); return (aksi, isi) => gas.panggil('adminPanggil', token, aksi, isi); };
  const { pengaturan } = masuk()('awal');
  masuk()('simpanPengaturan', { ...pengaturan, whatsapp: '0812 0000 0000' });
  const { produk } = gas.panggil('ambilToko');
  for (let i = 0; i < 70; i += 1) {
    mundur = Math.max(0, Math.round(80 - i * 1.16));
    const isi = [0, 1, 2].slice(0, 1 + (i % 3)).map((k) => ({ p: produk[(i * 7 + k * 3) % (k ? 20 : 6)], n: 1 + ((i + k) % 3) }));
    const jumlah = new Map();
    for (const { p, n } of isi) jumlah.set(p.id, { p, n: (jumlah.get(p.id)?.n ?? 0) + n });
    const { id } = gas.panggil('buatPesanan', {
      kunci: `rekaan-${String(i).padStart(12, '0')}`, nama: `Pembeli Rekaan ${i + 1}`, wa: '0812 0000 0000', alamat: 'Jalan Contoh 1, Timika',
      isi: [...jumlah.values()].map(({ p, n }) => ({ id: p.id, n })), total: [...jumlah.values()].reduce((t, { p, n }) => t + p.harga * n, 0),
    });
    if (i < 66) masuk()('ubahStatus', { id, status: i % 9 === 4 ? 'Batal' : i > 63 ? 'Diproses' : 'Selesai' });
  }
  mundur = 0;
}

const PERANTARA = `<script>
const google = { script: { host: { close: () => { document.body.innerHTML = '<p>(jendela ditutup)</p>'; } }, run: (() => {
  const buat = (ya, tidak) => new Proxy({}, { get: (_, n) => n === 'withSuccessHandler' ? (f) => buat(f, tidak) : n === 'withFailureHandler' ? (f) => buat(ya, f)
    : (...arg) => { fetch('/panggil', { method: 'POST', body: JSON.stringify({ n, arg }) }).then((r) => r.json())
      .then((h) => ('galat' in h ? tidak?.({ message: h.galat }) : ya?.(h.hasil)), () => tidak?.({ message: 'NetworkError' })); } });
  return buat();
})() } };
</script>`;

http.createServer(async (minta, jawab) => {
  const url = new URL(minta.url, `http://localhost:${PORT}`);
  if (minta.method === 'POST' && url.pathname === '/panggil') {
    let badan = '';
    for await (const b of minta) badan += b;
    let hasil;
    try {
      const { n, arg } = JSON.parse(badan);
      hasil = { hasil: gas.panggil(n, ...arg) };
    } catch (e) { hasil = { galat: `Error: ${e.message}` }; }
    /* Panggilan ke Google butuh sekitar satu detik; jeda ini membuat keadaan "memuat" ikut teruji. */
    setTimeout(() => jawab.end(JSON.stringify(hasil)), 350);
    return;
  }
  if (url.pathname.startsWith('/foto/')) {
    const b = gas.berkas.get(url.pathname.slice(6).replace(/=w\d+$/, ''));
    if (!b?.blob || b.trashed) { jawab.writeHead(404).end(); return; }
    jawab.writeHead(200, { 'content-type': b.blob.tipe }).end(Buffer.from(b.blob.byte.map((x) => x & 0xff)));
    return;
  }
  if (url.pathname !== '/') { jawab.writeHead(404).end(); return; }
  /* ?menu=menuPaket menampilkan jendela menu spreadsheet; &tab=Pesanan&baris=2-4 meniru baris yang diblok. */
  const p = url.searchParams;
  let isiHalaman;
  if (p.has('menu')) {
    if (p.has('tab')) gas.pilih(p.get('tab'), p.get('baris').split('-').map(Number));
    const h = gas.jalankanMenu(p.get('menu'));
    isiHalaman = h.jendela?.html ?? `<!doctype html><head></head><pre>${JSON.stringify(h, null, 2)}</pre>`;
  } else isiHalaman = gas.konteks.doGet({ parameter: Object.fromEntries(p) }).getContent();
  const halaman = isiHalaman
    .replaceAll('https://lh3.googleusercontent.com/d/', '/foto/').replace('<head>', `<head>${PERANTARA}`);
  jawab.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(halaman);
}).listen(PORT, '127.0.0.1', () => console.log(`Toko: http://localhost:${PORT}/  Admin: http://localhost:${PORT}/?hal=admin`));
