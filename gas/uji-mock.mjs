/* uji-mock.mjs — ujian Code.gs dengan tiruan (mock) Apps Script dalam Node.
   Jalankan:  node gas/uji-mock.mjs   (mesti cetak "LULUS" dan exit 0) */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const kodGs = readFileSync(join(root, "gas", "Code.gs"), "utf8");

/* ---------- tiruan SpreadsheetApp ---------- */
class Sheet {
  constructor(nama) { this.nama = nama; this.grid = []; }
  getName() { return this.nama; }
  _ensure(r, c) {
    while (this.grid.length < r) this.grid.push([]);
    for (let i = 0; i < this.grid.length; i++) while (this.grid[i].length < c) this.grid[i].push("");
  }
  getLastRow() {
    let last = 0;
    for (let i = 0; i < this.grid.length; i++) if (this.grid[i].some((v) => v !== "" && v !== null && v !== undefined)) last = i + 1;
    return last;
  }
  getLastColumn() {
    let max = 0;
    this.grid.forEach((row) => { for (let j = row.length - 1; j >= 0; j--) if (row[j] !== "" && row[j] !== null && row[j] !== undefined) { max = Math.max(max, j + 1); break; } });
    return max;
  }
  getDataRange() { return this.getRange(1, 1, Math.max(1, this.grid.length), Math.max(1, this.getLastColumn())); }
  getRange(r, c, nr, nc) {
    nr = nr === undefined ? 1 : nr; nc = nc === undefined ? 1 : nc;
    this._ensure(r + nr - 1, c + nc - 1);
    const self = this;
    const range = {
      getValues() { const out = []; for (let i = 0; i < nr; i++) { const row = []; for (let j = 0; j < nc; j++) row.push(self.grid[r - 1 + i] ? self.grid[r - 1 + i][c - 1 + j] : ""); out.push(row); } return out; },
      setValues(mat) { for (let i = 0; i < mat.length; i++) for (let j = 0; j < mat[i].length; j++) { self._ensure(r + i, c + j); self.grid[r - 1 + i][c - 1 + j] = mat[i][j]; } return range; },
      setValue(v) { self._ensure(r, c); self.grid[r - 1][c - 1] = v; return range; },
      setFontWeight() { return range; }, setBackground() { return range; }, setFontColor() { return range; }, setVerticalAlignment() { return range; },
      setNumberFormat() { return range; }
    };
    return range;
  }
  setFrozenRows() { return this; }
  appendRow(arr) { const r = this.getLastRow() + 1; this._ensure(r, Math.max(arr.length, 1)); for (let j = 0; j < arr.length; j++) this.grid[r - 1][j] = arr[j]; }
  deleteRow(r) { this.grid.splice(r - 1, 1); }
}

class Spreadsheet {
  constructor() { this.sheets = [new Sheet("Sheet1")]; }
  getSheetByName(n) { return this.sheets.find((s) => s.getName() === n) || null; }
  insertSheet(n) { const sh = new Sheet(n); this.sheets.push(sh); return sh; }
  getSheets() { return this.sheets.slice(); }
  deleteSheet(sh) { this.sheets = this.sheets.filter((s) => s !== sh); }
}

const SS = new Spreadsheet();
const filesDrive = {};
let idSeq = 1;

