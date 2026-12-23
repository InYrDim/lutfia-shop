const { mode, token, isi } = DATA_MENU;
const wadah = $('isi');
const tutup = () => google.script.host.close();
const TUTUP = '<button class="tombol kedua" type="button" data-tutup>Tutup</button>';
document.addEventListener('click', (e) => { if (e.target.closest('[data-tutup]')) tutup(); });

async function aksi(nama, kirim) {
  try {
    return await panggil('adminPanggil', token, nama, kirim);
  } catch (e) {
    if (e.message.startsWith('SESI:')) throw new Error('Jendela ini sudah terlalu lama terbuka. Tutup, lalu buka lagi dari menu Lutfia Shop.');
    throw e;
  }
}
let jeda;
function sukses(teks) {
  $('sukses').textContent = teks;
  $('sukses').classList.add('tampil');
  clearTimeout(jeda);
  jeda = setTimeout(() => $('sukses').classList.remove('tampil'), 3500);
}

const JENDELA = {
  tautan() {
    const baris = (id, nama, url) => `<div class="tautan-baris"><label for="${id}">${nama}</label><input id="${id}" readonly value="${aman(url)}">
      <button class="tombol kedua" type="button" data-salin="${id}">Salin</button><a class="tombol" href="${aman(url)}" target="_blank" rel="noopener">Buka</a></div>`;
    wadah.innerHTML = isi.toko
      ? `${baris('t-toko', 'Toko, untuk dibagikan ke pembeli', isi.toko)}${baris('t-admin', 'Admin, hanya untukmu', `${isi.toko}?hal=admin`)}`
      : '<p class="galat">Alamat toko belum diketahui. Deploy toko sekali lagi, lalu buka menu ini.</p>';
    wadah.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-salin]');
      if (!b) return;
      const masukan = $(b.dataset.salin);
      masukan.select();
      /* Bingkai Google bisa melarang clipboard API, jadi cara lama menjadi cadangan. */
      const berhasil = await navigator.clipboard?.writeText(masukan.value).then(() => true, () => false) || document.execCommand('copy');
      sukses(berhasil ? 'Alamat disalin' : 'Alamat sudah diblok. Tekan Ctrl+C untuk menyalin');
    });
  },

  ringkasan() {
    const baris = (nama, f, kelas = '') => `<tr><th scope="row">${nama}</th>${isi.rentang.map((r) => `<td class="${kelas}">${f(r)}</td>`).join('')}</tr>`;
    wadah.innerHTML = `<table><thead><tr><td></td>${isi.rentang.map((r) => `<th scope="col">${aman(r.nama)}</th>`).join('')}</tr></thead>
      <tbody>${baris('Omzet', (r) => rp(r.omzet), 'besar')}${baris('Pesanan selesai', (r) => r.selesai)}${baris('Pesanan masuk', (r) => r.masuk)}</tbody></table>
      <p class="bagian-jendela">${isi.baru ? `<strong>${isi.baru} pesanan baru</strong> belum diproses.` : 'Tidak ada pesanan baru yang menunggu.'}</p>
      <h2 class="bagian-jendela">Paling laris, 30 hari</h2>
      ${isi.terlaris.length ? `<ol class="terlaris">${isi.terlaris.map((t) => `<li><strong>${aman(t.nama)}</strong><span>${t.jumlah} terjual</span><b>${rp(t.omzet)}</b></li>`).join('')}</ol>` : '<p class="bantuan">Muncul setelah ada pesanan yang ditandai Selesai.</p>'}`;
  },

  whatsapp() {
    wadah.innerHTML = `${isi.daftar.map((p) => `<div class="butir"><div><strong>${aman(p.nama)}</strong><span class="bantuan">${aman(p.id)}, ${aman(p.status)}</span></div>
      ${p.tautan ? `<a class="tombol" href="${aman(p.tautan)}" target="_blank" rel="noopener">WhatsApp</a>` : '<span class="bantuan">Nomor tidak benar</span>'}</div>`).join('')}
      ${isi.lebih > 0 ? `<p class="bantuan">${isi.lebih} pesanan lain tidak ditampilkan. Blok paling banyak 30 baris.</p>` : ''}`;
  },

  pengaturan() {
    $('isi-pengaturan').hidden = false;
    isiPengaturan(isi.pengaturan);
    $('atur-form').addEventListener('pengaturan-tersimpan', () => sukses('Pengaturan tersimpan'));
  },

  paket: daftarPaket,

  laporan() {
    wadah.innerHTML = `<form class="formulir" id="lap-form" aria-label="Laporan bulanan">
      <div class="isian"><label for="lap-bulan">Bulan</label><select id="lap-bulan" name="bulan">${isi.bulan.map((b) => `<option value="${aman(b.kode)}">${aman(b.nama)}</option>`).join('')}</select>
      <p class="bantuan">Laporan menjadi tab baru di spreadsheet ini. Isinya omzet per hari dan semua barang yang terjual.</p></div>
      <p class="galat" id="lap-kabar" role="alert" hidden></p>
      <div class="kaki-jendela" style="margin-top:0">${TUTUP}<button class="tombol" id="lap-buat">Buat laporan</button></div></form>`;
    let timpa = false;
    const awal = () => { timpa = false; galat('lap-kabar', ''); $('lap-buat').textContent = 'Buat laporan'; };
    $('lap-bulan').addEventListener('change', awal);
    $('lap-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      galat('lap-kabar', '');
      try {
        const h = await sibuk($('lap-buat'), 'Membuat laporan…', () => aksi('buatLaporan', { bulan: $('lap-bulan').value, timpa }));
        if (h.ada) {
          timpa = true;
          galat('lap-kabar', `Tab "${h.nama}" sudah ada. Kalau diganti, catatan yang kamu tulis di tab itu ikut hilang.`);
          $('lap-buat').textContent = 'Ganti laporan lama';
          return;
        }
        wadah.innerHTML = `<h2>Laporan selesai</h2><p style="margin-top:.5rem">Buka tab <strong>${aman(h.nama)}</strong> di bagian bawah spreadsheet.</p><div class="kaki-jendela">${TUTUP}</div>`;
      } catch (err) { awal(); galat('lap-kabar', err.message); }
    });
  },

  periksa() {
    const n = isi.masalah.length;
    wadah.innerHTML = n ? `<p>${n} hal perlu dilihat. Tidak ada yang diubah.</p>${isi.masalah.slice(0, 100).map((m) => `<div class="butir"><div><strong>${aman(m.tab)}${m.baris ? `, baris ${m.baris}` : ''}</strong>${aman(m.pesan)}</div></div>`).join('')}
      ${n > 100 ? `<p class="bantuan">Yang ditampilkan 100 pertama.</p>` : ''}`
      : '<h2>Semua data baik</h2><p style="margin-top:.5rem">Produk, paket, pesanan, dan pengaturan sudah lengkap.</p>';
  },

  cadangan() {
    wadah.innerHTML = `<h2>Cadangan selesai</h2><p style="margin-top:.5rem">Tersimpan di Drive kamu sebagai <strong>${aman(isi.nama)}</strong>.</p>
      <p class="bantuan" style="margin-top:.5rem">Isinya nama, nomor, dan alamat pembeli, jadi jangan dibagikan lewat link. Foto produk tidak ikut disalin.</p>
      <div class="kaki-jendela">${TUTUP}<a class="tombol" href="${aman(isi.url)}" target="_blank" rel="noopener">Buka cadangan</a></div>`;
  },
};

