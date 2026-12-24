/**
 * =====================================================================
 *  e-Training IPGKDA — Code.gs  (v1.4.0 · 2026.12.25-3)
 *  Pangkalan data Google Sheets untuk App e-Training IPGKDA (IPGK Darulaman).
 *  Aksi: bootstrap, getAtlet, simpanProfil, muatNaikFoto, getFoto, simpanLog,
 *        hantarPelan, getTugasan, padamPelan, getLog, aiChat (proksi AI).
 * =====================================================================
 *  CARA PASANG (sekali sahaja):
 *   1. Dalam Sheet ini: Extensions > Apps Script.
 *   2. Ganti seluruh Code.gs dengan fail ini.
 *   3. Jalankan fungsi setup()  ->  benarkan akses Google.
 *      (Semua TAB + HEADER dicipta automatik, kod jemputan dijana.)
 *   4. (Kemudian) Tampal app atlet sebagai fail HTML bernama Index.
 *   5. Deploy > New deployment > Web app
 *        Execute as       : Me (akaun Bos)
 *        Who has access   : Anyone
 *   6. Salin URL Web App (berakhir /exec) -> buka di telefon untuk uji.
 *   7. Kongsi URL + KOD JEMPUTAN (tab Tetapan) dengan atlet.
 *
 *  PENTING: Jangan tukar nama tab atau nama lajur (kod bergantung padanya).
 *  Data Atlet & kesihatan = data peribadi di bawah PDPA 2010:
 *  hanya simpan dengan persetujuan atlet (kotak PDPA dalam app).
 * =====================================================================
 */

const SHEET_ID  = '1YnBPzEIn36WYlIecR2VU2I_A0FzoMoPtGtWm4UxzpVE';
const FOLDER_ID = '1cJL1MWTBbK9hKPQbNSwiAWNnGfw4yN10'; // folder Drive gambar atlet
const VERSI     = '1.4.0';
const TZ        = 'Asia/Kuala_Lumpur';
const AI_URL    = 'https://api.tokenrouter.com/v1'; // proksi AI: pelayar -> Apps Script -> TokenRouter
const AI_MODEL  = 'deepseek/deepseek-v4.1-flash-1214-free';

const HEADERS = {
  Atlet: [
    'idAtlet', 'bib', 'nama', 'jantina', 'tarikhLahir', 'umur', 'acara', 'pb', 'bio', 'institusi',
    'emel', 'noTelefon', 'tinggiBerdiriCm', 'beratKg', 'rentangTanganCm', 'lemakBadanPct',
    'tinggiDudukCm', 'inseamCm', 'tibiaCm', 'femurCm', 'lilitanPinggangCm', 'lilitanPahaCm',
    'lilitanLenganCm', 'saizTanganCm', 'saizKakiCm', 'jisimOtotKg', 'phvTahun', 'bmi',
    'persetujuanPDPA', 'tarikhPersetujuan', 'gambarId', 'gambarUrl', 'dikemasKiniPada'
  ],
  Pelan: [
    'idPelan', 'idAtlet', 'bib', 'nama', 'jenisPelan', 'acara', 'kumpulan', 'tahap',
    'minggu', 'tarikhMula', 'tarikhKejohanan', 'jumlahSesi', 'dihantarPada'
  ],
  PelanSesi: [
    'idSesi', 'idPelan', 'idAtlet', 'bib', 'minggu', 'fasa', 'tarikh', 'komponen',
    'tajuk', 'tempohMinit', 'jarakKm', 'keterangan', 'status'
  ],
  LogSesi: [
    'idLog', 'capMasa', 'idAtlet', 'bib', 'nama', 'tarikh', 'jenis',
    'tempohMinit', 'rpe', 'bebanAU', 'catatan'
  ],
  Tetapan: ['kunci', 'nilai', 'nota'],
  Panduan: ['Langkah', 'Penerangan']
};

const MEDAN_ANTRO = [
  'tinggiBerdiriCm', 'beratKg', 'rentangTanganCm', 'lemakBadanPct', 'tinggiDudukCm', 'inseamCm',
  'tibiaCm', 'femurCm', 'lilitanPinggangCm', 'lilitanPahaCm', 'lilitanLenganCm', 'saizTanganCm',
  'saizKakiCm', 'jisimOtotKg', 'phvTahun'
];

/* =====================================================================
 * MENU SHEET
 * ===================================================================== */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('e-Training IPGKDA')
    .addItem('1) Setup tab & header', 'setupMenu')
    .addItem('2) Import 20 atlet MSIPGM', 'importAtletBenihMenu')
    .addItem('3) Kod jemputan baharu', 'resetKodMenu')
    .addItem('4) Tetapkan kunci API AI', 'tetapkanKunciAiMenu')
    .addSeparator()
    .addItem('Semak status', 'statusMenu')
    .addToUi();
}

