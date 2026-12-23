let data = null; /* { pengaturan, produk, kategori, status, urlToko } */
let token = '';
try { token = sessionStorage.getItem('lutfia-admin') || ''; } catch { /* penyimpanan diblokir: masuk lagi tiap halaman dibuka */ }

function simpanToken(t) {
  token = t;
  try { t ? sessionStorage.setItem('lutfia-admin', t) : sessionStorage.removeItem('lutfia-admin'); } catch { /* lihat di atas */ }
}

/** Semua aksi admin lewat sini. Sesi yang habis mengembalikan ke layar masuk. */
async function aksi(nama, isi) {
  try {
    return await panggil('adminPanggil', token, nama, isi ?? {});
  } catch (e) {
    if (!e.message.startsWith('SESI:')) throw e;
    const pesan = e.message.slice(5).trim();
    keLayarMasuk(pesan);
    throw Object.assign(new Error(pesan), { sesi: true });
  }
}

/* ---------- Pesan ---------- */
let jedaSukses;
function sukses(teks) {
  $('sukses').textContent = teks;
  $('sukses').classList.add('tampil');
  clearTimeout(jedaSukses);
  jedaSukses = setTimeout(() => $('sukses').classList.remove('tampil'), 3500);
}

/* Kabar di atas halaman: kegagalan memuat, atau hal yang membuat toko belum bisa dipakai. */
let saatKabar = null;
function kabar(teks, tombol = '', kerja = null) {
  $('kabar').hidden = !teks;
  $('kabar-teks').textContent = teks;
  $('kabar-aksi').hidden = !tombol;
  $('kabar-aksi').textContent = tombol;
  saatKabar = kerja;
}
$('kabar-aksi').addEventListener('click', () => saatKabar?.());
function kabarToko() {
  if (!data.pengaturan.whatsapp) kabar('Toko belum menerima pesanan karena nomor WhatsApp belum diisi.', 'Isi sekarang', () => { buka('pengaturan'); $('a-wa').focus(); });
  else kabar('');
}

function tanya({ judul, teks, ya, batal }) {
  $('tanya-judul').textContent = judul;
  $('tanya-teks').textContent = teks;
  $('tanya-ya').textContent = ya;
  $('tanya-batal').textContent = batal;
  $('tanya').returnValue = '';
  $('tanya').showModal();
  return new Promise((selesai) => { $('tanya').addEventListener('close', () => selesai($('tanya').returnValue === 'ya'), { once: true }); });
}
$('tanya-ya').addEventListener('click', () => $('tanya').close('ya'));
$('tanya-batal').addEventListener('click', () => $('tanya').close(''));

/* ---------- Masuk dan keluar ---------- */
function keLayarMasuk(pesan = '') {
  simpanToken('');
  data = null;
  bagian = '';
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  $('adm').hidden = true;
  $('masuk').hidden = false;
  galat('masuk-galat', pesan);
  $('sandi').focus();
}
$('masuk-form').addEventListener('submit', (e) => {
  e.preventDefault();
  galat('masuk-galat', '');
  sibuk($('masuk-tombol'), 'Memeriksa…', async () => {
    try {
      simpanToken((await panggil('adminMasuk', $('sandi').value)).token);
      $('sandi').value = '';
      aturLihatSandi(false);
      await mulai();
    } catch (err) {
      if (err.sesi) return;
      galat('masuk-galat', err.message);
      $('sandi').select();
    }
  });
});
function aturLihatSandi(lihat) {
  $('sandi').type = lihat ? 'text' : 'password';
  $('lihat-sandi').setAttribute('aria-pressed', lihat);
  $('lihat-sandi').textContent = lihat ? 'Tutup' : 'Lihat';
}
$('lihat-sandi').addEventListener('click', () => aturLihatSandi($('sandi').type === 'password'));
$('keluar').addEventListener('click', () => {
  aksi('keluar').catch(() => { /* sesi di server berakhir sendiri dalam 6 jam */ });
  keLayarMasuk();
});