const ctx = {
  console,
  Date, Math, JSON, String, Number, Array, Object, Error, RegExp, isFinite, parseInt, parseFloat,
  SpreadsheetApp: { getUi: () => ({ createMenu: () => ({ addItem() { return this; }, addSeparator() { return this; }, addToUi() {} }), alert() {} }), openById: () => SS },
  DriveApp: {
    Access: { ANYONE_WITH_LINK: "ANYONE_WITH_LINK" }, Permission: { VIEW: "VIEW" },
    getFileById(id) {
      if (!filesDrive[id]) throw new Error("fail tidak dijumpai: " + id);
      return { getName: () => filesDrive[id].nama, getBlob: () => ({ getContentType: () => filesDrive[id].mime, getBytes: () => filesDrive[id].bytes }) };
    },
    getFolderById(id) {
      if (id !== "1cJL1MWTBbK9hKPQbNSwiAWNnGfw4yN10") throw new Error("folder tidak dijumpai");
      return {
        getName: () => "Gambar Atlet e-Training IPGKDA",
        createFile(blob) {
          const id = "DRIVE" + (idSeq++);
          filesDrive[id] = { nama: blob.name, saiz: blob.bytes.length, mime: blob.mime, shared: false, bytes: blob.bytes };
          return { getId: () => id, setName: () => {}, setSharing: () => { filesDrive[id].shared = true; } };
        }
      };
    }
  },
  Utilities: {
    formatDate: (d, tz, fmt) => {
      const p = (n) => String(n).padStart(2, "0");
      if (fmt === "yyyy-MM-dd") return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
      if (fmt === "yyyyMMdd-HHmmss") return "" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
      return d.toISOString();
    },
    base64Decode: (s) => Buffer.from(s, "base64"),
    base64Encode: (b) => Buffer.from(b).toString("base64"),
    newBlob: (bytes, mime, name) => ({ bytes, mime, name })
  },
  LockService: { getScriptLock: () => ({ waitLock() { return true; }, releaseLock() {} }) },
  Logger: { log: () => {} },
  ContentService: { MimeType: { JSON: "application/json" }, createTextOutput: (s) => ({ content: s, setMimeType() { return this; } }) },
  PropertiesService: (() => {
    const stor = {};
    return { getScriptProperties: () => ({ getProperty: (k) => (Object.prototype.hasOwnProperty.call(stor, k) ? stor[k] : null), setProperty: (k, v) => { stor[k] = String(v); }, deleteProperty: (k) => { delete stor[k]; } }) };
  })(),
  UrlFetchApp: {
    _panggilan: null,
    _balas: null,
    fetch(url, pilihan) {
      ctx.UrlFetchApp._panggilan = { url: url, pilihan: pilihan };
      if (typeof ctx.UrlFetchApp._balas === "function") return ctx.UrlFetchApp._balas(url, pilihan);
      return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ model: "deepseek/deepseek-v4.1-flash-1214-free", choices: [{ message: { content: "Analisis tiruan: beban sederhana, tingkatkan pemulihan." } }] }) };
    }
  },
  HtmlService: {
    XFrameOptionsMode: { ALLOWALL: "ALLOWALL" },
    createHtmlOutputFromFile() { throw new Error("fail Index tidak wujud"); },
    createHtmlOutput(html) { return { _html: html, setTitle() { return this; }, addMetaTag() { return this; }, setXFrameOptionsMode() { return this; }, getContent() { return this._html; } }; }
  }
};
vm.createContext(ctx);
vm.runInContext(kodGs, ctx);

/* ---------- rangka ujian ---------- */
let lulus = 0, gagal = 0; const senaraiGagal = [];
function ok(kond, nama) { if (kond) lulus++; else { gagal++; senaraiGagal.push(nama); } }
function post(obj) { return JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(obj) } }).content); }
function postMentah(teks) { return JSON.parse(ctx.doPost({ postData: { contents: teks } }).content); }

/* 1. setup() */
const mesej = ctx.setup();
ok(/Setup selesai/.test(mesej), "setup pulangkan mesej");
["Atlet", "Pelan", "PelanSesi", "LogSesi", "Tetapan", "Panduan"].forEach((n) => ok(!!SS.getSheetByName(n), "tab " + n + " dicipta"));
ok(!SS.getSheetByName("Sheet1"), "helaian lalai Sheet1 dibuang");
const kod = SS.getSheetByName("Tetapan").grid[1][1];
ok(/^LS-[A-Z0-9]{6}$/.test(kod), "kod jemputan dijana (" + kod + ")");
ok(SS.getSheetByName("Atlet").grid[0].indexOf("gambarUrl") >= 0 && SS.getSheetByName("Atlet").grid[0].indexOf("bmi") >= 0, "header Atlet lengkap");
ok(SS.getSheetByName("PelanSesi").grid[0].indexOf("fasa") >= 0, "header PelanSesi ada fasa");
const mesej2 = ctx.setup();
ok(mesej2.includes(kod), "setup kedua kekalkan kod sama (idempotent)");

/* 2. doGet */
ok(JSON.parse(ctx.doGet({ parameter: { action: "ping" } }).content).ok === true, "doGet ping ok");
ok(ctx.doGet({ parameter: {} }).getContent().includes("belum ditampal"), "doGet papar mesej app belum ditampal");

