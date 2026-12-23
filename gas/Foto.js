/* Foto produk di Google Drive. Izin drive.file membatasi aplikasi ke berkas yang dibuatnya sendiri;
   DriveApp meminta akses ke seluruh Drive, jadi yang dipakai layanan lanjutan Drive. */

const JENIS_FOTO_ = {
  'image/jpeg': { akhiran: '.jpg', cocok: function (b) { return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff; } },
  'image/png': { akhiran: '.png', cocok: function (b) { return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47; } },
  'image/webp': { akhiran: '.webp', cocok: function (b) { return b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45; } },
};

/** Mengembalikan id berkas. Foto dibagikan lewat link karena harus tampil untuk semua pembeli. */
function simpanFoto_(foto, nama) {
  const jenis = typeof foto.tipe === 'string' && Object.prototype.hasOwnProperty.call(JENIS_FOTO_, foto.tipe) ? JENIS_FOTO_[foto.tipe] : null;
  if (!jenis || typeof foto.data !== 'string') throw new Error('Foto harus berupa JPG, PNG, atau WebP.');
  if (foto.data.length > 7000000) throw new Error('Foto terlalu besar, paling besar 5 MB.');
  const byte = Utilities.base64Decode(foto.data);
  if (!jenis.cocok(byte.slice(0, 12).map(function (b) { return b & 0xff; }))) throw new Error('Berkas ini bukan foto yang bisa dibaca.');
  const blob = Utilities.newBlob(byte, foto.tipe, nama.replace(/[^\w -]/g, '').slice(0, 60) + jenis.akhiran);
  const berkas = Drive.Files.create({ name: nama + jenis.akhiran, parents: [folderFoto_()] }, blob, { fields: 'id' });
  Drive.Permissions.create({ role: 'reader', type: 'anyone' }, berkas.id);
  return berkas.id;
}

function folderFoto_() {
  const properti = PropertiesService.getScriptProperties();
  const id = properti.getProperty('folder_foto');
  if (id) {
    try {
      if (!Drive.Files.get(id, { fields: 'id,trashed' }).trashed) return id;
    } catch (e) { /* terhapus: buat lagi */ }
  }
  const folder = Drive.Files.create({ name: 'Lutfia Shop - Foto produk', mimeType: 'application/vnd.google-apps.folder' }, null, { fields: 'id' });
  properti.setProperty('folder_foto', folder.id);
  return folder.id;
}

/** Ke tempat sampah Drive, jadi masih bisa dikembalikan selama 30 hari. Gagal membuang tidak menggagalkan penyimpanan. */
function buangFoto_(foto) {
  if (!foto || !foto.startsWith('drive:')) return;
  try {
    Drive.Files.update({ trashed: true }, foto.slice(6));
  } catch (e) {
    console.error('Foto lama tidak bisa dibuang: ' + e.message);
  }
}