async function mulai() {
  data = await aksi('awal');
  $('masuk').hidden = true;
  $('adm').hidden = false;
  $('lihat-toko').hidden = !data.urlToko;
  if (data.urlToko) $('lihat-toko').href = data.urlToko;
  const pilihan = data.kategori.map((k) => `<option value="${aman(k.id)}">${aman(k.nama)}</option>`).join('');
  $('produk-kat').innerHTML = `<option value="">Semua kategori</option>${pilihan}`;
  $('pd-kat').innerHTML = `<option value="">Pilih</option>${pilihan}`;
  $('saring-status').innerHTML = ['', ...data.status].map((s) => `<button class="chip" type="button" data-status="${aman(s)}" aria-pressed="${s === saringStatus}">${aman(s || 'Semua')}</button>`).join('');
  buka('dashboard');
}

/* ---------- Pindah bagian ---------- */
const PEMUAT = { dashboard: muatDashboard, pesanan: () => muatPesanan(true), produk: gambarProduk, pengaturan: () => isiPengaturan(data.pengaturan) };
let bagian = '';
async function buka(nama) {
  if (bagian === 'pengaturan' && nama !== bagian && aturBerubah()
    && !await tanya({ judul: 'Tinggalkan pengaturan?', teks: 'Perubahan yang belum disimpan akan hilang.', ya: 'Tinggalkan', batal: 'Tetap di sini' })) return;
  bagian = nama;
  for (const b of Object.keys(PEMUAT)) $(`b-${b}`).hidden = b !== nama;
  document.querySelectorAll('.adm-nav button').forEach((b) => (b.dataset.bagian === nama ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  window.scrollTo(0, 0);
  kabarToko();
  $(`j-${nama}`).focus({ preventScroll: true });
  PEMUAT[nama]();
}
document.querySelector('.adm-nav').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) buka(b.dataset.bagian);
});

/* Waktu dari server sudah dalam waktu toko (WIT), jadi ditampilkan tanpa digeser. */
const keUTC = (t) => new Date(`${t.slice(0, 10)}T${t.slice(11, 19) || '00:00:00'}Z`);
const fTanggal = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fHari = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const fWaktu = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
const tulisWaktu = (f, t) => { const d = keUTC(t); return Number.isNaN(d.getTime()) ? t : f.format(d); };

/* ---------- Dashboard ---------- */
let hari = 30, urutanDash = 0, titik = [];
$('rentang').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  hari = Number(b.dataset.hari);
  muatDashboard();
});
async function muatDashboard() {
  const nomor = ++urutanDash; /* jawaban lama yang datang terlambat diabaikan */
  document.querySelectorAll('#rentang button').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.hari) === hari));
  if (!$('dash').children.length) $('dash').innerHTML = '<p class="bantuan">Menghitung penjualan…</p>';
  $('dash').classList.add('memuat');
  try {
    const d = await aksi('dashboard', { hari });
    if (nomor !== urutanDash) return;
    gambarDashboard(d);
    kabarToko();
  } catch (e) {
    if (!e.sesi && nomor === urutanDash) kabar(e.message, 'Coba lagi', muatDashboard);
  }
  if (nomor === urutanDash) $('dash').classList.remove('memuat');
}
function aturBaru(n) { $('nav-baru').hidden = !n; $('nav-baru').innerHTML = `${n}<span class="sr"> pesanan baru</span>`; }

