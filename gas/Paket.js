/* Paket isi tiga. Disusun dari jendela "Atur paket" di menu spreadsheet. */

const ISI_PAKET_ = 3;

function bacaPaket_() {
  return bacaDenganId_('Paket', 'k').baris.map(rapikanPaket_);
}

function rapikanPaket_(r) {
  return {
    id: String(r.id), nama: String(r.nama).trim(), teks: String(r.teks),
    isi: String(r.isi).split(',').map(function (s) { return s.trim(); }).filter(Boolean), tampil: benar_(r.tampil, true),
  };
}

/** Tanpa id = paket baru. Mengembalikan seluruh daftar paket. */
function adminSimpanPaket_(data) {
  const isi = {
    nama: isian_(data.nama, 'Nama paket', 60, true).replace(/\n/g, ' '),
    teks: isian_(data.teks, 'Keterangan', 160, false).replace(/\n/g, ' '),
    tampil: data.tampil === true,
  };
  const ada = new Set(bacaProduk_().map(function (p) { return p.id; }));
  const pilihan = Array.isArray(data.isi) ? data.isi.map(String) : [];
  if (pilihan.length !== ISI_PAKET_ || new Set(pilihan).size !== ISI_PAKET_ || !pilihan.every(function (id) { return ada.has(id); })) {
    throw new Error('Pilih 3 barang yang berbeda.');
  }
  isi.isi = pilihan.join(', ');
  kunciTulis_(function () {
    const tabel = bacaDenganId_('Paket', 'k');
    if (data.id) ubahBaris_(tabel, cariPaket_(tabel, data.id)._n, isi);
    else tambahBaris_(tabel, [Object.assign({ id: idBaru_('k') }, isi)]);
  });
  lupakanToko_();
  return { paket: bacaPaket_() };
}

function adminHapusPaket_(data) {
  kunciTulis_(function () {
    const tabel = bacaDenganId_('Paket', 'k');
    tabel.lembar.deleteRow(cariPaket_(tabel, data.id)._n);
  });
  lupakanToko_();
  return { paket: bacaPaket_() };
}

function cariPaket_(tabel, id) {
  const r = tabel.baris.find(function (b) { return id && String(b.id) === String(id); });
  if (!r) throw new Error('Paket tidak ditemukan. Mungkin sudah dihapus.');
  return r;
}
