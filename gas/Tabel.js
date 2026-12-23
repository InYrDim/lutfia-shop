/* Spreadsheet sebagai database. Satu tabel = satu tab; kolom dicari lewat judulnya, jadi boleh digeser.
   Skrip ini menempel pada spreadsheet, sehingga menyalin spreadsheet ikut menyalin tokonya. */

const ZONA_ = 'Asia/Jayapura';

const KOLOM_ = {
  'Produk': ['id', 'nama', 'kategori', 'harga', 'deskripsi', 'foto', 'fokus', 'unggulan', 'tampil', 'dibuat', 'diubah'],
  'Pesanan': ['id', 'waktu', 'nama', 'whatsapp', 'alamat', 'total', 'status', 'diubah', 'kunci'],
  'Rincian Pesanan': ['pesanan_id', 'produk_id', 'nama', 'harga', 'jumlah', 'subtotal'],
  'Paket': ['nama', 'teks', 'isi', 'tampil', 'id'],
  'Pengaturan': ['kunci', 'nilai', 'keterangan'],
};

/** Tab yang belum ada dibuat beserta isi awalnya. Tab yang sudah ada tidak pernah diisi ulang. */
function lembar_(nama) {
  const buku = SpreadsheetApp.getActiveSpreadsheet();
  const ada = buku.getSheetByName(nama);
  if (ada && ada.getLastRow() > 0) return ada;
  return kunciTulis_(function () {
    /* Diperiksa lagi: permintaan lain bisa saja baru selesai membuatnya. */
    let lembar = buku.getSheetByName(nama);
    if (lembar && lembar.getLastRow() > 0) return lembar;
    lembar = lembar || buku.insertSheet(nama);
    buku.setSpreadsheetTimeZone(ZONA_);
    aturBahasa_(buku);
    const isi = isiAwal_(nama).map(function (r) { return KOLOM_[nama].map(function (k) { return sel_(r[k]); }); });
    const semua = [KOLOM_[nama]].concat(isi);
    lembar.getRange(1, 1, semua.length, KOLOM_[nama].length).setValues(semua);
    lembar.getRange(1, 1, 1, KOLOM_[nama].length).setFontWeight('bold');
    lembar.setFrozenRows(1);
    return lembar;
  });
}

/** Dengan bahasa Indonesia, "25.000" yang diketik di sel berarti dua puluh lima ribu, bukan 25. */
function aturBahasa_(buku) {
  /* Google memakai kode lama "in" untuk bahasa Indonesia di sebagian layanannya. */
  ['id_ID', 'in_ID'].some(function (kode) {
    try { buku.setSpreadsheetLocale(kode); return true; } catch (e) { return false; }
  });
}

function siapkanSemua_() {
  Object.keys(KOLOM_).forEach(lembar_);
}

/** Membaca tabel menjadi { lembar, kepala, baris }. Tiap baris punya _n, nomor barisnya di lembar. */
function baca_(nama) {
  const lembar = lembar_(nama);
  const isi = lembar.getDataRange().getValues();
  const kepala = isi[0].map(String);
  const kurang = KOLOM_[nama].filter(function (k) { return !kepala.includes(k); });
  if (kurang.length) {
    kunciTulis_(function () {
      const sempit = kepala.length + kurang.length - lembar.getMaxColumns();
      if (sempit > 0) lembar.insertColumnsAfter(lembar.getMaxColumns(), sempit);
      lembar.getRange(1, kepala.length + 1, 1, kurang.length).setValues([kurang]);
    });
    kepala.push.apply(kepala, kurang);
  }
  const baris = [];
  for (let i = 1; i < isi.length; i += 1) {
    if (isi[i].every(function (v) { return v === ''; })) continue;
    const r = { _n: i + 1 };
    kepala.forEach(function (k, j) { r[k] = isi[i][j] === undefined ? '' : isi[i][j]; });
    baris.push(r);
  }
  return { lembar: lembar, kepala: kepala, baris: baris };
}

/** Panggil di dalam kunciTulis_, dengan tabel yang dibaca di dalam kunci yang sama. */
function tambahBaris_(tabel, daftar) {
  const awal = tabel.lembar.getLastRow() + 1;
  const kurang = awal + daftar.length - 1 - tabel.lembar.getMaxRows();
  if (kurang > 0) tabel.lembar.insertRowsAfter(tabel.lembar.getMaxRows(), kurang);
  tabel.lembar.getRange(awal, 1, daftar.length, tabel.kepala.length)
    .setValues(daftar.map(function (r) { return tabel.kepala.map(function (k) { return sel_(r[k]); }); }));
}

