/* Layanan Google tiruan di memori, supaya kode di gas/ bisa diuji dan dijalankan tanpa Google.
   Hanya memuat bagian yang dipakai kode server. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';

const FOLDER = path.join(import.meta.dirname, '..', 'gas');

class Lembar {
  constructor(nama) { this.nama = nama; this.isi = []; this.maksBaris = 1000; this.maksKolom = 26; this.terpilih = []; this.tersembunyi = new Set(); this.aturan = []; }
  getName() { return this.nama; }
  setName(n) { this.saatGantiNama?.(n); this.nama = n; return this; }
  clear() { this.isi = []; return this; }
  hideColumns() {}
  setColumnWidth() { return this; }
  getConditionalFormatRules() { return this.aturan; }
  setConditionalFormatRules(a) { this.aturan = a; }
  isRowHiddenByFilter(n) { return this.tersembunyi.has(n); }
  isRowHiddenByUser() { return false; }
  getActiveRangeList() { return { getRanges: () => this.terpilih.map(([a, b]) => ({ getRow: () => a, getLastRow: () => b })) }; }
  getRangeList(daftar) {
    return { setValue: (v) => daftar.forEach((a1) => {
      const [, huruf, baris] = /^([A-Z]+)(\d+)$/.exec(a1);
      this.getRange(Number(baris), [...huruf].reduce((t, h) => t * 26 + h.charCodeAt(0) - 64, 0)).setValue(v);
    }) };
  }
  copyTo(buku) { const l = buku.insertSheet(`Copy of ${this.nama}`); l.isi = structuredClone(this.isi); return l; }
  getLastRow() { return this.isi.length; }
  getLastColumn() { return Math.max(0, ...this.isi.map((b) => b.length)); }
  getMaxRows() { return this.maksBaris; }
  getMaxColumns() { return this.maksKolom; }
  insertColumnsAfter(_, n) { this.maksKolom += n; }
  insertRowsAfter(_, n) { this.maksBaris += n; }
  setFrozenRows() {}
  deleteRow(n) { this.isi.splice(n - 1, 1); this.maksBaris -= 1; }
  getDataRange() { return this.getRange(1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); }
  getRange(baris, kolom, nBaris = 1, nKolom = 1) {
    if (baris + nBaris - 1 > this.maksBaris || kolom + nKolom - 1 > this.maksKolom) throw new Error('Rentang di luar lembar.');
    const lembar = this;
    const rentang = {
      getValues: () => Array.from({ length: nBaris }, (_, i) =>
        Array.from({ length: nKolom }, (_, j) => lembar.isi[baris - 1 + i]?.[kolom - 1 + j] ?? '')),
      setValues(nilai) {
        if (nilai.length !== nBaris || nilai.some((b) => b.length !== nKolom)) throw new Error('Ukuran data tidak sama dengan rentang.');
        nilai.forEach((b, i) => b.forEach((v, j) => {
          const y = baris - 1 + i;
          while (lembar.isi.length <= y) lembar.isi.push([]);
          while (lembar.isi[y].length < kolom + j) lembar.isi[y].push('');
          lembar.isi[y][kolom - 1 + j] = baca(v);
        }));
        return rentang;
      },
      setValue(v) { return rentang.setValues([[v]]); },
      getColumn: () => kolom,
      getLastColumn: () => kolom + nKolom - 1,
    };
    for (const n of ['setFontWeight', 'setFontSize', 'setFontColor', 'setBackground', 'setNumberFormat', 'setWrapStrategy', 'setVerticalAlignment', 'setDataValidation']) rentang[n] = () => rentang;
    return rentang;
  }
}

class Buku {
  constructor(nama) { this.nama = nama; this.lembar = new Map(); this.aktif = null; }
  getSheetByName(n) { return this.lembar.get(n) ?? null; }
  getSheets() { return [...this.lembar.values()]; }
  getNumSheets() { return this.lembar.size; }
  insertSheet(n) {
    if (this.lembar.has(n)) throw new Error(`Tab ${n} sudah ada.`);
    const l = new Lembar(n);
    l.saatGantiNama = (baru) => { if (this.lembar.has(baru)) throw new Error(`Tab ${baru} sudah ada.`); this.lembar.delete(l.nama); this.lembar.set(baru, l); };
    this.lembar.set(n, l);
    return l;
  }
  deleteSheet(l) { this.lembar.delete(l.nama); }
  setActiveSheet(l) { this.aktif = l; return l; }
  getSpreadsheetTimeZone() { return 'Asia/Jayapura'; }
  setSpreadsheetTimeZone() {}
  setSpreadsheetLocale() {}
  getUrl() { return `https://docs.google.com/spreadsheets/d/${this.nama}/edit`; }
}

/* Pembangun aturan (validasi, warna bersyarat): setiap langkah mengembalikan dirinya. */
function pembangun(...langkah) {
  const o = { rentang: [], setRanges: (r) => { o.rentang = r; return o; }, getRanges: () => o.rentang, build: () => o };
  for (const n of langkah) o[n] = () => o;
  return o;
}

