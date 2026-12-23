/* Dipakai halaman toko dan admin. */
const $ = (id) => document.getElementById(id);
const angkaRp = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
/* Spasi antara "Rp" dan angka dibuat tidak terputus oleh Intl; harga selalu satu baris. */
const rp = (n) => angkaRp.format(n);
/* Semua teks dari spreadsheet dan pembeli lewat sini sebelum masuk innerHTML. */
const aman = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Memanggil fungsi server Apps Script sebagai Promise. */
const panggil = (nama, ...arg) => new Promise((ya, tidak) => {
  google.script.run.withSuccessHandler(ya).withFailureHandler((e) => tidak(new Error(pesanGalat(e))))[nama](...arg);
});
/* Google menambahkan "Error: " di depan, dan memakai pesan sendiri saat jaringan putus. */
function pesanGalat(e) {
  const pesan = String(e?.message || e || '').replace(/^(Uncaught )?(Error|Exception|ScriptError): /i, '');
  if (!pesan || /NetworkError|HTTP|server error|kesalahan server/i.test(pesan)) return 'Sambungan terputus. Periksa internet, lalu coba lagi.';
  return pesan;
}

function galat(id, teks) { $(id).textContent = teks; $(id).hidden = !teks; }

/** Mematikan tombol selama kerja berjalan, supaya tidak terkirim dua kali. */
async function sibuk(tombol, teks, kerja) {
  const asal = tombol.textContent;
  tombol.disabled = true;
  if (teks) tombol.textContent = teks;
  try { return await kerja(); } finally { tombol.disabled = false; if (teks) tombol.textContent = asal; }
}

/** Alamat foto: "drive:<id>" dari Google Drive, atau alamat https apa adanya. */
function atributFoto(foto, sizes) {
  const lebar = [160, 320, 480, 800, 1200];
  let ukuran = null;
  if (foto.startsWith('drive:')) ukuran = (w) => `https://lh3.googleusercontent.com/d/${foto.slice(6)}=w${w}`;
  else if (foto.startsWith('https://images.unsplash.com/')) ukuran = (w) => `${foto}?w=${w}&q=75&auto=format&fit=max`;
  if (!ukuran) return `src="${aman(foto)}"`;
  return `referrerpolicy="no-referrer" src="${aman(ukuran(480))}" srcset="${lebar.map((w) => `${aman(ukuran(w))} ${w}w`).join(', ')}" sizes="${sizes}"`;
}

/* Halaman tampil di dalam bingkai Google, tempat tautan "#" bisa membuka halaman kosong. */
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#"]');
  if (!a || e.defaultPrevented) return;
  e.preventDefault();
  const tujuan = $(a.getAttribute('href').slice(1));
  if (!tujuan) return;
  tujuan.scrollIntoView();
  if (a.classList.contains('lewati')) { tujuan.tabIndex = -1; tujuan.focus({ preventScroll: true }); }
});

/* Klik di luar dialog untuk peramban tanpa closedby */
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const luar = (e, d) => { const r = d.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
  document.querySelectorAll('dialog[closedby="any"]').forEach((d) => {
    let tekan = false;
    d.addEventListener('pointerdown', (e) => { tekan = luar(e, d); });
    d.addEventListener('pointerup', (e) => { if (tekan && luar(e, d)) d.close(); });
  });
}
