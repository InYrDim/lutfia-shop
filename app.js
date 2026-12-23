const $ = (id) => document.getElementById(id);
const rp = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
const produk = (id) => PRODUK.find((p) => p.id === id);
const ilustrasi = (id) => `<svg class="gbr" viewBox="0 0 120 120" aria-hidden="true">${MOTIF[id]}</svg>`;
/* sizes: lebar tampil foto, supaya ponsel tidak memuat berkas besar. */
function gambar(id, sizes = '10rem', { malas = true, alt = '' } = {}) {
  const url = FOTO[id];
  const unsplash = url.startsWith('https://images.unsplash.com/');
  const ukuran = (w) => `${url}?w=${w}&q=75&auto=format&fit=max`;
  const sumber = unsplash
    ? `src="${ukuran(480)}" srcset="${[160, 320, 480, 800, 1200].map((w) => `${ukuran(w)} ${w}w`).join(', ')}" sizes="${sizes}"`
    : `src="${url}"`;
  return `<img class="gbr" data-id="${id}" ${malas ? 'loading="lazy"' : ''} ${sumber} style="object-position:${FOKUS[id] || '50% 50%'}" alt="${alt}">`;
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

document.querySelectorAll('.wilayah').forEach((e) => { e.textContent = WILAYAH; });

/* ---------- Keranjang ---------- */
let tas = {};
try {
  const simpan = JSON.parse(localStorage.getItem('lutfia-tas')) || {};
  for (const [id, n] of Object.entries(simpan)) if (produk(id) && Number.isInteger(n) && n > 0) tas[id] = Math.min(n, 99);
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

function gambarTas(fokus) {
  const isi = isiTas();
  $('keranjang-judul').textContent = 'Keranjang';
  if (!isi.length) {
    $('keranjang-isi').innerHTML = `<div class="tas-kosong">${gambar('toples')}<h3>Masih kosong</h3><p>Barang yang kamu pilih akan muncul di sini.</p><button class="tombol" type="button" data-aksi="tutup">Lihat barang</button></div>`;
  } else {
    $('keranjang-isi').innerHTML = `<ul class="baris">${isi.map((p) => `
      <li><span class="petak">${gambar(p.id)}</span>
        <div><strong>${p.nama}</strong><span>${rp.format(p.harga * p.n)}</span></div>
        <div class="hitung" role="group" aria-label="Jumlah ${p.nama}">
          <button type="button" data-aksi="kurang" data-id="${p.id}" aria-label="${p.n === 1 ? 'Hapus' : 'Kurangi'} ${p.nama}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg></button>
          <output>${p.n}</output>
          <button type="button" data-aksi="tambah" data-id="${p.id}" aria-label="Tambah ${p.nama}" ${p.n > 98 ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12"/></svg></button>
        </div></li>`).join('')}</ul>
      <div class="ringkas"><p><span>Subtotal</span><strong>${rp.format(totalTas())}</strong></p><p class="kecil">Pengiriman hanya ke ${WILAYAH}. Ongkos kirim belum dihitung.</p>
      <button class="tombol lebar" type="button" data-aksi="pesan">Lanjut ke pemesanan</button></div>`;
  }
  if (fokus) ($('keranjang-isi').querySelector(fokus) || $('keranjang-judul')).focus();
}

function gambarPesan() {
  $('keranjang-judul').textContent = 'Pemesanan';
  $('keranjang-isi').innerHTML = `<form class="pesan-form" id="pesan-form">
    <p class="contoh">Prototipe: data ini tidak dikirim atau disimpan.</p>
    <label>Nama penerima<input name="nama" autocomplete="name" required></label>
    <label>Nomor WhatsApp<input name="wa" type="tel" inputmode="tel" autocomplete="tel" required pattern="[0-9+ \\-]{9,17}" title="Isi 9 sampai 17 angka, misalnya 0812 0000 0000"></label>
    <div><label>Alamat lengkap<textarea name="alamat" rows="3" autocomplete="street-address" aria-describedby="info-kirim" required></textarea></label>
    <p class="info-kirim" id="info-kirim">Kami hanya mengirim ke ${WILAYAH}.</p></div>
    <div class="ringkas"><p><span>Subtotal</span><strong>${rp.format(totalTas())}</strong></p>
    <button class="tombol lebar">Buat pesanan contoh</button>
    <button class="tautan" type="button" data-aksi="kembali">Kembali ke keranjang</button></div></form>`;
  $('keranjang-isi').querySelector('input').focus();
}

$('keranjang-isi').addEventListener('click', (e) => {
  const b = e.target.closest('[data-aksi]');
  if (!b) return;
  const { aksi, id } = b.dataset;
  if (aksi === 'tutup') $('keranjang').close();
  if (aksi === 'pesan') gambarPesan();
  if (aksi === 'kembali') gambarTas('[data-aksi="pesan"]');
  if (aksi === 'tambah' || aksi === 'kurang') {
    tas[id] += aksi === 'tambah' ? 1 : -1;
    if (tas[id] < 1) delete tas[id];
    simpanTas();
    gambarTas(`[data-aksi="${aksi}"][data-id="${id}"]`);
  }
});
$('keranjang-isi').addEventListener('submit', (e) => {
  e.preventDefault();
  tas = {};
  simpanTas();
  $('keranjang-judul').textContent = 'Terima kasih';
  $('keranjang-isi').innerHTML = `<div class="tas-kosong">${gambar('vas')}<h3>Pesanan contoh selesai</h3><p>Di toko yang sebenarnya, langkah berikutnya adalah konfirmasi dan pembayaran.</p><button class="tombol" type="button" data-aksi="tutup">Kembali belanja</button></div>`;
  $('keranjang-judul').focus();
});
$('buka-tas').addEventListener('click', () => { gambarTas(); $('keranjang').showModal(); });

/* ---------- Barang unggulan ---------- */
let terpilih = UNGGULAN[0];
const butir = (p) => `<li><button type="button" data-id="${p.id}" aria-pressed="${p.id === terpilih}">${gambar(p.id, '(max-width: 700px) 30vw, 14rem', { malas: false })}<span>${p.nama}</span></button></li>`;
$('motif').innerHTML = UNGGULAN.map(produk).map(butir).join('');

function isiLabel() {
  const p = produk(terpilih);
  $('label-gambar').innerHTML = gambar(p.id, '10rem', { malas: false });
  $('label-nama').textContent = p.nama;
  $('label-harga').textContent = rp.format(p.harga);
  const b = $('label-beli');
  clearTimeout(b._t);
  b.textContent = 'Masukkan keranjang';
  document.querySelectorAll('.motif button').forEach((m) => m.setAttribute('aria-pressed', m.dataset.id === terpilih));
}
document.querySelectorAll('.motif').forEach((m) => m.addEventListener('click', (e) => {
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
}));
$('label-beli').addEventListener('click', (e) => masukkan([terpilih], 1, e.currentTarget));

/* ---------- Daftar barang ---------- */
const saring = { kat: 'semua', kata: '', urut: 'pilihan' };

function gambarKisi() {
  const kata = saring.kata.trim().toLowerCase();
  let isi = PRODUK.filter((p) => (saring.kat === 'semua' || p.kat === saring.kat)
    && `${p.nama} ${p.desk} ${KATEGORI[p.kat].nama}`.toLowerCase().includes(kata));
  if (saring.urut !== 'pilihan') isi = isi.toSorted((a, b) => (saring.urut === 'murah' ? a.harga - b.harga : b.harga - a.harga));
  /* Petak besar hanya di urutan toko, supaya urutan harga terbaca lurus. */
  const besar = saring.urut === 'pilihan' && !kata;
  $('kisi').innerHTML = isi.map((p) => `
    <li class="${besar && p.utama ? 'utama' : ''}">
      <button class="petak" type="button" data-rinci="${p.id}" aria-label="Lihat ${p.nama}">${gambar(p.id, besar && p.utama ? '(max-width: 700px) 92vw, 48vw' : '(max-width: 700px) 46vw, 24vw')}</button>
      <div class="ket"><h3>${p.nama}</h3><p class="harga">${rp.format(p.harga)}</p></div>
      <button class="plus" type="button" data-beli="${p.id}" aria-label="Masukkan ${p.nama} ke keranjang"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="tanda" d="M6 12h12M12 6v12"/><path class="centang" d="m5 12.500 4.500 4.500L19 7.500"/></svg></button>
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
  $('rinci-harga').textContent = rp.format(p.harga);
  $('rinci-desk').textContent = p.desk;
  $('rinci-kat').textContent = `Kategori: ${KATEGORI[p.kat].nama}`;
  $('rinci').showModal();
}
$('kurang').addEventListener('click', () => setBanyak(banyak - 1));
$('tambah').addEventListener('click', () => setBanyak(banyak + 1));
$('rinci-beli').addEventListener('click', (e) => masukkan([rinciId], banyak, e.currentTarget));

/* ---------- Paduan ---------- */
$('daftar-paduan').innerHTML = PADUAN.map((s, i) => `
  <article class="set">
    <div class="set-gambar">${s.isi.map((id) => gambar(id, '(max-width: 900px) 31vw, 11vw')).join('')}</div>
    <div class="set-teks"><h3>${s.nama}</h3><p>${s.teks}</p>
      <ul class="set-isi">${s.isi.map((id) => `<li>${produk(id).nama}</li>`).join('')}</ul></div>
    <div class="set-beli"><p class="harga">${rp.format(s.isi.reduce((t, id) => t + produk(id).harga, 0))}</p>
      <button class="tombol" type="button" data-set="${i}" aria-label="Masukkan paket ${s.nama} ke keranjang">Masukkan paket</button></div>
  </article>`).join('');
$('daftar-paduan').addEventListener('click', (e) => {
  const b = e.target.closest('[data-set]');
  if (b) masukkan(PADUAN[b.dataset.set].isi, 1, b);
});

/* Klik di luar dialog untuk peramban tanpa closedby */
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const luar = (e, d) => { const r = d.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
  document.querySelectorAll('dialog').forEach((d) => {
    let tekan = false;
    d.addEventListener('pointerdown', (e) => { tekan = luar(e, d); });
    d.addEventListener('pointerup', (e) => { if (tekan && luar(e, d)) d.close(); });
  });
}

simpanTas();
isiLabel();
gambarKisi();
