let TOKO = {}, PRODUK = [], KATEGORI = {}, PAKET = [], UNGGULAN = [], BESAR = new Set();
const produk = (id) => PRODUK.find((p) => p.id === id);

/* Cadangan bila foto kosong atau gagal dimuat: ilustrasi barang contoh, atau kado berpita. */
const KADO = '<rect x="22" y="50" width="76" height="54" rx="8" fill="#FFD5E1"/><rect x="16" y="38" width="88" height="20" rx="6" fill="#F9B3C8"/><path d="M53 38h14v66H53z" fill="#E8719A"/><path d="M60 38C44 38 34 30 38 21s18-4 22 17c4-21 18-26 22-17s-6 17-22 17z" fill="#C93B72"/>';
const ilustrasi = (id) => `<svg class="gbr" viewBox="0 0 120 120" aria-hidden="true">${Object.hasOwn(MOTIF, id) ? MOTIF[id] : KADO}</svg>`;
/* sizes: lebar tampil foto, supaya ponsel tidak memuat berkas besar. */
function gambar(id, sizes = '10rem', { malas = true, alt = '' } = {}) {
  const p = produk(id);
  if (!p?.foto) return ilustrasi(id);
  return `<img class="gbr" data-id="${aman(id)}" ${malas ? 'loading="lazy"' : ''} ${atributFoto(p.foto, sizes)} style="object-position:${aman(p.fokus || '50% 50%')}" alt="${aman(alt)}">`;
}
/* Peristiwa error pada gambar tidak menggelembung, jadi ditangkap di fase capture. */
document.addEventListener('error', (e) => {
  if (e.target.matches?.('img.gbr')) e.target.outerHTML = ilustrasi(e.target.dataset.id);
}, true);
const tenang = matchMedia('(prefers-reduced-motion: reduce)');

/* Transisi hanya sebagai tambahan: tanpa dukungan, perubahan langsung terjadi. */
function transisi(ubah) {
  if (!document.startViewTransition || tenang.matches) { ubah(); return null; }
  return document.startViewTransition(ubah);
}

/* ---------- Data dari server ---------- */
function terapkan(data) {
  TOKO = data.toko;
  PRODUK = data.produk;
  PAKET = data.paket;
  KATEGORI = Object.fromEntries(data.kategori.map((k) => [k.id, k]));
  const pilihan = PRODUK.filter((p) => p.unggulan);
  UNGGULAN = (pilihan.length ? pilihan : PRODUK).slice(0, 6).map((p) => p.id);
  /* Satu petak besar per kategori: unggulan terakhir, supaya petak besar tersebar di daftar. */
  BESAR = new Set(Object.values(Object.fromEntries(pilihan.map((p) => [p.kat, p.id]))));

  document.querySelectorAll('.wilayah').forEach((e) => { e.textContent = TOKO.wilayah; });
  $('label-contoh').hidden = !TOKO.contoh;
  $('kaki-alamat').textContent = TOKO.alamat;
  $('kaki-ongkir').textContent = infoOngkir();
  tautanKaki('kaki-wa', TOKO.whatsapp, `https://wa.me/${TOKO.whatsapp}`, `+${TOKO.whatsapp}`);
  tautanKaki('kaki-ig', TOKO.instagram, `https://instagram.com/${TOKO.instagram}`, `@${TOKO.instagram}`);

  for (const id of Object.keys(tas)) if (!produk(id)) delete tas[id];
  simpanTas();
  $('gagal').hidden = true;
  $('label').hidden = $('motif').hidden = !UNGGULAN.length;
  if (UNGGULAN.length) {
    if (!UNGGULAN.includes(terpilih)) terpilih = UNGGULAN[0];
    $('motif').innerHTML = UNGGULAN.map(produk).map(butir).join('');
    isiLabel();
  }
  gambarKisi();
  gambarPaket();
}
function tautanKaki(id, ada, href, teks) {
  $(id).hidden = !ada;
  const a = $(id).querySelector('a');
  a.href = href;
  a.textContent = teks;
}
const infoOngkir = () => TOKO.infoOngkir || 'Ongkos kirim dikonfirmasi lewat WhatsApp.';