function setupMenu() { SpreadsheetApp.getUi().alert(setup()); }
function resetKodMenu() { SpreadsheetApp.getUi().alert(resetKodJemputan()); }
function importAtletBenihMenu() { SpreadsheetApp.getUi().alert(importAtletBenih()); }
function tetapkanKunciAiMenu() {
  const ui = SpreadsheetApp.getUi();
  const props = PropertiesService.getScriptProperties();
  const jawab = ui.prompt('Kunci API AI',
    'Tampal kunci API (TokenRouter) di sini. Kunci disimpan dalam Properties Apps Script, bukan dalam Sheet atau fail awam.',
    ui.ButtonSet.OK_CANCEL);
  if (jawab.getSelectedButton() !== ui.Button.OK) return;
  const kunci = String(jawab.getResponseText() || '').trim();
  if (!kunci) { ui.alert('Kunci tidak disimpan (kosong).'); return; }
  props.setProperty('kunciAI', kunci);
  ui.alert('Kunci API AI disimpan. Panel Analisis dalam app boleh digunakan sekarang.');
}
/** Jalankan fungsi ini SEKALI dari editor Apps Script untuk memberi kebenaran UrlFetchApp (script.external_request). */
function semakKuasaAi() {
  const jawab = UrlFetchApp.fetch(AI_URL.replace(/\/+$/, '') + '/models', { muteHttpExceptions: true });
  const mesej = 'Kebenaran UrlFetchApp OK. Kod HTTP dari TokenRouter: ' + jawab.getResponseCode();
  Logger.log(mesej);
  return mesej;
}

function statusMenu() {
  const ss = ss_();
  const baris = [];
  Object.keys(HEADERS).forEach(function (n) {
    const sh = ss.getSheetByName(n);
    baris.push(n + ': ' + (sh ? Math.max(0, sh.getLastRow() - 1) + ' baris' : 'TIADA'));
  });
  baris.push('Kod jemputan: ' + (bacaTetapan_('kodJemputan') || '(belum dijana)'));
  SpreadsheetApp.getUi().alert(baris.join('\n'));
}

/* =====================================================================
 * SETUP — cipta tab & header automatik (selamat dijalankan berulang)
 * ===================================================================== */
function setup() {
  const ss = ss_();
  Object.keys(HEADERS).forEach(function (nama) { siapkanSheet_(nama); });

  // buang helaian lalai yang kosong (cth "Sheet1"/"Helaian1") — bukan tab kita
  ss.getSheets().forEach(function (sh) {
    if (!HEADERS[sh.getName()] && sh.getLastRow() === 0) {
      try { ss.deleteSheet(sh); } catch (e) { /* abaikan */ }
    }
  });

  let kod = bacaTetapan_('kodJemputan');
  if (!kod) {
    kod = kodBaharu_();
    tulisTetapan_('kodJemputan', kod, 'Kod jemputan pasukan — kongsi dengan atlet');
  }
  tulisTetapan_('versi', VERSI, 'Versi Code.gs');
  tulisTetapan_('dikemasKini', new Date().toISOString(), '');
  isiPanduan_();

  let nota = '';
  try { nota = 'Folder gambar OK: ' + DriveApp.getFolderById(FOLDER_ID).getName(); }
  catch (e) { nota = 'AMARAN: folder Drive tidak dapat diakses (' + e.message + '). Semak FOLDER_ID / kebenaran.'; }

  const mesej = 'Setup selesai.\nTab: Atlet, Pelan, PelanSesi, LogSesi, Tetapan, Panduan.\n' +
    'Kod jemputan: ' + kod + '\n' + nota;
  Logger.log(mesej);
  return mesej;
}

function siapkanSheet_(nama) {
  const ss = ss_();
  let sh = ss.getSheetByName(nama);
  if (!sh) sh = ss.insertSheet(nama);
  const headers = HEADERS[nama];
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  } else {
    const ada = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].map(String);
    const tambah = headers.filter(function (h) { return ada.indexOf(h) === -1; });
    if (tambah.length) sh.getRange(1, ada.length + 1, 1, tambah.length).setValues([tambah]);
  }
  const lebar = sh.getLastColumn();
  sh.getRange(1, 1, 1, lebar)
    .setFontWeight('bold').setBackground('#1f2937').setFontColor('#ffffff').setVerticalAlignment('middle');
  sh.setFrozenRows(1);
  return sh;
}

function isiPanduan_() {
  const sh = siapkanSheet_('Panduan');
  const langkah = [
    ['1', 'Dalam Sheet: Extensions > Apps Script, tampal Code.gs ini, jalankan setup().'],
    ['2', 'Tampal app atlet sebagai fail HTML bernama Index dalam projek Apps Script yang sama.'],
    ['3', 'Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.'],
    ['4', 'Salin URL Web App (berakhir /exec) dan kongsi bersama KOD JEMPUTAN (tab Tetapan) kepada atlet.'],
    ['5', 'Atlet buka URL di telefon > masukkan kod jemputan > pilih nama/bib > isi biodata, antropometri, gambar & log sesi.'],
    ['6', 'Jurulatih guna app (jana pelan acara/larian) > butang "Hantar ke Sheet" untuk atlet terpilih.'],
    ['7', 'Semua data masuk ke tab: Atlet, Pelan, PelanSesi, LogSesi. Gambar atlet masuk folder Drive yang ditetapkan.'],
    ['8', 'Jangan tukar nama tab atau nama lajur. Untuk kod jemputan baharu: menu Latihan Serius > Kod jemputan baharu.'],
    ['9', 'Data peribadi/kesihatan (PDPA 2010): simpan hanya untuk tujuan latihan sukan; atlet mesti menanda persetujuan dalam app.']
  ];
  if (sh.getLastRow() < 2) sh.getRange(2, 1, langkah.length, 2).setValues(langkah);
}

/* =====================================================================
 * IMPORT 20 ATLET MSIPGM (benih) — menu "Latihan Serius"
 * ===================================================================== */