/* 3. doPost asas */
ok(postMentah("bukan json").ok === false, "doPost tolak JSON rosak");
ok(post({ action: "bootstrap", kod: "SALAH" }).ok === false, "bootstrap tolak kod salah");
ok(post({ action: "bootstrap", kod: "SALAH" }).error.includes("tidak sah"), "mesej kod salah BM");
ok(post({ action: "xyz", kod }).ok === false, "aksi tidak dikenali ditolak");
let b = post({ action: "bootstrap", kod });
ok(b.ok === true && Array.isArray(b.atlet) && b.atlet.length === 0, "bootstrap kosong ok");

/* 4. simpanProfil */
let r = post({ action: "simpanProfil", kod, nama: "Ali", bib: "DA1101", jantina: "Lelaki", persetujuanPDPA: false });
ok(r.ok === false && r.error.includes("PDPA"), "simpanProfil tolak tanpa PDPA");
r = post({ action: "simpanProfil", kod, nama: "Farah Nabilah binti Jefri", bib: "DA1114", jantina: "Perempuan",
  tarikhLahir: "2004-05-10", acara: "100m, 400m, 100m Lari Berpagar", pb: "12.4", institusi: "IPGK Darulaman",
  tinggiBerdiriCm: 172, beratKg: 61.5, rentangTanganCm: 178, lemakBadanPct: 14, tinggiDudukCm: 90, persetujuanPDPA: true });
ok(r.ok === true && r.atlet.idAtlet === "ATL-DA1114", "simpanProfil cipta ATL-DA1114");
const barisA = SS.getSheetByName("Atlet").grid.find((x) => x[0] === "ATL-DA1114");
const idx = (name) => SS.getSheetByName("Atlet").grid[0].indexOf(name);
ok(barisA[idx("bmi")] === 20.8, "BMI dikira pelayan = 20.8 (dapat " + barisA[idx("bmi")] + ")");
ok(barisA[idx("persetujuanPDPA")] === true && /^\d{4}-\d{2}-\d{2}$/.test(barisA[idx("tarikhPersetujuan")]), "PDPA & tarikh direkod");
r = post({ action: "simpanProfil", kod, nama: "Farah Nabilah binti Jefri", bib: "DA1114", jantina: "Perempuan", acara: "100m", tinggiBerdiriCm: 172, beratKg: 62, persetujuanPDPA: true });
ok(r.ok === true && SS.getSheetByName("Atlet").grid.filter((x) => x[idx("bib")] === "DA1114").length === 1, "simpan semula tidak cipta pendua");
ok(post({ action: "simpanProfil", kod, nama: "", bib: "X", jantina: "Lelaki", persetujuanPDPA: true }).ok === false, "tolak nama kosong");
ok(post({ action: "simpanProfil", kod, nama: "A", bib: "X", jantina: "Lain", persetujuanPDPA: true }).ok === false, "tolak jantina tidak sah");

/* 5. muat naik foto */
const png1x1 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
r = post({ action: "muatNaikFoto", kod, idAtlet: "ATL-DA1114", dataUrl: "data:image/png;base64," + png1x1 });
ok(r.ok === true && /^https:\/\/drive\.google\.com\/thumbnail\?id=DRIVE/.test(r.gambarUrl), "muatNaikFoto pulangkan URL Drive");
ok(Object.keys(filesDrive).length === 1 && Object.values(filesDrive)[0].shared === true, "fail disimpan dalam folder & dikongsi pautan");
r = post({ action: "muatNaikFoto", kod, idAtlet: "ATL-DA1114", dataUrl: "data:image/gif;base64,AAAA" });
ok(r.ok === false, "tolak format gambar tidak sah");
r = post({ action: "getFoto", kod, idAtlet: "ATL-DA1114" });
ok(r.ok === true && r.dataUrl === "data:image/png;base64," + png1x1 && r.mime === "image/png", "getFoto pulangkan dataUrl gambar");
ok(post({ action: "getFoto", kod, idAtlet: "ATL-TIADA" }).ok === false, "getFoto tolak atlet tiada");

