/* Formulir pengaturan toko, dipakai halaman admin dan jendela menu spreadsheet.
   Halaman pemakainya menyediakan aksi(), dan mendengar peristiwa "pengaturan-tersimpan". */
const fAtur = $('atur-form').elements;
const bacaAtur = () => ({ ...Object.fromEntries(new FormData($('atur-form'))), label_contoh: fAtur.label_contoh.checked });
let aturAwal = '';
const aturBerubah = () => JSON.stringify(bacaAtur()) !== aturAwal;
function isiPengaturan(isi) {
  for (const [k, v] of Object.entries(isi)) typeof v === 'boolean' ? (fAtur[k].checked = v) : (fAtur[k].value = v);
  aturAwal = JSON.stringify(bacaAtur());
  galat('atur-galat', '');
}
$('atur-form').addEventListener('submit', (e) => {
  e.preventDefault();
  galat('atur-galat', '');
  sibuk($('atur-simpan'), 'Menyimpan…', async () => {
    try {
      const isi = await aksi('simpanPengaturan', bacaAtur());
      isiPengaturan(isi);
      $('atur-form').dispatchEvent(new CustomEvent('pengaturan-tersimpan', { detail: isi }));
    } catch (err) {
      if (!err.sesi) galat('atur-galat', err.message);
    }
  });
});