function ubahBaris_(tabel, n, ubah) {
  Object.keys(ubah).forEach(function (k) {
    tabel.lembar.getRange(n, tabel.kepala.indexOf(k) + 1).setValue(sel_(ubah[k]));
  });
}

/** Satu perubahan yang sama untuk banyak baris, dengan satu panggilan per kolom. */
function ubahBanyak_(tabel, nomor, ubah) {
  if (!nomor.length) return;
  Object.keys(ubah).forEach(function (k) {
    const huruf = hurufKolom_(tabel.kepala.indexOf(k) + 1);
    tabel.lembar.getRangeList(nomor.map(function (n) { return huruf + n; })).setValue(sel_(ubah[k]));
  });
}

function hurufKolom_(n) {
  let huruf = '';
  for (; n > 0; n = Math.floor((n - 1) / 26)) huruf = String.fromCharCode(65 + ((n - 1) % 26)) + huruf;
  return huruf;
}

/** Baris yang diketik langsung di spreadsheet belum punya id; di sini dilengkapi. */
function bacaDenganId_(nama, awalan) {
  let tabel = baca_(nama);
  if (tabel.baris.some(function (r) { return r.id === ''; })) {
    kunciTulis_(function () {
      tabel = baca_(nama);
      tabel.baris.forEach(function (r) {
        if (r.id !== '') return;
        r.id = idBaru_(awalan);
        ubahBaris_(tabel, r._n, { id: r.id });
      });
    });
  }
  return tabel;
}

function idBaru_(awalan) { return awalan + Utilities.getUuid().replace(/-/g, '').slice(0, 10); }

/** Petik di depan membuat Sheets menyimpan teks apa adanya: "=..." bukan rumus, angka 0 di depan tidak hilang. */
function sel_(v) {
  if (v === undefined || v === null || v === '') return '';
  if (typeof v === 'number' || typeof v === 'boolean') return v;
  return "'" + v;
}

let kunciDipegang_ = false;

/** Mencegah dua permintaan menulis bersamaan. Boleh bersarang. */
function kunciTulis_(kerja) {
  if (kunciDipegang_) return kerja();
  const kunci = LockService.getScriptLock();
  try {
    kunci.waitLock(20000);
  } catch (e) {
    throw new Error('Toko sedang ramai. Coba lagi sebentar.');
  }
  kunciDipegang_ = true;
  try {
    const hasil = kerja();
    SpreadsheetApp.flush();
    return hasil;
  } finally {
    kunciDipegang_ = false;
    kunci.releaseLock();
  }
}

/* ---------- Mengubah isi sel, termasuk yang diketik langsung di spreadsheet ---------- */

function formatWaktu_(d) { return Utilities.formatDate(d, ZONA_, 'yyyy-MM-dd HH:mm:ss'); }

/** Sheets bisa mengubah tanggal yang diketik menjadi Date, dan Date tidak bisa dikirim ke halaman. */
function teksWaktu_(v) {
  return Object.prototype.toString.call(v) === '[object Date]' ? formatWaktu_(v) : String(v);
}

function angka_(v) {
  if (typeof v === 'number') return v;
  const digit = String(v).replace(/\D/g, '');
  return digit ? Number(digit) : 0;
}

function benar_(v, bilaKosong) {
  if (v === '') return bilaKosong;
  return v === true || /^(true|ya|yes|1|benar)$/i.test(String(v).trim());
}

/** Semua bentuk nomor Indonesia menjadi 62..., atau '' bila bukan nomor. */
function rapikanWa_(v) {
  let n = String(v).replace(/\D/g, '').replace(/^00/, '');
  if (n.startsWith('62')) n = n.slice(2);
  else if (!/^[08]/.test(n)) return '';
  n = n.replace(/^0+/, '');
  return /^\d{8,13}$/.test(n) ? '62' + n : '';
}

/** Isian teks dari halaman: dirapikan, dan ditolak bila kosong atau kepanjangan. */
function isian_(v, nama, maks, wajib) {
  if (v !== null && typeof v === 'object') throw new Error(nama + ' tidak valid.');
  const teks = String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim();
  if (wajib && !teks) throw new Error(nama + ' belum diisi.');
  if (teks.length > maks) throw new Error(nama + ' terlalu panjang, paling banyak ' + maks + ' huruf.');
  return teks;
}

/** JSON yang aman ditaruh di dalam <script>. */
function jsonHalaman_(isi) {
  return JSON.stringify(isi).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

function rupiah_(n) { return 'Rp' + String(n).replace(/\B(?=(\d{3})+$)/g, '.'); }