async function muat() {
  $('ulang').disabled = true;
  try {
    terapkan(await panggil('ambilToko'));
  } catch (e) {
    $('gagal').hidden = false;
    $('gagal-teks').textContent = e.message;
  }
  $('ulang').disabled = false;
}
$('ulang').addEventListener('click', muat);

/* ---------- Keranjang ---------- */
let tas = {};
try {
  const simpan = JSON.parse(localStorage.getItem('lutfia-tas')) || {};
  for (const [id, n] of Object.entries(simpan)) if (Number.isInteger(n) && n > 0) tas[id] = Math.min(n, 99);
} catch { tas = {}; }

const isiTas = () => Object.entries(tas).map(([id, n]) => ({ ...produk(id), n }));
const totalTas = () => isiTas().reduce((t, p) => t + p.harga * p.n, 0);

function simpanTas() {
  try { localStorage.setItem('lutfia-tas', JSON.stringify(tas)); } catch { /* mode privat */ }
  const n = Object.values(tas).reduce((a, b) => a + b, 0);
  $('jumlah').textContent = n;
  $('buka-tas').setAttribute('aria-label', `Keranjang, ${n} barang`);
}

function masukkan(ids, n, tombol) {
  for (const id of ids) tas[id] = Math.min((tas[id] || 0) + n, 99);
  simpanTas();
  if (!tenang.matches) $('jumlah').animate([{ scale: 1 }, { scale: 1.45 }, { scale: 1 }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
  if (!tombol) return;
  $('hasil').textContent = `${ids.map((id) => produk(id).nama).join(', ')} masuk keranjang`;
  clearTimeout(tombol._t);
  /* Tombol ikon berganti centang, tombol berteks berganti kata. */
  if (tombol.classList.contains('plus')) {
    tombol.classList.add('sudah');
    tombol._t = setTimeout(() => tombol.classList.remove('sudah'), 1600);
    return;
  }
  tombol.dataset.asal ||= tombol.textContent;
  tombol.textContent = 'Sudah masuk';
  tombol._t = setTimeout(() => { tombol.textContent = tombol.dataset.asal; }, 1600);
}

function gambarTas(fokus, pesan = '') {
  const isi = isiTas();
  const kabar = pesan ? `<p class="galat" role="alert">${aman(pesan)}</p>` : '';
  $('keranjang-judul').textContent = 'Keranjang';
  if (!isi.length) {
    $('keranjang-isi').innerHTML = `${kabar}<div class="tas-kosong">${ilustrasi('')}<h3>Masih kosong</h3><p>Barang yang kamu pilih akan muncul di sini.</p><button class="tombol" type="button" data-aksi="tutup">Lihat barang</button></div>`;
  } else {
    $('keranjang-isi').innerHTML = `${kabar}<ul class="baris">${isi.map((p) => `
      <li><span class="petak">${gambar(p.id)}</span>
        <div><strong>${aman(p.nama)}</strong><span>${rp(p.harga * p.n)}</span></div>
        <div class="hitung" role="group" aria-label="Jumlah ${aman(p.nama)}">
          <button type="button" data-aksi="kurang" data-id="${aman(p.id)}" aria-label="${p.n === 1 ? 'Hapus' : 'Kurangi'} ${aman(p.nama)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg></button>
          <output>${p.n}</output>
          <button type="button" data-aksi="tambah" data-id="${aman(p.id)}" aria-label="Tambah ${aman(p.nama)}" ${p.n > 98 ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12"/></svg></button>
        </div></li>`).join('')}</ul>
      <div class="ringkas"><p><span>Subtotal</span><strong>${rp(totalTas())}</strong></p><p class="kecil">Pengiriman hanya ke ${aman(TOKO.wilayah)}. ${aman(infoOngkir())}</p>
      ${TOKO.bisaPesan ? '<button class="tombol lebar" type="button" data-aksi="pesan">Lanjut ke pemesanan</button>' : '<p class="galat">Toko belum menerima pesanan lewat halaman ini.</p>'}</div>`;
  }
  if (fokus) ($('keranjang-isi').querySelector(fokus) || $('keranjang-judul')).focus();
}

/* Isian pembeli disimpan selama halaman terbuka, supaya tidak hilang saat kembali ke keranjang. */
const pembeli = { nama: '', wa: '', alamat: '' };
let terakhir = { sidik: '', kunci: '' };
let mengirim = false;

function gambarPesan() {
  $('keranjang-judul').textContent = 'Pemesanan';
  $('keranjang-isi').innerHTML = `<form class="pesan-form" id="pesan-form" aria-labelledby="keranjang-judul">
    <label>Nama penerima<input name="nama" autocomplete="name" maxlength="100" required value="${aman(pembeli.nama)}"></label>
    <label>Nomor WhatsApp<input name="wa" type="tel" inputmode="tel" autocomplete="tel" required pattern="[0-9+ \\-]{9,20}" title="Isi nomor WhatsApp, misalnya 0812 0000 0000" value="${aman(pembeli.wa)}"></label>
    <div><label>Alamat lengkap<textarea name="alamat" rows="3" autocomplete="street-address" aria-describedby="info-kirim" maxlength="500" required>${aman(pembeli.alamat)}</textarea></label>
    <p class="info-kirim" id="info-kirim">Kami hanya mengirim ke ${aman(TOKO.wilayah)}. ${aman(infoOngkir())}</p></div>
    <div class="ringkas"><p><span>Subtotal</span><strong>${rp(totalTas())}</strong></p>
    <p class="galat" id="pesan-galat" role="alert" hidden></p>
    <button class="tombol lebar" id="pesan-kirim">Buat pesanan</button>
    <button class="tautan" type="button" data-aksi="kembali">Kembali ke keranjang</button></div></form>`;
  $('keranjang-isi').querySelector('input').focus();
}

$('keranjang-isi').addEventListener('input', (e) => { if (e.target.name in pembeli) pembeli[e.target.name] = e.target.value; });
$('keranjang-isi').addEventListener('click', (e) => {
  const b = e.target.closest('[data-aksi]');
  if (!b || mengirim) return;
  const { aksi, id } = b.dataset;
  if (aksi === 'tutup') $('keranjang').close();
  if (aksi === 'pesan') gambarPesan();
  if (aksi === 'kembali') gambarTas('[data-aksi="pesan"]');
  if (aksi === 'tambah' || aksi === 'kurang') {
    tas[id] += aksi === 'tambah' ? 1 : -1;
    if (tas[id] < 1) delete tas[id];
    simpanTas();
    gambarTas(`[data-aksi="${aksi}"][data-id="${CSS.escape(id)}"]`);
  }
});
$('keranjang-isi').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (mengirim) return;
  Object.assign(pembeli, Object.fromEntries(new FormData(e.target)));
  const isi = { ...pembeli, isi: Object.entries(tas).map(([id, n]) => ({ id, n })), total: totalTas() };
  /* Mengirim ulang isian yang sama memakai kunci yang sama, jadi server tidak mencatat dua pesanan. */
  const sidik = JSON.stringify(isi);
  if (sidik !== terakhir.sidik) terakhir = { sidik, kunci: crypto.randomUUID() };
  mengirim = true;
  $('pesan-kirim').disabled = true;
  $('pesan-kirim').textContent = 'Mengirim pesanan…';
  $('pesan-galat').hidden = true;
  try {
    const h = await panggil('buatPesanan', { ...isi, kunci: terakhir.kunci });
    mengirim = false;
    if (!h.ok) {
      terapkan(h.data);
      gambarTas('[data-aksi="pesan"]', h.pesan);
      return;
    }
    tas = {};
    simpanTas();
    gambarSelesai(h);
  } catch (galat) {
    mengirim = false;
    $('pesan-kirim').disabled = false;
    $('pesan-kirim').textContent = 'Buat pesanan';
    $('pesan-galat').textContent = galat.message;
    $('pesan-galat').hidden = false;
  }
});

function gambarSelesai(h) {
  $('keranjang-judul').textContent = 'Terima kasih';
  $('keranjang-isi').innerHTML = `<div class="tas-kosong selesai">${ilustrasi('')}<h3>Pesanan tercatat</h3><p class="nomor">${aman(h.id)}</p><p>Subtotal ${rp(h.total)}. Kirim pesannya ke WhatsApp toko untuk konfirmasi ongkos kirim dan pembayaran.</p>
    <a class="tombol" href="${aman(h.tautan)}" target="_blank" rel="noopener">Kirim ke WhatsApp</a>
    <button class="tautan" type="button" data-aksi="tutup">Kembali belanja</button></div>`;
  $('keranjang-judul').focus();
}
$('buka-tas').addEventListener('click', () => { if (!mengirim) gambarTas(); $('keranjang').showModal(); });

/* ---------- Barang unggulan ---------- */
let terpilih = '';
const butir = (p) => `<li><button type="button" data-id="${aman(p.id)}" aria-pressed="${p.id === terpilih}">${gambar(p.id, '(max-width: 700px) 30vw, 14rem', { malas: false })}<span>${aman(p.nama)}</span></button></li>`;

function isiLabel() {
  const p = produk(terpilih);
  $('label-gambar').innerHTML = gambar(p.id, '10rem', { malas: false });
  $('label-nama').textContent = p.nama;
  $('label-harga').textContent = rp(p.harga);
  const b = $('label-beli');
  clearTimeout(b._t);
  b.textContent = 'Masukkan keranjang';
  document.querySelectorAll('.motif button').forEach((m) => m.setAttribute('aria-pressed', m.dataset.id === terpilih));
}
$('motif').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.dataset.id === terpilih) return;
  const asal = b.querySelector('.gbr');
  asal.style.viewTransitionName = 'petik';
  const t = transisi(() => {
    asal.style.viewTransitionName = '';
    terpilih = b.dataset.id;
    isiLabel();
    if (document.startViewTransition && !tenang.matches) $('label-gambar').firstElementChild.style.viewTransitionName = 'petik';
  });
  const lepas = () => { $('label-gambar').firstElementChild.style.viewTransitionName = ''; };
  t ? t.finished.finally(lepas) : lepas();
});
$('label-beli').addEventListener('click', (e) => masukkan([terpilih], 1, e.currentTarget));