function gambarDashboard(d) {
  aturBaru(d.baru);
  /* 90 batang tidak terbaca di ponsel, jadi dikelompokkan per minggu. */
  const langkah = d.hari === 90 ? 7 : 1;
  titik = [];
  for (let akhir = d.harian.length; akhir > 0; akhir -= langkah) {
    const potong = d.harian.slice(Math.max(0, akhir - langkah), akhir);
    titik.unshift({ dari: potong[0].tanggal, sampai: potong.at(-1).tanggal, omzet: potong.reduce((t, h) => t + h.omzet, 0), pesanan: potong.reduce((t, h) => t + h.pesanan, 0) });
  }
  const maks = Math.max(...titik.map((t) => t.omzet));
  $('dash').innerHTML = `
    <p class="omzet">${rp(d.omzet)}</p>
    <p class="omzet-ket">Omzet ${d.hari} hari terakhir, dari pesanan yang selesai</p>
    <dl class="ringkasan">
      <div><dt>Pesanan selesai</dt><dd>${d.selesai}</dd></div>
      <div><dt>Pesanan masuk</dt><dd>${d.masuk}</dd></div>
      <div><dt>Belum diproses</dt><dd>${d.baru}</dd></div>
    </dl>
    ${maks ? `<div class="dash-dua">
      <div><h2>Omzet per ${langkah === 1 ? 'hari' : 'minggu'}</h2>
        <p class="grafik-baca" id="grafik-baca"></p>
        <div class="grafik"><span class="grafik-maks">${rp(maks)}</span>
          <div class="batang" id="batang" tabindex="0" role="slider" aria-label="Omzet per ${langkah === 1 ? 'hari' : 'minggu'}" aria-valuemin="1" aria-valuemax="${titik.length}">${titik.map((t, i) => `<span data-i="${i}" class="${t.omzet ? '' : 'nol'}"><i style="--t:${(t.omzet / maks) * 100}%"></i></span>`).join('')}</div></div>
        <div class="grafik-sumbu" aria-hidden="true"><span>${tulisWaktu(fTanggal, titik[0].dari)}</span><span>${tulisWaktu(fTanggal, titik.at(-1).sampai)}</span></div></div>
      <div><h2>Paling laris</h2><ol class="terlaris" style="list-style:none;padding:0;margin-bottom:0">${d.terlaris.map((t) => `<li><strong>${aman(t.nama)}</strong><span>${t.jumlah} terjual</span><b>${rp(t.omzet)}</b></li>`).join('')}</ol></div>
    </div>` : `<div class="kosong-adm"><h2>Belum ada penjualan selesai</h2><p>Grafik dan barang terlaris muncul setelah ada pesanan yang kamu tandai Selesai di bagian Pesanan.</p></div>`}`;
  if (maks) pilihTitik(titik.findLastIndex((t) => t.omzet));
}
let titikAktif = 0;
function pilihTitik(i) {
  titikAktif = Math.max(0, Math.min(titik.length - 1, i));
  const t = titik[titikAktif];
  const kapan = t.dari === t.sampai ? tulisWaktu(fHari, t.dari) : `${tulisWaktu(fTanggal, t.dari)} sampai ${tulisWaktu(fTanggal, t.sampai)}`;
  const teks = `${kapan}: ${rp(t.omzet)} dari ${t.pesanan} pesanan`;
  $('grafik-baca').textContent = teks;
  $('batang').setAttribute('aria-valuenow', titikAktif + 1);
  $('batang').setAttribute('aria-valuetext', teks);
  $('batang').querySelectorAll('span').forEach((s, j) => s.classList.toggle('aktif', j === titikAktif));
}
for (const jenis of ['pointerover', 'click']) {
  $('dash').addEventListener(jenis, (e) => { const s = e.target.closest('#batang span'); if (s) pilihTitik(Number(s.dataset.i)); });
}
$('dash').addEventListener('keydown', (e) => {
  if (e.target.id !== 'batang') return;
  const ke = { ArrowLeft: titikAktif - 1, ArrowDown: titikAktif - 1, ArrowRight: titikAktif + 1, ArrowUp: titikAktif + 1, Home: 0, End: titik.length - 1 }[e.key];
  if (ke === undefined) return;
  e.preventDefault();
  pilihTitik(ke);
});

/* ---------- Pesanan ---------- */
let saringStatus = '', pesanan = [], totalPesanan = 0, urutanPesanan = 0;
$('saring-status').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  saringStatus = b.dataset.status;
  document.querySelectorAll('#saring-status button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  muatPesanan(true);
});
$('pesanan-segar').addEventListener('click', () => muatPesanan(true));
$('pesanan-lagi').addEventListener('click', () => sibuk($('pesanan-lagi'), 'Memuat…', () => muatPesanan(false)));