/* 6. simpanLog */
r = post({ action: "simpanLog", kod, idAtlet: "ATL-DA1114", tarikh: "2026-12-24", jenis: "Lari", tempohMinit: 60, rpe: 7, catatan: "Tempo 20 min" });
ok(r.ok === true && r.bebanAU === 420, "simpanLog 60×7 = 420 AU");
ok(post({ action: "simpanLog", kod, idAtlet: "ATL-DA1114", tarikh: "2026-12-24", jenis: "Lari", tempohMinit: 60, rpe: 11 }).ok === false, "tolak RPE 11");
ok(post({ action: "simpanLog", kod, idAtlet: "ATL-DA1114", tarikh: "24/12/2026", jenis: "Lari", tempohMinit: 60, rpe: 7 }).ok === false, "tolak tarikh format salah");
ok(post({ action: "simpanLog", kod, idAtlet: "TIADA", tarikh: "2026-12-24", jenis: "Lari", tempohMinit: 60, rpe: 7 }).ok === false, "tolak atlet tidak wujud");

/* 7. hantarPelan */
const sesi = [
  { idSesi: "a1s1", minggu: 1, fasa: "Asas", tarikh: "2026-12-24", komponen: "Teknik", tajuk: "Teknik asas pagar", tempohMinit: 60, jarakKm: "", keterangan: "Drill" },
  { idSesi: "a1s2", minggu: 1, fasa: "Asas", tarikh: "2026-12-26", komponen: "Kekuatan", tajuk: "Kekuatan asas", tempohMinit: 60, jarakKm: "", keterangan: "Squat" },
  { idSesi: "a2s1", minggu: 2, fasa: "Khusus", tarikh: "2027-01-02", komponen: "Kelajuan", tajuk: "Pecut 4×60m", tempohMinit: 70, jarakKm: "", keterangan: "Rehat penuh" }
];
r = post({ action: "hantarPelan", kod, idAtlet: "ATL-DA1114", pelan: { idPelan: "acara-100mH-2027-03-07-11w", jenisPelan: "Acara", acara: "100m Lari Berpagar", kumpulan: "Pagar", tahap: "intermediate", minggu: 11, tarikhMula: "2026-12-24", tarikhKejohanan: "2027-03-07", sesi } });
ok(r.ok === true && r.jumlahSesi === 3, "hantarPelan simpan 3 sesi");
r = post({ action: "hantarPelan", kod, idAtlet: "ATL-DA1114", pelan: { idPelan: "acara-100mH-2027-03-07-11w", jenisPelan: "Acara", acara: "100m Lari Berpagar", minggu: 11, sesi } });
ok(r.ok === true && SS.getSheetByName("Pelan").getLastRow() === 2 && SS.getSheetByName("PelanSesi").getLastRow() === 4, "hantarPelan ganti pelan lama (tiada pendua)");
ok(post({ action: "hantarPelan", kod, idAtlet: "ATL-DA1114", pelan: { minggu: 11, sesi: [] } }).ok === false, "tolak pelan tanpa sesi");

/* 8. getAtlet */
r = post({ action: "getAtlet", kod, idAtlet: "ATL-DA1114" });
ok(r.ok === true && r.atlet.nama.includes("Farah") && r.sesi.length === 3 && r.log.length === 1, "getAtlet pulangkan profil + 3 sesi + 1 log");
ok(r.sesi[0].fasa === "Asas" && r.sesi[2].fasa === "Khusus", "fasa sesi tersimpan");
b = post({ action: "bootstrap", kod });
ok(b.ok && b.atlet.length === 1 && b.atlet[0].gambarUrl.includes("thumbnail"), "bootstrap selepas simpan: atlet + gambarUrl");
ok(b.pelan.length === 1 && b.pelan[0].acara === "100m Lari Berpagar", "bootstrap pulangkan ringkasan pelan");