/* ---------- Daftar barang ---------- */
const saring = { kat: 'semua', kata: '', urut: 'pilihan' };

function gambarKisi() {
  const kata = saring.kata.trim().toLowerCase();
  let isi = PRODUK.filter((p) => (saring.kat === 'semua' || p.kat === saring.kat)
    && `${p.nama} ${p.desk} ${KATEGORI[p.kat].nama}`.toLowerCase().includes(kata));
  if (saring.urut !== 'pilihan') isi = isi.toSorted((a, b) => (saring.urut === 'murah' ? a.harga - b.harga : b.harga - a.harga));
  /* Petak besar hanya di urutan toko, supaya urutan harga terbaca lurus. */
  const besar = (p) => saring.urut === 'pilihan' && !kata && BESAR.has(p.id);
  $('kisi').innerHTML = isi.map((p) => `
    <li class="${besar(p) ? 'utama' : ''}">
      <button class="petak" type="button" data-rinci="${aman(p.id)}" aria-label="Lihat ${aman(p.nama)}">${gambar(p.id, besar(p) ? '(max-width: 700px) 92vw, 48vw' : '(max-width: 700px) 46vw, 24vw')}</button>
      <div class="ket"><h3>${aman(p.nama)}</h3><p class="harga">${rp(p.harga)}</p></div>
      <button class="plus" type="button" data-beli="${aman(p.id)}" aria-label="Masukkan ${aman(p.nama)} ke keranjang"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="tanda" d="M6 12h12M12 6v12"/><path class="centang" d="m5 12.500 4.500 4.500L19 7.500"/></svg></button>
    </li>`).join('');
  $('judul-barang').textContent = saring.kat === 'semua' ? 'Semua barang' : KATEGORI[saring.kat].nama;
  $('kosong').hidden = isi.length > 0;
  $('hasil').textContent = `${isi.length} barang ditampilkan`;
  document.querySelectorAll('#saring button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.kat === saring.kat));
}
const pilihKategori = (kat) => { saring.kat = kat; saring.kata = ''; $('cari').value = ''; gambarKisi(); };

$('saring').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  saring.kat = b.dataset.kat;
  gambarKisi();
  /* Di ponsel deretan ini menempel: geser pilihan ke tengah dan kembali ke awal hasil. */
  const deret = $('saring');
  deret.scrollTo({ left: b.offsetLeft - (deret.clientWidth - b.offsetWidth) / 2, behavior: tenang.matches ? 'auto' : 'smooth' });
  if ($('kisi').getBoundingClientRect().top < 0) $('kisi').scrollIntoView({ behavior: 'instant' });
});
document.querySelectorAll('nav [data-kat]').forEach((a) => a.addEventListener('click', () => pilihKategori(a.dataset.kat)));
$('cari').addEventListener('input', (e) => { saring.kata = e.target.value; gambarKisi(); });
$('urut').addEventListener('change', (e) => { saring.urut = e.target.value; gambarKisi(); });
$('reset').addEventListener('click', () => { pilihKategori('semua'); $('cari').focus(); });
$('kisi').addEventListener('click', (e) => {
  const beli = e.target.closest('[data-beli]');
  const lihat = e.target.closest('[data-rinci]');
  if (beli) masukkan([beli.dataset.beli], 1, beli);
  if (lihat) bukaRinci(lihat.dataset.rinci);
});