async function muatPesanan(dariAwal) {
  const nomor = ++urutanPesanan;
  if (!$('daftar-pesanan').children.length) $('daftar-pesanan').innerHTML = '<p class="bantuan">Memuat pesanan…</p>';
  $('daftar-pesanan').classList.add('memuat');
  try {
    const h = await aksi('pesanan', { status: saringStatus, lewati: dariAwal ? 0 : pesanan.length });
    if (nomor !== urutanPesanan) return;
    const sudah = new Set(dariAwal ? [] : pesanan.map((p) => p.id));
    pesanan = [...(dariAwal ? [] : pesanan), ...h.daftar.filter((p) => !sudah.has(p.id))];
    totalPesanan = h.total;
    gambarPesanan();
    kabarToko();
  } catch (e) {
    if (!e.sesi && nomor === urutanPesanan) kabar(e.message, 'Coba lagi', () => muatPesanan(dariAwal));
  }
  if (nomor === urutanPesanan) $('daftar-pesanan').classList.remove('memuat');
}

function gambarPesanan() {
  const terbuka = new Set([...document.querySelectorAll('.pes[open]')].map((d) => d.dataset.id));
  $('daftar-pesanan').innerHTML = pesanan.map((p) => `
    <details class="pes" data-id="${aman(p.id)}" ${terbuka.has(p.id) ? 'open' : ''}>
      <summary><span class="pes-nama">${aman(p.nama)}</span><span class="pes-ket">${aman(p.id)}, ${aman(tulisWaktu(fWaktu, p.waktu))}</span>
        <span class="status" data-s="${aman(p.status)}">${aman(p.status)}</span><span class="pes-total">${rp(p.total)}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>
      <div class="pes-isi">
        <div><h3>Barang</h3><ul class="pes-barang">${p.isi.map((b) => `<li><span>${b.jumlah} x ${aman(b.nama)}</span><span>${rp(b.subtotal)}</span></li>`).join('')}</ul></div>
        <div><h3>Alamat kirim</h3><p class="pes-alamat">${aman(p.alamat)}</p>
          ${p.whatsapp ? `<a class="tombol kedua" target="_blank" rel="noopener" href="https://wa.me/${aman(p.whatsapp)}">WhatsApp +${aman(p.whatsapp)}</a>` : ''}</div>
        <div class="pes-status"><h3 id="st-${aman(p.id)}">Ubah status</h3><div class="chip-deret" role="group" aria-labelledby="st-${aman(p.id)}">${data.status.map((s) => `<button class="chip" type="button" data-ubah="${aman(s)}" aria-pressed="${s === p.status}">${aman(s)}</button>`).join('')}</div></div>
      </div>
    </details>`).join('') || `<div class="kosong-adm"><h2>${saringStatus ? `Tidak ada pesanan ${aman(saringStatus.toLowerCase())}` : 'Belum ada pesanan'}</h2><p>${saringStatus ? 'Pilih status lain untuk melihat pesanan lainnya.' : 'Pesanan dari halaman toko akan muncul di sini.'}</p></div>`;
  $('pesanan-lagi').hidden = pesanan.length >= totalPesanan;
}
$('daftar-pesanan').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-ubah]');
  if (!b || b.getAttribute('aria-pressed') === 'true') return;
  const p = pesanan.find((x) => x.id === b.closest('.pes').dataset.id);
  const status = b.dataset.ubah;
  const deret = b.parentElement.querySelectorAll('button');
  deret.forEach((x) => { x.disabled = true; });
  b.textContent = 'Menyimpan…';
  try {
    await aksi('ubahStatus', { id: p.id, status });
    const dulu = p.status;
    p.status = status;
    const n = parseInt($('nav-baru').textContent, 10) || 0;
    aturBaru(Math.max(0, n + (status === 'Baru') - (dulu === 'Baru')));
    sukses(`${p.id} sekarang ${status}`);
  } catch (err) {
    if (err.sesi) return;
    kabar(err.message, 'Tutup', kabarToko);
  }
  gambarPesanan();
  document.querySelector(`.pes[data-id="${CSS.escape(p.id)}"] [data-ubah="${status}"]`)?.focus({ preventScroll: true });
});

/* ---------- Produk ---------- */
const fotoProduk = (p, sizes) => (p.foto
  ? `<img class="gbr" loading="lazy" ${atributFoto(p.foto, sizes)} style="object-position:${aman(p.fokus || '50% 50%')}" alt="">`
  : '<span class="tanpa-foto">Belum ada foto</span>');