const ATLET_BENIH = [
  { bib: 'DA1113', nama: 'Nik Nurhanim Nafisa binti Salman', jantina: 'Perempuan', umur: 22, acara: 'Lompat Jauh, Lompat Kijang' },
  { bib: 'DA1114', nama: 'Farah Nabilah binti Jefri', jantina: 'Perempuan', umur: 20, acara: '100m, 400m, 100m Lari Berpagar' },
  { bib: 'DA1115', nama: 'Nurul Farisha Hanum binti Ismail', jantina: 'Perempuan', umur: 23, acara: '800m, 5000m, 3000m Lari Berhalangan' },
  { bib: 'DA1116', nama: 'Maidatul Wahyu binti Mohd Arif', jantina: 'Perempuan', umur: 21, acara: '200m' },
  { bib: 'DA1117', nama: 'Syifaa binti Shari', jantina: 'Perempuan', umur: 20, acara: 'Simpanan / Kuartet' },
  { bib: 'DA1118', nama: 'Kirrtika a/p Subramaniam', jantina: 'Perempuan', umur: 20, acara: 'Rejam Lembing' },
  { bib: 'DA1119', nama: 'Siti Maisarah binti Mohd Tarmizi', jantina: 'Perempuan', umur: 20, acara: '1500m, 400m Lari Berpagar' },
  { bib: 'DA1120', nama: "Nur Arfah Hazwani binti A'adnan", jantina: 'Perempuan', umur: 19, acara: 'Lontar Peluru, Lempar Cakera' },
  { bib: 'DA1101', nama: 'Muhammad Hanif bin Md Hilmy', jantina: 'Lelaki', umur: 21, acara: 'Rejam Lembing' },
  { bib: 'DA1102', nama: 'Hazim Syamil bin Hashim', jantina: 'Lelaki', umur: 20, acara: '400m, 400m Lari Berpagar' },
  { bib: 'DA1103', nama: 'Alif Rohaimi bin Azizan', jantina: 'Lelaki', umur: 20, acara: '10000m' },
  { bib: 'DA1104', nama: 'Amzar Muqri bin Ab Manan', jantina: 'Lelaki', umur: 21, acara: '100m, 200m' },
  { bib: 'DA1105', nama: 'Muhammad Faris bin Yahya', jantina: 'Lelaki', umur: 19, acara: '800m' },
  { bib: 'DA1106', nama: 'Ahmad Amir Muzakkir bin Sazali', jantina: 'Lelaki', umur: 20, acara: 'Lompat Jauh' },
  { bib: 'DA1107', nama: 'Mohd Ishmel bin Laidin', jantina: 'Lelaki', umur: 20, acara: 'Lontar Peluru, Lempar Cakera' },
  { bib: 'DA1108', nama: 'Muhammad Muizuddin bin Rosli', jantina: 'Lelaki', umur: 20, acara: '1500m, 3000m Lari Berhalangan' },
  { bib: 'DA1109', nama: 'Atlet 110m Lari Berpagar (Perlu Pengesahan)', jantina: 'Lelaki', umur: 19, acara: '110m Lari Berpagar' },
  { bib: 'DA1110', nama: 'Muhammad Aizuddin Azam bin Jamil', jantina: 'Lelaki', umur: 21, acara: 'Simpanan / Kuartet' },
  { bib: 'DA1111', nama: 'Raja Muhammad Ahsan bin Raja Abdul Hassan', jantina: 'Lelaki', umur: 20, acara: '10000m Jalan Kaki' },
  { bib: 'DA1112', nama: 'Muhammad Faris Haikal bin Muhammad Fitr', jantina: 'Lelaki', umur: 20, acara: 'Lompat Tinggi, Lompat Kijang' }
];

function importAtletBenih() {
  const sh = siapkanSheet_('Atlet');
  const sedia = baca_semua_('Atlet');
  const adaBib = {}, adaId = {};
  sedia.forEach(function (a) {
    if (a.bib) adaBib[String(a.bib).toUpperCase()] = true;
    if (a.idAtlet) adaId[String(a.idAtlet)] = true;
  });
  const tambah = [], langkau = [];
  ATLET_BENIH.forEach(function (b) {
    if (adaId[b.bib] || adaBib[b.bib.toUpperCase()]) { langkau.push(b.bib); return; }
    tambah.push({
      idAtlet: b.bib, bib: b.bib, nama: b.nama, jantina: b.jantina, umur: b.umur,
      acara: b.acara, institusi: 'IPGK Darulaman', persetujuanPDPA: false
    });
  });
  if (tambah.length) {
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    const baris = tambah.map(function (o) { return head.map(function (h) { return o[h] === undefined ? '' : o[h]; }); });
    sh.getRange(sh.getLastRow() + 1, 1, baris.length, head.length).setValues(baris);
  }
  const mesej = 'Import 20 atlet MSIPGM selesai: ' + tambah.length + ' atlet ditambah, ' +
    langkau.length + ' dilangkau (sudah ada dalam tab Atlet).';
  Logger.log(mesej);
  return mesej;
}

/* =====================================================================
 * TUGASAN JURULATIH — ringkasan pelan aktif & log setiap atlet
 * ===================================================================== */