/* ---------- Rincian ---------- */
let rinciId, banyak = 1;
const setBanyak = (n) => { banyak = Math.max(1, Math.min(99, n)); $('banyak').textContent = banyak; $('kurang').disabled = banyak === 1; };
function bukaRinci(id) {
  const p = produk(id);
  rinciId = id;
  setBanyak(1);
  $('rinci-gambar').innerHTML = gambar(id, '(max-width: 700px) 80vw, 24rem', { malas: false, alt: `Foto ${p.nama}` });
  $('rinci-nama').textContent = p.nama;
  $('rinci-harga').textContent = rp(p.harga);
  $('rinci-desk').textContent = p.desk;
  $('rinci-kat').textContent = `Kategori: ${KATEGORI[p.kat].nama}`;
  $('rinci').showModal();
}
$('kurang').addEventListener('click', () => setBanyak(banyak - 1));
$('tambah').addEventListener('click', () => setBanyak(banyak + 1));
$('rinci-beli').addEventListener('click', (e) => masukkan([rinciId], banyak, e.currentTarget));

/* ---------- Paket ---------- */
function gambarPaket() {
  $('paket').hidden = !PAKET.length;
  document.querySelector('nav [href="#paket"]').hidden = !PAKET.length;
  $('daftar-paduan').innerHTML = PAKET.map((s, i) => `
  <article class="set">
    <div class="set-gambar">${s.isi.map((id) => gambar(id, '(max-width: 900px) 31vw, 11vw')).join('')}</div>
    <div class="set-teks"><h3>${aman(s.nama)}</h3><p>${aman(s.teks)}</p>
      <ul class="set-isi">${s.isi.map((id) => `<li>${aman(produk(id).nama)}</li>`).join('')}</ul></div>
    <div class="set-beli"><p class="harga">${rp(s.isi.reduce((t, id) => t + produk(id).harga, 0))}</p>
      <button class="tombol" type="button" data-set="${i}" aria-label="Masukkan paket ${aman(s.nama)} ke keranjang">Masukkan paket</button></div>
  </article>`).join('');
}
$('daftar-paduan').addEventListener('click', (e) => {
  const b = e.target.closest('[data-set]');
  if (b) masukkan(PAKET[b.dataset.set].isi, 1, b);
});

/* Penanda yang tidak terganti berarti server gagal membaca data saat halaman dibuat. */
if (typeof DATA_AWAL === 'object') terapkan(DATA_AWAL);
else muat();

/* Memberi tahu halaman coating di GitHub Pages bahwa toko sudah terbuka. Isinya bukan rahasia. */
if (top !== window) top.postMessage('lutfia-terbuka', '*');