document.addEventListener('error', (e) => {
  if (e.target.matches?.('img.gbr')) e.target.outerHTML = '<span class="tanpa-foto">Foto gagal dimuat</span>';
}, true);

function gambarProduk() {
  const kata = $('produk-cari').value.trim().toLowerCase(), kat = $('produk-kat').value;
  const isi = data.produk.filter((p) => (!kat || p.kategori === kat) && p.nama.toLowerCase().includes(kata));
  const namaKat = (id) => data.kategori.find((k) => k.id === id)?.nama ?? 'Kategori belum dipilih';
  $('produk-hasil').textContent = `${isi.length} barang`;
  $('produk-daftar').innerHTML = isi.map((p) => `
    <li><button type="button" data-id="${aman(p.id)}" class="${p.tampil ? '' : 'tersembunyi'}">${fotoProduk(p, '4.5rem')}
      <span style="color:inherit"><strong>${aman(p.nama || 'Tanpa nama')}</strong><span>${p.harga > 0 ? rp(p.harga) : 'Harga belum diisi'}, ${aman(namaKat(p.kategori))}</span>
      ${p.unggulan || !p.tampil ? `<span class="tanda">${p.unggulan ? '<i>Unggulan</i>' : ''}${p.tampil ? '' : '<i>Disembunyikan</i>'}</span>` : ''}</span></button></li>`).join('');
}
$('produk-cari').addEventListener('input', gambarProduk);
$('produk-kat').addEventListener('change', gambarProduk);
$('produk-daftar').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) bukaProduk(data.produk.find((p) => p.id === b.dataset.id)); });
$('produk-baru').addEventListener('click', () => bukaProduk(null));

let diubah = null, fotoBaru = null, sidikAwal = '', menyimpan = false;
const fProduk = $('produk-form').elements;
const sidikProduk = () => JSON.stringify([fProduk.nama.value, fProduk.harga.value, fProduk.kategori.value, fProduk.deskripsi.value, fProduk.tampil.checked, fProduk.unggulan.checked, !!fotoBaru]);

function bukaProduk(p) {
  diubah = p;
  fotoBaru = null;
  $('produk-form').reset();
  $('pd-judul').textContent = p ? 'Ubah barang' : 'Barang baru';
  $('pd-hapus').hidden = !p;
  galat('pd-galat', '');
  fProduk.nama.value = p?.nama ?? '';
  fProduk.harga.value = p?.harga ? formatHarga(String(p.harga)) : '';
  fProduk.kategori.value = p?.kategori ?? '';
  fProduk.deskripsi.value = p?.deskripsi ?? '';
  fProduk.tampil.checked = p ? p.tampil : true;
  fProduk.unggulan.checked = p?.unggulan ?? false;
  $('pd-foto').innerHTML = fotoProduk(p ?? {}, '8rem');
  $('pd-berkas-label').textContent = p?.foto ? 'Ganti foto' : 'Pilih foto';
  sidikAwal = sidikProduk();
  $('produk-dialog').showModal();
  $('produk-dialog').scrollTop = 0;
}
async function tutupProduk() {
  if (menyimpan) return;
  if (sidikProduk() !== sidikAwal && !await tanya({ judul: 'Buang perubahan?', teks: 'Isian barang ini belum disimpan.', ya: 'Buang', batal: 'Lanjut mengisi' })) return;
  $('produk-dialog').close();
}
$('pd-tutup').addEventListener('click', tutupProduk);
$('produk-dialog').addEventListener('cancel', (e) => { if (e.target === $('produk-dialog')) { e.preventDefault(); tutupProduk(); } });

const formatHarga = (t) => t.replace(/\D/g, '').replace(/^0+/, '').slice(0, 10).replace(/\B(?=(\d{3})+$)/g, '.');
fProduk.harga.addEventListener('input', (e) => {
  const el = e.target;
  const digitKanan = el.value.slice(el.selectionEnd).replace(/\D/g, '').length;
  el.value = formatHarga(el.value);
  /* Kursor tetap di angka yang sama walaupun titik ribuan bertambah. */
  let i = el.value.length;
  for (let n = 0; i > 0 && n < digitKanan; i -= 1) if (/\d/.test(el.value[i - 1])) n += 1;
  el.setSelectionRange(i, i);
});