/** Semua atlet + pelan aktif + ringkasan log (untuk tab Tugasan app jurulatih). */
function apiGetTugasan_(data) {
  semakKod_(data.kod);
  const atlet = baca_semua_('Atlet').map(function (a) {
    return {
      idAtlet: String(a.idAtlet), bib: String(a.bib || ''), nama: String(a.nama || ''),
      acara: String(a.acara || ''), jantina: String(a.jantina || '')
    };
  }).sort(function (x, y) {
    return String(x.bib).localeCompare(String(y.bib)) || String(x.nama).localeCompare(String(y.nama));
  });
  const pelan = baca_semua_('Pelan').map(function (p) {
    return {
      idPelan: String(p.idPelan || ''), idAtlet: String(p.idAtlet || ''), bib: String(p.bib || ''),
      nama: String(p.nama || ''), jenisPelan: String(p.jenisPelan || ''), acara: String(p.acara || ''),
      kumpulan: String(p.kumpulan || ''), tahap: String(p.tahap || ''), minggu: Number(p.minggu) || 0,
      tarikhMula: String(p.tarikhMula || ''), tarikhKejohanan: String(p.tarikhKejohanan || ''),
      jumlahSesi: Number(p.jumlahSesi) || 0, dihantarPada: String(p.dihantarPada || '')
    };
  });
  const logs = baca_semua_('LogSesi');
  const logPerAtlet = {};
  logs.forEach(function (l) {
    const id = String(l.idAtlet || '');
    if (!logPerAtlet[id]) logPerAtlet[id] = { bilangan: 0, bebanAU: 0, tarikhTerakhir: '', terakhir: '' };
    const s = logPerAtlet[id];
    s.bilangan += 1;
    s.bebanAU += Number(l.bebanAU) || 0;
    const t = String(l.tarikh || '');
    if (t >= s.tarikhTerakhir) {
      s.tarikhTerakhir = t;
      s.terakhir = String(l.jenis || '') + (l.catatan ? ' — ' + String(l.catatan) : '');
    }
  });
  const pelanPerAtlet = {};
  pelan.forEach(function (p) { if (p.idAtlet) pelanPerAtlet[p.idAtlet] = p; });
  const tugasan = atlet.map(function (a) {
    return {
      idAtlet: a.idAtlet, bib: a.bib, nama: a.nama, acara: a.acara, jantina: a.jantina,
      pelan: pelanPerAtlet[a.idAtlet] || null,
      log: logPerAtlet[a.idAtlet] || { bilangan: 0, bebanAU: 0, tarikhTerakhir: '', terakhir: '' }
    };
  });
  const berpelan = tugasan.filter(function (t) { return !!t.pelan; }).length;
  return {
    ok: true, versi: VERSI, tugasan: tugasan,
    ringkasan: {
      jumlahAtlet: tugasan.length, berpelan: berpelan, tanpaPelan: tugasan.length - berpelan,
      jumlahSesiPelan: pelan.reduce(function (s, p) { return s + (p.jumlahSesi || 0); }, 0),
      jumlahLog: logs.length,
      jumlahBebanAU: logs.reduce(function (s, l) { return s + (Number(l.bebanAU) || 0); }, 0)
    },
    masa: capMasa_()
  };
}

/** Jurulatih padam pelan aktif seorang atlet (log sesi kekal). */
function apiPadamPelan_(data) {
  semakKod_(data.kod);
  const idAtlet = String(data.idAtlet || '').trim();
  if (!idAtlet) throw new Error('idAtlet diperlukan.');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const shP = siapkanSheet_('Pelan');
    const shS = siapkanSheet_('PelanSesi');
    const sebelumP = Math.max(0, shP.getLastRow() - 1);
    const sebelumS = Math.max(0, shS.getLastRow() - 1);
    padamBarisAtlet_(shP, 'idAtlet', idAtlet);
    padamBarisAtlet_(shS, 'idAtlet', idAtlet);
    const dipadamPelan = sebelumP - Math.max(0, shP.getLastRow() - 1);
    const dipadamSesi = sebelumS - Math.max(0, shS.getLastRow() - 1);
    return { ok: true, idAtlet: idAtlet, dipadamPelan: dipadamPelan, dipadamSesi: dipadamSesi };
  } finally {
    try { lock.releaseLock(); } catch (e) { /* abaikan */ }
  }
}

/** Semua log sesi (untuk tab Analisis app jurulatih), disusun tarikh menaik (tie: idLog menaik). */
function apiGetLog_(data) {
  semakKod_(data.kod);
  const log = baca_semua_('LogSesi').map(function (l) {
    return {
      idLog: String(l.idLog || ''), idAtlet: String(l.idAtlet || ''),
      bib: String(l.bib || ''), nama: String(l.nama || ''),
      tarikh: String(l.tarikh || ''), jenis: String(l.jenis || ''),
      tempohMinit: Number(l.tempohMinit) || 0, rpe: Number(l.rpe) || 0,
      bebanAU: Number(l.bebanAU) || 0, catatan: String(l.catatan || '')
    };
  }).sort(function (x, y) {
    return String(x.tarikh).localeCompare(String(y.tarikh)) ||
      String(x.idLog).localeCompare(String(y.idLog));
  });
  return { ok: true, log: log };
}

/* =====================================================================
 * UTILITI
 * ===================================================================== */
/**
 * Proksi AI (v1.6.1): pelayar -> Apps Script -> TokenRouter.
 * Kunci API disimpan dalam Properties Apps Script (menu 4), tidak pernah dihantar ke app.
 */