/* 9. importAtletBenih */
const mesejImport = ctx.importAtletBenih();
const jumlahAtlet = SS.getSheetByName("Atlet").getLastRow() - 1;
ok(/19 atlet ditambah, 1 dilangkau/.test(mesejImport), "importAtletBenih tambah 19, langkau 1 (DA1114) -> " + mesejImport);
ok(jumlahAtlet === 20, "jumlah atlet selepas import = 20 (dapat " + jumlahAtlet + ")");
ok(SS.getSheetByName("Atlet").grid.some((x) => x[0] === "DA1113" && x[1] === "DA1113" && String(x[2]).includes("Nik Nurhanim")), "baris DA1113 dicipta");
ok(SS.getSheetByName("Atlet").grid.some((x) => x[0] === "DA1112" && String(x[idx("acara")]).includes("Lompat Tinggi")), "baris DA1112 dicipta dengan acara");
ok(SS.getSheetByName("Atlet").grid.some((x) => x[0] === "DA1111" && String(x[idx("acara")]).includes("Jalan Kaki")), "baris DA1111 dicipta");
const mesejImport2 = ctx.importAtletBenih();
ok(/0 atlet ditambah, 20 dilangkau/.test(mesejImport2), "import kedua tiada pendua -> " + mesejImport2);
ok(SS.getSheetByName("Atlet").getLastRow() - 1 === 20, "jumlah atlet kekal 20 selepas import kedua");
const da1114 = SS.getSheetByName("Atlet").grid.find((x) => x[0] === "ATL-DA1114");
ok(da1114 && da1114[idx("tinggiBerdiriCm")] !== "", "antropometri atlet sedia ada tidak ditimpa");
const b2 = post({ action: "bootstrap", kod });
ok(b2.ok && b2.atlet.length === 20, "bootstrap selepas import pulangkan 20 atlet");
ok(b2.atlet.every((a) => a.idAtlet && a.nama && a.bib), "setiap atlet ada idAtlet, nama, bib");

/* 10. getTugasan & padamPelan */
let tt = post({ action: "getTugasan", kod });
ok(tt.ok === true && tt.tugasan.length === 20, "getTugasan pulangkan 20 atlet");
const t1114 = tt.tugasan.find((t) => t.idAtlet === "ATL-DA1114");
ok(t1114 && t1114.pelan && t1114.pelan.jenisPelan === "Acara" && t1114.pelan.minggu === 11 && t1114.pelan.jumlahSesi === 3, "getTugasan: pelan aktif ATL-DA1114 betul");
ok(t1114 && t1114.log.bilangan === 1 && t1114.log.bebanAU === 420 && t1114.log.tarikhTerakhir === "2026-12-24", "getTugasan: ringkasan log ATL-DA1114 betul");
const t1101 = tt.tugasan.find((t) => t.idAtlet === "DA1101");
ok(t1101 && t1101.pelan === null && t1101.log.bilangan === 0, "getTugasan: atlet benih tanpa pelan/log");
ok(tt.ringkasan.jumlahAtlet === 20 && tt.ringkasan.berpelan === 1 && tt.ringkasan.tanpaPelan === 19, "ringkasan tugasan: 20 atlet, 1 berpelan, 19 tanpa pelan");
ok(tt.ringkasan.jumlahSesiPelan === 3 && tt.ringkasan.jumlahLog === 1 && tt.ringkasan.jumlahBebanAU === 420, "ringkasan sesi/log/beban betul");
ok(tt.tugasan[0].bib <= tt.tugasan[tt.tugasan.length - 1].bib, "tugasan disusun ikut bib");
ok(post({ action: "getTugasan", kod: "SALAH" }).ok === false, "getTugasan tolak kod salah");
let pd = post({ action: "padamPelan", kod, idAtlet: "ATL-DA1114" });
ok(pd.ok === true && pd.dipadamPelan === 1 && pd.dipadamSesi === 3, "padamPelan buang 1 pelan + 3 sesi");
ok(SS.getSheetByName("Pelan").getLastRow() === 1 && SS.getSheetByName("PelanSesi").getLastRow() === 1, "tab Pelan/PelanSesi kosong selepas padam");
let ga = post({ action: "getAtlet", kod, idAtlet: "ATL-DA1114" });
ok(ga.ok && ga.log.length === 1 && ga.sesi.length === 0, "log sesi kekal selepas pelan dipadam");
tt = post({ action: "getTugasan", kod });
ok(tt.ringkasan.berpelan === 0 && tt.ringkasan.tanpaPelan === 20, "ringkasan tugasan selepas padam");
pd = post({ action: "padamPelan", kod, idAtlet: "ATL-DA1114" });
ok(pd.ok === true && pd.dipadamPelan === 0 && pd.dipadamSesi === 0, "padamPelan kedua tiada kesan");
ok(post({ action: "padamPelan", kod }).ok === false, "padamPelan perlukan idAtlet");