/* ---------- Paket ---------- */
const barang = (id) => isi.produk?.find((p) => p.id === id);
function daftarPaket() {
  wadah.innerHTML = `${isi.paket.map((p) => {
    const masalah = p.isi.filter((id) => !barang(id)?.tampil).map((id) => barang(id)?.nama || id);
    const kabar = !p.tampil ? 'Disembunyikan dari toko' : masalah.length ? `Tidak tampil, karena ${masalah.join(' dan ')} tidak ada di toko` : p.isi.length !== 3 ? 'Isinya bukan 3 barang' : '';
    return `<div class="butir"><div><strong>${aman(p.nama || 'Tanpa nama')}</strong><span class="bantuan">${aman(p.isi.map((id) => barang(id)?.nama || id).join(', '))}</span>${kabar ? `<br><span class="peringatan">${aman(kabar)}</span>` : ''}</div>
      <button class="tombol kedua" type="button" data-paket="${aman(p.id)}" aria-label="Ubah paket ${aman(p.nama)}">Ubah</button></div>`;
  }).join('') || '<h2>Belum ada paket</h2><p style="margin-top:.5rem">Gabungkan tiga barang yang cocok dipakai bersama.</p>'}
    <div class="kaki-jendela">${TUTUP}<button class="tombol" type="button" data-paket="">Tambah paket</button></div>`;
  wadah.querySelectorAll('[data-paket]').forEach((b) => b.addEventListener('click', () => ubahPaket(isi.paket.find((p) => p.id === b.dataset.paket))));
}

