/* Merakit halaman untuk Apps Script, yang hanya bisa menyajikan satu berkas HTML per halaman.
   src/ + styles.css + products.js + assets/  ->  gas/index.html, gas/admin.html, gas/menu.html, gas/DataContoh.js, gas/Alamat.js */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const akar = import.meta.dirname;
const baca = (f) => fs.readFileSync(path.join(akar, f), 'utf8');
const tulis = (f, isi) => fs.writeFileSync(path.join(akar, 'gas', f), isi);
const dataUri = (f, tipe) => `data:${tipe};base64,${fs.readFileSync(path.join(akar, f)).toString('base64')}`;

/* products.js tetap menjadi sumber isi awal toko dan ilustrasi cadangan. */
export const contoh = vm.runInNewContext(`${baca('products.js')};({ KATEGORI, FOTO, FOKUS, MOTIF, PRODUK, UNGGULAN, PADUAN })`);

const dataAwal = {
  produk: contoh.PRODUK.map((p) => ({
    id: p.id, nama: p.nama, kategori: p.kat, harga: p.harga, deskripsi: p.desk, foto: contoh.FOTO[p.id], fokus: contoh.FOKUS[p.id] ?? '', unggulan: contoh.UNGGULAN.includes(p.id),
  })),
  paket: contoh.PADUAN.map((p) => ({ nama: p.nama, teks: p.teks, isi: p.isi.join(', ') })),
};

/* Huruf latin-ext tidak dipakai bahasa Indonesia, jadi tidak ikut supaya halaman ringan. */
const gaya = baca('styles.css')
  .replace(/@font-face\s*\{[^}]*latin-ext[^}]*\}\s*/g, '')
  .replace(/url\("(assets\/fonts\/[^"]+)"\)/g, (_, f) => `url("${dataUri(f, 'font/woff2')}")`);

function rakit(halaman) {
  const html = baca(`src/${halaman}/index.html`)
    .replace(/<!-- sisip: (\S+) -->/g, (_, f) => baca(f))
    .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, f) => `<style>\n${f === 'styles.css' ? gaya : baca(f)}</style>`)
    .replace(/src="(assets\/logo\/[^"]+\.svg)"/g, (_, f) => `src="${dataUri(f, 'image/svg+xml')}"`)
    .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => {
      const isi = f === 'motif.js' ? `const MOTIF = ${JSON.stringify(contoh.MOTIF)};` : baca(f);
      if (/<\/script/i.test(isi)) throw new Error(`${f} memuat "</script", yang akan memutus halaman.`);
      return `<script>\n${isi}\n</script>`;
    });
  const sisa = html.match(/(?:src|href)="(?!https:|data:|#)[^"$]*"|url\("?assets[^)]*\)/g);
  if (sisa) throw new Error(`Rujukan berkas tersisa di ${halaman}: ${sisa.join(', ')}`);
  return html;
}

tulis('DataContoh.js', `/* Dibuat oleh build.mjs dari products.js. Jangan diubah di sini. */\nconst DATA_CONTOH_ = ${JSON.stringify(dataAwal, null, 1)};\n`);
/* Alamat untuk menu dan tautan "Lihat toko". Alamat aplikasi kosong sampai deploy pertama. */
const berkasAtur = path.join(akar, 'gas.config.json');
const { deploymentId = '', coatingUrl = '' } = fs.existsSync(berkasAtur) ? JSON.parse(fs.readFileSync(berkasAtur, 'utf8')) : {};
const aplikasi = deploymentId && `https://script.google.com/macros/s/${deploymentId}/exec`;
tulis('Alamat.js', `/* Dibuat oleh build.mjs dari gas.config.json. Jangan diubah di sini. */\nconst URL_APLIKASI_ = ${JSON.stringify(aplikasi)};\nconst URL_COATING_ = ${JSON.stringify(coatingUrl)};\n`);
if (coatingUrl && !baca('index.html').includes(aplikasi)) console.warn('PERINGATAN: index.html masih menuju deployment lain. Ganti alamat /exec di sana.');
for (const [halaman, keluaran] of [['toko', 'index.html'], ['admin', 'admin.html'], ['menu', 'menu.html']]) tulis(keluaran, rakit(halaman));
