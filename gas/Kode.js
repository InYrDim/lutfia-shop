/* Pintu masuk web app.
   Setiap fungsi yang namanya tidak berakhiran "_" bisa dipanggil siapa pun yang membuka toko. */

const IKON_ = 'https://raw.githubusercontent.com/InYrDim/lutfia-shop/main/assets/logo/profil.png';

/** Toko di /exec, admin di /exec?hal=admin. */
function doGet(e) {
  const admin = !!(e && e.parameter && e.parameter.hal === 'admin');
  let html = HtmlService.createHtmlOutputFromFile(admin ? 'admin' : 'index').getContent();
  let judul = 'Admin Lutfia Shop';
  if (!admin) {
    judul = 'Lutfia Shop | Alat rumah tangga, kebutuhan harian, kosmetik, dekorasi';
    try {
      /* Data ikut dikirim bersama halaman, supaya barang langsung tampil tanpa menunggu panggilan kedua. */
      const data = jsonHalaman_(ambilToko());
      html = html.replace('"__DATA_AWAL__"', function () { return data; });
    } catch (err) {
      console.error('Data toko gagal dibaca: ' + err.message);
    }
  }
  const keluaran = HtmlService.createHtmlOutput(html).setTitle(judul).addMetaTag('viewport', 'width=device-width, initial-scale=1');
  /* Toko tampil di dalam halaman coating (index.html di GitHub Pages). Admin tidak boleh dibingkai, supaya tombolnya
     tidak bisa diklik lewat halaman tipuan. */
  if (!admin) keluaran.setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  try { keluaran.setFaviconUrl(IKON_); } catch (err) { /* tanpa ikon, halaman tetap tampil */ }
  return keluaran;
}