/* 11. getLog */
ok(post({ action: "getLog", kod: "SALAH" }).ok === false, "getLog tolak kod salah");
let gl = post({ action: "getLog", kod });
ok(gl.ok === true && Array.isArray(gl.log) && gl.log.length === 1, "getLog pulangkan 1 log sedia ada");
ok(gl.log[0].bebanAU === 420 && gl.log[0].tarikh === "2026-12-24", "getLog baris: bebanAU 420, tarikh 2026-12-24");
ok(gl.log[0].idLog && gl.log[0].idAtlet === "ATL-DA1114" && gl.log[0].bib === "DA1114" &&
  String(gl.log[0].nama).includes("Farah") && gl.log[0].jenis === "Lari" &&
  gl.log[0].tempohMinit === 60 && gl.log[0].rpe === 7 && gl.log[0].catatan === "Tempo 20 min",
  "getLog medan lengkap");
const logKedua = post({ action: "simpanLog", kod, idAtlet: "ATL-DA1114", tarikh: "2026-12-20", jenis: "Gym", tempohMinit: 45, rpe: 8, catatan: "Kekuatan" });
ok(logKedua.ok === true && logKedua.bebanAU === 360, "simpanLog kedua 45×8 = 360 AU");
gl = post({ action: "getLog", kod });
ok(gl.ok === true && gl.log.length === 2, "getLog pulangkan 2 log");
ok(gl.log[0].tarikh === "2026-12-20" && gl.log[1].tarikh === "2026-12-24", "getLog disusun tarikh menaik");
const logKetiga = post({ action: "simpanLog", kod, idAtlet: "ATL-DA1114", tarikh: "2026-12-24", jenis: "Lari", tempohMinit: 30, rpe: 6, catatan: "Mudah" });
ok(logKetiga.ok === true, "simpanLog ketiga tarikh sama");
gl = post({ action: "getLog", kod });
ok(gl.log.length === 3 && gl.log[0].tarikh === "2026-12-20" && gl.log[1].tarikh === "2026-12-24" && gl.log[2].tarikh === "2026-12-24" &&
  gl.log[1].idLog <= gl.log[2].idLog, "getLog tie tarikh disusun idLog menaik");

/* 12. aiChat (proksi AI melalui Apps Script) */
const propsAI = ctx.PropertiesService.getScriptProperties();
propsAI.deleteProperty("kunciAI");
let ai = post({ action: "aiChat", kod, prompt: "Analisis atlet ini." });
ok(ai.ok === false && /Kunci API AI belum ditetapkan/.test(ai.error), "aiChat tanpa kunci -> ralat jelas");
propsAI.setProperty("kunciAI", "sk-ujian");
ai = post({ action: "aiChat", kod, prompt: "Analisis atlet ini." });
ok(ai.ok === true && /Analisis tiruan/.test(ai.teks), "aiChat pulangkan teks AI");
ok(ctx.UrlFetchApp._panggilan && ctx.UrlFetchApp._panggilan.url === "https://api.tokenrouter.com/v1/chat/completions", "aiChat panggil TokenRouter /chat/completions");
ok(/Bearer sk-ujian/.test(ctx.UrlFetchApp._panggilan.pilihan.headers.Authorization), "aiChat hantar Bearer kunci");
const muatanAI = JSON.parse(ctx.UrlFetchApp._panggilan.pilihan.payload);
ok(muatanAI.model === "deepseek/deepseek-v4.1-flash-1214-free" && muatanAI.messages.length === 2, "aiChat muatan model + 2 mesej");
ok(post({ action: "aiChat", kod: "SALAH", prompt: "x" }).ok === false, "aiChat tolak kod salah");
ok(post({ action: "aiChat", kod, prompt: "   " }).ok === false, "aiChat tolak prompt kosong");
ctx.UrlFetchApp._balas = () => ({ getResponseCode: () => 401, getContentText: () => JSON.stringify({ error: { message: "Invalid API key" } }) });
ai = post({ action: "aiChat", kod, prompt: "x" });
ok(ai.ok === false && /AI membalas ralat: Invalid API key/.test(ai.error), "aiChat papar ralat AI");
ctx.UrlFetchApp._balas = null;
propsAI.deleteProperty("kunciAI");

console.log("LULUS: " + lulus + "  GAGAL: " + gagal);
if (gagal) { senaraiGagal.forEach((g) => console.log("  ✗ " + g)); process.exit(1); }
console.log("Semua ujian mock Code.gs lulus.");
