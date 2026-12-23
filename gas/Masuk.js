/* Login admin. Google tidak memberi tahu siapa pengunjungnya pada aplikasi yang terbuka untuk umum,
   jadi admin memakai kata sandi yang dibuat dari menu spreadsheet. Hanya hasil acaknya yang disimpan. */

const SESI_DETIK_ = 21600;
const SALAH_MAKS_ = 10;
const SALAH_DETIK_ = 600;

/** Perintah menu, lihat Menu.js. */
function aturSandiAdmin() {
  const ui = SpreadsheetApp.getUi();
  siapkanSemua_();
  const jawab = ui.prompt('Kata sandi admin', 'Tulis kata sandi baru, minimal 8 karakter. Perangkat yang sedang masuk akan keluar.', ui.ButtonSet.OK_CANCEL);
  if (jawab.getSelectedButton() !== ui.Button.OK) return;
  const sandi = jawab.getResponseText();
  if (sandi.length < 8) {
    ui.alert('Kata sandi belum disimpan. Panjangnya minimal 8 karakter.');
    return;
  }
  const garam = Utilities.getUuid();
  PropertiesService.getScriptProperties().setProperty('sandi_admin', JSON.stringify({ garam: garam, acak: acak_(sandi, garam) }));
  CacheService.getScriptCache().remove('masuk_salah');
  akhiriSemuaSesi_();
  ui.alert('Kata sandi tersimpan. Sekarang kamu bisa masuk di halaman admin.');
}

function adminMasuk(sandi) {
  const simpan = sandiTersimpan_();
  if (!simpan) throw new Error('Kata sandi admin belum dibuat. Buka spreadsheet toko, lalu pilih menu Lutfia Shop.');
  const tembolok = CacheService.getScriptCache();
  const salah = Number(tembolok.get('masuk_salah')) || 0;
  if (salah >= SALAH_MAKS_) throw new Error('Terlalu banyak percobaan. Tunggu 10 menit, atau buat kata sandi baru dari menu spreadsheet.');
  if (typeof sandi !== 'string' || sandi.length > 200 || acak_(sandi, simpan.garam) !== simpan.acak) {
    tembolok.put('masuk_salah', String(salah + 1), SALAH_DETIK_);
    throw new Error('Kata sandi salah.');
  }
  tembolok.remove('masuk_salah');
  return { token: buatSesi_() };
}

/** Sesi sah selama capnya sama dengan cap yang berlaku, jadi mengganti cap mengakhiri semua sesi. */
function buatSesi_() {
  const token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  CacheService.getScriptCache().put(kunciSesi_(token), capSesi_(), SESI_DETIK_);
  return token;
}

function capSesi_() {
  return PropertiesService.getScriptProperties().getProperty('cap_sesi') || akhiriSemuaSesi_();
}

function akhiriSemuaSesi_() {
  const cap = Utilities.getUuid();
  PropertiesService.getScriptProperties().setProperty('cap_sesi', cap);
  return cap;
}

/** Satu-satunya pintu untuk semua aksi admin: sesi diperiksa dulu, lalu aksi dicari di daftar tetap. */
function adminPanggil(token, aksi, data) {
  periksaSesi_(token);
  const daftar = {
    awal: adminAwal_, dashboard: adminDashboard_, pesanan: adminPesanan_, ubahStatus: adminUbahStatus_,
    simpanProduk: adminSimpanProduk_, hapusProduk: adminHapusProduk_, simpanPengaturan: adminSimpanPengaturan_,
    simpanPaket: adminSimpanPaket_, hapusPaket: adminHapusPaket_, buatLaporan: adminBuatLaporan_,
    keluar: function () { CacheService.getScriptCache().remove(kunciSesi_(token)); return true; },
  };
  if (!Object.prototype.hasOwnProperty.call(daftar, aksi)) throw new Error('Aksi tidak dikenal.');
  return daftar[aksi](data && typeof data === 'object' ? data : {});
}

/** Halaman admin mengenali awalan "SESI:" dan kembali ke layar masuk. */
function periksaSesi_(token) {
  const cap = capSesi_();
  const sah = typeof token === 'string' && /^[0-9a-f]{64}$/.test(token) && CacheService.getScriptCache().get(kunciSesi_(token)) === cap;
  if (!sah) throw new Error('SESI: Sesi berakhir. Masuk lagi untuk melanjutkan.');
  CacheService.getScriptCache().put(kunciSesi_(token), cap, SESI_DETIK_);
}

function sandiTersimpan_() {
  const teks = PropertiesService.getScriptProperties().getProperty('sandi_admin');
  return teks ? JSON.parse(teks) : null;
}

function kunciSesi_(token) { return 'sesi_' + sidik_(token); }

function acak_(sandi, garam) {
  let h = sandi;
  for (let i = 0; i < 300; i += 1) h = sidik_(garam + h);
  return h;
}

function sidik_(teks) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, teks, Utilities.Charset.UTF_8));
}