/* Seperti Sheets: petik di depan berarti teks, teks berbentuk angka menjadi angka, "=" menjadi rumus. */
function baca(v) {
  if (typeof v !== 'string') return v ?? '';
  if (v.startsWith("'")) return v.slice(1);
  if (v.startsWith('=')) return '#RUMUS!';
  if (v !== '' && !Number.isNaN(Number(v))) return Number(v);
  return v;
}

export function buatGas({ jam = () => new Date() } = {}) {
  const buku = new Buku('utama');
  const lembar = buku.lembar;
  const cadangan = [];
  const menu = [];
  const properti = new Map();
  const tembolok = new Map();
  const berkas = new Map();
  const catatan = [];
  let terkunci = false;
  let ui = null; /* hanya ada selama perintah menu berjalan, seperti di Google */

  const cache = {
    get(k) {
      const e = tembolok.get(k);
      if (!e || e.sampai <= jam().getTime()) return null;
      return e.nilai;
    },
    put(k, nilai, detik = 600) {
      if (typeof nilai !== 'string') throw new Error('Tembolok hanya menerima teks.');
      if (Buffer.byteLength(nilai) > 100 * 1024) throw new Error('Argument too large: value');
      tembolok.set(k, { nilai, sampai: jam().getTime() + detik * 1000 });
    },
    remove(k) { tembolok.delete(k); },
  };
  const bagianWaktu = (d, zona) => Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: zona, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(d).map((p) => [p.type, p.value]));

  class TanggalPalsu extends Date {
    constructor(...a) { a.length ? super(...a) : super(jam().getTime()); }
    static now() { return jam().getTime(); }
  }

  const keluaran = (isi) => {
    const o = { isi, judul: '', setWidth: () => o, setHeight: () => o, getContent: () => isi, setTitle(t) { o.judul = t; return o; }, addMetaTag: () => o, setFaviconUrl: () => o, bingkai: 'DEFAULT', setXFrameOptionsMode(m) { if (!m) throw new Error('Mode bingkai kosong.'); o.bingkai = m; return o; } };
    return o;
  };

  const konteks = vm.createContext({
    console: { ...console, error: (...a) => catatan.push(a.join(' ')) },
    Date: TanggalPalsu,
    SpreadsheetApp: {
      getActiveSpreadsheet: () => buku,
      flush() {},
      getUi() {
        if (!ui) throw new Error('Cannot call SpreadsheetApp.getUi() from this context.');
        return ui;
      },
      getActiveSheet: () => buku.aktif,
      create(nama) { const b = new Buku(nama); b.insertSheet('Sheet1'); cadangan.push(b); return b; },
      newDataValidation: () => pembangun('requireCheckbox', 'requireValueInList', 'setAllowInvalid'),
      newConditionalFormatRule: () => pembangun('whenTextEqualTo', 'setBackground', 'setFontColor', 'setStrikethrough'),
      WrapStrategy: { WRAP: 'WRAP', CLIP: 'CLIP' },
    },
    CacheService: { getScriptCache: () => cache },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => properti.get(k) ?? null,
        setProperty: (k, v) => { properti.set(k, String(v)); },
        deleteProperty: (k) => { properti.delete(k); },
      }),
    },
    LockService: {
      getScriptLock: () => ({
        waitLock() { if (terkunci) throw new Error('Kunci sudah dipegang.'); terkunci = true; },
        releaseLock() { terkunci = false; },
      }),
    },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
      DigestAlgorithm: { SHA_256: 'sha256' },
      Charset: { UTF_8: 'utf8' },
      computeDigest: (_, t) => [...crypto.createHash('sha256').update(t, 'utf8').digest()].map((b) => (b > 127 ? b - 256 : b)),
      base64Encode: (b) => Buffer.from(b).toString('base64'),
      base64Decode: (t) => [...Buffer.from(t, 'base64')].map((b) => (b > 127 ? b - 256 : b)),
      newBlob: (byte, tipe, nama) => ({ byte, tipe, nama }),
      formatDate(d, zona, pola) {
        const p = bagianWaktu(d, zona);
        return pola.replace('yyyy', p.year).replace('yy', p.year.slice(2)).replace('MM', p.month).replace('dd', p.day)
          .replace('HH', p.hour).replace('mm', p.minute).replace('ss', p.second);
      },
    },
    Drive: {
      Files: {
        create(meta, blob) { const id = `berkas-palsu-${berkas.size + 1}`.padEnd(25, 'x'); berkas.set(id, { ...meta, blob, izin: [] }); return { id }; },
        update(meta, id) { Object.assign(berkas.get(id), meta); return { id }; },
        get(id) { const b = berkas.get(id); if (!b) throw new Error('File not found'); return { id, trashed: !!b.trashed }; },
      },
      Permissions: { create(izin, id) { berkas.get(id).izin.push({ ...izin }); } },
    },
    ScriptApp: { getService: () => ({ getUrl: () => 'https://script.google.com/macros/s/CONTOH/exec' }) },
    HtmlService: {
      XFrameOptionsMode: { ALLOWALL: 'ALLOWALL', DEFAULT: 'DEFAULT' },
      /* Google membuang komentar dari berkas HTML, termasuk komentar di dalam skrip. */
      createHtmlOutputFromFile: (n) => keluaran(fs.readFileSync(path.join(FOLDER, `${n}.html`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')),
      createHtmlOutput: keluaran,
    },
  });

  for (const f of fs.readdirSync(FOLDER).filter((n) => n.endsWith('.js')).sort()) {
    vm.runInContext(fs.readFileSync(path.join(FOLDER, f), 'utf8'), konteks, { filename: f });
  }

  /* Seperti google.script.run: hanya nama tanpa "_", dan nilai melewati JSON. Date di hasil dianggap gagal. */
  function panggil(nama, ...arg) {
    if (nama.endsWith('_') || typeof konteks[nama] !== 'function') throw new Error(`Fungsi tidak ditemukan: ${nama}`);
    const hasil = konteks[nama](...arg.map((a) => (a === undefined ? null : structuredClone(a))));
    const periksa = (v) => {
      if (Object.prototype.toString.call(v) === '[object Date]') throw new Error('Hasil memuat Date.');
      if (v && typeof v === 'object') Object.values(v).forEach(periksa);
    };
    periksa(hasil);
    return hasil === undefined ? null : JSON.parse(JSON.stringify(hasil));
  }
  /* Menjalankan perintah seperti pemilik yang mengklik menu di spreadsheet. setuju: jawaban untuk setiap konfirmasi. */
  function jalankanMenu(nama, { setuju = true, isian = '' } = {}) {
    const hasil = { kotak: [], kabar: [], jendela: null };
    const buatMenu = (judul) => { const m = { judul, isi: [], addItem: (t, f) => { m.isi.push({ judul: t, fungsi: f }); return m; }, addSeparator: () => m, addSubMenu: (a) => { m.isi.push(a); return m; }, addToUi: () => { menu.splice(0, menu.length, m); } }; return m; };
    ui = {
      Button: { OK: 'OK', YES: 'YES', NO: 'NO' }, ButtonSet: { OK_CANCEL: 'OK_CANCEL', YES_NO: 'YES_NO' },
      prompt: () => ({ getSelectedButton: () => 'OK', getResponseText: () => isian }),
      alert: (...a) => { hasil.kotak.push(a.filter((t) => t !== 'YES_NO').join(' ')); return a.includes('YES_NO') ? (setuju ? 'YES' : 'NO') : 'OK'; },
      showModalDialog: (html, judul) => { hasil.jendela = { html: html.getContent(), judul }; },
      createMenu: buatMenu,
    };
    buku.toast = (t) => hasil.kabar.push(t);
    try { konteks[nama](); } finally { ui = null; }
    return hasil;
  }
  function bukaMenu() {
    jalankanMenu('onOpen');
    const rata = (m) => m.isi.flatMap((i) => (i.fungsi ? [i] : rata(i)));
    return rata(menu[0]);
  }
  return {
    panggil, konteks, lembar, berkas, catatan, properti, cadangan, jalankanMenu, bukaMenu,
    pilih(tab, ...rentang) { buku.aktif = lembar.get(tab); buku.aktif.terpilih = rentang; },
    baris: (n) => { const [kepala, ...isi] = lembar.get(n).isi; return isi.map((b) => Object.fromEntries(kepala.map((k, i) => [k, b[i] ?? '']))); },
    aturSandi: (s) => jalankanMenu('aturSandiAdmin', { isian: s }),
    kosongkanTembolok: () => tembolok.clear(),
  };
}
