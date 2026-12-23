/* Aksi halaman admin. Semuanya hanya bisa dicapai lewat adminPanggil, setelah sesi diperiksa. */

function adminAwal_() {
  return { pengaturan: bacaPengaturan_(), produk: bacaProduk_(), kategori: KATEGORI_, status: STATUS_, urlToko: alamatToko_() };
}

/** Alamat yang dibagikan ke pembeli: halaman coating bila ada, atau langsung ke Apps Script. */
function alamatToko_() { return URL_COATING_ || alamatAplikasi_(); }

/** URL_APLIKASI_ ditulis build.mjs. getUrl() hanya cadangan, karena kadang berisi alamat uji yang butuh login. */
function alamatAplikasi_() {
  if (URL_APLIKASI_) return URL_APLIKASI_;
  try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; }
}

/* ---------- Penjualan ---------- */

function adminDashboard_(data) {
  if (![7, 30, 90].includes(data.hari)) throw new Error('Rentang waktu tidak dikenal.');
  const h = penjualanTerakhir_(data.hari);
  return { hari: data.hari, omzet: h.omzet, selesai: h.selesai, masuk: h.masuk, baru: h.baru, harian: h.harian, terlaris: h.barang.slice(0, 5) };
}

function adminPesanan_(data) {
  const status = data.status || '';
  if (status && !STATUS_.includes(status)) throw new Error('Status tidak dikenal.');
  const lewati = Math.max(0, Math.floor(Number(data.lewati)) || 0);
  const cocok = baca_('Pesanan').baris
    .filter(function (r) { return !status || r.status === status; })
    .map(function (r) {
      return { id: String(r.id), waktu: teksWaktu_(r.waktu), nama: String(r.nama), whatsapp: rapikanWa_(r.whatsapp), alamat: String(r.alamat), total: angka_(r.total), status: String(r.status), isi: [] };
    })
    .sort(function (a, b) { return a.waktu === b.waktu ? (a.id < b.id ? 1 : -1) : (a.waktu < b.waktu ? 1 : -1); });
  const daftar = cocok.slice(lewati, lewati + 50);
  const peta = new Map(daftar.map(function (p) { return [p.id, p]; }));
  baca_('Rincian Pesanan').baris.forEach(function (r) {
    const p = peta.get(String(r.pesanan_id));
    if (p) p.isi.push({ nama: String(r.nama), jumlah: angka_(r.jumlah), subtotal: angka_(r.subtotal) });
  });
  return { daftar: daftar, total: cocok.length };
}

function adminUbahStatus_(data) {
  if (!ubahStatus_([data.id], data.status)) throw new Error('Pesanan tidak ditemukan.');
  return { id: data.id, status: data.status };
}

/** Mengembalikan banyaknya pesanan yang diubah. Baris dicari ulang lewat id, karena bisa bergeser. */
function ubahStatus_(ids, status) {
  if (!STATUS_.includes(status)) throw new Error('Status tidak dikenal.');
  return kunciTulis_(function () {
    const tabel = baca_('Pesanan');
    const nomor = tabel.baris.filter(function (b) { return b.id !== '' && ids.includes(b.id); }).map(function (b) { return b._n; });
    ubahBanyak_(tabel, nomor, { status: status, diubah: formatWaktu_(new Date()) });
    return nomor.length;
  });
}

/* ---------- Produk ---------- */

/** Tanpa id = produk baru. Foto hanya bisa diganti lewat fotoBaru: { tipe, data (base64) }. */
function adminSimpanProduk_(data) {
  const harga = data.harga;
  const isi = {
    nama: isian_(data.nama, 'Nama barang', 80, true).replace(/\n/g, ' '),
    kategori: data.kategori,
    harga: harga,
    deskripsi: isian_(data.deskripsi, 'Keterangan', 1000, false),
    unggulan: data.unggulan === true,
    tampil: data.tampil === true,
  };
  if (!KATEGORI_.some(function (k) { return k.id === isi.kategori; })) throw new Error('Pilih kategori barang.');
  if (!Number.isInteger(harga) || harga < 1 || harga > 1000000000) throw new Error('Harga harus angka bulat lebih dari 0.');
  const cari = function (tabel) {
    const r = tabel.baris.find(function (b) { return String(b.id) === String(data.id); });
    if (!r) throw new Error('Barang tidak ditemukan. Mungkin sudah dihapus.');
    return r;
  };
  if (data.id) cari(baca_('Produk'));

  /* Unggah sebelum mengunci: bisa beberapa detik, dan pembeli lain tidak perlu menunggu. */
  if (data.fotoBaru) {
    isi.foto = 'drive:' + simpanFoto_(data.fotoBaru, isi.nama);
    isi.fokus = '';
  }
  let fotoLama = '';
  try {
    const hasil = kunciTulis_(function () {
      const tabel = baca_('Produk');
      isi.diubah = formatWaktu_(new Date());
      if (data.id) {
        const r = cari(tabel);
        if (isi.foto) fotoLama = String(r.foto);
        ubahBaris_(tabel, r._n, isi);
        return rapikanProduk_(Object.assign({}, r, isi));
      }
      const baru = Object.assign({ id: idBaru_('p'), foto: '', fokus: '', dibuat: isi.diubah }, isi);
      tambahBaris_(tabel, [baru]);
      return rapikanProduk_(baru);
    });
    buangFoto_(fotoLama);
    return hasil;
  } catch (e) {
    if (isi.foto) buangFoto_(isi.foto);
    throw e;
  } finally {
    lupakanToko_();
  }
}

function adminHapusProduk_(data) {
  const foto = kunciTulis_(function () {
    const tabel = baca_('Produk');
    const r = tabel.baris.find(function (b) { return data.id && String(b.id) === String(data.id); });
    if (!r) throw new Error('Barang tidak ditemukan. Mungkin sudah dihapus.');
    tabel.lembar.deleteRow(r._n);
    return String(r.foto);
  });
  lupakanToko_();
  buangFoto_(foto);
  return { id: data.id };
}

/* ---------- Pengaturan ---------- */

function adminSimpanPengaturan_(data) {
  const isi = {
    nama_toko: isian_(data.nama_toko, 'Nama toko', 60, true),
    alamat: isian_(data.alamat, 'Alamat toko', 200, false),
    whatsapp: isian_(data.whatsapp, 'Nomor WhatsApp', 30, false),
    instagram: isian_(data.instagram, 'Instagram', 100, false),
    wilayah: isian_(data.wilayah, 'Daerah kirim', 100, true),
    info_ongkir: isian_(data.info_ongkir, 'Info ongkir', 200, false),
    label_contoh: data.label_contoh === true,
  };
  if (isi.whatsapp && !(isi.whatsapp = rapikanWa_(isi.whatsapp))) throw new Error('Nomor WhatsApp belum benar. Contoh: 0812 0000 0000.');
  if (isi.instagram && !(isi.instagram = rapikanInstagram_(isi.instagram))) throw new Error('Nama akun Instagram belum benar. Contoh: lutfia.shop.');
  kunciTulis_(function () {
    const tabel = baca_('Pengaturan');
    const baru = [];
    Object.keys(isi).forEach(function (k) {
      const r = tabel.baris.find(function (b) { return b.kunci === k; });
      if (r) ubahBaris_(tabel, r._n, { nilai: isi[k] });
      else baru.push({ kunci: k, nilai: isi[k], keterangan: PENGATURAN_[k][1] });
    });
    if (baru.length) tambahBaris_(tabel, baru);
  });
  lupakanToko_();
  return bacaPengaturan_();
}