function apiAiChat_(data) {
  semakKod_(data.kod);
  const prompt = String(data.prompt || '');
  if (!prompt.trim()) return { ok: false, error: 'Prompt kosong.' };
  if (prompt.length > 24000) return { ok: false, error: 'Prompt terlalu panjang (maksimum 24000 aksara).' };
  const props = PropertiesService.getScriptProperties();
  const kunci = String(props.getProperty('kunciAI') || '').trim();
  if (!kunci) {
    return { ok: false, error: 'Kunci API AI belum ditetapkan. Dalam Sheet: menu e-Training IPGKDA → 4) Tetapkan kunci API AI.' };
  }
  const model = String(props.getProperty('modelAI') || AI_MODEL);
  const muatan = {
    model: model,
    messages: [
      { role: 'system', content: 'Anda jurulatih sains sukan (strength & conditioning) untuk atlet olahraga IPG Kampus Darulaman. Jawab dalam Bahasa Melayu Malaysia.' },
      { role: 'user', content: prompt }
    ],
    temperature: 0.4
  };
  const jawab = UrlFetchApp.fetch(AI_URL.replace(/\/+$/, '') + '/chat/completions', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + kunci },
    payload: JSON.stringify(muatan),
    muteHttpExceptions: true
  });
  const kodHttp = jawab.getResponseCode();
  const teks = jawab.getContentText();
  let obj = null;
  try { obj = JSON.parse(teks); } catch (e) { obj = null; }
  if (kodHttp !== 200) {
    const mesej = obj && obj.error && (obj.error.message || obj.error) ? (obj.error.message || obj.error) : ('HTTP ' + kodHttp);
    return { ok: false, error: 'AI membalas ralat: ' + mesej };
  }
  if (!obj || !obj.choices || !obj.choices[0] || !obj.choices[0].message || typeof obj.choices[0].message.content !== 'string') {
    return { ok: false, error: 'Balasan AI tidak sah (tiada choices[0].message.content).' };
  }
  return { ok: true, teks: obj.choices[0].message.content.trim(), model: obj.model || model };
}

function ss_() { return SpreadsheetApp.openById(SHEET_ID); }
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function teks_(v, max) {
  return String(v === undefined || v === null ? '' : v).trim().slice(0, max || 200);
}
function nomborAtauKosong_(v, min, max) {
  if (v === '' || v === null || v === undefined) return '';
  const n = Number(v);
  if (!isFinite(n)) return '';
  if (n < min || n > max) return '';
  return Math.round(n * 100) / 100;
}
function kodBaharu_() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += abc.charAt(Math.floor(Math.random() * abc.length));
  return 'LS-' + s;
}
function hariIni_() {
  return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
}
function capMasa_() { return new Date().toISOString(); }

function bacaTetapan_(kunci) {
  const sh = ss_().getSheetByName('Tetapan');
  if (!sh) return '';
  const v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (String(v[i][0]) === kunci) return v[i][1];
  return '';
}
function tulisTetapan_(kunci, nilai, nota) {
  const sh = siapkanSheet_('Tetapan');
  const v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) {
    if (String(v[i][0]) === kunci) {
      sh.getRange(i + 1, 2).setValue(nilai);
      if (nota !== undefined) sh.getRange(i + 1, 3).setValue(nota);
      return;
    }
  }
  sh.appendRow([kunci, nilai, nota || '']);
}
function resetKodJemputan() {
  const kod = kodBaharu_();
  tulisTetapan_('kodJemputan', kod, 'Kod jemputan pasukan — kongsi dengan atlet');
  return 'Kod jemputan baharu: ' + kod + '\n(Kod lama tidak lagi sah.)';
}

function baca_semua_(nama) {
  const sh = ss_().getSheetByName(nama);
  if (!sh) return [];
  const nilai = sh.getDataRange().getValues();
  if (nilai.length < 2) return [];
  const head = nilai[0].map(String);
  const keluar = [];
  for (let i = 1; i < nilai.length; i++) {
    const r = nilai[i];
    let kosong = true;
    for (let j = 0; j < r.length; j++) if (String(r[j]) !== '') { kosong = false; break; }
    if (kosong) continue;
    const o = {};
    for (let j = 0; j < head.length; j++) {
      let v = r[j];
      if (v instanceof Date) v = Utilities.formatDate(v, TZ, 'yyyy-MM-dd'); // elak tarikh bergeser sehari (UTC)
      o[head[j]] = v;
    }
    keluar.push(o);
  }
  return keluar;
}

function cariAtlet_(idAtlet) {
  const id = String(idAtlet || '');
  if (!id) return null;
  const semua = baca_semua_('Atlet');
  for (let i = 0; i < semua.length; i++) if (String(semua[i].idAtlet) === id) return semua[i];
  return null;
}

function barisMengikutHeader_(sh, obj) {
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  return head.map(function (h) { return obj[h] === undefined ? '' : obj[h]; });
}

function tambahBaris_(sh, obj) {
  sh.appendRow(barisMengikutHeader_(sh, obj));
}

function kemasKiniBaris_(sh, barisKe, obj) {
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const sedia = sh.getRange(barisKe, 1, 1, head.length).getValues()[0];
  const baharu = head.map(function (h, i) { return obj[h] === undefined ? sedia[i] : obj[h]; });
  sh.getRange(barisKe, 1, 1, head.length).setValues([baharu]);
}

function cariBarisKunci_(sh, kunci, nilai) {
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const kol = head.indexOf(kunci) + 1;
  if (kol < 1) return 0;
  const data = sh.getRange(2, kol, Math.max(1, sh.getLastRow() - 1), 1).getValues();
  for (let i = 0; i < data.length; i++) if (String(data[i][0]) === String(nilai)) return i + 2;
  return 0;
}