/** Foto ponsel bisa belasan megabyte; dikecilkan dulu supaya unggahan cepat dan toko ringan. */
async function kecilkanFoto(berkas) {
  const gambar = await createImageBitmap(berkas, { imageOrientation: 'from-image' });
  const skala = Math.min(1, 1600 / Math.max(gambar.width, gambar.height));
  const kanvas = document.createElement('canvas');
  kanvas.width = Math.max(1, Math.round(gambar.width * skala));
  kanvas.height = Math.max(1, Math.round(gambar.height * skala));
  const k = kanvas.getContext('2d');
  k.fillStyle = '#fff'; /* bagian tembus pandang menjadi putih di JPG */
  k.fillRect(0, 0, kanvas.width, kanvas.height);
  k.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
  gambar.close();
  const url = kanvas.toDataURL('image/jpeg', 0.85);
  return { url, tipe: 'image/jpeg', data: url.slice(url.indexOf(',') + 1) };
}
$('pd-berkas').addEventListener('change', async (e) => {
  const berkas = e.target.files[0];
  if (!berkas) return;
  galat('pd-galat', '');
  try {
    fotoBaru = await kecilkanFoto(berkas);
    $('pd-foto').innerHTML = `<img class="gbr" src="${fotoBaru.url}" alt="Foto yang dipilih">`;
    $('pd-berkas-label').textContent = 'Ganti foto';
  } catch {
    galat('pd-galat', 'Foto ini tidak bisa dibuka. Coba foto lain berformat JPG atau PNG.');
  }
  e.target.value = '';
});

$('produk-form').addEventListener('submit', (e) => {
  e.preventDefault();
  if (menyimpan) return;
  galat('pd-galat', '');
  const isi = {
    id: diubah?.id, nama: fProduk.nama.value, harga: Number(fProduk.harga.value.replace(/\D/g, '')), kategori: fProduk.kategori.value,
    deskripsi: fProduk.deskripsi.value, tampil: fProduk.tampil.checked, unggulan: fProduk.unggulan.checked,
  };
  if (fotoBaru) isi.fotoBaru = { tipe: fotoBaru.tipe, data: fotoBaru.data };
  simpanLewat($('pd-simpan'), fotoBaru ? 'Mengunggah foto…' : 'Menyimpan…', async () => {
    const p = await aksi('simpanProduk', isi);
    if (diubah) data.produk[data.produk.findIndex((x) => x.id === p.id)] = p;
    else data.produk.push(p);
    $('produk-dialog').close();
    gambarProduk();
    sukses(diubah ? 'Perubahan tersimpan' : `${p.nama} ditambahkan`);
  });
});
$('pd-hapus').addEventListener('click', async () => {
  if (menyimpan || !await tanya({ judul: `Hapus ${diubah.nama}?`, teks: 'Barang hilang dari toko dan dari paket yang memuatnya. Pesanan lama tetap tersimpan. Bila hanya habis sementara, lebih baik disembunyikan.', ya: 'Hapus', batal: 'Batal' })) return;
  simpanLewat($('pd-hapus'), 'Menghapus…', async () => {
    await aksi('hapusProduk', { id: diubah.id });
    data.produk = data.produk.filter((p) => p.id !== diubah.id);
    $('produk-dialog').close();
    gambarProduk();
    sukses(`${diubah.nama} dihapus`);
  });
});
async function simpanLewat(tombol, teks, kerja) {
  menyimpan = true;
  $('pd-simpan').disabled = $('pd-hapus').disabled = true;
  try {
    await sibuk(tombol, teks, kerja);
  } catch (err) {
    if (!err.sesi) galat('pd-galat', err.message);
  } finally {
    menyimpan = false;
    $('pd-simpan').disabled = $('pd-hapus').disabled = false;
  }
}

/* ---------- Pengaturan ---------- */
$('atur-form').addEventListener('pengaturan-tersimpan', (e) => {
  data.pengaturan = e.detail;
  kabarToko();
  sukses('Pengaturan tersimpan');
});

if (token) mulai().catch((e) => { if (!e.sesi) keLayarMasuk(e.message); });
else keLayarMasuk();