/** Kembali ke daftar, dengan fokus di paket yang baru dibuka supaya pengguna keyboard tidak mulai dari awal. */
function kembaliKeDaftar(id) {
  daftarPaket();
  ([...wadah.querySelectorAll('[data-paket]')].find((b) => b.dataset.paket === id) ?? wadah.querySelector('[data-paket=""]')).focus();
}

function ubahPaket(p) {
  $('sukses').classList.remove('tampil');
  const pilihan = (dipilih) => `<option value="">Pilih barang</option>${isi.kategori.map((k) => {
    const daftar = isi.produk.filter((x) => x.kategori === k.id);
    return daftar.length ? `<optgroup label="${aman(k.nama)}">${daftar.map((x) => `<option value="${aman(x.id)}" ${x.id === dipilih ? 'selected' : ''}>${aman(x.nama)}, ${rp(x.harga)}${x.tampil ? '' : ' (tidak tampil di toko)'}</option>`).join('')}</optgroup>` : '';
  }).join('')}`;
  wadah.innerHTML = `<form class="formulir" id="pk-form" aria-label="${p ? 'Ubah paket' : 'Paket baru'}">
    <div class="isian"><label for="pk-nama">Nama paket</label><input id="pk-nama" maxlength="60" required value="${aman(p?.nama)}"></div>
    <div class="isian"><label for="pk-teks">Keterangan singkat</label><input id="pk-teks" maxlength="160" value="${aman(p?.teks)}"></div>
    ${[0, 1, 2].map((i) => `<div class="isian"><label for="pk-${i}">Barang ${i + 1}</label><select id="pk-${i}" required>${pilihan(p?.isi[i])}</select></div>`).join('')}
    <p>Harga paket: <strong id="pk-harga"></strong></p>
    <div class="pilih"><input type="checkbox" id="pk-tampil" ${!p || p.tampil ? 'checked' : ''}><label for="pk-tampil">Tampilkan di toko</label></div>
    <p class="galat" id="pk-galat" role="alert" hidden></p>
    <div class="kaki-jendela" style="margin-top:0">${p ? '<button class="teks kiri" type="button" id="pk-hapus">Hapus paket</button>' : ''}<button class="tombol kedua" type="button" id="pk-kembali">Kembali</button><button class="tombol" id="pk-simpan">Simpan paket</button></div></form>`;
  const pilih = () => [0, 1, 2].map((i) => $(`pk-${i}`).value);
  const hitung = () => { $('pk-harga').textContent = rp(pilih().reduce((t, id) => t + (barang(id)?.harga || 0), 0)); };
  hitung();
  $('pk-form').addEventListener('change', hitung);
  $('pk-kembali').addEventListener('click', () => kembaliKeDaftar(p?.id));
  $('pk-nama').focus();

  const jalankan = async (tombol, teks, kerja, kabar) => {
    galat('pk-galat', '');
    const lain = [...$('pk-form').querySelectorAll('button')].filter((b) => b !== tombol);
    lain.forEach((b) => { b.disabled = true; });
    try {
      isi.paket = (await sibuk(tombol, teks, kerja)).paket;
      kembaliKeDaftar(p?.id);
      sukses(kabar);
    } catch (e) {
      lain.forEach((b) => { b.disabled = false; });
      galat('pk-galat', e.message);
    }
  };
  $('pk-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (new Set(pilih()).size < 3) { galat('pk-galat', 'Pilih 3 barang yang berbeda.'); return; }
    jalankan($('pk-simpan'), 'Menyimpan…', () => aksi('simpanPaket', { id: p?.id, nama: $('pk-nama').value, teks: $('pk-teks').value, isi: pilih(), tampil: $('pk-tampil').checked }), 'Paket tersimpan');
  });
  let yakin = false;
  $('pk-hapus')?.addEventListener('click', () => {
    if (!yakin) {
      yakin = true;
      $('pk-hapus').textContent = 'Klik lagi untuk menghapus';
      return;
    }
    jalankan($('pk-hapus'), 'Menghapus…', () => aksi('hapusPaket', { id: p.id }), `${p.nama} dihapus`);
  });
}

JENDELA[mode]();