function padamBarisAtlet_(sh, kol, idAtlet) {
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const k = head.indexOf(kol) + 1;
  if (k < 1) return;
  const last = sh.getLastRow();
  if (last < 2) return;
  const data = sh.getRange(2, k, last - 1, 1).getValues();
  for (let i = data.length - 1; i >= 0; i--) {
    if (String(data[i][0]) === String(idAtlet)) sh.deleteRow(i + 2);
  }
}

function semakKod_(kod) {
  const betul = String(bacaTetapan_('kodJemputan') || '').trim().toUpperCase();
  if (!betul) throw new Error('Kod jemputan belum disetup. Jalankan setup() dalam Apps Script.');
  if (String(kod || '').trim().toUpperCase() !== betul) throw new Error('Kod jemputan tidak sah.');
  return true;
}

/* =====================================================================
 * WEB APP — GET (paparan app) & POST (API JSON)
 * ===================================================================== */
function doGet(e) {
  const aksi = (e && e.parameter && e.parameter.action) || '';
  if (aksi === 'ping') return json_({ ok: true, app: 'latihan-serius', versi: VERSI, masa: capMasa_() });

  let html;
  try {
    html = HtmlService.createHtmlOutputFromFile('Index').getContent();
  } catch (err) {
    html = '<!DOCTYPE html><html lang="ms"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1"><title>Latihan Serius</title></head>' +
      '<body style="font-family:system-ui,sans-serif;padding:24px;line-height:1.5">' +
      '<h1>Latihan Serius — App Atlet</h1>' +
      '<p>App atlet (<code>Index.html</code>) belum ditampal dalam projek Apps Script ini.</p>' +
      '<p>Tampal fail HTML bernama <b>Index</b> dalam Apps Script, kemudian deploy semula sebagai Web App.</p>' +
      '</body></html>';
  }
  return HtmlService.createHtmlOutput(html)
    .setTitle('Latihan Serius — Atlet')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  let data = {};
  try { data = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (err) { return json_({ ok: false, error: 'Format JSON tidak sah.' }); }
  try {
    switch (String(data.action || '')) {
      case 'bootstrap':   return json_(apiBootstrap_(data));
      case 'getAtlet':    return json_(apiGetAtlet_(data));
      case 'simpanProfil':return json_(apiSimpanProfil_(data));
      case 'muatNaikFoto':return json_(apiMuatNaikFoto_(data));
      case 'getFoto':      return json_(apiGetFoto_(data));
      case 'simpanLog':   return json_(apiSimpanLog_(data));
      case 'hantarPelan': return json_(apiHantarPelan_(data));
      case 'getTugasan':  return json_(apiGetTugasan_(data));
      case 'padamPelan':  return json_(apiPadamPelan_(data));
      case 'getLog':      return json_(apiGetLog_(data));
      case 'aiChat':      return json_(apiAiChat_(data));
      default:            return json_({ ok: false, error: 'Aksi tidak dikenali: ' + String(data.action || '') });
    }
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

/* =====================================================================
 * API
 * ===================================================================== */

/** Utama: senarai atlet + pelan (ringkas) untuk app atlet. Perlu kod jemputan. */
function apiBootstrap_(data) {
  semakKod_(data.kod);
  const atlet = baca_semua_('Atlet').map(function (a) {
    return {
      idAtlet: String(a.idAtlet), bib: String(a.bib || ''), nama: String(a.nama || ''),
      jantina: String(a.jantina || ''), acara: String(a.acara || ''),
      gambarId: String(a.gambarId || ''), gambarUrl: String(a.gambarUrl || '')
    };
  }).sort(function (x, y) { return String(x.bib).localeCompare(String(y.bib)); });
  const pelan = baca_semua_('Pelan').map(function (p) {
    return {
      idPelan: String(p.idPelan || ''), idAtlet: String(p.idAtlet || ''), jenisPelan: String(p.jenisPelan || ''),
      acara: String(p.acara || ''), kumpulan: String(p.kumpulan || ''), tahap: String(p.tahap || ''),
      minggu: p.minggu, tarikhMula: p.tarikhMula, tarikhKejohanan: p.tarikhKejohanan || '',
      jumlahSesi: p.jumlahSesi, dihantarPada: p.dihantarPada || ''
    };
  });
  return { ok: true, versi: VERSI, atlet: atlet, pelan: pelan, masa: capMasa_() };
}

/** Profil penuh + pelan + semua sesi pelan + log terkini untuk seorang atlet. */
function apiGetAtlet_(data) {
  semakKod_(data.kod);
  const id = String(data.idAtlet || '');
  const atlet = cariAtlet_(id);
  if (!atlet) return { ok: false, error: 'Atlet tidak dijumpai.' };
  const pelan = baca_semua_('Pelan').filter(function (p) { return String(p.idAtlet) === id; });
  const sesi = baca_semua_('PelanSesi').filter(function (s) { return String(s.idAtlet) === id; });
  let log = baca_semua_('LogSesi').filter(function (l) { return String(l.idAtlet) === id; });
  log = log.slice(-200).reverse(); // terkini dahulu
  return { ok: true, atlet: atlet, pelan: pelan, sesi: sesi, log: log, versi: VERSI };
}

/** Simpan / kemas kini biodata + antropometri atlet (perlu PDPA = true). */
function apiSimpanProfil_(data) {
  semakKod_(data.kod);
  const nama = teks_(data.nama, 120);
  const bib = teks_(data.bib, 24);
  const jantina = teks_(data.jantina, 12);
  if (!nama) throw new Error('Nama penuh diperlukan.');
  if (!bib) throw new Error('Bib diperlukan.');
  if (jantina !== 'Lelaki' && jantina !== 'Perempuan') throw new Error('Jantina diperlukan (Lelaki/Perempuan).');
  if (data.persetujuanPDPA !== true) throw new Error('Persetujuan PDPA diperlukan sebelum simpan biodata.');

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = siapkanSheet_('Atlet');
    let idAtlet = teks_(data.idAtlet, 40);
    let barisKe = idAtlet ? cariBarisKunci_(sh, 'idAtlet', idAtlet) : 0;
    if (!barisKe) {
      // cari ikut bib (elak pendua)
      const semua = baca_semua_('Atlet');
      for (let i = 0; i < semua.length; i++) {
        if (String(semua[i].bib).toUpperCase() === bib.toUpperCase()) { idAtlet = String(semua[i].idAtlet); break; }
      }
      if (!idAtlet) idAtlet = 'ATL-' + bib.toUpperCase().replace(/[^A-Z0-9-]/g, '');
      barisKe = cariBarisKunci_(sh, 'idAtlet', idAtlet);
    }
    const sedia = barisKe ? baca_semua_('Atlet').filter(function (x) { return String(x.idAtlet) === idAtlet; })[0] || {} : {};

    const obj = {
      idAtlet: idAtlet, bib: bib, nama: nama, jantina: jantina,
      tarikhLahir: teks_(data.tarikhLahir, 10),
      umur: nomborAtauKosong_(data.umur, 5, 90),
      acara: teks_(data.acara, 160), pb: teks_(data.pb, 160), bio: teks_(data.bio, 500),
      institusi: teks_(data.institusi, 120), emel: teks_(data.emel, 120), noTelefon: teks_(data.noTelefon, 24),
      persetujuanPDPA: true,
      tarikhPersetujuan: sedia.persetujuanPDPA ? (sedia.tarikhPersetujuan || hariIni_()) : hariIni_(),
      dikemasKiniPada: capMasa_()
    };
    MEDAN_ANTRO.forEach(function (k) {
      obj[k] = nomborAtauKosong_(data[k], 1, 400);
    });
    // BMI dikira di pelayan (jika tinggi & berat ada)
    const tinggi = Number(obj.tinggiBerdiriCm), berat = Number(obj.beratKg);
    obj.bmi = (tinggi > 0 && berat > 0) ? Math.round((berat / Math.pow(tinggi / 100, 2)) * 10) / 10 : '';
    // kekalkan gambar jika tidak dihantar
    if (sedia.gambarId) { obj.gambarId = sedia.gambarId; obj.gambarUrl = sedia.gambarUrl; }

    if (barisKe) kemasKiniBaris_(sh, barisKe, obj);
    else tambahBaris_(sh, obj);

    return { ok: true, atlet: { idAtlet: idAtlet, bib: bib, nama: nama, jantina: jantina, gambarUrl: obj.gambarUrl || '' } };
  } finally {
    try { lock.releaseLock(); } catch (e) { /* abaikan */ }
  }
}

/** Muat naik gambar profil (data URL base64) -> folder Drive -> URL dicatat dalam Atlet. */
function apiMuatNaikFoto_(data) {
  semakKod_(data.kod);
  const atlet = cariAtlet_(data.idAtlet);
  if (!atlet) throw new Error('Atlet tidak dijumpai. Simpan biodata dahulu.');

  const dataUrl = String(data.dataUrl || '');
  const m = /^data:(image\/(jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/.exec(dataUrl);
  if (!m) throw new Error('Format gambar tidak sah (perlu JPEG/PNG/WebP base64).');
  const mime = m[1] === 'image/jpg' ? 'image/jpeg' : m[1];
  const b64 = m[3].replace(/\s+/g, '');
  if (b64.length > 3.6 * 1024 * 1024) throw new Error('Gambar terlalu besar. Kecilkan dahulu (maks ~2.5 MB).');

  const folder = DriveApp.getFolderById(FOLDER_ID);
  const ext = mime === 'image/png' ? 'png' : (mime === 'image/webp' ? 'webp' : 'jpg');
  const namaFail = (String(atlet.bib || atlet.idAtlet).replace(/[^A-Za-z0-9_-]/g, '_')) + '_' +
    Utilities.formatDate(new Date(), TZ, 'yyyyMMdd-HHmmss') + '.' + ext;
  const blob = Utilities.newBlob(Utilities.base64Decode(b64), mime, namaFail);
  const fail = folder.createFile(blob);
  try { fail.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { /* abaikan */ }

  const url = 'https://drive.google.com/thumbnail?id=' + fail.getId() + '&sz=w512';
  const sh = siapkanSheet_('Atlet');
  const barisKe = cariBarisKunci_(sh, 'idAtlet', atlet.idAtlet);
  if (barisKe) kemasKiniBaris_(sh, barisKe, { gambarId: fail.getId(), gambarUrl: url, dikemasKiniPada: capMasa_() });

  return { ok: true, gambarId: fail.getId(), gambarUrl: url, namaFail: namaFail };
}

/** Ambil gambar profil atlet melalui API (proksi Drive — fail kekal peribadi). */
function apiGetFoto_(data) {
  semakKod_(data.kod);
  const atlet = cariAtlet_(data.idAtlet);
  if (!atlet) throw new Error('Atlet tidak dijumpai.');
  let gid = String(atlet.gambarId || '');
  if (!gid && atlet.gambarUrl) {
    const m = /[?&]id=([^&]+)/.exec(String(atlet.gambarUrl));
    if (m) gid = m[1];
  }
  if (!gid) return { ok: false, error: 'Tiada gambar profil.' };
  const fail = DriveApp.getFileById(gid);
  const blob = fail.getBlob();
  return {
    ok: true, mime: blob.getContentType(), nama: fail.getName(),
    dataUrl: 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes())
  };
}

/** Simpan satu log sesi latihan (sRPE): tarikh, jenis, tempoh, RPE, catatan. */
function apiSimpanLog_(data) {
  semakKod_(data.kod);
  const atlet = cariAtlet_(data.idAtlet);
  if (!atlet) throw new Error('Atlet tidak dijumpai. Simpan biodata dahulu.');

  const tarikh = teks_(data.tarikh, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tarikh)) throw new Error('Tarikh tidak sah (format YYYY-MM-DD).');
  const jenis = teks_(data.jenis, 40);
  if (!jenis) throw new Error('Jenis latihan diperlukan.');
  const tempoh = Number(data.tempohMinit);
  if (!(tempoh >= 1 && tempoh <= 360)) throw new Error('Tempoh mesti antara 1 dan 360 minit.');
  const rpe = Number(data.rpe);
  if (!(rpe >= 1 && rpe <= 10)) throw new Error('RPE mesti antara 1 dan 10.');
  const catatan = teks_(data.catatan, 300);
  const beban = Math.round(tempoh * rpe);

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = siapkanSheet_('LogSesi');
    const entri = {
      idLog: 'log-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      capMasa: capMasa_(), idAtlet: String(atlet.idAtlet), bib: String(atlet.bib || ''),
      nama: String(atlet.nama || ''), tarikh: tarikh, jenis: jenis,
      tempohMinit: Math.round(tempoh * 10) / 10, rpe: rpe, bebanAU: beban, catatan: catatan
    };
    tambahBaris_(sh, entri);
    return { ok: true, idLog: entri.idLog, bebanAU: beban };
  } finally {
    try { lock.releaseLock(); } catch (e) { /* abaikan */ }
  }
}

/** Jurulatih hantar pelan (dengan fasa) untuk seorang atlet.
 *  pelan = { idPelan, jenisPelan, acara, kumpulan, tahap, minggu, tarikhMula, tarikhKejohanan,
 *            sesi:[ {idSesi, minggu, fasa, tarikh, komponen, tajuk, tempohMinit, jarakKm, keterangan} ] }
 */
function apiHantarPelan_(data) {
  semakKod_(data.kod);
  const atlet = cariAtlet_(data.idAtlet || data.bib);
  if (!atlet) throw new Error('Atlet tidak dijumpai.');
  const p = data.pelan || {};
  const minggu = Number(p.minggu);
  if (!(minggu >= 1 && minggu <= 52)) throw new Error('Bilangan minggu pelan tidak sah.');
  const sesi = Array.isArray(p.sesi) ? p.sesi : [];
  if (!sesi.length) throw new Error('Pelan tiada sesi.');

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const shP = siapkanSheet_('Pelan');
    const shS = siapkanSheet_('PelanSesi');
    // ganti pelan lama atlet ini (log sesi kekal)
    padamBarisAtlet_(shP, 'idAtlet', atlet.idAtlet);
    padamBarisAtlet_(shS, 'idAtlet', atlet.idAtlet);

    const idPelan = teks_(p.idPelan, 80) || ('plan-' + Date.now());
    tambahBaris_(shP, {
      idPelan: idPelan, idAtlet: String(atlet.idAtlet), bib: String(atlet.bib || ''), nama: String(atlet.nama || ''),
      jenisPelan: teks_(p.jenisPelan, 20) || 'Acara', acara: teks_(p.acara, 80),
      kumpulan: teks_(p.kumpulan, 40), tahap: teks_(p.tahap, 20), minggu: minggu,
      tarikhMula: teks_(p.tarikhMula, 10), tarikhKejohanan: teks_(p.tarikhKejohanan, 10),
      jumlahSesi: sesi.length, dihantarPada: capMasa_()
    });

    const head = shS.getRange(1, 1, 1, shS.getLastColumn()).getValues()[0].map(String);
    const baris = sesi.map(function (s, i) {
      const obj = {
        idSesi: teks_(s.idSesi, 60) || ('s' + (i + 1)), idPelan: idPelan, idAtlet: String(atlet.idAtlet),
        bib: String(atlet.bib || ''), minggu: s.minggu, fasa: teks_(s.fasa, 30), tarikh: teks_(s.tarikh, 10),
        komponen: teks_(s.komponen, 30), tajuk: teks_(s.tajuk, 160),
        tempohMinit: s.tempohMinit === '' || s.tempohMinit === null || s.tempohMinit === undefined ? '' : Number(s.tempohMinit),
        jarakKm: s.jarakKm === '' || s.jarakKm === null || s.jarakKm === undefined ? '' : Number(s.jarakKm),
        keterangan: teks_(s.keterangan, 500), status: 'Dirancang'
      };
      return head.map(function (h) { return obj[h] === undefined ? '' : obj[h]; });
    });
    shS.getRange(shS.getLastRow() + 1, 1, baris.length, head.length).setValues(baris);

    return { ok: true, idPelan: idPelan, jumlahSesi: baris.length, minggu: minggu };
  } finally {
    try { lock.releaseLock(); } catch (e) { /* abaikan */ }
  }
}
