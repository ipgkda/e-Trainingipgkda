/* =====================================================================
   ui.js — antara muka App e-Training IPGKDA (v1.5.0)
   Tab: Atlet · Pelan Larian · Pelan Acara · Laras Pelan · Musim · Beban · Data
   Guna window.AthleteEngine (SPEC Seksyen 1 & 4) dan window.SEED_ATHLETES.
   Data: IndexedDB 'latihan-serius' (stor kv + photos) — nama storan dalaman dikekalkan untuk kesinambungan data.
   Rangkaian hanya untuk sambungan Google Sheet yang dikonfigurasi pengguna
   (tab Data). Tiada CDN, tiada eval. Semua teks BM Malaysia.
   ===================================================================== */
(function () {
  "use strict";

  /* ---------- Pemalar ---------- */
  const VERSI_APP = "1.6.0";
  const DB_NAMA = "latihan-serius";
  const DB_VERSI = 1;
  const STOR_KV = "kv";
  const STOR_FOTO = "photos";
  const KUNCI_SETTINGS = "settings";
  const HAD_FOTO = 10 * 1024 * 1024;
  const SISI_FOTO = 512;
  const API_LALAI = "https://script.google.com/macros/s/AKfycbyLk0Vgzob3TYSff0k5hhm5bqpej7Bbd8rnb1EV5LHqpczUAD95XEa48dAIv4MhlTRAnQ/exec";
  const API_TAMAT_MASA = 20000;

  const BULAN = [
    "Januari", "Februari", "Mac", "April", "Mei", "Jun",
    "Julai", "Ogos", "September", "Oktober", "November", "Disember"
  ];
  const BULAN_PENDEK = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
  const HARI = ["Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu", "Ahad"];

  const JENIS_SESI = {
    easy: "Mudah",
    long: "Larian panjang",
    threshold: "Ambang",
    interval: "Interval",
    repetition: "Ulangan",
    marathon: "Maraton",
    race: "Perlumbaan",
    recovery: "Pemulihan",
    cross: "Silang"
  };

  const ACARA_LARIAN = [
    ["5K", "5K"],
    ["10K", "10K"],
    ["HM", "Separuh Maraton (HM)"],
    ["M", "Maraton (M)"]
  ];

  const SUKAN = [
    {
      id: "triathlon",
      label: "Triatlon",
      acara: [["sprint", "Sprint"], ["70.3", "70.3 (Separuh Ironman)"], ["ironman", "Ironman"]]
    },
    {
      id: "hyrox",
      label: "Hyrox",
      acara: [["open", "Open"], ["pro", "Pro"]]
    },
    {
      id: "cycling",
      label: "Berbasikal",
      acara: [["general", "Umum"], ["gran-fondo", "Gran Fondo"], ["criterium", "Kriterium"]]
    },
    {
      id: "crossfit",
      label: "CrossFit",
      acara: [["general", "Umum"]]
    },
    {
      id: "swimming",
      label: "Renang",
      acara: [["pool", "Kolam"], ["open-water", "Air Terbuka"]]
    },
    {
      id: "running-strength",
      label: "Larian + Kekuatan",
      acara: [["5K", "5K"], ["10K", "10K"], ["HM", "HM"], ["general", "Umum"]]
    }
  ];

  const TAHAP = [
    ["beginner", "Pemula"],
    ["intermediate", "Perantaraan"],
    ["advanced", "Mahir"]
  ];

  const JENIS_BEBAN = ["Pecut", "Gym", "Lari", "Lompat", "Lontar", "Pemulihan", "Lain-lain"];

  const STATUS_BEBAN = ["Optimum", "Kurang beban", "Waspada", "Risiko tinggi", "Tiada data"];

  const KELAS_STATUS_BEBAN = {
    "Optimum": "status-optimum",
    "Kurang beban": "status-kurang",
    "Waspada": "status-waspada",
    "Risiko tinggi": "status-risiko",
    "Tiada data": "status-tiada"
  };

  const MEDAN_ANTRO = [
    { kunci: "tinggiBerdiriCm", label: "Tinggi berdiri", unit: "cm", min: 100, max: 230, langkah: "0.1" },
    { kunci: "beratKg", label: "Berat badan", unit: "kg", min: 20, max: 200, langkah: "0.1" },
    { kunci: "rentangTanganCm", label: "Rentang tangan", unit: "cm", min: 100, max: 260, langkah: "0.1" },
    { kunci: "lemakBadanPct", label: "Lemak badan", unit: "%", min: 3, max: 60, langkah: "0.1" },
    { kunci: "tinggiDudukCm", label: "Tinggi duduk", unit: "cm", min: 40, max: 140, langkah: "0.1" },
    { kunci: "inseamCm", label: "Panjang inseam", unit: "cm", min: 30, max: 120, langkah: "0.1" },
    { kunci: "tibiaCm", label: "Panjang tibia", unit: "cm", min: 20, max: 70, langkah: "0.1" },
    { kunci: "femurCm", label: "Panjang femur", unit: "cm", min: 20, max: 70, langkah: "0.1" },
    { kunci: "lilitanPinggangCm", label: "Lilitan pinggang", unit: "cm", min: 30, max: 200, langkah: "0.1" },
    { kunci: "lilitanPahaCm", label: "Lilitan paha", unit: "cm", min: 20, max: 100, langkah: "0.1" },
    { kunci: "lilitanLenganCm", label: "Lilitan lengan", unit: "cm", min: 10, max: 70, langkah: "0.1" },
    { kunci: "saizTanganCm", label: "Saiz tangan", unit: "cm", min: 10, max: 35, langkah: "0.1" },
    { kunci: "saizKakiCm", label: "Saiz kaki", unit: "cm", min: 15, max: 40, langkah: "0.1" },
    { kunci: "jisimOtotKg", label: "Jisim otot", unit: "kg", min: 5, max: 120, langkah: "0.1" },
    { kunci: "umurPuncakKetinggian", label: "Umur puncak ketinggian (PHV)", unit: "tahun", min: 8, max: 20, langkah: "0.1" }
  ];

  const SENARAI_TAB = [
    { id: "atlet", label: "Atlet" },
    { id: "pelan", label: "Pelan Larian" },
    { id: "acara", label: "Pelan Acara" },
    { id: "tugasan", label: "Tugasan" },
    { id: "analisis", label: "Analisis" },
    { id: "laras", label: "Laras Pelan" },
    { id: "musim", label: "Musim" },
    { id: "beban", label: "Beban" },
    { id: "data", label: "Data" }
  ];

  /* ---------- Utiliti kecil ---------- */
  function esc(v) {
    if (v === null || v === undefined) return "";
    return String(v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function $id(id) {
    return document.getElementById(id);
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function mesejRalat(e) {
    if (!e) return "ralat tidak diketahui";
    if (typeof e === "string") return e;
    if (e.message) return String(e.message);
    return String(e);
  }

  function salinanJSON(v) {
    return JSON.parse(JSON.stringify(v));
  }

  function idSelamat(v) {
    return String(v === null || v === undefined ? "" : v).replace(/[^a-zA-Z0-9_-]/g, "-");
  }

  function enjin() {
    return typeof window !== "undefined" && window.AthleteEngine ? window.AthleteEngine : null;
  }

  function hariIniISO() {
    const d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function tarikhTambahHari(iso, hari) {
    const d = tarikhISOkeObj(iso) || new Date();
    d.setDate(d.getDate() + Number(hari || 0));
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function tarikhISOkeObj(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return null;
    const th = Number(m[1]);
    const bl = Number(m[2]) - 1;
    const hr = Number(m[3]);
    const d = new Date(th, bl, hr);
    if (d.getFullYear() !== th || d.getMonth() !== bl || d.getDate() !== hr) return null;
    return d;
  }

  function formatTarikh(iso, pendek) {
    const bersih = String(iso || "").slice(0, 10);
    const d = tarikhISOkeObj(bersih);
    if (!d) return iso ? String(iso) : "—";
    const nama = pendek ? BULAN_PENDEK[d.getMonth()] : BULAN[d.getMonth()];
    return d.getDate() + " " + nama + " " + d.getFullYear();
  }

  function julatTarikh(a, b) {
    const da = tarikhISOkeObj(String(a || "").slice(0, 10));
    const db = tarikhISOkeObj(String(b || "").slice(0, 10));
    if (!da || !db) return formatTarikh(a, true) + " – " + formatTarikh(b, true);
    if (da.getFullYear() === db.getFullYear() && da.getMonth() === db.getMonth()) {
      return da.getDate() + "–" + db.getDate() + " " + BULAN_PENDEK[da.getMonth()] + " " + da.getFullYear();
    }
    if (da.getFullYear() === db.getFullYear()) {
      return da.getDate() + " " + BULAN_PENDEK[da.getMonth()] + " – " +
        db.getDate() + " " + BULAN_PENDEK[db.getMonth()] + " " + da.getFullYear();
    }
    return formatTarikh(a, true) + " – " + formatTarikh(b, true);
  }

  function namaHari(day) {
    if (typeof day === "number" && day >= 0 && day <= 6) return HARI[day];
    if (typeof day === "string" && day.trim()) return day.trim();
    return "";
  }

  function umurTahunPenuh(tarikhLahir, rujukan) {
    const d = tarikhISOkeObj(tarikhLahir);
    if (!d) return null;
    const r = rujukan || new Date();
    let umur = r.getFullYear() - d.getFullYear();
    const bezaBulan = r.getMonth() - d.getMonth();
    if (bezaBulan < 0 || (bezaBulan === 0 && r.getDate() < d.getDate())) umur--;
    return umur >= 0 ? umur : null;
  }

  function umurPerpuluhan(tarikhLahir, rujukan) {
    const d = tarikhISOkeObj(tarikhLahir);
    if (!d) return null;
    const r = rujukan || new Date();
    const ms = r.getTime() - d.getTime();
    if (ms <= 0) return null;
    return ms / (365.25 * 24 * 3600 * 1000);
  }

  function angka(v) {
    if (v === null || v === undefined) return null;
    const s = String(v).trim().replace(",", ".");
    if (s === "") return null;
    const n = Number(s);
    return isFinite(n) ? n : null;
  }

  function fmt(n, dp) {
    const x = angka(n);
    if (x === null) return "—";
    return x.toFixed(dp === undefined ? 1 : dp);
  }

  function fmtKm(km) {
    return fmt(km, 1);
  }

  function fmtSaiz(bait) {
    const b = Number(bait) || 0;
    if (b < 1024) return b + " B";
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + " KB";
    return (b / (1024 * 1024)).toFixed(2) + " MB";
  }

  function saizJSON(obj) {
    try {
      return new Blob([JSON.stringify(obj)]).size;
    } catch (e) {
      return 0;
    }
  }

  function fmtMasa(sec) {
    const x = angka(sec);
    if (x === null) return "—";
    const E = enjin();
    if (E && typeof E.formatTime === "function") {
      try {
        const hasil = E.formatTime(x);
        if (hasil) return String(hasil);
      } catch (e) {
        /* guna fallback */
      }
    }
    const s = Math.round(x);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return h > 0 ? h + ":" + pad2(m) + ":" + pad2(r) : m + ":" + pad2(r);
  }

  function fmtPace(sec) {
    const x = angka(sec);
    if (x === null) return "—";
    const E = enjin();
    if (E && typeof E.formatPace === "function") {
      try {
        const hasil = E.formatPace(x);
        if (hasil) return String(hasil);
      } catch (e) {
        /* guna fallback */
      }
    }
    const s = Math.round(x);
    return Math.floor(s / 60) + ":" + pad2(s % 60) + "/km";
  }

  function parsePace(teks) {
    const m = /^(\d{1,2}):([0-5]\d)$/.exec(String(teks || "").trim());
    if (!m) return null;
    const sec = Number(m[1]) * 60 + Number(m[2]);
    if (sec < 150 || sec > 1200) return null;
    return sec;
  }

  function labelAcaraLarian(goal) {
    const jumpa = ACARA_LARIAN.find(function (a) { return a[0] === goal; });
    return jumpa ? jumpa[1] : String(goal || "—");
  }

  function labelAcaraMusim(sport, event) {
    const sukan = SUKAN.find(function (s) { return s.id === sport; });
    if (!sukan) return String(event || "—");
    const acara = sukan.acara.find(function (a) { return a[0] === event; });
    return acara ? acara[1] : String(event || "—");
  }

  function labelSukan(sport) {
    const sukan = SUKAN.find(function (s) { return s.id === sport; });
    return sukan ? sukan.label : String(sport || "—");
  }

  function labelTahap(level) {
    const t = TAHAP.find(function (x) { return x[0] === level; });
    return t ? t[1] : String(level || "—");
  }

  function pilihanHari(nilai, min, max) {
    let s = "";
    for (let i = min; i <= max; i++) {
      s += '<option value="' + i + '"' + (String(i) === String(nilai) ? " selected" : "") + ">" + i + " hari</option>";
    }
    return s;
  }

  function pilihanAcara(sport, event) {
    const sukan = SUKAN.find(function (s) { return s.id === sport; }) || SUKAN[0];
    return sukan.acara.map(function (a) {
      return '<option value="' + esc(a[0]) + '"' + (a[0] === event ? " selected" : "") + ">" + esc(a[1]) + "</option>";
    }).join("");
  }

  function hashHue(s) {
    let h = 0;
    const t = String(s || "x");
    for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 360;
    return h;
  }

  function inisialNama(nama) {
    const kata = String(nama || "").trim().split(/\s+/).filter(Boolean);
    const abaikan = { bin: 1, binti: 1, b: 1, a: 1, "a/p": 1, "a/l": 1, anak: 1 };
    const pakai = kata.filter(function (k) { return !abaikan[k.toLowerCase()]; });
    const sumber = pakai.length ? pakai : kata;
    if (!sumber.length) return "?";
    if (sumber.length === 1) return sumber[0].slice(0, 2).toUpperCase();
    return (sumber[0][0] + sumber[1][0]).toUpperCase();
  }

  function kiraAntro(antro, jantina, tarikhLahir, rujukan) {
    const a = antro || {};
    const tinggi = angka(a.tinggiBerdiriCm);
    const berat = angka(a.beratKg);
    const duduk = angka(a.tinggiDudukCm);
    const rentang = angka(a.rentangTanganCm);
    const hasil = { bmi: null, nisbahDuduk: null, nisbahRentang: null, phv: null, phvNota: "" };

    if (tinggi !== null && tinggi > 0 && berat !== null && berat > 0) {
      const v = berat / Math.pow(tinggi / 100, 2);
      let kategori = "Obes";
      if (v < 18.5) kategori = "Kurang";
      else if (v < 25) kategori = "Normal";
      else if (v < 30) kategori = "Lebih";
      hasil.bmi = { nilai: v, kategori: kategori, teks: "BMI " + v.toFixed(1) + " (" + kategori + ")" };
    }
    if (tinggi !== null && tinggi > 0 && duduk !== null && duduk > 0) hasil.nisbahDuduk = duduk / tinggi;
    if (tinggi !== null && tinggi > 0 && rentang !== null && rentang > 0) hasil.nisbahRentang = rentang / tinggi;

    const umur = umurPerpuluhan(tarikhLahir, rujukan);
    if (tinggi !== null && duduk !== null && berat !== null && umur !== null &&
      (jantina === "Lelaki" || jantina === "Perempuan")) {
      const LL = tinggi - duduk;
      if (LL > 0) {
        let MO;
        if (jantina === "Lelaki") {
          MO = -9.236 +
            0.0002708 * (LL * duduk) -
            0.001663 * (umur * LL) +
            0.007216 * (umur * duduk) +
            0.02292 * (berat / tinggi * 100);
        } else {
          MO = -9.376 +
            0.0001882 * (LL * duduk) -
            0.0022 * (umur * LL) +
            0.0058413 * (umur * duduk) +
            0.002658 * (umur * berat) +
            0.07693 * (berat / tinggi * 100);
        }
        hasil.phv = umur - MO;
      }
    }
    if (hasil.phv === null) {
      if (!tarikhLahir) hasil.phvNota = "Perlu tarikh lahir";
      else if (!(jantina === "Lelaki" || jantina === "Perempuan")) hasil.phvNota = "Perlu jantina";
      else if (umur === null) hasil.phvNota = "Tarikh lahir tidak sah";
      else hasil.phvNota = "Perlu tinggi, tinggi duduk & berat";
    }
    return hasil;
  }

  function bmiAtlet(a) {
    if (!a || !a.antropometri) return null;
    return kiraAntro(a.antropometri, a.jantina, a.tarikhLahir, new Date()).bmi;
  }

  function umurPaparan(a) {
    if (!a) return null;
    if (a.tarikhLahir) {
      const u = umurTahunPenuh(a.tarikhLahir);
      if (u !== null) return u;
    }
    if (a.umur !== undefined && a.umur !== null && a.umur !== "") return a.umur;
    return null;
  }

  /* ---------- IndexedDB ---------- */
  let dbJanji = null;

  function bukaDB() {
    if (dbJanji) return dbJanji;
    dbJanji = new Promise(function (resolve, reject) {
      if (typeof indexedDB === "undefined") {
        reject(new Error("IndexedDB tidak disokong oleh pelayar ini."));
        return;
      }
      let req;
      try {
        req = indexedDB.open(DB_NAMA, DB_VERSI);
      } catch (e) {
        reject(e);
        return;
      }
      req.onupgradeneeded = function () {
        const db = req.result;
        if (!db.objectStoreNames.contains(STOR_KV)) db.createObjectStore(STOR_KV);
        if (!db.objectStoreNames.contains(STOR_FOTO)) db.createObjectStore(STOR_FOTO);
      };
      req.onsuccess = function () {
        resolve(req.result);
      };
      req.onerror = function () {
        dbJanji = null;
        reject(req.error || new Error("Gagal membuka pangkalan data."));
      };
      req.onblocked = function () {
        dbJanji = null;
        reject(new Error("Pangkalan data disekat oleh tab lain."));
      };
    });
    return dbJanji;
  }

  function txSelesai(tx) {
    return new Promise(function (resolve, reject) {
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error || new Error("Transaksi pangkalan data gagal.")); };
      tx.onabort = function () { reject(tx.error || new Error("Transaksi pangkalan data dibatalkan.")); };
    });
  }

  function dbGet(stor, kunci) {
    return bukaDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        const tx = db.transaction(stor, "readonly");
        const req = tx.objectStore(stor).get(kunci);
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error || new Error("Gagal membaca data.")); };
      });
    });
  }

  function dbPut(stor, kunci, nilai) {
    return bukaDB().then(function (db) {
      const tx = db.transaction(stor, "readwrite");
      tx.objectStore(stor).put(nilai, kunci);
      return txSelesai(tx);
    });
  }

  function dbDel(stor, kunci) {
    return bukaDB().then(function (db) {
      const tx = db.transaction(stor, "readwrite");
      tx.objectStore(stor).delete(kunci);
      return txSelesai(tx);
    });
  }

  function dbSemua(stor) {
    return bukaDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        const hasil = {};
        const tx = db.transaction(stor, "readonly");
        const req = tx.objectStore(stor).openCursor();
        req.onsuccess = function () {
          const cur = req.result;
          if (cur) {
            hasil[cur.key] = cur.value;
            cur.continue();
          } else {
            resolve(hasil);
          }
        };
        req.onerror = function () { reject(req.error || new Error("Gagal membaca storan.")); };
      });
    });
  }

  function dbKosongkan(stor) {
    return bukaDB().then(function (db) {
      const tx = db.transaction(stor, "readwrite");
      tx.objectStore(stor).clear();
      return txSelesai(tx);
    });
  }

  /* ---------- Keadaan ---------- */
  function medanAtletKosong() {
    return {
      nama: "", bib: "", jantina: "", tarikhLahir: "", acara: "",
      pb: "", bio: "", institusi: "", emel: "", noTelefon: ""
    };
  }

  function ciptaAtletUI() {
    return {
      id: null,
      baru: false,
      medan: medanAtletKosong(),
      antro: {},
      pdpa: false,
      tarikhPersetujuan: null,
      fotoBlob: null,
      fotoPratontonUrl: null,
      buangFoto: false,
      ralat: [],
      ralatKunci: {},
      ralatFoto: ""
    };
  }

  function ciptaPelanForm() {
    return {
      goalRace: "10K",
      raceDate: tarikhTambahHari(hariIniISO(), 84),
      currentWeeklyKm: "20",
      daysPerWeek: "4",
      mod: "lumba",
      jarakLumba: "10",
      masaLumba: "",
      paceMudah: ""
    };
  }

  function ciptaMusimForm() {
    return {
      sport: "triathlon",
      event: "sprint",
      level: "intermediate",
      hoursPerWeek: "6",
      daysPerWeek: "5",
      eventDate: ""
    };
  }

  function ciptaAcaraForm() {
    return {
      athleteId: "",
      event: "",
      eventDate: "",
      daysPerWeek: "4",
      level: "intermediate",
      semua: false
    };
  }

  function ciptaBebanForm() {
    return {
      athleteId: "",
      date: hariIniISO(),
      jenis: "Pecut",
      durationMin: "60",
      rpe: "5",
      catatan: ""
    };
  }

  const state = {
    memulakan: false,
    sedia: false,
    sibuk: false,
    tab: "atlet",
    tema: "",
    atlet: [],
    pelan: [],
    pelanAcara: [],
    beban: [],
    meta: {},
    foto: {},
    fotoUrl: {},
    dbOk: true,
    dbRalat: "",
    carian: "",
    atletUI: ciptaAtletUI(),
    pelanForm: ciptaPelanForm(),
    ralatPelan: "",
    pelanSemasa: null,
    laras: {
      pelanId: null,
      hariIni: hariIniISO(),
      tertinggal: {},
      hasil: null
    },
    ralatLaras: "",
    musimForm: ciptaMusimForm(),
    ralatMusim: "",
    musimSemasa: null,
    acaraForm: ciptaAcaraForm(),
    ralatAcara: "",
    acaraSemasa: null,
    bebanForm: ciptaBebanForm(),
    ralatBeban: "",
    sync: {
      apiUrl: API_LALAI,
      kod: "",
      tersimpan: { apiUrl: API_LALAI, kod: "" },
      atlet: [],
      status: "",
      ralat: "",
      ralatHantar: "",
      sibuk: false,
      sibukHantar: false,
      hantar: null,
      tugasan: null,
      tugasanStatus: "",
      tugasanRalat: "",
      tugasanSibuk: false,
      tugasanTapisan: "semua"
    },
    analisis: {
      atletId: "",
      sumber: "tempatan",
      logSheet: null,
      atletSheet: [],
      status: "",
      ralat: "",
      sibuk: false,
      ai: { kunci: "", url: "https://api.tokenrouter.com/v1", model: "deepseek/deepseek-v4.1-flash-1214-free", sibuk: false, ralat: "", status: "", jawapan: "" }
    },
    ujian: [],
    ujianForm: { tarikh: hariIniISO(), acara: "", jarakKm: "", masa: "" },
    buka: {},
    dialog: null,
    fokusSebelumDialog: null,
    toastTimer: null
  };

  /* ---------- Tetapan kecil (localStorage: 'settings' sahaja) ---------- */
  function bacaSettings() {
    try {
      const mentah = localStorage.getItem(KUNCI_SETTINGS);
      if (!mentah) return {};
      const obj = JSON.parse(mentah);
      return obj && typeof obj === "object" ? obj : {};
    } catch (e) {
      return {};
    }
  }

  function simpanSettings() {
    try {
      localStorage.setItem(KUNCI_SETTINGS, JSON.stringify({
        tab: state.tab,
        versi: 1,
        dikemasKini: new Date().toISOString(),
        sync: {
          apiUrl: state.sync.tersimpan.apiUrl,
          kod: state.sync.tersimpan.kod
        }
      }));
    } catch (e) {
      /* localStorage tidak tersedia — abaikan */
    }
  }

  /* ---------- Tema terang/gelap (localStorage: 'tema') ---------- */
  const KUNCI_TEMA = "tema";

  function bacaTema() {
    try {
      const t = localStorage.getItem(KUNCI_TEMA);
      return (t === "gelap" || t === "terang") ? t : "";
    } catch (e) { return ""; }
  }

  function simpanTema() {
    try {
      if (state.tema === "gelap" || state.tema === "terang") localStorage.setItem(KUNCI_TEMA, state.tema);
      else localStorage.removeItem(KUNCI_TEMA);
    } catch (e) { /* abaikan */ }
  }

  function temaEfektif() {
    if (state.tema === "gelap" || state.tema === "terang") return state.tema;
    try {
      return (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "gelap" : "terang";
    } catch (e) { return "terang"; }
  }

  function gunaTema() {
    const akar = document.documentElement;
    if (!akar) return;
    if (state.tema === "gelap" || state.tema === "terang") akar.setAttribute("data-tema", state.tema);
    else akar.removeAttribute("data-tema");
  }

  function ikonTema() {
    if (temaEfektif() === "gelap") {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>';
  }

  function tukarTema() {
    state.tema = temaEfektif() === "gelap" ? "terang" : "gelap";
    gunaTema();
    simpanTema();
    const b = document.querySelector('[data-action="tukar-tema"]');
    if (b) {
      b.innerHTML = ikonTema();
      b.setAttribute("aria-label", temaEfektif() === "gelap" ? "Tukar ke tema terang" : "Tukar ke tema gelap");
    }
  }

  /* ---------- Aksen fasa latihan ---------- */
  function kelasFasa(nama) {
    const t = String(nama || "").toLowerCase();
    if (t.indexOf("asas") >= 0) return "fasa-asas";
    if (t.indexOf("khusus") >= 0 || t.indexOf("bina") >= 0) return "fasa-khusus";
    if (t.indexOf("puncak") >= 0) return "fasa-puncak";
    if (t.indexOf("taper") >= 0) return "fasa-taper";
    return "";
  }

  /* ---------- Sambungan Google Sheet (API) ---------- */
  function apiUrlSemasa() {
    const u = String(state.sync.apiUrl || "").trim();
    return u || API_LALAI;
  }

  function panggilAPI(muatan) {
    if (typeof fetch !== "function") {
      return Promise.reject(new Error("Pelayar ini tidak menyokong sambungan rangkaian."));
    }
    const kawalan = typeof AbortController === "function" ? new AbortController() : null;
    let timer = null;
    if (kawalan) {
      timer = setTimeout(function () {
        try { kawalan.abort(); } catch (e) { /* abaikan */ }
      }, API_TAMAT_MASA);
    }
    const pilihan = {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(muatan),
      redirect: "follow"
    };
    if (kawalan) pilihan.signal = kawalan.signal;
    function hentikanTimer() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    }
    return fetch(apiUrlSemasa(), pilihan).then(function (res) {
      hentikanTimer();
      if (!res.ok) throw new Error("Pelayan membalas dengan kod " + res.status + ".");
      return res.text();
    }, function (e) {
      hentikanTimer();
      throw e;
    }).then(function (teks) {
      let data = null;
      try { data = JSON.parse(teks); } catch (e) { data = null; }
      if (!data || typeof data !== "object") throw new Error("Balasan pelayan tidak sah (bukan JSON).");
      if (data.ok !== true) throw new Error(String(data.error || "Permintaan tidak berjaya."));
      return data;
    }).catch(function (e) {
      if (e && e.name === "AbortError") {
        throw new Error("Sambungan tamat masa (" + (API_TAMAT_MASA / 1000) + " saat). Semak Internet dan URL API.");
      }
      const m = mesejRalat(e);
      if (/failed to fetch|networkerror|load failed|network request failed/i.test(m)) {
        throw new Error("Tidak dapat menghubungi pelayan. Semak Internet/URL API.");
      }
      throw e;
    });
  }

  function setSyncStatus(status, ralat) {
    state.sync.status = status || "";
    state.sync.ralat = ralat || "";
  }

  function ujiSambunganSheet() {
    if (state.sync.sibuk) return;
    const kod = String(state.sync.kod || "").trim();
    if (!kod) {
      setSyncStatus("", "Masukkan kod jemputan sebelum uji sambungan.");
      renderTab();
      return;
    }
    state.sync.sibuk = true;
    setSyncStatus("Menguji sambungan…", "");
    renderTab();
    panggilAPI({ action: "bootstrap", kod: kod }).then(function (data) {
      const n = Array.isArray(data.atlet) ? data.atlet.length : 0;
      setSyncStatus("Bersambung · " + n + " atlet", "");
    }).catch(function (e) {
      setSyncStatus("", mesejRalat(e));
    }).then(function () {
      state.sync.sibuk = false;
      renderTab();
    });
  }

  function muatSenaraiAtletSheet() {
    if (state.sync.sibuk) return;
    const kod = String(state.sync.kod || "").trim();
    if (!kod) {
      setSyncStatus("", "Masukkan kod jemputan sebelum memuat senarai atlet.");
      renderTab();
      return;
    }
    state.sync.sibuk = true;
    setSyncStatus("Memuatkan senarai atlet…", "");
    renderTab();
    panggilAPI({ action: "bootstrap", kod: kod }).then(function (data) {
      state.sync.atlet = Array.isArray(data.atlet) ? data.atlet : [];
      if (state.sync.hantar && !state.sync.hantar.idAtlet && state.sync.atlet.length) {
        state.sync.hantar.idAtlet = String(state.sync.atlet[0].idAtlet || "");
      }
      setSyncStatus("Senarai atlet dimuatkan · " + state.sync.atlet.length + " atlet", "");
    }).catch(function (e) {
      setSyncStatus("", mesejRalat(e));
    }).then(function () {
      state.sync.sibuk = false;
      renderTab();
    });
  }

  function simpanTetapanSheet() {
    const apiUrl = String(state.sync.apiUrl || "").trim() || API_LALAI;
    const kod = String(state.sync.kod || "").trim();
    if (!/^https?:\/\/\S+$/i.test(apiUrl)) {
      setSyncStatus("", "URL API tidak sah. Gunakan URL penuh bermula dengan https://");
      renderTab();
      return;
    }
    state.sync.apiUrl = apiUrl;
    state.sync.kod = kod;
    state.sync.tersimpan = { apiUrl: apiUrl, kod: kod };
    simpanSettings();
    setSyncStatus("Tetapan sambungan disimpan.", "");
    tunjukToast("Tetapan sambungan Google Sheet disimpan.", "berjaya");
    renderTab();
  }

  function htmlBahagianSheet() {
    const s = state.sync;
    const bilangan = Array.isArray(s.atlet) ? s.atlet.length : 0;
    return '<section class="panel" aria-labelledby="tajuk-sambungan-sheet">' +
      '<h2 id="tajuk-sambungan-sheet">Sambungan Google Sheet</h2>' +
      '<p class="nota-kecil">Hantar pelan latihan ke Google Sheet jurulatih. URL API dan kod jemputan disimpan dalam tetapan pelayar ini sahaja (localStorage <code>settings</code>).</p>' +
      '<div class="borang">' +
      '<div class="medan"><label for="sync-url">URL API</label>' +
      '<input id="sync-url" type="url" inputmode="url" autocomplete="off" spellcheck="false" value="' + esc(s.apiUrl) + '" data-borang="sync" data-medan="apiUrl" placeholder="' + esc(API_LALAI) + '"></div>' +
      '<div class="medan"><label for="sync-kod">Kod jemputan</label>' +
      '<input id="sync-kod" type="text" autocomplete="off" spellcheck="false" value="' + esc(s.kod) + '" data-borang="sync" data-medan="kod" placeholder="Kod jemputan daripada jurulatih"></div>' +
      '<div class="tindakan">' +
      '<button type="button" class="btn" data-action="uji-sambungan"' + (s.sibuk ? " disabled" : "") + '>Uji sambungan</button>' +
      '<button type="button" class="btn" data-action="muat-atlet-sheet"' + (s.sibuk ? " disabled" : "") + '>Muat senarai atlet</button>' +
      '<button type="button" class="btn btn-primary" data-action="simpan-sync">Simpan</button>' +
      "</div>" +
      (s.status ? '<p class="mesej-berjaya" role="status">' + esc(s.status) + "</p>" : "") +
      (s.ralat ? '<p class="mesej-ralat" role="alert">' + esc(s.ralat) + "</p>" : "") +
      '<p class="nota-kecil">Senarai atlet: ' + esc(bilangan ? bilangan + " atlet dimuatkan" : "belum dimuatkan") + "</p>" +
      "</div></section>";
  }

  function pelanHantarSemasa() {
    const h = state.sync.hantar;
    if (!h) return null;
    const plan = h.jenis === "Acara" ? state.acaraSemasa : state.pelanSemasa;
    if (!plan || String(plan.id) !== String(h.idPelan)) return null;
    return plan;
  }

  function bukaHantarSheet(jenis) {
    const plan = jenis === "Acara" ? state.acaraSemasa : state.pelanSemasa;
    if (!plan) return;
    const senarai = Array.isArray(state.sync.atlet) ? state.sync.atlet : [];
    state.sync.hantar = {
      jenis: jenis,
      idPelan: plan.id,
      idAtlet: senarai.length ? String(senarai[0].idAtlet || "") : ""
    };
    state.sync.ralatHantar = "";
    renderTab();
    if (!senarai.length && String(state.sync.kod || "").trim() && !state.sync.sibuk) {
      muatSenaraiAtletSheet();
    }
    const el = $id("hantar-sheet-panel");
    if (el && typeof el.scrollIntoView === "function") {
      try { el.scrollIntoView({ block: "nearest" }); } catch (e) { /* abaikan */ }
    }
  }

  function htmlPanelHantarSheet(jenis) {
    const h = state.sync.hantar;
    const plan = pelanHantarSemasa();
    if (!h || h.jenis !== jenis || !plan) return "";
    const senarai = Array.isArray(state.sync.atlet) ? state.sync.atlet : [];
    const acara = jenis === "Acara"
      ? (plan.eventLabel || labelAcaraKod(plan.eventCode))
      : labelAcaraLarian(plan.goalRace);
    const adaKod = !!String(state.sync.kod || "").trim();
    const bolehHantar = senarai.length > 0 && adaKod && !state.sync.sibukHantar;
    return '<section class="panel panel-hantar" id="hantar-sheet-panel" aria-labelledby="tajuk-hantar-sheet">' +
      '<h3 id="tajuk-hantar-sheet">Hantar ke Sheet</h3>' +
      '<p class="nota-kecil">Pelan ' + esc(acara) + " · " + esc(plan.weeksTotal) + " minggu · " + esc(jumlahSesiPelan(plan)) + " sesi</p>" +
      (senarai.length
        ? '<div class="medan"><label for="hantar-atlet">Atlet</label>' +
          '<select id="hantar-atlet" data-borang="hantar" data-medan="idAtlet">' +
          senarai.map(function (a) {
            const id = String(a.idAtlet || "");
            const label = String(a.nama || "(tanpa nama)") + (a.bib ? " · " + a.bib : "");
            return '<option value="' + esc(id) + '"' + (id === String(h.idAtlet) ? " selected" : "") + ">" + esc(label) + "</option>";
          }).join("") + "</select></div>"
        : '<p class="kotak-amaran">Tiada senarai atlet. Uji sambungan dahulu di tab Data, kemudian tekan "Muat senarai atlet".</p>') +
      (adaKod ? "" : '<p class="mesej-ralat" role="alert">Kod jemputan belum diisi. <button type="button" class="btn btn-kecil" data-action="tab" data-tab="data">Buka tab Data &amp; isi kod</button></p>') +
      (state.sync.ralatHantar ? '<p class="mesej-ralat" role="alert">' + esc(state.sync.ralatHantar) + "</p>" : "") +
      '<div class="tindakan">' +
      '<button type="button" class="btn btn-primary" data-action="hantar-pelan-sheet"' + (bolehHantar ? "" : " disabled") + ">" + (state.sync.sibukHantar ? "Menghantar…" : "Hantar") + "</button>" +
      '<button type="button" class="btn" data-action="batal-hantar">Batal</button>' +
      "</div></section>";
  }

  function sesiPelanLarian(plan) {
    const sesi = [];
    (Array.isArray(plan.weeks) ? plan.weeks : []).forEach(function (w) {
      (Array.isArray(w.sessions) ? w.sessions : []).forEach(function (s, i) {
        if (!s || typeof s !== "object") return;
        sesi.push({
          idSesi: s.id || ("w" + w.weekNo + "s" + (i + 1)),
          minggu: w.weekNo,
          fasa: w.phase,
          tarikh: s.date,
          komponen: s.type,
          tajuk: s.title,
          tempohMinit: "",
          jarakKm: s.distanceKm,
          keterangan: s.description
        });
      });
    });
    return sesi;
  }

  function muatanHantarLarian(plan, idAtlet) {
    return {
      action: "hantarPelan",
      kod: String(state.sync.kod || "").trim(),
      idAtlet: idAtlet,
      pelan: {
        idPelan: plan.id,
        jenisPelan: "Larian",
        acara: plan.goalRace,
        kumpulan: "Larian",
        tahap: "VDOT " + plan.vdot,
        minggu: plan.weeksTotal,
        tarikhMula: plan.startDate,
        tarikhKejohanan: plan.raceDate,
        sesi: sesiPelanLarian(plan)
      }
    };
  }

  function muatanHantarAcara(plan, idAtlet) {
    const sesi = [];
    (Array.isArray(plan.weeks) ? plan.weeks : []).forEach(function (w) {
      (Array.isArray(w.sessions) ? w.sessions : []).forEach(function (s, i) {
        if (!s || typeof s !== "object") return;
        sesi.push({
          idSesi: s.id || ("w" + w.weekNo + "s" + (i + 1)),
          minggu: w.weekNo,
          fasa: w.phase,
          tarikh: s.date,
          komponen: s.component,
          tajuk: s.title,
          tempohMinit: s.durationMin,
          jarakKm: "",
          keterangan: s.detail
        });
      });
    });
    return {
      action: "hantarPelan",
      kod: String(state.sync.kod || "").trim(),
      idAtlet: idAtlet,
      pelan: {
        idPelan: plan.id,
        jenisPelan: "Acara",
        acara: plan.eventLabel || labelAcaraKod(plan.eventCode),
        kumpulan: plan.groupLabel || labelKumpulanAcara(plan.group),
        tahap: plan.level,
        minggu: plan.weeksTotal,
        tarikhMula: plan.startDate,
        tarikhKejohanan: plan.eventDate || "",
        sesi: sesi
      }
    };
  }

  function hantarPelanKeSheet() {
    const h = state.sync.hantar;
    const plan = pelanHantarSemasa();
    if (!h || !plan || state.sync.sibukHantar) return;
    const kod = String(state.sync.kod || "").trim();
    const idAtlet = String(h.idAtlet || "").trim();
    if (!kod) {
      state.sync.ralatHantar = "Kod jemputan belum diisi (tab Data).";
      renderTab();
      return;
    }
    if (!idAtlet) {
      state.sync.ralatHantar = "Pilih atlet sebelum menghantar.";
      renderTab();
      return;
    }
    const muatan = h.jenis === "Acara" ? muatanHantarAcara(plan, idAtlet) : muatanHantarLarian(plan, idAtlet);
    const bilangan = muatan.pelan.sesi.length;
    if (!bilangan) {
      state.sync.ralatHantar = "Pelan ini tiada sesi untuk dihantar.";
      renderTab();
      return;
    }
    state.sync.sibukHantar = true;
    state.sync.ralatHantar = "";
    renderTab();
    panggilAPI(muatan).then(function (data) {
      state.sync.hantar = null;
      state.sync.tugasan = null;
      setSyncStatus("Pelan dihantar · " + (data.jumlahSesi || bilangan) + " sesi", "");
      tunjukToast("Pelan dihantar ke Sheet (" + (data.jumlahSesi || bilangan) + " sesi).", "berjaya");
    }).catch(function (e) {
      state.sync.ralatHantar = mesejRalat(e);
    }).then(function () {
      state.sync.sibukHantar = false;
      renderTab();
    });
  }

  /* =====================================================================
     TAB ANALISIS (v1.5.0) — graf interaktif, indikator prestasi & AI
     ===================================================================== */
  const AI_URL_LALAI = "https://api.tokenrouter.com/v1";
  const AI_URL_LAMA = "https://openrouter.ai/api/v1";
  const AI_MODEL_LALAI = "deepseek/deepseek-v4.1-flash-1214-free";
  const KUNCI_AI_SETTINGS = "ai_settings";

  function bacaAiSettings() {
    try {
      let o = JSON.parse(localStorage.getItem(KUNCI_AI_SETTINGS) || "{}");
      if (!o || typeof o !== "object") return {};
      // migrasi lalai lama OpenRouter ke TokenRouter (hanya jika masih lalai lama)
      let ubah = false;
      if (typeof o.url === "string" && o.url.replace(/\/+$/, "") === AI_URL_LAMA) {
        o = Object.assign({}, o, { url: AI_URL_LALAI });
        ubah = true;
      }
      if (String(o.model || "") === "deepseek/deepseek-v4.1-flash-1214") {
        o = Object.assign({}, o, { model: AI_MODEL_LALAI });
        ubah = true;
      }
      if (ubah) { try { localStorage.setItem(KUNCI_AI_SETTINGS, JSON.stringify(o)); } catch (e2) { /* abaikan */ } }
      return o;
    } catch (e) { return {}; }
  }

  function simpanAiSettings() {
    try {
      localStorage.setItem(KUNCI_AI_SETTINGS, JSON.stringify({
        url: state.analisis.ai.url, model: state.analisis.ai.model, kunci: state.analisis.ai.kunci
      }));
    } catch (e) { /* localStorage tidak tersedia */ }
  }

  function enjinAnalitikSedia() {
    const E = enjin();
    return !!(E &&
      typeof E.computeWeeklyLoads === "function" &&
      typeof E.computeAcwrSeries === "function" &&
      typeof E.computeMonotonyStrain === "function" &&
      typeof E.computeCompliance === "function" &&
      typeof E.computeConsistency === "function" &&
      typeof E.computePerformanceTrend === "function" &&
      typeof E.buildAnalisisPrompt === "function");
  }

  function tambahHari(iso, n) {
    const d = tarikhISOkeObj(iso);
    if (!d) return iso;
    d.setDate(d.getDate() + n);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function isninTarikh(iso) {
    const d = tarikhISOkeObj(iso);
    if (!d) return iso;
    const dow = d.getDay();
    return tambahHari(iso, -(dow === 0 ? 6 : dow - 1));
  }

  function logAnalitik() {
    if (state.analisis.sumber === "sheet" && Array.isArray(state.analisis.logSheet)) return state.analisis.logSheet;
    return state.beban;
  }

  function senaraiAtletAnalisis() {
    const asas = state.atlet.slice();
    const ada = {};
    asas.forEach(function (a) { ada[String(a.id)] = true; });
    const tambahan = Array.isArray(state.analisis.atletSheet) ? state.analisis.atletSheet : [];
    tambahan.forEach(function (a) {
      if (a && a.idAtlet && !ada[String(a.idAtlet)]) {
        ada[String(a.idAtlet)] = true;
        asas.push({ id: String(a.idAtlet), nama: a.nama || String(a.idAtlet), bib: a.bib || "", acara: "", jantina: "", dariSheet: true });
      }
    });
    return asas;
  }

  function atletAnalitik() {
    return senaraiAtletAnalisis().find(function (a) { return String(a.id) === String(state.analisis.atletId); }) || null;
  }

  function idAtletNormal(idAtlet, bib, nama) {
    const a = state.atlet.find(function (x) {
      return String(x.id) === String(idAtlet) || (bib && String(x.bib) === String(bib)) || (nama && String(x.nama) === String(nama));
    });
    return a ? String(a.id) : String(idAtlet || "");
  }

  function pelanTempatanAtlet(idAtlet) {
    const semua = (state.pelanAcara || []).concat(state.pelan || [])
      .filter(function (p) { return p && String(p.athleteId || "") === String(idAtlet); });
    return semua.length ? semua[semua.length - 1] : null;
  }

  function sesiPelanAtlet(idAtlet) {
    const p = pelanTempatanAtlet(idAtlet);
    if (!p) return [];
    const keluar = [];
    (Array.isArray(p.weeks) ? p.weeks : []).forEach(function (w) {
      (Array.isArray(w.sessions) ? w.sessions : []).forEach(function (s) {
        if (s && s.date) keluar.push({ tarikh: String(s.date).slice(0, 10), tajuk: s.title || "" });
      });
    });
    return keluar;
  }

  function dataUjianAtlet(idAtlet) {
    const a = state.atlet.find(function (x) { return String(x.id) === String(idAtlet); });
    const senarai = (state.ujian || []).filter(function (u) { return u && String(u.athleteId || "") === String(idAtlet); });
    (a && Array.isArray(a.ujian) ? a.ujian : []).forEach(function (u) { senarai.push(u); });
    return senarai;
  }

  function angkaBulat(x, d) {
    const p = Math.pow(10, d === undefined ? 1 : d);
    return Math.round(Number(x) * p) / p;
  }

  function kumpulDataAnalisis(idAtlet) {
    const E = enjin();
    const today = hariIniISO();
    const log = logAnalitik();
    const a = atletAnalitik();
    const acwr = E.computeACWR(log, idAtlet, today);
    return {
      tarikh: today,
      atlet: a ? {
        nama: a.nama || "", bib: a.bib || "", jantina: a.jantina || "",
        umur: a.umur || "", acara: a.acara || "", antropometri: a.antropometri || {}
      } : { nama: "(tiada)" },
      acwr: acwr,
      mingguan: E.computeWeeklyLoads(log, idAtlet, today, 8).weeks,
      monotoni: E.computeMonotonyStrain(log, idAtlet, today, 8).weeks,
      pematuhan: E.computeCompliance(sesiPelanAtlet(idAtlet), log, idAtlet, today),
      konsistensi: E.computeConsistency(log, idAtlet, today, 8),
      prestasi: E.computePerformanceTrend(dataUjianAtlet(idAtlet)).senarai
    };
  }

  /* ---------- Elemen SVG kecil ---------- */
  function nilaiMaksCantik(v) {
    if (!(v > 0)) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / p;
    const m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
    return m * p;
  }

  function labelPendek(n) {
    const x = Number(n) || 0;
    if (Math.abs(x) >= 1000) return angkaBulat(x / 1000, 1) + "k";
    return String(angkaBulat(x, 0));
  }

  function svgKombo(data, pilihan) {
    const o = pilihan || {};
    const senarai = Array.isArray(data) ? data : [];
    if (!senarai.length) return '<p class="kosong">Tiada data untuk graf ini.</p>';
    const w = 720, h = o.tinggi || 240, padL = 52, padR = o.adaGaris ? 52 : 18, padT = 16, padB = 42;
    const iw = w - padL - padR, ih = h - padT - padB;
    let maksBar = 0, maksGaris = 0;
    senarai.forEach(function (d) {
      if (d.bar !== null && d.bar !== undefined) maksBar = Math.max(maksBar, d.bar);
      if (d.garis !== null && d.garis !== undefined) maksGaris = Math.max(maksGaris, d.garis);
    });
    const mb = nilaiMaksCantik(maksBar * 1.05);
    const mg = nilaiMaksCantik(maksGaris * 1.05);
    const slot = iw / senarai.length;
    const lebarBar = Math.min(38, slot * 0.56);
    let grid = "";
    for (let i = 0; i <= 4; i++) {
      const y = padT + ih - (i / 4) * ih;
      grid += '<line x1="' + padL + '" y1="' + y + '" x2="' + (w - padR) + '" y2="' + y + '" stroke="var(--border)" stroke-dasharray="3 3"/>' +
        '<text x="' + (padL - 8) + '" y="' + (y + 4) + '" text-anchor="end" fill="var(--muted)" font-size="11">' + labelPendek((mb / 4) * i) + "</text>";
      if (o.adaGaris) {
        grid += '<text x="' + (w - padR + 8) + '" y="' + (y + 4) + '" fill="var(--muted)" font-size="11">' + angkaBulat((mg / 4) * i, 1) + "</text>";
      }
    }
    const bar = senarai.map(function (d, i) {
      const x = padL + i * slot + (slot - lebarBar) / 2;
      if (d.bar === null || d.bar === undefined) return "";
      const bh = Math.max(1, (d.bar / mb) * ih);
      return '<rect data-tip="' + esc(d.tip || d.label || "") + '"' + (d.idAtlet ? ' data-action="pilih-atlet-analisis"' : "") + ' data-pilih-atlet="' + esc(d.idAtlet || "") + '" class="bar-analisis" x="' + angkaBulat(x, 1) + '" y="' + angkaBulat(padT + ih - bh, 1) +
        '" width="' + angkaBulat(lebarBar, 1) + '" height="' + angkaBulat(bh, 1) + '" rx="4" fill="' + (d.warna || "var(--primary)") + '"/>';
    }).join("");
    const titik = [];
    senarai.forEach(function (d, i) {
      if (d.garis === null || d.garis === undefined) return;
      const x = padL + i * slot + slot / 2, y = padT + ih - (d.garis / mg) * ih;
      titik.push({ x: x, y: y, i: i, d: d });
    });
    const garis = titik.length > 1
      ? '<polyline fill="none" stroke="var(--warning)" stroke-width="2" points="' + titik.map(function (t) { return angkaBulat(t.x, 1) + "," + angkaBulat(t.y, 1); }).join(" ") + '"/>'
      : "";
    const bulatan = titik.map(function (t) {
      return '<circle data-tip="' + esc(t.d.tipGaris || t.d.tip || "") + '" cx="' + angkaBulat(t.x, 1) + '" cy="' + angkaBulat(t.y, 1) + '" r="3.5" fill="var(--warning)"/>';
    }).join("");
    const langkau = senarai.length > 10 ? Math.ceil(senarai.length / 7) : 1;
    const label = senarai.map(function (d, i) {
      if (i % langkau !== 0 && i !== senarai.length - 1) return "";
      return '<text x="' + angkaBulat(padL + i * slot + slot / 2, 1) + '" y="' + (h - 22) + '" text-anchor="middle" fill="var(--muted)" font-size="11">' + esc(d.label || "") + "</text>";
    }).join("");
    const legenda = (o.labelBar || o.labelGaris)
      ? '<div class="legenda-graf">' +
        (o.labelBar ? '<span><i style="background:var(--primary)"></i>' + esc(o.labelBar) + "</span>" : "") +
        (o.labelGaris ? '<span><i style="background:var(--warning)"></i>' + esc(o.labelGaris) + "</span>" : "") + "</div>"
      : "";
    return '<svg viewBox="0 0 ' + w + " " + h + '" class="svg-graf" role="img" aria-label="' + esc(o.label || "graf") + '">' + grid + bar + garis + bulatan + label + "</svg>" + legenda;
  }

  function svgKalendar(harian, minggu, today) {
    const sel = 16, jurang = 3, kiri = 46, atas = 18;
    const w = kiri + minggu * (sel + jurang) + 8, h = atas + 7 * (sel + jurang) + 8;
    const mula = tambahHari(isninTarikh(today), -(minggu - 1) * 7);
    const namaHari = ["Is", "Se", "Ra", "Kh", "Ju", "Sa", "Ah"];
    let isi = "";
    for (let r = 0; r < 7; r++) {
      isi += '<text x="' + (kiri - 8) + '" y="' + (atas + r * (sel + jurang) + 12) + '" text-anchor="end" fill="var(--muted)" font-size="10">' + namaHari[r] + "</text>";
    }
    let maks = 0;
    Object.keys(harian).forEach(function (k) { maks = Math.max(maks, harian[k]); });
    for (let c = 0; c < minggu; c++) {
      for (let r = 0; r < 7; r++) {
        const tarikh = tambahHari(mula, c * 7 + r);
        if (tarikh > today) continue;
        const v = harian[tarikh] || 0;
        const nisbah = maks > 0 ? v / maks : 0;
        const isiWarna = v > 0 ? "color-mix(in srgb, var(--primary) " + Math.round(35 + nisbah * 65) + "%, var(--surface))" : "var(--surface-2)";
        isi += '<rect data-tip="' + esc(formatTarikh(tarikh, true) + " · " + angkaBulat(v, 0) + " AU") + '" x="' + (kiri + c * (sel + jurang)) +
          '" y="' + (atas + r * (sel + jurang)) + '" width="' + sel + '" height="' + sel + '" rx="3" fill="' + isiWarna + '" stroke="var(--border)"/>';
      }
    }
    return '<svg viewBox="0 0 ' + w + " " + h + '" class="svg-graf svg-kalendar" role="img" aria-label="kalendar konsistensi">' + isi + "</svg>";
  }

  function harianDariLog(log, idAtlet) {
    const peta = {};
    (Array.isArray(log) ? log : []).forEach(function (e) {
      if (!e || !e.date) return;
      if (idAtlet && String(e.athleteId) !== String(idAtlet)) return;
      peta[e.date] = (peta[e.date] || 0) + (Number(e.durationMin) || 0) * (Number(e.rpe) || 0);
    });
    return peta;
  }

  function kadKpi(label, nilai, nota, kelas) {
    return '<div class="stat' + (kelas ? " " + kelas : "") + '"><span class="stat-label">' + esc(label) + '</span><span class="stat-nilai">' + esc(nilai) + "</span>" +
      (nota ? '<span class="stat-nota">' + esc(nota) + "</span>" : "") + "</div>";
  }

  function htmlGraf(tajuk, id, isi, nota) {
    return '<section class="panel panel-graf" data-graf="' + esc(id) + '"><h3>' + esc(tajuk) + "</h3>" +
      (nota ? '<p class="nota-kecil">' + esc(nota) + "</p>" : "") +
      '<div class="bingkai-graf">' + isi + "</div></section>";
  }

  /* ---------- Bahagian: satu atlet ---------- */
  function htmlAnalisisAtlet(a) {
    const E = enjin();
    const today = hariIniISO();
    const log = logAnalitik();
    const id = a.id;
    const data = kumpulDataAnalisis(id);
    const acwr = data.acwr;
    const minggu = data.mingguan;
    const mono = data.monotoni;
    const c = data.pematuhan;
    const k = data.konsistensi;
    const pr = data.prestasi;
    const seri = E.computeAcwrSeries(log, id, today, 84).series.filter(function (x, i) { return i % 3 === 0 || i === 83; });
    const kpi = '<div class="grid-stat">' +
      kadKpi("ACWR", acwr.acwr === null ? "Tiada data" : String(acwr.acwr), acwr.status + " · akut " + acwr.acuteLoad + " AU") +
      kadKpi("Beban 7 hari", angkaBulat(acwr.acuteLoad, 0) + " AU", "Kronik mingguan " + acwr.chronicWeeklyLoad + " AU") +
      kadKpi("Pematuhan pelan", c.pct === null ? "Tiada pelan" : c.pct + "%", c.dilaksana + "/" + c.dirancang + " sesi") +
      kadKpi("Sesi 8 minggu", String(k.sesi), k.hariAktif + " hari aktif") +
      kadKpi("Monotoni (minggu ini)", mono.length && mono[mono.length - 1].monotony !== null ? String(mono[mono.length - 1].monotony) : "Tiada data", "Ideal 0.5-2.0") +
      kadKpi("Strain (minggu ini)", mono.length && mono[mono.length - 1].strain !== null ? String(mono[mono.length - 1].strain) : "Tiada data", "Beban × monotoni") +
      "</div>";

    const g1 = svgKombo(minggu.map(function (w) {
      return { label: formatTarikh(w.weekStart, true), bar: w.load, tip: "Minggu " + formatTarikh(w.weekStart, true) + " · " + w.load + " AU · " + w.sessions + " sesi" };
    }), { adaGaris: false, labelBar: "Beban mingguan (AU)", label: "beban mingguan" });

    const seriTitik = {};
    seri.forEach(function (x) { seriTitik[x.date] = x.acwr; });
    const g2 = svgKombo(seri.map(function (x) {
      return {
        label: formatTarikh(x.date, true),
        garis: x.acwr,
        tipGaris: formatTarikh(x.date, true) + " · ACWR " + (x.acwr === null ? "Tiada data" : x.acwr) + " (" + x.status + ")"
      };
    }), { adaGaris: true, tinggi: 220, labelGaris: "ACWR (7:28 hari)", label: "garis ACWR" });

    const perMinggu = {};
    (c.senarai || []).forEach(function (s) {
      const kunci = isninTarikh(s.tarikh);
      if (!perMinggu[kunci]) perMinggu[kunci] = { dirancang: 0, dilaksana: 0 };
      perMinggu[kunci].dirancang++;
      if (s.ada) perMinggu[kunci].dilaksana++;
    });
    const mingguPematuhan = Object.keys(perMinggu).sort().slice(-8);
    const g3 = mingguPematuhan.length
      ? svgKombo(mingguPematuhan.map(function (m) {
          const d = perMinggu[m];
          return { label: formatTarikh(m, true), bar: d.dilaksana, tip: "Minggu " + formatTarikh(m, true) + " · dilaksana " + d.dilaksana + " daripada " + d.dirancang + " sesi", tipGaris: "Dirancang " + d.dirancang };
        }), { labelBar: "Sesi dilaksana (bar)", label: "pematuhan" })
      : '<p class="kosong">Tiada sesi pelan setempat untuk atlet ini. Bina pelan di tab Pelan Acara / Larian.</p>';

    const g4 = svgKombo(mono.map(function (m) {
      return {
        label: formatTarikh(m.weekStart, true), bar: m.weeklyLoad,
        garis: m.monotony,
        tip: "Minggu " + formatTarikh(m.weekStart, true) + " · strain " + (m.strain === null ? "-" : m.strain) + " · beban " + m.weeklyLoad,
        tipGaris: "Monotoni " + (m.monotony === null ? "-" : m.monotony)
      };
    }), { adaGaris: true, tinggi: 220, labelBar: "Beban mingguan (AU)", labelGaris: "Monotoni", label: "monotoni & strain" });

    const g5 = pr.length
      ? svgKombo(pr.map(function (u) {
          const nilai = u.vdot !== null ? u.vdot : u.masaSaat;
          return {
            label: formatTarikh(u.tarikh, true),
            bar: nilai,
            tip: formatTarikh(u.tarikh, true) + " · " + (u.acara || "-") + " · " + (u.masaTeks || "-") + (u.vdot !== null ? " · VDOT " + u.vdot : "")
          };
        }), { labelBar: "VDOT / masa ujian", label: "trend prestasi" })
      : '<p class="kosong">Belum ada ujian prestasi. Tambah melalui borang di atas.</p>';

    const ant = a.antropometri || {};
    const bmi = angka(ant.bmi);
    const tinggiCm = angka(ant.tinggiBerdiriCm);
    const beratKg = angka(ant.beratKg);
    const phv = angka(ant.phvTahun);
    let gaugaAnt = '<p class="kosong">Antropometri belum diisi untuk atlet ini.</p>';
    if (bmi !== null || tinggiCm !== null || beratKg !== null) {
      const bmiN = bmi === null ? 0 : bmi;
      const kelasBmi = bmiN < 18.5 ? ["Kurang berat", "var(--warning)"] : bmiN < 25 ? ["Normal", "var(--success)"] : bmiN < 30 ? ["Berlebihan berat", "var(--warning)"] : ["Obes", "var(--danger)"];
      gaugaAnt = '<div class="antro-baris">' +
        kadKpi("Tinggi", tinggiCm === null ? "Belum direkod" : tinggiCm + " cm", "") +
        kadKpi("Berat", beratKg === null ? "Belum direkod" : beratKg + " kg", "") +
        kadKpi("BMI", bmi === null ? "Belum direkod" : String(bmi), kelasBmi[0]) +
        kadKpi("PHV", phv === null ? "Belum direkod" : phv + " tahun", "Umur pada puncak") +
        '</div><div class="bar-bmi"><div class="bar-bmi-isi" style="width:' + Math.min(100, Math.max(2, (bmiN / 35) * 100)) + '%;background:' + kelasBmi[1] + '"></div></div>' +
        '<p class="nota-kecil">BMI: < 18.5 Kurang berat · 18.5–24.9 Normal · 25–29.9 Berlebihan · ≥30 Obes</p>';
    }

    const kalendar = svgKalendar(harianDariLog(log, id), 8, today);

    return kpi +
      htmlGraf("Beban Latihan Mingguan", "beban", g1, "8 minggu terakhir (Isnin–Ahad), jumlah AU = tempoh × RPE.") +
      htmlGraf("Trend ACWR (7:28 hari)", "acwr", g2, "Zon selamat 0.8–1.3. >1.5 risiko kecederaan tinggi; <0.8 kurang beban.") +
      htmlGraf("Pematuhan Pelan", "pematuhan", g3, "Sesi pelan yang tarikhnya sudah berlalu vs log sebenar.") +
      htmlGraf("Monotoni & Strain", "monotoni", g4, "Monotoni tinggi (variasi harian rendah) + strain tinggi = risiko.") +
      htmlGraf("Trend Prestasi (Ujian)", "prestasi", g5, "Ujian masa disimpan dalam peranti ini (kv ujian).") +
      htmlGraf("Antropometri", "antro", gaugaAnt) +
      htmlGraf("Konsistensi Latihan (8 minggu)", "konsistensi", kalendar, "Warna gelap = beban AU tinggi pada hari itu.");
  }

  /* ---------- Bahagian: semua atlet ---------- */
  function htmlAnalisisPasukan() {
    const E = enjin();
    const today = hariIniISO();
    const log = logAnalitik();
    const senaraiAtlet = senaraiAtletAnalisis();
    const setiap = senaraiAtlet.map(function (a) {
      return { a: a, acwr: E.computeACWR(log, a.id, today) };
    });
    const ada = setiap.filter(function (x) { return x.acwr.acwr !== null; });
    const purata = ada.length ? angkaBulat(ada.reduce(function (s, x) { return s + x.acwr.acwr; }, 0) / ada.length, 2) : null;
    const zon = { "Optimum": 0, "Kurang beban": 0, "Waspada": 0, "Risiko tinggi": 0, "Tiada data": 0 };
    setiap.forEach(function (x) { zon[x.acwr.status] = (zon[x.acwr.status] || 0) + 1; });
    const log7 = log.filter(function (e) { return e && e.date >= tambahHari(today, -6) && e.date <= today; });
    const beban7 = log7.reduce(function (s, e) { return s + (Number(e.durationMin) || 0) * (Number(e.rpe) || 0); }, 0);
    const mingguan = E.computeWeeklyLoads(log, null, today, 8).weeks;
    const kpi = '<div class="grid-stat">' +
      kadKpi("Atlet", String(senaraiAtlet.length), (setiap.length - ada.length) + " tanpa data ACWR") +
      kadKpi("Purata ACWR", purata === null ? "Tiada data" : String(purata), "daripada " + ada.length + " atlet") +
      kadKpi("Zon Optimum", String(zon["Optimum"] || 0), "Waspada " + (zon["Waspada"] || 0) + " · Risiko " + (zon["Risiko tinggi"] || 0)) +
      kadKpi("Beban 7 hari", angkaBulat(beban7, 0) + " AU", log7.length + " sesi") +
      kadKpi("Log tersedia", String(log.length), state.analisis.sumber === "sheet" ? "dari Google Sheet" : "setempat") +
      "</div>";
    const warnaZon = { "Optimum": "var(--success)", "Kurang beban": "var(--warning)", "Waspada": "var(--warning)", "Risiko tinggi": "var(--danger)", "Tiada data": "var(--border)" };
    const senaraiAcwr = setiap.slice().sort(function (x, y) {
      const ax = x.acwr.acwr === null ? -1 : x.acwr.acwr, ay = y.acwr.acwr === null ? -1 : y.acwr.acwr;
      return ay - ax;
    }).map(function (x) {
      const v = x.acwr.acwr === null ? 0 : Math.min(2, x.acwr.acwr);
      return { idAtlet: x.a.id, label: (x.a.bib || "").slice(-4), bar: v, warna: warnaZon[x.acwr.status] || "var(--border)", tip: x.a.nama + " · ACWR " + (x.acwr.acwr === null ? "Tiada data" : x.acwr.acwr) + " (" + x.acwr.status + ")" };
    });
    const gAcwr = svgKombo(senaraiAcwr, { labelBar: "ACWR setiap atlet (klik bar untuk pilih)", tinggi: 220 });
    const gPasukan = svgKombo(mingguan.map(function (w) {
      return { label: formatTarikh(w.weekStart, true), bar: w.load, tip: "Minggu " + formatTarikh(w.weekStart, true) + " · " + w.load + " AU · " + w.sessions + " sesi" };
    }), { labelBar: "Beban pasukan (AU)", label: "beban pasukan" });
    const kalendar = svgKalendar(harianDariLog(log, null), 8, today);
    return kpi +
      htmlGraf("ACWR Semua Atlet", "acwr-atlet", gAcwr, "Klik bar untuk membuka analisis atlet itu. Merah = risiko tinggi, kuning = waspada/kurang beban.") +
      htmlGraf("Beban Pasukan Mingguan", "beban-pasukan", gPasukan, "8 minggu terakhir (Isnin–Ahad).") +
      htmlGraf("Konsistensi Pasukan (8 minggu)", "konsistensi-pasukan", kalendar, "Warna gelap = beban AU tinggi pada hari itu.");
  }

  /* ---------- Borang ujian prestasi ---------- */
  function htmlBorangUjian() {
    const f = state.ujianForm;
    const a = atletAnalitik();
    const senarai = (state.ujian || []).filter(function (u) { return !a || String(u.athleteId) === String(a.id); });
    return '<section class="panel" aria-labelledby="tajuk-ujian">' +
      '<h2 id="tajuk-ujian">Ujian Prestasi (PB / masa ujian)</h2>' +
      '<p class="nota-kecil">Rekod ujian masa untuk trend prestasi. Untuk acara larian, isi jarak (km) supaya VDOT dikira; acara padang boleh isi markah sahaja.</p>' +
      '<form id="borang-ujian" class="borang" novalidate>' +
      '<div class="grid-2">' +
      '<div class="medan"><label for="ujian-tarikh">Tarikh</label><input id="ujian-tarikh" type="date" value="' + esc(f.tarikh) + '" data-borang="ujian" data-medan="tarikh"></div>' +
      '<div class="medan"><label for="ujian-acara">Acara</label><input id="ujian-acara" type="text" maxlength="60" placeholder="cth. 100m / 5K / Lontar Peluru" value="' + esc(f.acara) + '" data-borang="ujian" data-medan="acara"></div>' +
      '<div class="medan"><label for="ujian-jarak">Jarak (km, pilihan)</label><input id="ujian-jarak" type="number" step="0.1" min="0" placeholder="cth. 5" value="' + esc(f.jarakKm) + '" data-borang="ujian" data-medan="jarakKm"></div>' +
      '<div class="medan"><label for="ujian-masa">Masa / markah</label><input id="ujian-masa" type="text" placeholder="cth. 12.4 atau 19:57" value="' + esc(f.masa) + '" data-borang="ujian" data-medan="masa"></div>' +
      '</div>' +
      '<div class="tindakan"><button type="submit" class="btn btn-primary"' + (a ? "" : " disabled title=\"Pilih atlet di atas dahulu\"") + '>Simpan ujian</button></div>' +
      '</form>' +
      (senarai.length
        ? '<ul class="senarai-ujian">' + senarai.slice().reverse().map(function (u) {
            return '<li><span><strong>' + esc(formatTarikh(u.tarikh, true)) + "</strong> · " + esc(u.acara || "-") + " · " + esc(u.masa || "-") +
              (u.jarakKm ? " · " + esc(u.jarakKm) + " km" : "") + "</span>" +
              '<button type="button" class="btn btn-kecil btn-bahaya" data-action="padam-ujian" data-id="' + esc(u.id) + '">Padam</button></li>';
          }).join("") + "</ul>"
        : '<p class="kosong">Belum ada ujian direkod.</p>') +
      "</section>";
  }

  /* ---------- Panel AI ---------- */
  function htmlPanelAi() {
    const ai = state.analisis.ai;
    const a = atletAnalitik();
    const adaKunci = !!String(ai.kunci || "").trim();
    return '<section class="panel" aria-labelledby="tajuk-ai">' +
      '<h2 id="tajuk-ai">Analisis AI (DeepSeek melalui TokenRouter)</h2>' +
      '<p class="nota-kecil">Kunci API disimpan dalam pelayar ini sahaja (localStorage <code>ai_settings</code>) dan hanya dihantar ke endpoint AI di bawah. Apabila "Jana analisis AI" ditekan, data atlet (termasuk nama penuh dan antropometri) dihantar ke AI. Pastikan atlet sudah bersetuju di bawah PDPA 2010.</p>' +
      '<div class="borang">' +
      '<div class="medan"><label for="ai-url">Base URL AI</label><input id="ai-url" type="url" spellcheck="false" value="' + esc(ai.url) + '" data-borang="ai" data-medan="url" placeholder="' + esc(AI_URL_LALAI) + '"></div>' +
      '<div class="medan"><label for="ai-model">Model</label><input id="ai-model" type="text" spellcheck="false" value="' + esc(ai.model) + '" data-borang="ai" data-medan="model" placeholder="' + esc(AI_MODEL_LALAI) + '"></div>' +
      '<div class="medan"><label for="ai-kunci">Kunci API</label><input id="ai-kunci" type="password" autocomplete="off" spellcheck="false" value="" placeholder="' + (adaKunci ? "Kunci tersimpan — taip untuk ganti" : "Sk-... masukkan kunci API") + '" data-borang="ai" data-medan="kunci"></div>' +
      '<div class="tindakan"><button type="button" class="btn" data-action="an-simpan-ai">Simpan tetapan AI</button>' +
      '<button type="button" class="btn btn-primary" data-action="an-jana-ai"' + (ai.sibuk || !a || !adaKunci ? " disabled" : "") + '>' + (ai.sibuk ? "Menunggu jawapan AI…" : "Jana analisis AI") + "</button></div>" +
      (a ? "" : '<p class="nota-kecil">Pilih atlet di atas untuk analisis AI (bukan mod semua atlet).</p>') +
      (adaKunci ? "" : '<p class="nota-kecil">Kunci API belum disimpan.</p>') +
      "</div>" +
      (ai.status ? '<p class="mesej-berjaya" role="status">' + esc(ai.status) + "</p>" : "") +
      (ai.ralat ? '<p class="mesej-ralat" role="alert">' + esc(ai.ralat) + "</p>" : "") +
      (ai.jawapan ? '<div class="ai-jawapan" aria-live="polite">' + esc(ai.jawapan).replace(/\n/g, "<br>") + "</div>" : "") +
      "</section>";
  }

  function htmlTabAnalisis() {
    if (!enjinAnalitikSedia()) {
      return kotakEnjinBelum("Fungsi analitik kemajuan (computeWeeklyLoads, computeAcwrSeries, computeMonotonyStrain, computeCompliance, computeConsistency, computePerformanceTrend, buildAnalisisPrompt) belum tersedia dalam enjin.");
    }
    const a = atletAnalitik();
    const s = state.analisis;
    return '<section class="panel" aria-labelledby="tajuk-analisis">' +
      '<div class="panel-kepala"><h2 id="tajuk-analisis">Analisis Prestasi &amp; Kemajuan Atlet</h2>' +
      '<div class="tindakan"><button type="button" class="btn" data-action="an-muat-sheet"' + (s.sibuk ? " disabled" : "") + ">" + (s.sibuk ? "Memuat…" : "Muat log dari Sheet") + "</button></div></div>" +
      '<div class="grid-2">' +
      '<div class="medan"><label for="an-atlet">Atlet</label><select id="an-atlet" data-borang="analisis" data-medan="atletId">' +
      '<option value="">Semua atlet (ringkasan pasukan)</option>' +
      senaraiAtletAnalisis().map(function (x) {
        return '<option value="' + esc(x.id) + '"' + (String(x.id) === String(s.atletId) ? " selected" : "") + ">" + esc(x.nama || x.id) + (x.bib ? " · " + esc(x.bib) : "") + (x.dariSheet ? " (Sheet)" : "") + "</option>";
      }).join("") + "</select></div>" +
      '<div class="medan"><label for="an-sumber">Sumber log</label><select id="an-sumber" data-borang="analisis" data-medan="sumber">' +
      '<option value="tempatan"' + (s.sumber === "tempatan" ? " selected" : "") + ">Log setempat (peranti ini)</option>" +
      '<option value="sheet"' + (s.sumber === "sheet" ? " selected" : "") + ">Log Google Sheet" + (s.logSheet ? " (" + s.logSheet.length + ")" : "") + "</option>" +
      "</select></div></div>" +
      (s.status ? '<p class="mesej-berjaya" role="status">' + esc(s.status) + "</p>" : "") +
      (s.ralat ? '<p class="mesej-ralat" role="alert">' + esc(s.ralat) + "</p>" : "") +
      (s.sumber === "sheet" && !s.logSheet ? '<p class="kotak-amaran">Log Sheet belum dimuatkan. Tekan "Muat log dari Sheet" (perlu kod jemputan di tab Data).</p>' : "") +
      "</section>" +
      (a ? htmlAnalisisAtlet(a) : htmlAnalisisPasukan()) +
      htmlBorangUjian() +
      htmlPanelAi() +
      '<div id="an-tip" class="tip-graf" role="tooltip" hidden></div>';
  }

  /* ---------- Aksi analisis ---------- */
  function anMuatLogSheet() {
    if (state.analisis.sibuk) return;
    const kod = String(state.sync.kod || "").trim();
    if (!kod) {
      state.analisis.ralat = "Kod jemputan belum diisi (tab Data).";
      state.analisis.status = "";
      renderTab();
      return;
    }
    state.analisis.sibuk = true;
    state.analisis.ralat = "";
    state.analisis.status = "Memuat log dari Sheet…";
    renderTab();
    panggilAPI({ action: "getLog", kod: kod }).then(function (data) {
      const baris = Array.isArray(data.log) ? data.log : [];
      const petaAtlet = {};
      baris.forEach(function (r) {
        const kunci = String(r.idAtlet || "");
        if (kunci && !petaAtlet[kunci]) petaAtlet[kunci] = { idAtlet: kunci, bib: String(r.bib || ""), nama: String(r.nama || "") };
      });
      state.analisis.atletSheet = Object.keys(petaAtlet).map(function (k) { return petaAtlet[k]; });
      state.analisis.logSheet = baris.map(function (r) {
        return {
          id: String(r.idLog || ""),
          athleteId: idAtletNormal(r.idAtlet, r.bib, r.nama),
          date: String(r.tarikh || "").slice(0, 10),
          jenis: String(r.jenis || ""),
          durationMin: Number(r.tempohMinit) || 0,
          rpe: Number(r.rpe) || 0,
          catatan: String(r.catatan || "")
        };
      }).filter(function (r) { return r.date; });
      state.analisis.sumber = "sheet";
      state.analisis.status = "Log Sheet dimuatkan · " + state.analisis.logSheet.length + " sesi";
      tunjukToast("Log sesi atlet dimuatkan dari Google Sheet.", "berjaya");
    }).catch(function (e) {
      state.analisis.ralat = mesejRalat(e);
      state.analisis.status = "";
    }).then(function () {
      state.analisis.sibuk = false;
      renderTab();
    });
  }

  function anSimpanAi() {
    const ai = state.analisis.ai;
    const url = String(ai.url || "").trim() || AI_URL_LALAI;
    if (!/^https?:\/\/\S+$/i.test(url)) {
      ai.ralat = "Base URL AI tidak sah. Gunakan URL penuh bermula https://";
      renderTab();
      return;
    }
    ai.url = url;
    ai.model = String(ai.model || "").trim() || AI_MODEL_LALAI;
    simpanAiSettings();
    ai.ralat = "";
    ai.status = "Tetapan AI disimpan dalam pelayar ini.";
    tunjukToast("Tetapan AI disimpan.", "berjaya");
    renderTab();
  }

  function anJanaAi() {
    const ai = state.analisis.ai;
    if (ai.sibuk) return;
    const a = atletAnalitik();
    if (!a) {
      ai.ralat = "Pilih atlet dahulu.";
      renderTab();
      return;
    }
    const kunci = String(ai.kunci || "").trim();
    if (!kunci) {
      ai.ralat = "Masukkan kunci API terlebih dahulu.";
      renderTab();
      return;
    }
    if (typeof fetch !== "function") {
      ai.ralat = "Pelayar ini tidak menyokong sambungan rangkaian.";
      renderTab();
      return;
    }
    const E = enjin();
    const prompt = E.buildAnalisisPrompt(kumpulDataAnalisis(a.id));
    const url = String(ai.url || AI_URL_LALAI).replace(/\/+$/, "") + "/chat/completions";
    const model = String(ai.model || AI_MODEL_LALAI);
    ai.sibuk = true;
    ai.ralat = "";
    ai.jawapan = "";
    ai.status = "Menghantar kepada AI (" + model + ")…";
    renderTab();
    const kawalan = typeof AbortController === "function" ? new AbortController() : null;
    let timer = kawalan ? setTimeout(function () { try { kawalan.abort(); } catch (e) { /* abaikan */ } }, 90000) : null;
    const pilihan = {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + kunci,
        "X-Title": "e-Training IPGKDA"
      },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: "system", content: "Anda jurulatih sains sukan (strength & conditioning) untuk atlet olahraga IPG Kampus Darulaman. Jawab dalam Bahasa Melayu Malaysia." },
          { role: "user", content: prompt }
        ],
        temperature: 0.4
      })
    };
    if (kawalan) pilihan.signal = kawalan.signal;
    function tamat() { if (timer) { clearTimeout(timer); timer = null; } }
    fetch(url, pilihan).then(function (res) {
      tamat();
      return res.text().then(function (teks) {
        let data = null;
        try { data = JSON.parse(teks); } catch (e) { data = null; }
        if (!res.ok) {
          const mesej = data && data.error && (data.error.message || data.error) ? (data.error.message || data.error) : ("kod " + res.status);
          throw new Error("AI membalas ralat: " + mesej);
        }
        if (!data || !data.choices || !data.choices[0] || !data.choices[0].message || typeof data.choices[0].message.content !== "string") {
          throw new Error("Balasan AI tidak sah (tiada choices[0].message.content).");
        }
        ai.jawapan = data.choices[0].message.content.trim();
        ai.status = "Analisis AI selesai" + (data.model ? " (" + data.model + ")" : "") + ".";
      });
    }).catch(function (e) {
      tamat();
      const m = mesejRalat(e);
      ai.ralat = (e && e.name === "AbortError") ? "Sambungan AI tamat masa (90 saat)." : (/failed to fetch|networkerror/i.test(m) ? "Tidak dapat menghubungi AI. Semak Internet/URL API." : m);
      ai.status = "";
    }).then(function () {
      ai.sibuk = false;
      renderTab();
    });
  }

  function tambahUjian() {
    const f = state.ujianForm;
    const a = atletAnalitik();
    if (!a) {
      tunjukToast("Pilih atlet dahulu.", "ralat");
      return;
    }
    if (!tarikhISOkeObj(f.tarikh)) {
      tunjukToast("Tarikh ujian tidak sah.", "ralat");
      return;
    }
    if (!String(f.masa || "").trim()) {
      tunjukToast("Isi masa atau markah ujian.", "ralat");
      return;
    }
    const rec = {
      id: "ujian-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
      athleteId: String(a.id), tarikh: f.tarikh, acara: String(f.acara || "").trim(),
      jarakKm: f.jarakKm === "" ? "" : Number(f.jarakKm), masa: String(f.masa).trim()
    };
    state.ujian.push(rec);
    f.masa = "";
    denganSibuk(function () {
      return simpanKv("ujian", state.ujian).then(function (ok) {
        renderTab();
        tunjukToast(ok ? "Ujian prestasi disimpan." : "Ujian disimpan dalam memori sahaja (storan gagal).", ok ? "berjaya" : "ralat");
      });
    });
  }

  function padamUjian(id) {
    state.ujian = state.ujian.filter(function (u) { return u && u.id !== id; });
    denganSibuk(function () {
      return simpanKv("ujian", state.ujian).then(function (ok) {
        renderTab();
        tunjukToast(ok ? "Ujian dipadam." : "Ujian dipadam dalam memori sahaja.", ok ? "berjaya" : "ralat");
      });
    });
  }

  /* ---------- Tab Tugasan (pelan aktif & log setiap atlet dari Sheet) ---------- */
  function cariPelanTempatan(idPelan) {
    if (!idPelan) return null;
    const acara = (state.pelanAcara || []).find(function (p) { return p && String(p.id) === String(idPelan); });
    if (acara) return { jenis: "Acara", plan: acara };
    const larian = (state.pelan || []).find(function (p) { return p && String(p.id) === String(idPelan); });
    if (larian) return { jenis: "Larian", plan: larian };
    return null;
  }

  function nomborSheet(n) {
    const x = Number(n);
    return Number.isFinite(x) ? x.toLocaleString("ms-MY") : "0";
  }

  function muatTugasanSheet(senyap) {
    const kod = String(state.sync.kod || "").trim();
    if (state.sync.tugasanSibuk) return;
    if (!kod) {
      state.sync.tugasanRalat = "Masukkan kod jemputan di tab Data sebelum memuat tugasan.";
      state.sync.tugasanStatus = "";
      renderTab();
      return;
    }
    state.sync.tugasanSibuk = true;
    state.sync.tugasanRalat = "";
    state.sync.tugasanStatus = "Memuat tugasan dari Sheet…";
    renderTab();
    panggilAPI({ action: "getTugasan", kod: kod }).then(function (data) {
      const senarai = Array.isArray(data.tugasan) ? data.tugasan : [];
      const ringkasan = data.ringkasan && typeof data.ringkasan === "object" ? data.ringkasan : {
        jumlahAtlet: senarai.length,
        berpelan: senarai.filter(function (t) { return !!t.pelan; }).length,
        tanpaPelan: senarai.filter(function (t) { return !t.pelan; }).length,
        jumlahSesiPelan: 0, jumlahLog: 0, jumlahBebanAU: 0
      };
      state.sync.tugasan = { tugasan: senarai, ringkasan: ringkasan };
      state.sync.atlet = senarai.map(function (t) {
        return { idAtlet: t.idAtlet, bib: t.bib, nama: t.nama, acara: t.acara, jantina: t.jantina };
      });
      state.sync.tugasanStatus = "Dimuatkan · " + ringkasan.jumlahAtlet + " atlet · " + ringkasan.berpelan + " berpelan · " + ringkasan.tanpaPelan + " tanpa pelan";
      if (!senyap) tunjukToast("Tugasan atlet dimuatkan dari Google Sheet.", "berjaya");
    }).catch(function (e) {
      state.sync.tugasanStatus = "";
      state.sync.tugasanRalat = mesejRalat(e);
    }).then(function () {
      state.sync.tugasanSibuk = false;
      renderTab();
    });
  }

  function laksanaPadamPelanSheet(idAtlet) {
    if (state.sync.tugasanSibuk) return;
    state.sync.tugasanSibuk = true;
    state.sync.tugasanRalat = "";
    renderTab();
    panggilAPI({ action: "padamPelan", kod: String(state.sync.kod || "").trim(), idAtlet: idAtlet }).then(function (data) {
      state.sync.tugasanSibuk = false;
      tunjukToast("Pelan dipadam (" + (Number(data.dipadamSesi) || 0) + " sesi). Log sesi atlet kekal.", "berjaya");
      muatTugasanSheet(true);
    }).catch(function (e) {
      state.sync.tugasanSibuk = false;
      state.sync.tugasanRalat = mesejRalat(e);
      renderTab();
    });
  }

  function konfirmPadamPelanSheet(idAtlet) {
    const data = state.sync.tugasan;
    const t = data && Array.isArray(data.tugasan) ? data.tugasan.find(function (x) { return String(x.idAtlet) === String(idAtlet); }) : null;
    if (!t || !t.pelan) return;
    const label = (t.nama || t.idAtlet) + (t.bib ? " (" + t.bib + ")" : "");
    tunjukDialog({
      tajuk: "Padam pelan atlet",
      mesej: "Padam pelan aktif " + label + " (" + (Number(t.pelan.jumlahSesi) || 0) + " sesi) dari Google Sheet? App atlet tidak lagi memaparkan pelan ini. Log sesi atlet tidak dipadam.",
      okLabel: "Padam pelan",
      bahaya: true,
      onOk: function () { laksanaPadamPelanSheet(idAtlet); }
    });
  }

  function laksanaHantarSemulaPelan(idAtlet, tempatan) {
    if (state.sync.tugasanSibuk || !tempatan) return;
    const kod = String(state.sync.kod || "").trim();
    if (!kod) {
      state.sync.tugasanRalat = "Kod jemputan belum diisi (tab Data).";
      renderTab();
      return;
    }
    const muatan = tempatan.jenis === "Acara"
      ? muatanHantarAcara(tempatan.plan, idAtlet)
      : muatanHantarLarian(tempatan.plan, idAtlet);
    state.sync.tugasanSibuk = true;
    state.sync.tugasanRalat = "";
    renderTab();
    panggilAPI(muatan).then(function (data) {
      state.sync.tugasanSibuk = false;
      tunjukToast("Pelan dihantar semula ke Sheet (" + (data.jumlahSesi || muatan.pelan.sesi.length) + " sesi).", "berjaya");
      muatTugasanSheet(true);
    }).catch(function (e) {
      state.sync.tugasanSibuk = false;
      state.sync.tugasanRalat = mesejRalat(e);
      renderTab();
    });
  }

  function konfirmHantarSemulaPelan(idAtlet) {
    const data = state.sync.tugasan;
    const t = data && Array.isArray(data.tugasan) ? data.tugasan.find(function (x) { return String(x.idAtlet) === String(idAtlet); }) : null;
    if (!t || !t.pelan) return;
    const tempatan = cariPelanTempatan(t.pelan.idPelan);
    if (!tempatan) {
      tunjukToast("Pelan tempatan (senarai pelan pada pelayar ini) untuk atlet ini tidak dijumpai. Bina semula pelan di tab Pelan Acara atau Pelan Larian.", "ralat");
      return;
    }
    const label = tempatan.jenis === "Acara"
      ? (tempatan.plan.eventLabel || labelAcaraKod(tempatan.plan.eventCode))
      : labelAcaraLarian(tempatan.plan.goalRace);
    const namaAtlet = (t.nama || t.idAtlet) + (t.bib ? " (" + t.bib + ")" : "");
    tunjukDialog({
      tajuk: "Hantar semula pelan",
      mesej: "Hantar semula pelan \"" + label + "\" kepada " + namaAtlet + "? Pelan sedia ada dalam Sheet diganti; log sesi kekal.",
      okLabel: "Hantar semula",
      onOk: function () { laksanaHantarSemulaPelan(idAtlet, tempatan); }
    });
  }

  function htmlKadTugasan(t) {
    const id = String(t.idAtlet || "");
    const p = t.pelan;
    const log = t.log || {};
    const tempatan = p ? cariPelanTempatan(p.idPelan) : null;
    const sibuk = state.sync.tugasanSibuk;
    return '<li class="kad-tugasan" data-idatlet="' + esc(id) + '">' +
      '<div class="tugasan-kepala">' +
      '<span class="lencana">' + esc(t.bib || "-") + "</span>" +
      '<strong class="tugasan-nama">' + esc(t.nama || "(tanpa nama)") + "</strong>" +
      (p ? '<span class="lencana lencana-pdpa">Pelan aktif</span>' : '<span class="lencana lencana-amaran">Tiada pelan</span>') +
      "</div>" +
      '<p class="nota-kecil">Acara: ' + esc(t.acara || "—") + "</p>" +
      (p
        ? '<p class="tugasan-pelan"><strong>' + esc(p.jenisPelan || "Pelan") + "</strong> · " + esc(p.acara || "—") +
          " · " + esc(p.minggu || 0) + " minggu · " + esc(p.jumlahSesi || 0) + " sesi</p>" +
          '<p class="nota-kecil">Dihantar: ' + esc(formatTarikh(p.dihantarPada, true)) +
          (p.tarikhKejohanan ? " · Kejohanan: " + esc(formatTarikh(p.tarikhKejohanan, true)) : "") +
          (p.tarikhMula ? " · Mula: " + esc(formatTarikh(p.tarikhMula, true)) : "") + "</p>"
        : '<p class="nota-kecil">Belum ada pelan dihantar ke Sheet untuk atlet ini.</p>') +
      '<p class="nota-kecil">Log: <strong>' + esc(log.bilangan || 0) + "</strong> sesi · " + esc(nomborSheet(log.bebanAU)) + " AU" +
      (log.tarikhTerakhir
        ? " · Terakhir: " + esc(formatTarikh(log.tarikhTerakhir, true)) + (log.terakhir ? " (" + esc(log.terakhir) + ")" : "")
        : "") + "</p>" +
      '<div class="tindakan tugasan-tindakan">' +
      (p && tempatan ? '<button type="button" class="btn btn-kecil" data-action="hantar-semula-pelan" data-idatlet="' + esc(id) + '"' + (sibuk ? " disabled" : "") + ">Hantar semula</button>" : "") +
      (p ? '<button type="button" class="btn btn-kecil btn-bahaya" data-action="padam-pelan-sheet" data-idatlet="' + esc(id) + '"' + (sibuk ? " disabled" : "") + ">Padam pelan</button>" : "") +
      (p ? "" :
        '<button type="button" class="btn btn-kecil" data-action="tab" data-tab="acara">Bina pelan acara</button>' +
        '<button type="button" class="btn btn-kecil" data-action="tab" data-tab="pelan">Bina pelan larian</button>') +
      "</div></li>";
  }

  function htmlTabTugasan() {
    const s = state.sync;
    const adaKod = !!String(s.kod || "").trim();
    const data = s.tugasan;
    const ring = data && data.ringkasan ? data.ringkasan : null;
    const semua = data && Array.isArray(data.tugasan) ? data.tugasan : [];
    const berpelan = semua.filter(function (t) { return !!t.pelan; }).length;
    const tanpa = semua.length - berpelan;
    const tapis = s.tugasanTapisan || "semua";
    const dipapar = tapis === "berpelan" ? semua.filter(function (t) { return !!t.pelan; })
      : tapis === "tanpa" ? semua.filter(function (t) { return !t.pelan; })
      : semua;
    const chip = function (id, label) {
      return '<button type="button" class="btn btn-kecil' + (tapis === id ? " btn-primary" : "") +
        '" data-action="tapis-tugasan" data-tapis="' + id + '">' + esc(label) + "</button>";
    };
    return '<section class="panel" aria-labelledby="tajuk-tugasan">' +
      '<h2 id="tajuk-tugasan">Penugasan Pelan &amp; Log Atlet</h2>' +
      '<p class="nota-kecil">Semua atlet dalam Google Sheet: pelan aktif yang telah dihantar, jumlah sesi, tarikh dihantar dan ringkasan log sesi. "Padam pelan" hanya memadam pelan; log latihan atlet kekal.</p>' +
      '<div class="tindakan">' +
      '<button type="button" class="btn btn-primary" data-action="muat-tugasan"' + (s.tugasanSibuk ? " disabled" : "") + ">" + (s.tugasanSibuk ? "Memuatkan…" : "Muat dari Sheet") + "</button>" +
      (adaKod ? "" : '<span class="lencana lencana-amaran">Kod jemputan belum diisi (tab Data)</span>') +
      "</div>" +
      (s.tugasanStatus ? '<p class="mesej-berjaya" role="status">' + esc(s.tugasanStatus) + "</p>" : "") +
      (s.tugasanRalat ? '<p class="mesej-ralat" role="alert">' + esc(s.tugasanRalat) + "</p>" : "") +
      (ring
        ? '<div class="grid-stat">' +
          '<div class="stat"><span class="stat-label">Atlet</span><span class="stat-nilai">' + esc(ring.jumlahAtlet) + "</span></div>" +
          '<div class="stat"><span class="stat-label">Berpelan</span><span class="stat-nilai">' + esc(ring.berpelan) + "</span></div>" +
          '<div class="stat"><span class="stat-label">Tanpa pelan</span><span class="stat-nilai">' + esc(ring.tanpaPelan) + "</span></div>" +
          '<div class="stat"><span class="stat-label">Sesi dalam pelan</span><span class="stat-nilai">' + esc(ring.jumlahSesiPelan) + "</span></div>" +
          '<div class="stat"><span class="stat-label">Log sesi</span><span class="stat-nilai">' + esc(ring.jumlahLog) + "</span></div>" +
          '<div class="stat"><span class="stat-label">Jumlah beban</span><span class="stat-nilai">' + esc(nomborSheet(ring.jumlahBebanAU)) + '</span><span class="stat-nota">AU (min × RPE)</span></div>' +
          "</div>"
        : "") +
      (data
        ? '<div class="tindakan">' + chip("semua", "Semua (" + semua.length + ")") + chip("berpelan", "Berpelan (" + berpelan + ")") + chip("tanpa", "Tanpa pelan (" + tanpa + ")") + "</div>"
        : '<p class="kosong">Belum dimuatkan. Tekan "Muat dari Sheet" untuk melihat senarai tugasan atlet.</p>') +
      (data ? (dipapar.length
        ? '<ul class="senarai-tugasan">' + dipapar.map(htmlKadTugasan).join("") + "</ul>"
        : '<p class="kosong">Tiada atlet untuk paparan ini.</p>') : "") +
      "</section>";
  }

  /* ---------- Foto ---------- */
  function tetapkanFoto(id, blob) {
    if (!id || !blob) return;
    if (state.fotoUrl[id]) {
      try { URL.revokeObjectURL(state.fotoUrl[id]); } catch (e) { /* abaikan */ }
    }
    state.foto[id] = blob;
    try {
      state.fotoUrl[id] = URL.createObjectURL(blob);
    } catch (e) {
      state.fotoUrl[id] = "";
    }
  }

  function buangFotoState(id) {
    if (!id) return;
    if (state.fotoUrl[id]) {
      try { URL.revokeObjectURL(state.fotoUrl[id]); } catch (e) { /* abaikan */ }
    }
    delete state.fotoUrl[id];
    delete state.foto[id];
  }

  function fotoSemasaUntuk(u, a) {
    if (u.fotoPratontonUrl) return u.fotoPratontonUrl;
    if (a && state.fotoUrl[a.id] && !u.buangFoto) return state.fotoUrl[a.id];
    return null;
  }

  function kecilkanGambar(file) {
    return new Promise(function (resolve, reject) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = function () {
        try {
          const skala = Math.min(1, SISI_FOTO / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
          const w = Math.max(1, Math.round((img.naturalWidth || 1) * skala));
          const h = Math.max(1, Math.round((img.naturalHeight || 1) * skala));
          const kanvas = document.createElement("canvas");
          kanvas.width = w;
          kanvas.height = h;
          const ctx = kanvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url);
          if (typeof kanvas.toBlob !== "function") {
            reject(new Error("Pelayar tidak menyokong pemprosesan gambar."));
            return;
          }
          kanvas.toBlob(function (blob) {
            if (blob) resolve(blob);
            else reject(new Error("Gagal memproses gambar."));
          }, "image/jpeg", 0.82);
        } catch (e) {
          URL.revokeObjectURL(url);
          reject(e);
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("Fail gambar tidak dapat dibaca."));
      };
      img.src = url;
    });
  }

  function blobKeDataURL(blob) {
    return new Promise(function (resolve, reject) {
      const r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error || new Error("Gambar tidak dapat dibaca.")); };
      r.readAsDataURL(blob);
    });
  }

  function dataURLKeBlob(teks) {
    const m = /^data:([^;,]+)?(;base64)?,([\s\S]*)$/.exec(String(teks || ""));
    if (!m || !m[2]) return null;
    try {
      const bin = atob(m[3]);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Blob([bytes], { type: m[1] || "application/octet-stream" });
    } catch (e) {
      return null;
    }
  }

  /* ---------- Storan app ---------- */
  function simpanKv(kunci, nilai) {
    return dbPut(STOR_KV, kunci, nilai).then(function () {
      state.dbOk = true;
      state.dbRalat = "";
      return true;
    }).catch(function (e) {
      state.dbOk = false;
      state.dbRalat = mesejRalat(e);
      return false;
    });
  }

  function salinanSeed() {
    const asal = Array.isArray(window.SEED_ATHLETES) ? window.SEED_ATHLETES : [];
    return asal.map(function (a) {
      const s = salinanJSON(a);
      s.antropometri = s.antropometri && typeof s.antropometri === "object" ? s.antropometri : {};
      if (s.persetujuanPDPA === undefined) s.persetujuanPDPA = false;
      return s;
    });
  }

  /* ---------- Shell & navigasi ---------- */
  function htmlShell() {
    const gelap = temaEfektif() === "gelap";
    return '' +
      '<div class="atas">' +
      '<header class="kepala"><div class="kepala-dalaman">' +
      '<div class="jenama"><span class="jenama-tile" aria-hidden="true">eT</span>' +
      '<div class="jenama-teks">' +
      '<h1>e-Training IPGKDA <span class="kepala-ipg">IPGK Darulaman</span></h1>' +
      '<p class="jenama-sub">Papan latihan jurulatih · MSIPGM 2026 · luar talian</p>' +
      "</div></div>" +
      '<div class="tindakan kepala-tindakan">' +
      '<button type="button" class="btn btn-kecil btn-ikon" data-action="tukar-tema" title="Tukar tema terang/gelap" aria-label="' + (gelap ? "Tukar ke tema terang" : "Tukar ke tema gelap") + '">' + ikonTema() + "</button>" +
      '<a class="btn btn-kecil" href="app-atlet.html" target="_blank" rel="noopener" title="Buka App Atlet (pelajar)">App Atlet ↗</a>' +
      "</div>" +
      "</div></header>" +
      '<nav class="nav-tab" aria-label="Navigasi utama">' +
      SENARAI_TAB.map(function (t) {
        return '<button type="button" class="tab-btn" data-action="tab" data-tab="' + esc(t.id) + '">' + esc(t.label) + "</button>";
      }).join("") +
      "</nav>" +
      '<div class="jalur-fasa" aria-hidden="true"></div>' +
      "</div>" +
      '<main id="kandungan" class="kandungan" tabindex="-1"></main>' +
      '<div id="toast" class="toast" role="status" aria-live="polite" hidden></div>' +
      '<div id="dialog-akar" class="dialog-akar" hidden></div>';
  }

  function tukarTab(tab) {
    if (!SENARAI_TAB.some(function (t) { return t.id === tab; })) return;
    state.tab = tab;
    simpanSettings();
    renderTab();
    if (tab === "tugasan" && !state.sync.tugasan && !state.sync.tugasanSibuk && String(state.sync.kod || "").trim()) {
      muatTugasanSheet();
    }
    if (typeof window.scrollTo === "function") {
      try { window.scrollTo(0, 0); } catch (e) { /* abaikan */ }
    }
  }

  function kemasKiniNav() {
    const butang = document.querySelectorAll(".tab-btn");
    for (let i = 0; i < butang.length; i++) {
      const b = butang[i];
      const aktif = b.getAttribute("data-tab") === state.tab;
      if (aktif) {
        b.classList.add("aktif");
        b.setAttribute("aria-current", "page");
        if (typeof b.scrollIntoView === "function") {
          try { b.scrollIntoView({ inline: "nearest", block: "nearest" }); } catch (e) { /* abaikan */ }
        }
      } else {
        b.classList.remove("aktif");
        b.removeAttribute("aria-current");
      }
    }
  }

  function renderTab() {
    const k = $id("kandungan");
    if (!k) return;
    let html = "";
    if (state.tab === "atlet") html = htmlTabAtlet();
    else if (state.tab === "pelan") html = htmlTabPelan();
    else if (state.tab === "acara") html = htmlTabAcara();
    else if (state.tab === "tugasan") html = htmlTabTugasan();
    else if (state.tab === "analisis") html = htmlTabAnalisis();
    else if (state.tab === "laras") html = htmlTabLaras();
    else if (state.tab === "musim") html = htmlTabMusim();
    else if (state.tab === "beban") html = htmlTabBeban();
    else if (state.tab === "data") html = htmlTabData();
    k.innerHTML = html;
    kemasKiniNav();
  }

  /* ---------- Toast & dialog ---------- */
  function tunjukToast(mesej, jenis) {
    const el = $id("toast");
    if (!el) return;
    el.textContent = String(mesej || "");
    el.className = "toast toast-" + (jenis || "info");
    el.hidden = false;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () { el.hidden = true; }, 4600);
  }

  function tunjukDialog(opts) {
    const el = $id("dialog-akar");
    if (!el) return;
    state.fokusSebelumDialog = document.activeElement;
    state.dialog = {
      tajuk: opts.tajuk || "Pengesahan",
      mesej: opts.mesej || "",
      okLabel: opts.okLabel || "Teruskan",
      batalLabel: opts.batalLabel || "Batal",
      bahaya: !!opts.bahaya,
      onOk: typeof opts.onOk === "function" ? opts.onOk : null
    };
    el.innerHTML = '<div class="dialog-latar" data-action="dialog-batal"></div>' +
      '<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-tajuk" aria-describedby="dialog-mesej">' +
      '<h2 id="dialog-tajuk">' + esc(state.dialog.tajuk) + "</h2>" +
      '<p id="dialog-mesej">' + esc(state.dialog.mesej) + "</p>" +
      '<div class="dialog-tindakan">' +
      '<button type="button" class="btn" data-action="dialog-batal">' + esc(state.dialog.batalLabel) + "</button>" +
      '<button type="button" class="btn ' + (state.dialog.bahaya ? "btn-bahaya" : "btn-primary") + '" data-action="dialog-ok">' + esc(state.dialog.okLabel) + "</button>" +
      "</div></div>";
    el.hidden = false;
    const btn = el.querySelector(state.dialog.bahaya ? '[data-action="dialog-batal"]' : '[data-action="dialog-ok"]');
    if (btn) btn.focus();
  }

  function tutupDialog() {
    const el = $id("dialog-akar");
    if (el) {
      el.hidden = true;
      el.innerHTML = "";
    }
    state.dialog = null;
    const f = state.fokusSebelumDialog;
    state.fokusSebelumDialog = null;
    if (f && typeof f.focus === "function" && document.contains(f)) {
      try { f.focus(); } catch (e) { /* abaikan */ }
    }
  }

  /* =====================================================================
     TAB ATLET
     ===================================================================== */
  function atletDitapis() {
    const q = String(state.carian || "").trim().toLowerCase();
    if (!q) return state.atlet;
    return state.atlet.filter(function (a) {
      return String(a.nama || "").toLowerCase().indexOf(q) >= 0 ||
        String(a.bib || "").toLowerCase().indexOf(q) >= 0;
    });
  }

  function teksBilanganAtlet() {
    const n = atletDitapis().length;
    const j = state.atlet.length;
    if (!state.carian) return "";
    return "Menunjukkan " + n + " daripada " + j + " atlet (carian: \"" + state.carian + "\").";
  }

  function htmlAvatar(a, kelas) {
    const url = state.fotoUrl[a.id];
    if (url) {
      return '<span class="' + kelas + '"><img src="' + esc(url) + '" alt="Gambar profil ' + esc(a.nama || "atlet") + '"></span>';
    }
    const hue = hashHue(a.id || a.nama || "x");
    return '<span class="' + kelas + ' avatar-inisial" style="background:hsl(' + hue + ', 45%, 32%)" aria-hidden="true">' +
      esc(inisialNama(a.nama)) + "</span>";
  }

  function htmlKadAtlet() {
    if (!state.atlet.length) {
      return '<li class="kosong">Tiada atlet disimpan. Tekan "+ Tambah atlet" atau pulihkan data benih dalam tab Data.</li>';
    }
    const senarai = atletDitapis();
    if (!senarai.length) {
      return '<li class="kosong">Tiada atlet sepadan dengan carian "' + esc(state.carian) + '".</li>';
    }
    return senarai.map(function (a) {
      const umur = umurPaparan(a);
      const bmi = bmiAtlet(a);
      const aktif = state.atletUI.id === a.id;
      return "<li>" +
        '<button type="button" class="kad-atlet' + (aktif ? " aktif" : "") + '" data-action="pilih-atlet" data-id="' + esc(a.id) + '"' +
        (aktif ? ' aria-current="true"' : "") + ">" +
        htmlAvatar(a, "avatar") +
        '<span class="kad-isi">' +
        '<span class="kad-nama">' + esc(a.nama || "(Tanpa nama)") + "</span>" +
        '<span class="kad-meta">Bib ' + esc(a.bib || "—") + " · " + esc(a.jantina || "—") +
        (umur === null ? " · umur —" : " · " + esc(umur) + " tahun") + "</span>" +
        '<span class="kad-meta">' + esc(a.acara || "Acara tidak dinyatakan") + "</span>" +
        '<span class="kad-lencana">' +
        (bmi ? '<span class="lencana lencana-bmi">' + esc(bmi.teks) + "</span>" : "") +
        (a.persetujuanPDPA ? "" : '<span class="lencana lencana-amaran">PDPA belum</span>') +
        (a.needsReview ? '<span class="lencana lencana-amaran">Perlu semakan</span>' : "") +
        "</span></span></button></li>";
    }).join("");
  }

  function htmlTabAtlet() {
    return '<div class="grid-atlet">' +
      '<section class="panel" aria-labelledby="tajuk-senarai-atlet">' +
      '<div class="panel-kepala"><h2 id="tajuk-senarai-atlet">Senarai atlet</h2>' +
      '<button type="button" class="btn btn-primary" data-action="tambah-atlet">+ Tambah atlet</button></div>' +
      '<div class="medan carian"><label for="carian-atlet">Cari nama atau bib</label>' +
      '<input id="carian-atlet" type="search" autocomplete="off" placeholder="cth. Nik atau DA1113" value="' + esc(state.carian) + '" data-borang="carian" data-medan="carian"></div>' +
      '<p class="nota-kecil" id="bilangan-atlet" aria-live="polite">' + esc(teksBilanganAtlet()) + "</p>" +
      '<ul class="senarai-atlet" id="senarai-atlet">' + htmlKadAtlet() + "</ul>" +
      "</section>" +
      '<section class="panel" aria-labelledby="tajuk-borang-atlet">' + htmlBorangAtlet() + "</section>" +
      "</div>";
  }

  function htmlBorangAtlet() {
    const u = state.atletUI;
    const a = state.atlet.find(function (x) { return x.id === u.id; }) || null;
    if (!u.id) {
      return '<h2 id="tajuk-borang-atlet">Biodata atlet</h2>' +
        '<p class="kosong">Pilih atlet daripada senarai untuk melihat atau menyunting biodata, antropometri dan gambar profil, atau tekan "+ Tambah atlet".</p>';
    }
    const m = u.medan;
    const foto = fotoSemasaUntuk(u, a);
    const namaInisial = m.nama || (a && a.nama) || "";
    const hue = hashHue(u.id || "x");
    const avatarHtml = foto
      ? '<span class="avatar avatar-besar"><img src="' + esc(foto) + '" alt="Pratonton gambar profil"></span>'
      : '<span class="avatar avatar-besar avatar-inisial" style="background:hsl(' + hue + ', 45%, 32%)" aria-hidden="true">' + esc(inisialNama(namaInisial)) + "</span>";
    const adaFoto = !!(foto && (u.fotoPratontonUrl || (a && state.fotoUrl[a.id] && !u.buangFoto)));
    const kira = kiraAntro(u.antro, m.jantina, m.tarikhLahir, new Date());

    function attrRalat(kunci) {
      return u.ralatKunci && u.ralatKunci[kunci] ? ' aria-invalid="true"' : "";
    }

    return '<div class="panel-kepala"><h2 id="tajuk-borang-atlet">' +
      (u.baru ? "Tambah atlet baharu" : "Biodata atlet") + "</h2>" +
      (u.baru ? '<span class="lencana lencana-baru">Belum disimpan</span>' : "") + "</div>" +
      '<form id="borang-atlet" class="borang" novalidate>' +
      '<div class="grid-2">' +
      '<div class="medan"><label for="atlet-nama">Nama penuh <span class="wajib">*</span></label>' +
      '<input id="atlet-nama" type="text" autocomplete="off" maxlength="120" value="' + esc(m.nama) + '" data-borang="atlet" data-medan="nama"' + attrRalat("medan:nama") + "></div>" +
      '<div class="medan"><label for="atlet-bib">Bib <span class="wajib">*</span></label>' +
      '<input id="atlet-bib" type="text" autocomplete="off" maxlength="24" value="' + esc(m.bib) + '" data-borang="atlet" data-medan="bib"' + attrRalat("medan:bib") + "></div>" +
      '<div class="medan"><label for="atlet-jantina">Jantina <span class="wajib">*</span></label>' +
      '<select id="atlet-jantina" data-borang="atlet" data-medan="jantina"' + attrRalat("medan:jantina") + ">" +
      '<option value="">— Pilih —</option>' +
      '<option value="Lelaki"' + (m.jantina === "Lelaki" ? " selected" : "") + ">Lelaki</option>" +
      '<option value="Perempuan"' + (m.jantina === "Perempuan" ? " selected" : "") + ">Perempuan</option>" +
      "</select></div>" +
      '<div class="medan"><label for="atlet-tl">Tarikh lahir</label>' +
      '<input id="atlet-tl" type="date" value="' + esc(m.tarikhLahir) + '" data-borang="atlet" data-medan="tarikhLahir"' + attrRalat("medan:tarikhLahir") + "></div>" +
      '<div class="medan medan-penuh"><label for="atlet-acara">Acara</label>' +
      '<input id="atlet-acara" type="text" autocomplete="off" maxlength="160" placeholder="cth. 100m, 200m" value="' + esc(m.acara) + '" data-borang="atlet" data-medan="acara"></div>' +
      '<div class="medan medan-penuh"><label for="atlet-pb">Rekod peribadi (PB) <span class="nota-kecil">(pilihan)</span></label>' +
      '<input id="atlet-pb" type="text" autocomplete="off" maxlength="160" value="' + esc(m.pb) + '" data-borang="atlet" data-medan="pb"></div>' +
      '<div class="medan medan-penuh"><label for="atlet-bio">Bio ringkas <span class="nota-kecil">(pilihan)</span></label>' +
      '<textarea id="atlet-bio" rows="2" maxlength="500" data-borang="atlet" data-medan="bio">' + esc(m.bio) + "</textarea></div>" +
      '<div class="medan"><label for="atlet-inst">Institusi <span class="nota-kecil">(pilihan)</span></label>' +
      '<input id="atlet-inst" type="text" autocomplete="off" maxlength="120" value="' + esc(m.institusi) + '" data-borang="atlet" data-medan="institusi"></div>' +
      '<div class="medan"><label for="atlet-emel">E-mel <span class="nota-kecil">(pilihan)</span></label>' +
      '<input id="atlet-emel" type="email" autocomplete="off" maxlength="120" value="' + esc(m.emel) + '" data-borang="atlet" data-medan="emel"' + attrRalat("medan:emel") + "></div>" +
      '<div class="medan"><label for="atlet-tel">No. telefon <span class="nota-kecil">(pilihan)</span></label>' +
      '<input id="atlet-tel" type="tel" autocomplete="off" maxlength="24" value="' + esc(m.noTelefon) + '" data-borang="atlet" data-medan="noTelefon"' + attrRalat("medan:noTelefon") + "></div>" +
      "</div>" +

      '<fieldset class="pdpa' + (u.ralatKunci && u.ralatKunci.pdpa ? " tidak-sah" : "") + '">' +
      "<legend>Persetujuan PDPA</legend>" +
      '<label class="semak" for="atlet-pdpa"><input id="atlet-pdpa" type="checkbox" data-borang="atlet" data-medan="pdpa"' + (u.pdpa ? " checked" : "") + ">" +
      "<span>Atlet bersetuju data peribadi &amp; kesihatan disimpan untuk tujuan latihan sukan (Akta Perlindungan Data Peribadi 2010)</span></label>" +
      '<p class="nota-kecil" id="pdpa-nota">' +
      (u.pdpa && u.tarikhPersetujuan
        ? "Tarikh persetujuan: " + esc(formatTarikh(u.tarikhPersetujuan))
        : "Tarikh persetujuan direkodkan secara automatik apabila kotak ditanda.") +
      "</p></fieldset>" +

      "<h3>Gambar profil</h3>" +
      '<div class="foto-bahagian">' + avatarHtml +
      '<div class="foto-kawalan">' +
      '<button type="button" class="btn" data-action="pilih-foto">Pilih gambar…</button>' +
      '<input id="input-foto" type="file" accept="image/*" class="sr-only" tabindex="-1" aria-hidden="true" data-borang="atlet" data-medan="foto">' +
      (adaFoto ? '<button type="button" class="btn btn-kecil" data-action="buang-foto">Buang gambar</button>' : "") +
      '<p class="nota-kecil">Gambar dikecilkan kepada maksimum 512 px (JPEG) dan disimpan dalam pelayar sahaja. Had saiz fail asal: 10 MB.</p>' +
      (u.ralatFoto ? '<p class="mesej-ralat" role="alert">' + esc(u.ralatFoto) + "</p>" : "") +
      "</div></div>" +

      '<h3>Antropometri <span class="nota-kecil">(semua pilihan)</span></h3>' +
      '<p class="nota-kecil">Isi nilai yang diukur sahaja. Biarkan kosong jika tiada ukuran.</p>' +
      '<div class="grid-antro">' +
      MEDAN_ANTRO.map(function (f) {
        return '<div class="medan"><label for="antro-' + esc(f.kunci) + '">' + esc(f.label) +
          ' <span class="unit">(' + esc(f.unit) + ")</span></label>" +
          '<input id="antro-' + esc(f.kunci) + '" type="number" inputmode="decimal" step="' + esc(f.langkah) +
          '" min="' + esc(f.min) + '" max="' + esc(f.max) + '" placeholder="—" value="' +
          esc(u.antro[f.kunci] === undefined ? "" : u.antro[f.kunci]) + '" data-borang="antro" data-medan="' +
          esc(f.kunci) + '"' + attrRalat("antro:" + f.kunci) + "></div>";
      }).join("") +
      "</div>" +

      '<div class="kiraan" id="kiraan-atlet" aria-live="polite">' + htmlKiraanAtlet(kira) + "</div>" +

      '<div class="ralat-borang" id="ralat-atlet" role="alert" tabindex="-1"' + (u.ralat.length ? "" : " hidden") + ">" +
      "<strong>Sila betulkan ralat berikut:</strong>" +
      "<ul>" + u.ralat.map(function (r) { return "<li>" + esc(r.mesej) + "</li>"; }).join("") + "</ul></div>" +

      '<div class="tindakan">' +
      '<button type="submit" class="btn btn-primary">Simpan</button>' +
      '<button type="button" class="btn" data-action="batal-atlet">Batal</button>' +
      (!u.baru && a ? '<button type="button" class="btn" data-action="cetak-profil">Cetak / PDF profil</button>' : "") +
      (!u.baru && a ? '<button type="button" class="btn btn-bahaya" data-action="padam-atlet">Padam atlet</button>' : "") +
      "</div></form>";
  }

  function htmlKiraanAtlet(kira) {
    const k = kira || kiraAntro(state.atletUI.antro, state.atletUI.medan.jantina, state.atletUI.medan.tarikhLahir, new Date());
    const item = [
      ["BMI", k.bmi ? k.bmi.nilai.toFixed(1) : "—"],
      ["Kategori BMI", k.bmi ? k.bmi.kategori : "—"],
      ["Nisbah tinggi duduk / tinggi", k.nisbahDuduk !== null ? k.nisbahDuduk.toFixed(2) : "—"],
      ["Nisbah rentang tangan / tinggi", k.nisbahRentang !== null ? k.nisbahRentang.toFixed(2) : "—"],
      ["PHV anggaran (Mirwald 2002)", k.phv !== null ? k.phv.toFixed(1) + " tahun" : (k.phvNota || "—")]
    ];
    return "<h4>Dikira automatik</h4>" +
      '<dl class="senarai-kiraan">' +
      item.map(function (x) {
        return "<div><dt>" + esc(x[0]) + "</dt><dd>" + esc(x[1]) + "</dd></div>";
      }).join("") +
      "</dl>" +
      '<p class="nota-kecil">PHV ialah anggaran berdasarkan formula Mirwald et al. (2002) — anggaran, bukan diagnosis perubatan.</p>';
  }

  function kemasKiniSenaraiAtlet() {
    const ul = $id("senarai-atlet");
    if (ul) ul.innerHTML = htmlKadAtlet();
    const bil = $id("bilangan-atlet");
    if (bil) bil.textContent = teksBilanganAtlet();
  }

  function kemasKiniKiraanAtlet() {
    const k = $id("kiraan-atlet");
    if (k) k.innerHTML = htmlKiraanAtlet();
  }

  function tambahAtlet() {
    lepasPratontonFoto();
    const u = ciptaAtletUI();
    u.id = "atl-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 46656).toString(36);
    u.baru = true;
    state.atletUI = u;
  }

  function lepasPratontonFoto() {
    const lama = state.atletUI && state.atletUI.fotoPratontonUrl;
    if (lama) {
      try { URL.revokeObjectURL(lama); } catch (e) { /* abaikan */ }
    }
  }

  function pilihAtlet(id) {
    const a = state.atlet.find(function (x) { return x.id === id; });
    if (!a) return;
    lepasPratontonFoto();
    const u = ciptaAtletUI();
    u.id = a.id;
    u.baru = false;
    u.medan = {
      nama: a.nama || "",
      bib: a.bib || "",
      jantina: a.jantina || "",
      tarikhLahir: a.tarikhLahir || "",
      acara: a.acara || "",
      pb: a.pb || "",
      bio: a.bio || "",
      institusi: a.institusi || "",
      emel: a.emel || "",
      noTelefon: a.noTelefon || ""
    };
    const an = a.antropometri || {};
    MEDAN_ANTRO.forEach(function (f) {
      if (an[f.kunci] !== undefined && an[f.kunci] !== null) u.antro[f.kunci] = String(an[f.kunci]);
    });
    u.pdpa = !!a.persetujuanPDPA;
    u.tarikhPersetujuan = a.tarikhPersetujuan || null;
    state.atletUI = u;
  }

  function batalAtlet() {
    const u = state.atletUI;
    if (u.fotoPratontonUrl) {
      try { URL.revokeObjectURL(u.fotoPratontonUrl); } catch (e) { /* abaikan */ }
    }
    state.atletUI = ciptaAtletUI();
    renderTab();
  }

  function buangFoto() {
    const u = state.atletUI;
    if (u.fotoPratontonUrl) {
      try { URL.revokeObjectURL(u.fotoPratontonUrl); } catch (e) { /* abaikan */ }
    }
    u.fotoPratontonUrl = null;
    u.fotoBlob = null;
    u.ralatFoto = "";
    const a = state.atlet.find(function (x) { return x.id === u.id; });
    u.buangFoto = !!(a && state.foto[a.id]);
    renderTab();
  }

  function prosesFailFoto(file) {
    const u = state.atletUI;
    u.ralatFoto = "";
    if (!file) return Promise.resolve();
    if (!/^image\//.test(file.type || "")) {
      u.ralatFoto = "Fail yang dipilih bukan gambar.";
      renderTab();
      tunjukToast(u.ralatFoto, "ralat");
      return Promise.resolve();
    }
    if (file.size > HAD_FOTO) {
      u.ralatFoto = "Saiz fail melebihi 10 MB. Sila pilih gambar yang lebih kecil.";
      renderTab();
      tunjukToast(u.ralatFoto, "ralat");
      return Promise.resolve();
    }
    return kecilkanGambar(file).then(function (blob) {
      if (u.fotoPratontonUrl) {
        try { URL.revokeObjectURL(u.fotoPratontonUrl); } catch (e) { /* abaikan */ }
      }
      u.fotoBlob = blob;
      u.fotoPratontonUrl = URL.createObjectURL(blob);
      u.buangFoto = false;
      renderTab();
      tunjukToast("Gambar sedia disimpan. Tekan Simpan untuk mengekalkannya.", "info");
    }).catch(function (e) {
      u.ralatFoto = "Gagal memproses gambar: " + mesejRalat(e);
      renderTab();
      tunjukToast(u.ralatFoto, "ralat");
    });
  }

  function sahkanAtlet() {
    const u = state.atletUI;
    const m = u.medan;
    const ralat = [];
    const nama = String(m.nama || "").trim();
    if (!nama) ralat.push({ kunci: "medan:nama", mesej: "Nama penuh wajib diisi." });
    else if (nama.length < 2) ralat.push({ kunci: "medan:nama", mesej: "Nama penuh terlalu pendek." });
    const bib = String(m.bib || "").trim();
    if (!bib) {
      ralat.push({ kunci: "medan:bib", mesej: "Bib wajib diisi." });
    } else if (state.atlet.some(function (a) {
      return a.id !== u.id && String(a.bib || "").trim().toLowerCase() === bib.toLowerCase();
    })) {
      ralat.push({ kunci: "medan:bib", mesej: "Bib \"" + bib + "\" sudah digunakan oleh atlet lain." });
    }
    if (m.jantina !== "Lelaki" && m.jantina !== "Perempuan") {
      ralat.push({ kunci: "medan:jantina", mesej: "Sila pilih jantina." });
    }
    if (m.tarikhLahir) {
      const d = tarikhISOkeObj(m.tarikhLahir);
      if (!d) {
        ralat.push({ kunci: "medan:tarikhLahir", mesej: "Tarikh lahir tidak sah." });
      } else if (d.getTime() > Date.now()) {
        ralat.push({ kunci: "medan:tarikhLahir", mesej: "Tarikh lahir tidak boleh selepas hari ini." });
      } else if (new Date().getFullYear() - d.getFullYear() > 100) {
        ralat.push({ kunci: "medan:tarikhLahir", mesej: "Tarikh lahir terlalu lama (lebih 100 tahun)." });
      }
    }
    if (m.emel && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(m.emel).trim())) {
      ralat.push({ kunci: "medan:emel", mesej: "Format e-mel tidak sah." });
    }
    if (m.noTelefon && !/^[0-9+\-\s()]{7,20}$/.test(String(m.noTelefon).trim())) {
      ralat.push({ kunci: "medan:noTelefon", mesej: "No. telefon tidak sah (7–20 aksara digit)." });
    }
    MEDAN_ANTRO.forEach(function (f) {
      const mentah = u.antro[f.kunci] === undefined || u.antro[f.kunci] === null ? "" : String(u.antro[f.kunci]).trim();
      if (mentah === "") return;
      const n = angka(mentah);
      if (n === null) {
        ralat.push({ kunci: "antro:" + f.kunci, mesej: f.label + ": nilai mesti nombor." });
        return;
      }
      if (n < f.min || n > f.max) {
        ralat.push({ kunci: "antro:" + f.kunci, mesej: f.label + ": nilai mesti antara " + f.min + " dan " + f.max + " " + f.unit + "." });
      }
    });
    const tinggi = angka(u.antro.tinggiBerdiriCm);
    const duduk = angka(u.antro.tinggiDudukCm);
    if (tinggi !== null && duduk !== null && duduk >= tinggi) {
      ralat.push({ kunci: "antro:tinggiDudukCm", mesej: "Tinggi duduk mesti kurang daripada tinggi berdiri." });
    }
    if (!u.pdpa) {
      ralat.push({ kunci: "pdpa", mesej: "Sila tandakan persetujuan PDPA sebelum menyimpan biodata dan antropometri." });
    }
    return ralat;
  }

  function simpanAtlet() {
    const u = state.atletUI;
    const ralat = sahkanAtlet();
    u.ralat = ralat;
    u.ralatKunci = {};
    ralat.forEach(function (r) { u.ralatKunci[r.kunci] = true; });
    if (ralat.length) {
      renderTab();
      const kotak = $id("ralat-atlet");
      if (kotak) {
        try { kotak.focus(); } catch (e) { /* abaikan */ }
      }
      tunjukToast("Sila betulkan " + ralat.length + " ralat dalam borang atlet.", "ralat");
      return Promise.resolve();
    }
    const m = u.medan;
    const sediaAda = state.atlet.find(function (a) { return a.id === u.id; }) || null;
    const antro = {};
    MEDAN_ANTRO.forEach(function (f) {
      const n = angka(u.antro[f.kunci]);
      if (n !== null) antro[f.kunci] = n;
    });
    const acara = String(m.acara || "").trim();
    const atlet = Object.assign({}, sediaAda || {}, {
      id: u.id,
      bib: String(m.bib || "").trim(),
      nama: String(m.nama || "").trim(),
      jantina: m.jantina,
      tarikhLahir: m.tarikhLahir || null,
      acara: acara,
      events: acara ? acara.split(",").map(function (s) { return s.trim(); }).filter(Boolean) : [],
      pb: String(m.pb || "").trim(),
      bio: String(m.bio || "").trim(),
      institusi: String(m.institusi || "").trim(),
      emel: String(m.emel || "").trim(),
      noTelefon: String(m.noTelefon || "").trim(),
      persetujuanPDPA: true,
      tarikhPersetujuan: u.tarikhPersetujuan || hariIniISO(),
      antropometri: antro
    });
    if (atlet.tarikhLahir) {
      const umur = umurTahunPenuh(atlet.tarikhLahir);
      if (umur !== null) atlet.umur = umur;
    } else if (sediaAda && !sediaAda.tarikhLahir && sediaAda.umur !== undefined) {
      atlet.umur = sediaAda.umur;
    } else {
      delete atlet.umur;
    }
    const idx = state.atlet.findIndex(function (a) { return a.id === atlet.id; });
    if (idx >= 0) state.atlet[idx] = atlet;
    else state.atlet.unshift(atlet);

    let fotoOk = true;
    const kerjaFoto = [];
    if (u.fotoBlob) {
      const blobBaru = u.fotoBlob;
      kerjaFoto.push(dbPut(STOR_FOTO, atlet.id, blobBaru).then(function () {
        tetapkanFoto(atlet.id, blobBaru);
      }).catch(function () {
        fotoOk = false;
        tetapkanFoto(atlet.id, blobBaru);
      }));
    } else if (u.buangFoto) {
      kerjaFoto.push(dbDel(STOR_FOTO, atlet.id).then(function () {
        buangFotoState(atlet.id);
      }).catch(function () {
        fotoOk = false;
        buangFotoState(atlet.id);
      }));
    }

    return Promise.all(kerjaFoto).then(function () {
      return simpanKv("athletes", state.atlet);
    }).then(function (ok) {
      if (u.fotoPratontonUrl) {
        try { URL.revokeObjectURL(u.fotoPratontonUrl); } catch (e) { /* abaikan */ }
      }
      u.fotoPratontonUrl = null;
      u.fotoBlob = null;
      u.buangFoto = false;
      u.baru = false;
      u.ralat = [];
      u.ralatKunci = {};
      u.ralatFoto = "";
      simpanSettings();
      renderTab();
      if (!ok || !fotoOk) {
        tunjukToast("Data atlet disimpan dalam memori sahaja kerana storan gagal" + (state.dbRalat ? ": " + state.dbRalat : "."), "ralat");
      } else {
        tunjukToast("Biodata atlet disimpan.", "berjaya");
      }
    });
  }

  function konfirmPadamAtlet() {
    const u = state.atletUI;
    const a = state.atlet.find(function (x) { return x.id === u.id; });
    if (!a) {
      batalAtlet();
      return;
    }
    tunjukDialog({
      tajuk: "Padam atlet",
      mesej: "Padam " + (a.nama || "atlet ini") + " (bib " + (a.bib || "—") + ")? Biodata, antropometri dan gambar profil akan dipadam. Tindakan ini tidak boleh dipulihkan.",
      okLabel: "Padam atlet",
      bahaya: true,
      onOk: function () {
        denganSibuk(function () {
          state.atlet = state.atlet.filter(function (x) { return x.id !== a.id; });
          return dbDel(STOR_FOTO, a.id).catch(function () { return null; }).then(function () {
            buangFotoState(a.id);
            state.atletUI = ciptaAtletUI();
            return simpanKv("athletes", state.atlet);
          }).then(function (ok) {
            renderTab();
            tunjukToast(ok ? "Atlet dipadam." : "Atlet dipadam dalam memori sahaja (storan gagal).", ok ? "berjaya" : "ralat");
          });
        });
      }
    });
  }

  /* =====================================================================
     BAHAGIAN PELAN LARIAN
     ===================================================================== */
  function teksTajukPelan(plan) {
    if (!plan) return "";
    return (plan.adjustedFrom ? "Larasan · " : "") + "Pelan " + labelAcaraLarian(plan.goalRace) + " · " + formatTarikh(plan.raceDate, true);
  }

  function htmlAmaran(list) {
    const item = (Array.isArray(list) ? list : []).filter(Boolean);
    if (!item.length) return "";
    return '<div class="kotak-amaran" role="status"><strong>Amaran</strong><ul>' +
      item.map(function (x) { return "<li>" + esc(teksAmaran(x)) + "</li>"; }).join("") +
      "</ul></div>";
  }

  function teksAmaran(x) {
    if (typeof x === "string") return x;
    if (x && typeof x === "object") {
      return String(x.mesej || x.message || x.nota || x.text || JSON.stringify(x));
    }
    return String(x);
  }

  function htmlJadualPace(paces) {
    if (!paces) return '<p class="nota-kecil">Kadar latihan tidak tersedia.</p>';
    const baris = [
      ["easy", "Mudah", "Sesi mudah harian"],
      ["marathon", "Maraton", "Kadar lumba maraton"],
      ["threshold", "Ambang", "Tempo / ambang laktat"],
      ["interval", "Interval", "VO2maks"],
      ["repetition", "Ulangan", "Kelajuan dan ulangan"]
    ].map(function (z) {
      const k = z[0];
      const p = paces[k] || {};
      const sasaran = paces[k + "Target"] !== undefined ? paces[k + "Target"] : p[k + "Target"];
      const julat = p.min !== undefined && p.max !== undefined
        ? fmtPace(p.min) + " – " + fmtPace(p.max) : "—";
      return "<tr><th scope=\"row\" data-label=\"Zon\">" + esc(z[1]) +
        '<span class="nota-kecil nota-blok">' + esc(z[2]) + "</span></th>" +
        '<td data-label="Sasaran"><strong>' + esc(sasaran !== undefined ? fmtPace(sasaran) : "—") + "</strong></td>" +
        '<td data-label="Julat">' + esc(julat) + "</td></tr>";
    }).join("");
    return '<div class="jadual-balut"><table class="jadual jadual-responsif">' +
      '<thead><tr><th scope="col">Zon</th><th scope="col">Sasaran</th><th scope="col">Julat</th></tr></thead>' +
      "<tbody>" + baris + "</tbody></table></div>";
  }

  function htmlJadualRamalan(pred) {
    if (!pred) return "";
    const baris = [
      ["d5k", "5K"],
      ["d10k", "10K"],
      ["dHalf", "21.1K (Separuh Maraton)"],
      ["dMarathon", "42.2K (Maraton)"]
    ].map(function (x) {
      return "<tr><th scope=\"row\" data-label=\"Jarak\">" + esc(x[1]) + "</th>" +
        '<td data-label="Ramalan masa"><strong>' + esc(pred[x[0]] !== undefined ? fmtMasa(pred[x[0]]) : "—") + "</strong></td></tr>";
    }).join("");
    return '<div class="jadual-balut"><table class="jadual jadual-responsif">' +
      '<thead><tr><th scope="col">Jarak</th><th scope="col">Ramalan masa</th></tr></thead>' +
      "<tbody>" + baris + "</tbody></table></div>";
  }

  function htmlFasaChips(phases) {
    if (!Array.isArray(phases) || !phases.length) return "";
    return "<h4>Fasa pelan</h4><ul class=\"senarai-fasa\">" +
      phases.map(function (p, i) {
        return '<li class="warna-' + ((i % 5) + 1) + " " + kelasFasa(p.name) + '"><strong>' + esc(p.name || "Fasa") + "</strong> · Minggu " +
          esc(p.startWeek) + "–" + esc(p.endWeek) + " · " + esc(p.weeks) + " minggu</li>";
      }).join("") + "</ul>";
  }

  function htmlBarisSesi(s) {
    if (!s || typeof s !== "object") return "";
    const jenis = s.type || "easy";
    const label = JENIS_SESI[jenis] || jenis;
    const meta = [];
    const hari = namaHari(s.day);
    if (hari) meta.push(hari);
    if (s.date) meta.push(formatTarikh(s.date, true));
    if (s.distanceKm !== undefined && s.distanceKm !== null) meta.push(fmtKm(s.distanceKm) + " km");
    if (s.paceTarget !== undefined && s.paceTarget !== null) meta.push(fmtPace(s.paceTarget));
    if (s.paceZoneLabel) meta.push(String(s.paceZoneLabel));
    return '<li class="sesi">' +
      '<div class="sesi-kepala">' +
      '<span class="lencana lencana-' + esc(idSelamat(jenis)) + '">' + esc(label) + "</span>" +
      '<span class="sesi-tajuk">' + esc(s.title || label) + "</span>" +
      (s.status === "missed" ? '<span class="lencana lencana-amaran">Tertinggal</span>' : "") +
      "</div>" +
      '<p class="sesi-meta">' + esc(meta.join(" · ")) + "</p>" +
      (s.description ? '<p class="sesi-keterangan">' + esc(s.description) + "</p>" : "") +
      "</li>";
  }

  function htmlAkordionPelan(plan, awalan) {
    const minggu = Array.isArray(plan && plan.weeks) ? plan.weeks : [];
    if (!minggu.length) return '<p class="kosong">Tiada minggu dalam pelan ini.</p>';
    return minggu.map(function (w) {
      const kunci = awalan + "|" + plan.id + "|w" + w.weekNo;
      const buka = !!state.buka[kunci];
      const sesi = Array.isArray(w.sessions) ? w.sessions : [];
      const adaLumba = sesi.some(function (s) { return s && s.type === "race"; });
      const kelas = ["minggu"];
      if (kelasFasa(w.phase)) kelas.push(kelasFasa(w.phase));
      if (adaLumba) kelas.push("minggu-perlumbaan");
      if (w.isCutback) kelas.push("minggu-cutback");
      if (w.phase === "Taper") kelas.push("minggu-taper");
      const lencana = [];
      if (w.phase) lencana.push('<span class="lencana lencana-fasa ' + kelasFasa(w.phase) + '">' + esc(w.phase) + "</span>");
      if (w.phase === "Taper") lencana.push('<span class="lencana lencana-taper">Taper</span>');
      if (w.isCutback) lencana.push('<span class="lencana lencana-pulih">Minggu pemulihan</span>');
      if (adaLumba) lencana.push('<span class="lencana lencana-lumba">Minggu perlumbaan</span>');
      const idPanel = "panel-" + idSelamat(kunci);
      return '<section class="' + kelas.join(" ") + '">' +
        '<h4 class="minggu-tajuk">' +
        '<button type="button" class="akordion-kepala" data-action="toggle-akordion" data-kunci="' + esc(kunci) + '"' +
        ' aria-expanded="' + (buka ? "true" : "false") + '" aria-controls="' + idPanel + '">' +
        '<span class="minggu-nama">Minggu ' + esc(w.weekNo) + "</span>" +
        '<span class="minggu-meta">' + esc(julatTarikh(w.startDate, w.endDate)) + " · " + esc(w.phase || "") + " · " + esc(fmtKm(w.targetKm)) + " km</span>" +
        '<span class="minggu-lencana">' + lencana.join("") + "</span>" +
        '<span class="chevron" aria-hidden="true"></span></button></h4>' +
        '<div class="akordion-panel" id="' + idPanel + '"' + (buka ? "" : " hidden") + ">" +
        (w.focus ? '<p class="minggu-fokus">' + esc(w.focus) + "</p>" : "") +
        (sesi.length
          ? '<ul class="senarai-sesi">' + sesi.map(htmlBarisSesi).join("") + "</ul>"
          : '<p class="kosong">Tiada sesi direkod untuk minggu ini.</p>') +
        "</div></section>";
    }).join("");
  }

  function htmlHasilPelan(plan, opsyen) {
    const o = opsyen || {};
    return '<section class="panel" aria-labelledby="tajuk-hasil-pelan">' +
      '<div class="panel-kepala">' +
      '<h2 id="tajuk-hasil-pelan">' + esc(teksTajukPelan(plan)) + "</h2>" +
      '<div class="tindakan">' +
      (o.simpan ? '<button type="button" class="btn btn-primary" data-action="' + esc(o.simpan.aksi) + '">' + esc(o.simpan.label) + "</button>" : "") +
      '<button type="button" class="btn" data-action="hantar-sheet" data-jenis="Larian">Hantar ke Sheet</button>' +
      "</div>" +
      "</div>" +
      htmlAmaran(plan.warnings) +
      '<div class="grid-stat">' +
      '<div class="stat"><span class="stat-label">VDOT</span><span class="stat-nilai">' + esc(fmt(plan.vdot, 1)) + '</span><span class="stat-nota">Anggaran kecergasan aerobik</span></div>' +
      '<div class="stat"><span class="stat-label">Acara sasaran</span><span class="stat-nilai stat-nilai-kecil">' + esc(labelAcaraLarian(plan.goalRace)) + '</span><span class="stat-nota">' + esc(formatTarikh(plan.raceDate)) + "</span></div>" +
      '<div class="stat"><span class="stat-label">Tempoh pelan</span><span class="stat-nilai stat-nilai-kecil">' + esc(plan.weeksTotal) + ' minggu</span><span class="stat-nota">' + esc(formatTarikh(plan.startDate, true)) + " – " + esc(formatTarikh(plan.raceDate, true)) + "</span></div>" +
      '<div class="stat"><span class="stat-label">Puncak mingguan</span><span class="stat-nilai stat-nilai-kecil">' + esc(fmtKm(plan.summary && plan.summary.peakWeeklyKm)) + ' km</span><span class="stat-nota">Jumlah ' + esc(fmtKm(plan.summary && plan.summary.totalKm)) + " km</span></div>" +
      "</div>" +
      '<div class="grid-dua">' +
      "<div><h3>Kadar latihan</h3>" + htmlJadualPace(plan.paces) + "</div>" +
      "<div><h3>Ramalan masa perlumbaan</h3>" + htmlJadualRamalan(plan.predicted) + htmlFasaChips(plan.summary && plan.summary.phases) + "</div>" +
      "</div>" +
      "<h3>Minggu latihan</h3>" +
      '<p class="nota-kecil">Tekan minggu untuk melihat semua sesi (lencana jenis, tajuk, jarak, kadar dan keterangan).</p>' +
      '<div class="senarai-minggu">' + htmlAkordionPelan(plan, o.awalan || "p") + "</div>" +
      "</section>" + htmlPanelHantarSheet("Larian");
  }

  function htmlSenaraiPelanDisimpan() {
    if (!state.pelan.length) {
      return '<section class="panel" aria-labelledby="tajuk-pelan-disimpan">' +
        '<h2 id="tajuk-pelan-disimpan">Pelan disimpan</h2>' +
        '<p class="kosong">Belum ada pelan disimpan. Bina pelan di atas dan tekan "Simpan pelan".</p></section>';
    }
    const senarai = state.pelan.map(function (p) {
      const tarikhSimpan = p.createdAt ? String(p.createdAt).slice(0, 10) : "";
      return '<li class="kad-pelan">' +
        '<div class="kad-pelan-isi">' +
        '<span class="kad-nama">' + esc(teksTajukPelan(p)) + "</span>" +
        '<span class="kad-meta">VDOT ' + esc(fmt(p.vdot, 1)) + " · " + esc(p.weeksTotal) + " minggu · puncak " + esc(fmtKm(p.summary && p.summary.peakWeeklyKm)) + " km" + (p.adjustedFrom ? " · larasan" : "") + "</span>" +
        '<span class="kad-meta">Disimpan: ' + esc(tarikhSimpan ? formatTarikh(tarikhSimpan, true) : "—") + " · " + esc(p.id) + "</span>" +
        "</div>" +
        '<div class="kad-pelan-tindakan">' +
        '<button type="button" class="btn btn-kecil" data-action="lihat-pelan" data-id="' + esc(p.id) + '">Lihat</button>' +
        '<button type="button" class="btn btn-kecil" data-action="laras-pelan" data-id="' + esc(p.id) + '">Laras</button>' +
        "</div></li>";
    }).join("");
    return '<section class="panel" aria-labelledby="tajuk-pelan-disimpan">' +
      '<h2 id="tajuk-pelan-disimpan">Pelan disimpan (' + esc(state.pelan.length) + ")</h2>" +
      '<ul class="senarai-pelan">' + senarai + "</ul></section>";
  }

  function htmlTabPelan() {
    const f = state.pelanForm;
    const E = enjin();
    return (E ? "" : '<div class="kotak-amaran" role="alert"><strong>Enjin latihan tidak dimuatkan</strong><p>window.AthleteEngine tidak ditemui. Penjanaan pelan tidak tersedia sehingga skrip enjin dimuatkan.</p></div>') +
      '<section class="panel" aria-labelledby="tajuk-borang-pelan">' +
      '<h2 id="tajuk-borang-pelan">Bina pelan larian</h2>' +
      '<p class="nota-kecil">Pelan bermula hari ini (' + esc(formatTarikh(hariIniISO())) + ") dan berakhir pada tarikh perlumbaan. Tarikh mula digunakan untuk menjana tarikh setiap sesi.</p>" +
      '<form id="borang-pelan" class="borang" novalidate>' +
      '<div class="grid-2">' +
      '<div class="medan"><label for="pelan-acara">Acara sasaran</label>' +
      '<select id="pelan-acara" data-borang="pelan" data-medan="goalRace">' +
      ACARA_LARIAN.map(function (a) {
        return '<option value="' + esc(a[0]) + '"' + (a[0] === f.goalRace ? " selected" : "") + ">" + esc(a[1]) + "</option>";
      }).join("") + "</select></div>" +
      '<div class="medan"><label for="pelan-tarikh">Tarikh perlumbaan</label>' +
      '<input id="pelan-tarikh" type="date" value="' + esc(f.raceDate) + '" data-borang="pelan" data-medan="raceDate"></div>' +
      '<div class="medan"><label for="pelan-km">Jarak mingguan semasa (km)</label>' +
      '<input id="pelan-km" type="number" inputmode="decimal" step="0.5" min="5" max="250" value="' + esc(f.currentWeeklyKm) + '" data-borang="pelan" data-medan="currentWeeklyKm"></div>' +
      '<div class="medan"><label for="pelan-hari">Hari seminggu</label>' +
      '<select id="pelan-hari" data-borang="pelan" data-medan="daysPerWeek">' + pilihanHari(f.daysPerWeek, 3, 7) + "</select></div>" +
      "</div>" +
      '<fieldset class="kumpulan-mod"><legend>Asas kadar latihan</legend>' +
      '<label class="semak-rad"><input type="radio" name="mod-pelan" value="lumba" data-tukar-mod="1"' + (f.mod === "lumba" ? " checked" : "") + "> <span>Keputusan lumba terkini</span></label>" +
      '<div id="kumpulan-lumba" class="grid-2 sub-kumpulan"' + (f.mod === "lumba" ? "" : " hidden") + ">" +
      '<div class="medan"><label for="pelan-jarak">Jarak lumba (km)</label>' +
      '<input id="pelan-jarak" type="number" inputmode="decimal" step="0.01" min="1" max="200" placeholder="cth. 10" value="' + esc(f.jarakLumba) + '" data-borang="pelan" data-medan="jarakLumba"></div>' +
      '<div class="medan"><label for="pelan-masa">Masa lumba (mm:ss atau h:mm:ss)</label>' +
      '<input id="pelan-masa" type="text" inputmode="numeric" autocomplete="off" placeholder="cth. 49:30 atau 1:45:00" value="' + esc(f.masaLumba) + '" data-borang="pelan" data-medan="masaLumba"></div>' +
      "</div>" +
      '<label class="semak-rad"><input type="radio" name="mod-pelan" value="mudah" data-tukar-mod="1"' + (f.mod === "mudah" ? " checked" : "") + "> <span>Kadar mudah (min/km)</span></label>" +
      '<div id="kumpulan-mudah" class="grid-2 sub-kumpulan"' + (f.mod === "mudah" ? "" : " hidden") + ">" +
      '<div class="medan"><label for="pelan-pace">Kadar mudah (min/km)</label>' +
      '<input id="pelan-pace" type="text" inputmode="numeric" autocomplete="off" placeholder="cth. 5:14" value="' + esc(f.paceMudah) + '" data-borang="pelan" data-medan="paceMudah"></div>' +
      "</div></fieldset>" +
      '<div class="ralat-borang" id="ralat-pelan" role="alert" tabindex="-1"' + (state.ralatPelan ? "" : " hidden") + ">" + esc(state.ralatPelan) + "</div>" +
      '<div class="tindakan"><button type="submit" class="btn btn-primary">Bina pelan</button></div>' +
      "</form></section>" +
      (state.pelanSemasa ? htmlHasilPelan(state.pelanSemasa, {
        simpan: { aksi: "simpan-pelan", label: "Simpan pelan" },
        awalan: "p"
      }) : "") +
      htmlSenaraiPelanDisimpan();
  }

  function tetapkanRalatPelan(mesej) {
    state.ralatPelan = mesej;
    renderTab();
    const el = $id("ralat-pelan");
    if (el) {
      try { el.focus(); } catch (e) { /* abaikan */ }
    }
    tunjukToast(mesej, "ralat");
  }

  function binaPelan() {
    const E = enjin();
    if (!E || typeof E.buildRunningPlan !== "function" || typeof E.parseTime !== "function") {
      tetapkanRalatPelan("Enjin latihan tidak lengkap. Muat semula app.");
      return;
    }
    const f = state.pelanForm;
    const ralat = [];
    const goalRace = f.goalRace;
    if (!["5K", "10K", "HM", "M"].some(function (x) { return x === goalRace; })) ralat.push("Sila pilih acara sasaran.");
    const raceDate = String(f.raceDate || "").trim();
    if (!raceDate || !tarikhISOkeObj(raceDate)) ralat.push("Sila pilih tarikh perlumbaan yang sah.");
    const km = angka(f.currentWeeklyKm);
    if (km === null || km <= 0) ralat.push("Jarak mingguan semasa mesti nombor positif (km).");
    const hari = Number(f.daysPerWeek);
    if (!(hari >= 3 && hari <= 7)) ralat.push("Hari seminggu mesti antara 3 dan 7.");
    const startDate = hariIniISO();
    if (raceDate && tarikhISOkeObj(raceDate) && raceDate <= startDate) {
      ralat.push("Tarikh perlumbaan mesti selepas tarikh mula (hari ini, " + formatTarikh(startDate) + ").");
    }
    let recentRace = null;
    let easyPaceSecPerKm = null;
    if (f.mod === "lumba") {
      const jarak = angka(f.jarakLumba);
      const masaTeks = String(f.masaLumba || "").trim();
      if (jarak === null || jarak <= 0) ralat.push("Jarak lumba mesti nombor positif (km).");
      const masa = masaTeks ? E.parseTime(masaTeks) : null;
      if (!masaTeks || masa === null) {
        ralat.push("Masa lumba tidak sah. Gunakan format mm:ss (cth. 49:30) atau h:mm:ss (cth. 1:45:00).");
      } else if (masa <= 0) {
        ralat.push("Masa lumba mesti lebih daripada sifar.");
      } else if (jarak !== null && jarak > 0) {
        recentRace = { distanceKm: jarak, timeSec: masa };
      }
    } else {
      const pace = parsePace(f.paceMudah);
      if (pace === null) ralat.push("Kadar mudah tidak sah. Gunakan format min:saat (cth. 5:14).");
      else easyPaceSecPerKm = pace;
    }
    if (ralat.length) {
      tetapkanRalatPelan(ralat.join(" "));
      return;
    }
    let plan;
    try {
      plan = E.buildRunningPlan({
        goalRace: goalRace,
        raceDate: raceDate,
        startDate: startDate,
        currentWeeklyKm: km,
        daysPerWeek: hari,
        recentRace: recentRace,
        easyPaceSecPerKm: easyPaceSecPerKm
      });
    } catch (e) {
      tetapkanRalatPelan("Ralat semasa membina pelan: " + mesejRalat(e));
      return;
    }
    if (!plan || plan.error) {
      tetapkanRalatPelan(plan && plan.error ? String(plan.error) : "Enjin tidak dapat membina pelan dengan input ini.");
      return;
    }
    state.ralatPelan = "";
    state.pelanSemasa = plan;
    state.sync.hantar = null;
    state.sync.ralatHantar = "";
    state.buka = {};
    renderTab();
    tunjukToast("Pelan " + plan.weeksTotal + " minggu berjaya dibina.", "berjaya");
    const hasil = $id("tajuk-hasil-pelan");
    if (hasil && typeof hasil.scrollIntoView === "function") {
      try { hasil.scrollIntoView({ block: "start" }); } catch (e) { /* abaikan */ }
    }
  }

  function lihatPelan(id) {
    const p = state.pelan.find(function (x) { return x.id === id; });
    if (!p) return;
    state.pelanSemasa = salinanJSON(p);
    state.sync.hantar = null;
    state.sync.ralatHantar = "";
    state.buka = {};
    state.ralatPelan = "";
    state.tab = "pelan";
    simpanSettings();
    renderTab();
  }

  function bukaLarasUntuk(id) {
    state.laras.pelanId = id;
    state.laras.tertinggal = {};
    state.laras.hasil = null;
    state.ralatLaras = "";
    if (!tarikhISOkeObj(state.laras.hariIni)) state.laras.hariIni = hariIniISO();
    state.tab = "laras";
    simpanSettings();
    renderTab();
  }

  function simpanPelanKeStoran(plan, mesej) {
    if (!plan) return Promise.resolve();
    const idx = state.pelan.findIndex(function (p) { return p.id === plan.id; });
    const salinan = salinanJSON(plan);
    if (idx >= 0) state.pelan[idx] = salinan;
    else state.pelan.unshift(salinan);
    return simpanKv("plans", state.pelan).then(function (ok) {
      renderTab();
      tunjukToast(ok ? (mesej || "Pelan disimpan.") : "Pelan disimpan dalam memori sahaja (storan gagal" + (state.dbRalat ? ": " + state.dbRalat : "") + ").", ok ? "berjaya" : "ralat");
    });
  }

  /* =====================================================================
     TAB LARAS PELAN
     ===================================================================== */
  function sesiLayak(w, hariIni) {
    const had = String(hariIni || "").slice(0, 10);
    const sesi = w && Array.isArray(w.sessions) ? w.sessions : [];
    return sesi.filter(function (s) {
      if (!s) return false;
      if (s.date) return String(s.date).slice(0, 10) <= had;
      if (w.endDate) return String(w.endDate).slice(0, 10) <= had;
      return false;
    });
  }

  function htmlSenaraiLarasSesi(plan, hariIni) {
    if (!plan) return "";
    const senarai = (plan.weeks || []).map(function (w) {
      return { w: w, sesi: sesiLayak(w, hariIni) };
    }).filter(function (x) { return x.sesi.length; });
    if (!senarai.length) {
      return '<p class="kosong">Tiada sesi pada atau sebelum ' + esc(formatTarikh(hariIni)) +
        '. Laraskan "Tarikh hari ini" ke tarikh yang lebih lewat untuk menandakan sesi sebagai tertinggal.</p>';
    }
    const tick = state.laras.tertinggal || {};
    return senarai.map(function (x) {
      const w = x.w;
      const sesi = x.sesi;
      const semua = sesi.length > 0 && sesi.every(function (s) { return !!tick[s.id]; });
      const labelTombol = (semua ? "Nyah-tick" : "Tick") + " semua sesi minggu " + w.weekNo;
      return '<div class="minggu-laras">' +
        '<div class="minggu-laras-kepala">' +
        '<span class="minggu-nama">Minggu ' + esc(w.weekNo) + "</span>" +
        '<span class="minggu-meta">' + esc(julatTarikh(w.startDate, w.endDate)) + " · " + esc(w.phase || "") + " · " + esc(sesi.length) + " sesi</span>" +
        '<button type="button" class="btn btn-kecil" data-action="tick-minggu" data-minggu="' + esc(w.weekNo) + '">' + esc(labelTombol) + "</button>" +
        "</div>" +
        '<ul class="senarai-semak-sesi">' +
        sesi.map(function (s) {
          return "<li><label class=\"semak-sesi\">" +
            '<input type="checkbox" data-tick-sesi="1" data-id="' + esc(s.id) + '"' + (tick[s.id] ? " checked" : "") + ">" +
            '<span class="semak-sesi-isi">' +
            '<span class="semak-sesi-tajuk">' + esc(s.title || JENIS_SESI[s.type] || s.type || "Sesi") + "</span>" +
            '<span class="semak-sesi-meta">' + esc(s.date ? formatTarikh(s.date, true) : "—") + " · " +
            esc(JENIS_SESI[s.type] || s.type || "") + " · " + esc(fmtKm(s.distanceKm)) + " km" +
            (s.paceTarget ? " · " + esc(fmtPace(s.paceTarget)) : "") + "</span></span>" +
            (s.status === "missed" ? '<span class="lencana lencana-amaran">Tertinggal</span>' : "") +
            "</label></li>";
        }).join("") +
        "</ul></div>";
    }).join("");
  }

  function htmlHasilLaras(h) {
    const plan = h.plan;
    const s = h.summary || {};
    const perubahan = Array.isArray(h.changes) ? h.changes : [];
    return '<section class="panel" aria-labelledby="tajuk-hasil-laras">' +
      '<div class="panel-kepala">' +
      '<h2 id="tajuk-hasil-laras">Hasil larasan</h2>' +
      '<div class="tindakan">' +
      (h.disimpan ? '<span class="lencana lencana-pdpa">Disimpan</span>' : "") +
      '<button type="button" class="btn btn-primary" data-action="simpan-larasan">Simpan pelan larasan</button>' +
      "</div></div>" +
      '<div class="grid-stat">' +
      '<div class="stat"><span class="stat-label">Sesi tertinggal</span><span class="stat-nilai">' + esc(s.missedCount !== undefined ? s.missedCount : "—") + "</span></div>" +
      '<div class="stat"><span class="stat-label">Jarak tertinggal</span><span class="stat-nilai stat-nilai-kecil">' + esc(fmtKm(s.missedKm)) + " km</span></div>" +
      '<div class="stat"><span class="stat-label">Diagihkan semula</span><span class="stat-nilai stat-nilai-kecil">' + esc(fmtKm(s.redistributedKm)) + " km</span></div>" +
      '<div class="stat"><span class="stat-label">Dibuang</span><span class="stat-nilai stat-nilai-kecil">' + esc(fmtKm(s.droppedKm)) + " km</span></div>" +
      "</div>" +
      htmlAmaran(plan.warnings) +
      "<h3>Perubahan mengikut minggu</h3>" +
      (perubahan.length
        ? '<div class="jadual-balut"><table class="jadual jadual-responsif">' +
        '<thead><tr><th scope="col">Minggu</th><th scope="col">Sebelum</th><th scope="col">Selepas</th><th scope="col">Ditambah</th><th scope="col">Nota</th></tr></thead><tbody>' +
        perubahan.map(function (c) {
          return "<tr><th scope=\"row\" data-label=\"Minggu\">Minggu " + esc(c.weekNo) + "</th>" +
            '<td data-label="Sebelum">' + esc(fmtKm(c.beforeKm)) + " km</td>" +
            '<td data-label="Selepas">' + esc(fmtKm(c.afterKm)) + " km</td>" +
            '<td data-label="Ditambah">+' + esc(fmtKm(c.addedKm)) + " km</td>" +
            '<td data-label="Nota">' + esc(c.note || "—") + "</td></tr>";
        }).join("") + "</tbody></table></div>"
        : '<p class="kosong">Tiada minggu dilanjutkan.</p>') +
      "<h3>Pelan larasan</h3>" +
      '<p class="nota-kecil">Pelan ini belum disimpan. Tekan "Simpan pelan larasan" untuk menyimpannya ke senarai pelan.</p>' +
      '<div class="senarai-minggu">' + htmlAkordionPelan(plan, "l") + "</div>" +
      "</section>";
  }

  function htmlTabLaras() {
    if (!state.pelan.length) {
      return '<section class="panel" aria-labelledby="tajuk-laras-kosong">' +
        '<h2 id="tajuk-laras-kosong">Laras pelan</h2>' +
        '<p class="kosong">Tiada pelan tersimpan. Pergi ke tab Pelan Larian untuk membina dan menyimpan pelan terlebih dahulu.</p>' +
        '<button type="button" class="btn btn-primary" data-action="tab" data-tab="pelan">Buka Pelan Larian</button>' +
        "</section>";
    }
    const laras = state.laras;
    if (!laras.pelanId || !state.pelan.some(function (p) { return p.id === laras.pelanId; })) {
      laras.pelanId = state.pelan[0].id;
    }
    const plan = state.pelan.find(function (p) { return p.id === laras.pelanId; });
    const hariIni = tarikhISOkeObj(laras.hariIni) ? laras.hariIni : hariIniISO();
    const adaTick = Object.keys(laras.tertinggal || {}).length > 0;
    return '<section class="panel" aria-labelledby="tajuk-laras">' +
      '<h2 id="tajuk-laras">Laras pelan</h2>' +
      '<p class="nota-kecil">Tandakan sesi yang tertinggal. Enjin akan mengagihkan semula jarak ke minggu yang boleh diubah (maksimum +10% seminggu, bukan fasa Taper atau minggu perlumbaan).</p>' +
      '<div class="grid-2">' +
      '<div class="medan"><label for="laras-pelan">Pelan tersimpan</label>' +
      '<select id="laras-pelan" data-borang="laras" data-medan="pelanId">' +
      state.pelan.map(function (p) {
        return '<option value="' + esc(p.id) + '"' + (p.id === laras.pelanId ? " selected" : "") + ">" +
          esc(teksTajukPelan(p)) + (p.adjustedFrom ? " (larasan)" : "") + "</option>";
      }).join("") + "</select></div>" +
      '<div class="medan"><label for="laras-tarikh">Tarikh hari ini</label>' +
      '<input id="laras-tarikh" type="date" value="' + esc(hariIni) + '" data-borang="laras" data-medan="hariIni"></div>' +
      "</div>" +
      '<div id="laras-senarai">' + htmlSenaraiLarasSesi(plan, hariIni) + "</div>" +
      (state.ralatLaras ? '<div class="ralat-borang" id="ralat-laras" role="alert" tabindex="-1">' + esc(state.ralatLaras) + "</div>" : "") +
      '<div class="tindakan tindakan-jarak">' +
      '<button type="button" class="btn btn-primary" data-action="bina-larasan">Bina semula pelan</button>' +
      '<button type="button" class="btn btn-kecil" id="btn-kosong-tick" data-action="kosong-tick"' + (adaTick ? "" : " hidden") + ">Kosongkan semua tick</button>" +
      "</div></section>" +
      (laras.hasil ? htmlHasilLaras(laras.hasil) : "");
  }

  function ralatLaras(mesej) {
    state.ralatLaras = mesej;
    renderTab();
    const el = $id("ralat-laras");
    if (el) {
      try { el.focus(); } catch (e) { /* abaikan */ }
    }
    tunjukToast(mesej, "ralat");
  }

  function binaLarasan() {
    const E = enjin();
    const laras = state.laras;
    const plan = state.pelan.find(function (p) { return p.id === laras.pelanId; });
    if (!plan) {
      ralatLaras("Pilih pelan tersimpan terlebih dahulu.");
      return;
    }
    if (!E || typeof E.adjustPlanForMissed !== "function") {
      ralatLaras("Enjin latihan tidak tersedia. Muat semula app.");
      return;
    }
    const hariIni = tarikhISOkeObj(laras.hariIni) ? laras.hariIni : hariIniISO();
    const layakId = {};
    (plan.weeks || []).forEach(function (w) {
      sesiLayak(w, hariIni).forEach(function (s) { layakId[s.id] = true; });
    });
    const missedIds = Object.keys(laras.tertinggal || {}).filter(function (id) { return layakId[id]; });
    if (!missedIds.length) {
      ralatLaras("Tick sekurang-kurangnya satu sesi yang tertinggal sebelum membina semula pelan.");
      return;
    }
    let hasil;
    try {
      hasil = E.adjustPlanForMissed(plan, missedIds, hariIni);
    } catch (e) {
      ralatLaras("Ralat semasa melaras pelan: " + mesejRalat(e));
      return;
    }
    if (!hasil || !hasil.plan) {
      ralatLaras(hasil && hasil.error ? String(hasil.error) : "Enjin tidak dapat melaras pelan.");
      return;
    }
    state.ralatLaras = "";
    laras.hasil = {
      asalId: plan.id,
      plan: hasil.plan,
      changes: Array.isArray(hasil.changes) ? hasil.changes : [],
      summary: hasil.summary || {},
      hariIni: hariIni,
      disimpan: false
    };
    state.buka = {};
    renderTab();
    tunjukToast("Pelan larasan berjaya dibina.", "berjaya");
    const el = $id("tajuk-hasil-laras");
    if (el && typeof el.scrollIntoView === "function") {
      try { el.scrollIntoView({ block: "start" }); } catch (e) { /* abaikan */ }
    }
  }

  function simpanLarasan() {
    const h = state.laras.hasil;
    if (!h || !h.plan) return Promise.resolve();
    h.disimpan = true;
    return simpanPelanKeStoran(h.plan, "Pelan larasan disimpan.");
  }

  function kemasKiniSenaraiLarasSesi(fokusId) {
    const plan = state.pelan.find(function (p) { return p.id === state.laras.pelanId; });
    const kotak = $id("laras-senarai");
    if (!plan || !kotak) return;
    kotak.innerHTML = htmlSenaraiLarasSesi(plan, tarikhISOkeObj(state.laras.hariIni) ? state.laras.hariIni : hariIniISO());
    const btnKosong = $id("btn-kosong-tick");
    if (btnKosong) btnKosong.hidden = !Object.keys(state.laras.tertinggal || {}).length;
    if (fokusId) fokusSemakSesi(fokusId);
  }

  function fokusSemakSesi(id) {
    const el = document.querySelector('#laras-senarai input[data-tick-sesi][data-id="' + String(id).replace(/["\\]/g, "\\$&") + '"]');
    if (el) {
      try { el.focus(); } catch (e) { /* abaikan */ }
    }
  }

  function tickMinggu(minggu) {
    const plan = state.pelan.find(function (p) { return p.id === state.laras.pelanId; });
    if (!plan) return;
    const hariIni = tarikhISOkeObj(state.laras.hariIni) ? state.laras.hariIni : hariIniISO();
    const w = (plan.weeks || []).find(function (x) { return Number(x.weekNo) === Number(minggu); });
    if (!w) return;
    const sesi = sesiLayak(w, hariIni);
    if (!sesi.length) return;
    const tick = state.laras.tertinggal;
    const semua = sesi.every(function (s) { return !!tick[s.id]; });
    sesi.forEach(function (s) {
      if (semua) delete tick[s.id];
      else tick[s.id] = true;
    });
    if (state.laras.hasil) {
      state.laras.hasil = null;
      renderTab();
      const btn = document.querySelector('[data-action="tick-minggu"][data-minggu="' + String(minggu) + '"]');
      if (btn) {
        try { btn.focus(); } catch (e) { /* abaikan */ }
      }
    } else {
      kemasKiniSenaraiLarasSesi();
      const btn2 = document.querySelector('[data-action="tick-minggu"][data-minggu="' + String(minggu) + '"]');
      if (btn2) {
        try { btn2.focus(); } catch (e) { /* abaikan */ }
      }
    }
  }

  function kosongkanTick() {
    state.laras.tertinggal = {};
    if (state.laras.hasil) {
      state.laras.hasil = null;
      renderTab();
    } else {
      kemasKiniSenaraiLarasSesi();
    }
  }

  /* =====================================================================
     TAB MUSIM
     ===================================================================== */
  function htmlTabMusim() {
    const f = state.musimForm;
    const E = enjin();
    return (E ? "" : '<div class="kotak-amaran" role="alert"><strong>Enjin latihan tidak dimuatkan</strong><p>window.AthleteEngine tidak ditemui. Penjanaan musim tidak tersedia sehingga skrip enjin dimuatkan.</p></div>') +
      '<section class="panel" aria-labelledby="tajuk-borang-musim">' +
      '<h2 id="tajuk-borang-musim">Bina musim latihan</h2>' +
      '<p class="nota-kecil">Musim bermula hari ini (' + esc(formatTarikh(hariIniISO())) + "). Jika tarikh acara dikosongkan, musim penyelenggaraan 12 minggu dijana.</p>" +
      '<form id="borang-musim" class="borang" novalidate>' +
      '<div class="grid-2">' +
      '<div class="medan"><label for="musim-sukan">Sukan</label>' +
      '<select id="musim-sukan" data-borang="musim" data-medan="sport">' +
      SUKAN.map(function (s) {
        return '<option value="' + esc(s.id) + '"' + (s.id === f.sport ? " selected" : "") + ">" + esc(s.label) + "</option>";
      }).join("") + "</select></div>" +
      '<div class="medan"><label for="musim-acara">Acara</label>' +
      '<select id="musim-acara" data-borang="musim" data-medan="event">' + pilihanAcara(f.sport, f.event) + "</select></div>" +
      '<div class="medan"><label for="musim-tahap">Tahap</label>' +
      '<select id="musim-tahap" data-borang="musim" data-medan="level">' +
      TAHAP.map(function (t) {
        return '<option value="' + esc(t[0]) + '"' + (t[0] === f.level ? " selected" : "") + ">" + esc(t[1]) + "</option>";
      }).join("") + "</select></div>" +
      '<div class="medan"><label for="musim-jam">Jam seminggu</label>' +
      '<input id="musim-jam" type="number" inputmode="decimal" step="0.5" min="1" max="40" value="' + esc(f.hoursPerWeek) + '" data-borang="musim" data-medan="hoursPerWeek"></div>' +
      '<div class="medan"><label for="musim-hari">Hari seminggu</label>' +
      '<select id="musim-hari" data-borang="musim" data-medan="daysPerWeek">' + pilihanHari(f.daysPerWeek, 2, 7) + "</select></div>" +
      '<div class="medan"><label for="musim-tarikh">Tarikh acara <span class="nota-kecil">(pilihan)</span></label>' +
      '<input id="musim-tarikh" type="date" value="' + esc(f.eventDate) + '" data-borang="musim" data-medan="eventDate"></div>' +
      "</div>" +
      '<div class="ralat-borang" id="ralat-musim" role="alert" tabindex="-1"' + (state.ralatMusim ? "" : " hidden") + ">" + esc(state.ralatMusim) + "</div>" +
      '<div class="tindakan"><button type="submit" class="btn btn-primary">Bina musim</button></div>' +
      "</form></section>" +
      (state.musimSemasa ? htmlHasilMusim(state.musimSemasa) : "");
  }

  function tetapkanRalatMusim(mesej) {
    state.ralatMusim = mesej;
    renderTab();
    const el = $id("ralat-musim");
    if (el) {
      try { el.focus(); } catch (e) { /* abaikan */ }
    }
    tunjukToast(mesej, "ralat");
  }

  function binaMusim() {
    const E = enjin();
    if (!E || typeof E.buildSeason !== "function") {
      tetapkanRalatMusim("Enjin latihan tidak tersedia. Muat semula app.");
      return;
    }
    const f = state.musimForm;
    const jam = angka(f.hoursPerWeek);
    if (jam === null || jam <= 0) {
      tetapkanRalatMusim("Jam seminggu mesti nombor positif.");
      return;
    }
    if (jam < 1 || jam > 40) {
      tetapkanRalatMusim("Jam seminggu mesti antara 1 dan 40 jam.");
      return;
    }
    const hari = Number(f.daysPerWeek);
    if (!(hari >= 2 && hari <= 7)) {
      tetapkanRalatMusim("Hari seminggu mesti antara 2 dan 7.");
      return;
    }
    const eventDate = String(f.eventDate || "").trim() || null;
    const hariIni = hariIniISO();
    if (eventDate) {
      if (!tarikhISOkeObj(eventDate)) {
        tetapkanRalatMusim("Tarikh acara tidak sah.");
        return;
      }
      if (eventDate <= hariIni) {
        tetapkanRalatMusim("Tarikh acara mesti selepas hari ini (" + formatTarikh(hariIni) + ").");
        return;
      }
    }
    let musim;
    try {
      musim = E.buildSeason({
        sport: f.sport,
        event: f.event,
        level: f.level,
        hoursPerWeek: jam,
        daysPerWeek: hari,
        eventDate: eventDate,
        startDate: hariIni
      });
    } catch (e) {
      tetapkanRalatMusim("Ralat semasa membina musim: " + mesejRalat(e));
      return;
    }
    if (!musim || musim.error) {
      tetapkanRalatMusim(musim && musim.error ? String(musim.error) : "Enjin tidak dapat membina musim dengan input ini.");
      return;
    }
    state.ralatMusim = "";
    state.musimSemasa = musim;
    state.buka = {};
    renderTab();
    tunjukToast("Musim " + musim.weeksTotal + " minggu berjaya dibina.", "berjaya");
    const el = $id("tajuk-hasil-musim");
    if (el && typeof el.scrollIntoView === "function") {
      try { el.scrollIntoView({ block: "start" }); } catch (e) { /* abaikan */ }
    }
  }

  function htmlJadualFasa(phases) {
    if (!Array.isArray(phases) || !phases.length) return '<p class="kosong">Tiada fasa direkod.</p>';
    return '<div class="jadual-balut"><table class="jadual jadual-responsif">' +
      '<thead><tr><th scope="col">Fasa</th><th scope="col">Minggu</th><th scope="col">Jam/minggu</th><th scope="col">Fokus</th><th scope="col">Sesi utama</th></tr></thead><tbody>' +
      phases.map(function (p, i) {
        const minggu = p.startWeek !== undefined && p.endWeek !== undefined
          ? "Minggu " + p.startWeek + "–" + p.endWeek + " (" + (p.weeks !== undefined ? p.weeks : "—") + ")"
          : "—";
        const sesi = Array.isArray(p.keySessions) && p.keySessions.length
          ? p.keySessions.map(function (ks) {
            return '<span class="chip" title="' + esc(ks.detail || "") + '">' + esc(ks.title || ks.discipline || "—") + "</span>";
          }).join("")
          : "—";
        return "<tr><th scope=\"row\" data-label=\"Fasa\"><span class=\"fasa-nama warna-" + ((i % 5) + 1) + " " + kelasFasa(p.name) + '">' + esc(p.name || "—") + "</span></th>" +
          '<td data-label="Minggu">' + esc(minggu) + "</td>" +
          '<td data-label="Jam/minggu">' + esc(p.weeklyHours !== undefined ? fmt(p.weeklyHours, 1) + " jam" : "—") + "</td>" +
          '<td data-label="Fokus">' + esc(p.focus || "—") + "</td>" +
          '<td data-label="Sesi utama"><span class="chip-kumpulan">' + sesi + "</span></td></tr>";
      }).join("") + "</tbody></table></div>";
  }

  function adaSesiMusim(w) {
    const hari = w && Array.isArray(w.days) ? w.days : [];
    return hari.some(function (d) { return d && Array.isArray(d.sessions) && d.sessions.length > 0; });
  }

  function htmlBarisSesiMusim(s) {
    if (!s || typeof s !== "object") return "";
    return '<li class="sesi">' +
      '<div class="sesi-kepala">' +
      '<span class="lencana lencana-kategori">' + esc(s.discipline || "Sesi") + "</span>" +
      '<span class="sesi-tajuk">' + esc(s.title || "Sesi") + "</span>" +
      (s.durationMin !== undefined && s.durationMin !== null
        ? '<span class="sesi-tempoh">' + esc(fmt(s.durationMin, 0)) + " min</span>" : "") +
      "</div>" +
      (s.detail ? '<p class="sesi-keterangan">' + esc(s.detail) + "</p>" : "") +
      "</li>";
  }

  function htmlAkordionMusim(m) {
    const minggu = Array.isArray(m.weeks) ? m.weeks : [];
    const puncak = m.peakWeekNo;
    const tampil = minggu.filter(function (w) {
      if (!w) return false;
      return w.weekNo === 1 || w.weekNo === 2 || w.weekNo === puncak || w.isPeak ||
        w.weekNo === m.peakWeekNo || adaSesiMusim(w);
    });
    if (!tampil.length) return '<p class="kosong">Tiada minggu dengan sesi direkod.</p>';
    return tampil.map(function (w) {
      const kunci = "m|" + m.id + "|w" + w.weekNo;
      const buka = !!state.buka[kunci];
      const idPanel = "panel-" + idSelamat(kunci);
      const hari = Array.isArray(w.days) ? w.days : [];
      const isPuncak = w.isPeak || w.weekNo === m.peakWeekNo;
      return '<section class="minggu' + (isPuncak ? " minggu-perlumbaan" : "") + '">' +
        '<h4 class="minggu-tajuk">' +
        '<button type="button" class="akordion-kepala" data-action="toggle-akordion" data-kunci="' + esc(kunci) + '"' +
        ' aria-expanded="' + (buka ? "true" : "false") + '" aria-controls="' + idPanel + '">' +
        '<span class="minggu-nama">Minggu ' + esc(w.weekNo) + "</span>" +
        '<span class="minggu-meta">' + esc(w.phase || "") + " · " + esc(fmt(w.hours, 1)) + " jam</span>" +
        '<span class="minggu-lencana">' + (isPuncak ? '<span class="lencana lencana-lumba">Minggu puncak</span>' : "") + "</span>" +
        '<span class="chevron" aria-hidden="true"></span></button></h4>' +
        '<div class="akordion-panel" id="' + idPanel + '"' + (buka ? "" : " hidden") + ">" +
        (adaSesiMusim(w)
          ? hari.map(function (d) {
            const sesi = d && Array.isArray(d.sessions) ? d.sessions : [];
            if (!sesi.length) return "";
            const nama = namaHari(d.day);
            return '<div class="hari-musim">' +
              (nama ? '<h5 class="hari-nama">' + esc(nama) + "</h5>" : "") +
              '<ul class="senarai-sesi">' + sesi.map(htmlBarisSesiMusim).join("") + "</ul></div>";
          }).join("")
          : '<p class="kosong">Tiada sesi direkod untuk minggu ini.</p>') +
        "</div></section>";
    }).join("");
  }

  function htmlHasilMusim(m) {
    return '<section class="panel" aria-labelledby="tajuk-hasil-musim">' +
      '<h2 id="tajuk-hasil-musim">Musim ' + esc(labelSukan(m.sport)) + " — " + esc(labelAcaraMusim(m.sport, m.event)) + "</h2>" +
      htmlAmaran(m.warnings) +
      '<div class="grid-stat">' +
      '<div class="stat"><span class="stat-label">Sukan</span><span class="stat-nilai stat-nilai-kecil">' + esc(labelSukan(m.sport)) + "</span></div>" +
      '<div class="stat"><span class="stat-label">Tahap</span><span class="stat-nilai stat-nilai-kecil">' + esc(labelTahap(m.level)) + "</span></div>" +
      '<div class="stat"><span class="stat-label">Tempoh</span><span class="stat-nilai">' + esc(m.weeksTotal) + ' <span class="stat-nota">minggu</span></span></div>' +
      '<div class="stat"><span class="stat-label">Minggu puncak</span><span class="stat-nilai">' + esc(m.peakWeekNo !== undefined ? m.peakWeekNo : "—") + "</span></div>" +
      '<div class="stat"><span class="stat-label">Tarikh acara</span><span class="stat-nilai stat-nilai-kecil">' + esc(m.eventDate ? formatTarikh(m.eventDate) : "Tiada") + '</span><span class="stat-nota">' + (m.eventDate ? "" : "Musim penyelenggaraan") + "</span></div>" +
      '<div class="stat"><span class="stat-label">Jam seminggu</span><span class="stat-nilai stat-nilai-kecil">' + esc(fmt(m.hoursPerWeek, 1)) + ' jam</span><span class="stat-nota">' + esc(m.daysPerWeek) + " hari latihan</span></div>" +
      "</div>" +
      "<h3>Fasa musim</h3>" + htmlJadualFasa(m.phases) +
      "<h3>Jam mingguan</h3>" +
      '<ul class="senarai-jam">' +
      (Array.isArray(m.weeks) ? m.weeks.map(function (w) {
        return '<li class="jam-chip' + (w.isPeak ? " jam-puncak" : "") + '" title="Minggu ' + esc(w.weekNo) + " · " + esc(w.phase || "") + '">' +
          '<span class="jam-minggu">M' + esc(w.weekNo) + "</span>" +
          '<span class="jam-nilai">' + esc(fmt(w.hours, 1)) + " j</span></li>";
      }).join("") : "") +
      "</ul>" +
      "<h3>Minggu latihan</h3>" +
      '<p class="nota-kecil">Minggu 1, 2, minggu puncak dan mana-mana minggu lain yang mempunyai sesi dipaparkan.</p>' +
      '<div class="senarai-minggu">' + htmlAkordionMusim(m) + "</div>" +
      "</section>";
  }

  /* =====================================================================
     TAB PELAN ACARA
     ===================================================================== */
  function enjinAcaraSedia() {
    const E = enjin();
    return !!(E && Array.isArray(E.EVENT_CATALOG) &&
      typeof E.resolveEventCodes === "function" &&
      typeof E.buildEventPlan === "function");
  }

  function enjinBebanSedia() {
    const E = enjin();
    return !!(E && typeof E.sessionLoad === "function" &&
      typeof E.computeACWR === "function" &&
      typeof E.computeTeamLoad === "function");
  }

  function kotakEnjinBelum(keterangan) {
    return '<div class="kotak-amaran" role="alert"><strong>Enjin belum dikemas kini</strong>' +
      "<p>" + esc(keterangan || "Fungsi enjin yang diperlukan belum tersedia. Muat semula app selepas enjin dikemas kini.") + "</p></div>";
  }

  function katalogAcara() {
    const E = enjin();
    return E && Array.isArray(E.EVENT_CATALOG) ? E.EVENT_CATALOG : [];
  }

  function labelAcaraKod(code) {
    const jumpa = katalogAcara().find(function (x) { return x && x.code === code; });
    return jumpa ? (jumpa.label || jumpa.code) : String(code || "—");
  }

  function labelKumpulanAcara(g) {
    const peta = { pecut: "Pecut", pagar: "Pagar", sederhana: "Jarak Sederhana", jauh: "Jarak Jauh", jalan: "Jalan Kaki", lompat: "Lompat", lontar: "Lontar", relay: "Relay" };
    return peta[g] || String(g || "—");
  }

  function kodAcaraAtlet(a) {
    const E = enjin();
    if (!a || !E || typeof E.resolveEventCodes !== "function") return [];
    const teks = String(a.acara || "").trim() ||
      (Array.isArray(a.events) ? a.events.join(", ") : "");
    if (!teks) return [];
    try {
      const r = E.resolveEventCodes(teks);
      return Array.isArray(r) ? r.filter(function (x) { return typeof x === "string" && x; }) : [];
    } catch (e) {
      return [];
    }
  }

  function pastikanAtletForm() {
    if (!state.atlet.length) {
      state.acaraForm.athleteId = "";
      state.bebanForm.athleteId = "";
      return;
    }
    if (!state.atlet.some(function (a) { return a.id === state.acaraForm.athleteId; })) {
      state.acaraForm.athleteId = state.atlet[0].id;
    }
    if (!state.atlet.some(function (a) { return a.id === state.bebanForm.athleteId; })) {
      state.bebanForm.athleteId = state.atlet[0].id;
    }
  }

  function pilihanAtlet(nilai) {
    if (!state.atlet.length) return '<option value="">Tiada atlet</option>';
    return state.atlet.map(function (a) {
      const label = String(a.nama || "(tanpa nama)") + (a.bib ? " · " + a.bib : "");
      return '<option value="' + esc(a.id) + '"' + (a.id === nilai ? " selected" : "") + ">" + esc(label) + "</option>";
    }).join("");
  }

  function namaAtlet(id) {
    const a = state.atlet.find(function (x) { return x.id === id; });
    return a && a.nama ? a.nama : "(atlet dipadam)";
  }

  function pilihanAcaraSenarai(athleteId, semua) {
    const kat = katalogAcara();
    const a = state.atlet.find(function (x) { return x.id === athleteId; });
    const kod = kodAcaraAtlet(a);
    if (semua || !kod.length) return kat;
    const tapis = kat.filter(function (x) { return x && kod.indexOf(x.code) >= 0; });
    return tapis.length ? tapis : kat;
  }

  function pilihanAcaraAtlet(athleteId, nilai, semua) {
    const kat = katalogAcara();
    if (!kat.length) return '<option value="">Enjin belum dikemas kini</option>';
    const a = state.atlet.find(function (x) { return x.id === athleteId; });
    const kod = kodAcaraAtlet(a);
    const senarai = pilihanAcaraSenarai(athleteId, semua);
    let html = "";
    if (kod.length && !semua) {
      html += '<option value="__semua__">Semua acara (senarai penuh)</option>';
    }
    html += senarai.map(function (x) {
      return '<option value="' + esc(x.code) + '"' + (x.code === nilai ? " selected" : "") + ">" + esc(x.label || x.code) + "</option>";
    }).join("");
    return html;
  }

  function pastikanAcaraForm() {
    pastikanAtletForm();
    const f = state.acaraForm;
    const kat = katalogAcara();
    if (!kat.length) { f.event = ""; return; }
    const senarai = pilihanAcaraSenarai(f.athleteId, f.semua);
    const sah = senarai.some(function (x) { return x && x.code === f.event; });
    if (!sah) {
      f.event = senarai.length && senarai[0] ? senarai[0].code : (kat[0] ? kat[0].code : "");
    }
  }

  function teksTajukPelanAcara(p) {
    if (!p) return "";
    const acara = p.eventLabel || labelAcaraKod(p.eventCode);
    const tarikh = p.eventDate ? formatTarikh(p.eventDate, true) : ((p.weeksTotal || "—") + " minggu");
    const atlet = p.athleteName ? p.athleteName + " · " : "";
    return atlet + "Pelan Acara " + acara + " · " + tarikh;
  }

  function htmlJadualFasaAcara(phases) {
    if (!Array.isArray(phases) || !phases.length) return '<p class="kosong">Tiada fasa direkod.</p>';
    return '<div class="jadual-balut"><table class="jadual jadual-responsif">' +
      '<thead><tr><th scope="col">Fasa</th><th scope="col">Minggu</th><th scope="col">Fokus</th><th scope="col">Sesi utama</th></tr></thead><tbody>' +
      phases.map(function (p, i) {
        const minggu = p.startWeek !== undefined && p.endWeek !== undefined
          ? "Minggu " + p.startWeek + "–" + p.endWeek + " (" + (p.weeks !== undefined ? p.weeks : "—") + ")"
          : "—";
        const sesi = Array.isArray(p.keySessions) && p.keySessions.length
          ? p.keySessions.map(function (ks) {
            const teks = [ks.component, ks.title].filter(Boolean).join(": ");
            return '<span class="chip" title="' + esc(ks.detail || "") + '">' + esc(teks || "—") + "</span>";
          }).join("")
          : "—";
        return '<tr><th scope="row" data-label="Fasa"><span class="fasa-nama warna-' + ((i % 5) + 1) + " " + kelasFasa(p.name) + '">' + esc(p.name || "—") + "</span></th>" +
          '<td data-label="Minggu">' + esc(minggu) + "</td>" +
          '<td data-label="Fokus">' + esc(p.focus || "—") + "</td>" +
          '<td data-label="Sesi utama"><span class="chip-kumpulan">' + sesi + "</span></td></tr>";
      }).join("") + "</tbody></table></div>";
  }

  function htmlBarisSesiAcara(s) {
    if (!s || typeof s !== "object") return "";
    const komponen = s.component || "Sesi";
    const meta = [];
    const hari = namaHari(s.day);
    if (hari) meta.push(hari);
    if (s.date) meta.push(formatTarikh(s.date, true));
    const tempoh = s.durationMin !== undefined && s.durationMin !== null
      ? '<span class="sesi-tempoh">' + esc(fmt(s.durationMin, 0)) + " min</span>" : "";
    return '<li class="sesi">' +
      '<div class="sesi-kepala">' +
      '<span class="lencana lencana-komponen komp-' + esc(idSelamat(komponen).toLowerCase()) + '">' + esc(komponen) + "</span>" +
      '<span class="sesi-tajuk">' + esc(s.title || komponen) + "</span>" + tempoh +
      "</div>" +
      (meta.length ? '<p class="sesi-meta">' + esc(meta.join(" · ")) + "</p>" : "") +
      (s.detail ? '<p class="sesi-keterangan">' + esc(s.detail) + "</p>" : "") +
      "</li>";
  }

  function jumlahSesiPelan(plan) {
    const minggu = plan && Array.isArray(plan.weeks) ? plan.weeks : [];
    return minggu.reduce(function (n, w) {
      return n + (w && Array.isArray(w.sessions) ? w.sessions.length : 0);
    }, 0);
  }

  function htmlAkordionAcara(plan) {
    const minggu = Array.isArray(plan && plan.weeks) ? plan.weeks : [];
    if (!minggu.length) return '<p class="kosong">Tiada minggu dalam pelan acara ini.</p>';
    return minggu.map(function (w) {
      const kunci = "ac|" + plan.id + "|w" + w.weekNo;
      const buka = !!state.buka[kunci];
      const sesi = Array.isArray(w.sessions) ? w.sessions : [];
      const adaSimulasi = sesi.some(function (s) { return s && (s.type === "simulasi" || s.component === "Simulasi"); });
      const kelas = ["minggu"];
      if (kelasFasa(w.phase)) kelas.push(kelasFasa(w.phase));
      if (w.isPeak) kelas.push("minggu-perlumbaan");
      if (w.phase === "Taper") kelas.push("minggu-taper");
      const lencana = [];
      if (w.phase) lencana.push('<span class="lencana lencana-fasa ' + kelasFasa(w.phase) + '">' + esc(w.phase) + "</span>");
      if (w.isPeak) lencana.push('<span class="lencana lencana-lumba">Minggu puncak</span>');
      if (w.phase === "Taper") lencana.push('<span class="lencana lencana-taper">Taper</span>');
      if (adaSimulasi) lencana.push('<span class="lencana lencana-lumba">Minggu kejohanan</span>');
      const idPanel = "panel-" + idSelamat(kunci);
      const totalMin = w.totalMin !== undefined && w.totalMin !== null
        ? w.totalMin
        : sesi.reduce(function (n, s) { return n + (angka(s && s.durationMin) || 0); }, 0);
      return '<section class="' + kelas.join(" ") + '">' +
        '<h4 class="minggu-tajuk">' +
        '<button type="button" class="akordion-kepala" data-action="toggle-akordion" data-kunci="' + esc(kunci) + '"' +
        ' aria-expanded="' + (buka ? "true" : "false") + '" aria-controls="' + idPanel + '">' +
        '<span class="minggu-nama">Minggu ' + esc(w.weekNo) + "</span>" +
        '<span class="minggu-meta">' + esc(julatTarikh(w.startDate, w.endDate)) + " · " + esc(w.phase || "") + " · " + esc(fmt(totalMin, 0)) + " min</span>" +
        '<span class="minggu-lencana">' + lencana.join("") + "</span>" +
        '<span class="chevron" aria-hidden="true"></span></button></h4>' +
        '<div class="akordion-panel" id="' + idPanel + '"' + (buka ? "" : " hidden") + ">" +
        (w.focus ? '<p class="minggu-fokus">' + esc(w.focus) + "</p>" : "") +
        (sesi.length
          ? '<ul class="senarai-sesi">' + sesi.map(htmlBarisSesiAcara).join("") + "</ul>"
          : '<p class="kosong">Tiada sesi direkod untuk minggu ini.</p>') +
        "</div></section>";
    }).join("");
  }

  function htmlHasilAcara(plan, opsyen) {
    const o = opsyen || {};
    const totalSesi = jumlahSesiPelan(plan);
    return '<section class="panel" aria-labelledby="tajuk-hasil-acara">' +
      '<div class="panel-kepala">' +
      '<h2 id="tajuk-hasil-acara">' + esc(teksTajukPelanAcara(plan)) + "</h2>" +
      '<div class="tindakan">' +
      (o.simpan ? '<button type="button" class="btn btn-primary" data-action="' + esc(o.simpan.aksi) + '">' + esc(o.simpan.label) + "</button>" : "") +
      '<button type="button" class="btn" data-action="hantar-sheet" data-jenis="Acara">Hantar ke Sheet</button>' +
      '<button type="button" class="btn" data-action="cetak-pelan-acara">Cetak / PDF pelan</button>' +
      "</div>" +
      "</div>" +
      htmlAmaran(plan.warnings) +
      '<div class="grid-stat">' +
      '<div class="stat"><span class="stat-label">Acara</span><span class="stat-nilai stat-nilai-kecil">' + esc(plan.eventLabel || labelAcaraKod(plan.eventCode)) + "</span><span class=\"stat-nota\">" + esc(plan.eventCode || "") + "</span></div>" +
      '<div class="stat"><span class="stat-label">Kumpulan</span><span class="stat-nilai stat-nilai-kecil">' + esc(plan.groupLabel || labelKumpulanAcara(plan.group)) + "</span></div>" +
      '<div class="stat"><span class="stat-label">Bilangan minggu</span><span class="stat-nilai">' + esc(plan.weeksTotal) + ' <span class="stat-nota">minggu</span></span><span class="stat-nota">' + esc(plan.eventDate ? "Kejohanan: " + formatTarikh(plan.eventDate, true) : "Tiada tarikh kejohanan") + "</span></div>" +
      '<div class="stat"><span class="stat-label">Hari seminggu</span><span class="stat-nilai">' + esc(plan.daysPerWeek) + '</span><span class="stat-nota">' + esc(labelTahap(plan.level)) + "</span></div>" +
      '<div class="stat"><span class="stat-label">Jumlah sesi</span><span class="stat-nilai">' + esc(totalSesi) + "</span></div>" +
      "</div>" +
      "<h3>Fasa pelan acara</h3>" + htmlJadualFasaAcara(plan.phases) +
      "<h3>Minggu latihan</h3>" +
      '<p class="nota-kecil">Tekan minggu untuk melihat semua sesi (lencana komponen, tajuk, tempoh dan keterangan).</p>' +
      '<div class="senarai-minggu">' + htmlAkordionAcara(plan) + "</div>" +
      "</section>" + htmlPanelHantarSheet("Acara");
  }

  function htmlSenaraiPelanAcaraDisimpan() {
    if (!state.pelanAcara.length) {
      return '<section class="panel" aria-labelledby="tajuk-acara-disimpan">' +
        '<h2 id="tajuk-acara-disimpan">Pelan acara disimpan</h2>' +
        '<p class="kosong">Belum ada pelan acara disimpan. Bina pelan di atas dan tekan "Simpan pelan acara".</p></section>';
    }
    const senarai = state.pelanAcara.map(function (p) {
      const tarikhSimpan = p.createdAt ? String(p.createdAt).slice(0, 10) : "";
      const bil = jumlahSesiPelan(p);
      return '<li class="kad-pelan">' +
        '<div class="kad-pelan-isi">' +
        '<span class="kad-nama">' + esc(teksTajukPelanAcara(p)) + "</span>" +
        '<span class="kad-meta">' + esc(p.eventLabel || labelAcaraKod(p.eventCode)) + " · " + esc(p.groupLabel || labelKumpulanAcara(p.group)) + " · " +
        esc(p.weeksTotal) + " minggu · " + esc(p.daysPerWeek) + " hari/minggu · " + esc(bil) + " sesi</span>" +
        '<span class="kad-meta">' + esc(labelTahap(p.level)) + " · Disimpan: " + esc(tarikhSimpan ? formatTarikh(tarikhSimpan, true) : "—") + "</span>" +
        "</div>" +
        '<div class="kad-pelan-tindakan">' +
        '<button type="button" class="btn btn-kecil" data-action="lihat-acara" data-id="' + esc(p.id) + '">Lihat</button>' +
        '<button type="button" class="btn btn-kecil btn-bahaya" data-action="padam-acara" data-id="' + esc(p.id) + '">Padam</button>' +
        "</div></li>";
    }).join("");
    return '<section class="panel" aria-labelledby="tajuk-acara-disimpan">' +
      '<h2 id="tajuk-acara-disimpan">Pelan acara disimpan (' + esc(state.pelanAcara.length) + ")</h2>" +
      '<ul class="senarai-pelan">' + senarai + "</ul></section>";
  }

  function htmlTabAcara() {
    pastikanAcaraForm();
    const f = state.acaraForm;
    const sedia = enjinAcaraSedia();
    const kat = katalogAcara();
    const atlet = state.atlet.find(function (x) { return x.id === f.athleteId; }) || null;
    const kod = kodAcaraAtlet(atlet);
    const notaAcara = (kat.length && atlet && !kod.length)
      ? '<p class="nota-kecil">Acara atlet tidak dikenali dalam katalog — senarai penuh acara dipaparkan.</p>'
      : "";
    return (sedia ? "" : kotakEnjinBelum("Fungsi pelan acara (EVENT_CATALOG, resolveEventCodes, buildEventPlan) belum tersedia dalam enjin.")) +
      '<section class="panel" aria-labelledby="tajuk-borang-acara">' +
      '<h2 id="tajuk-borang-acara">Bina pelan acara</h2>' +
      '<p class="nota-kecil">Pelan bermula hari ini (' + esc(formatTarikh(hariIniISO())) + "). Pilih atlet untuk menapis acara mengikut acara atlet; pilih Semua acara untuk melihat senarai penuh.</p>" +
      '<form id="borang-acara" class="borang" novalidate>' +
      '<div class="grid-2">' +
      '<div class="medan"><label for="acara-atlet">Atlet</label>' +
      '<select id="acara-atlet" data-borang="acara" data-medan="athleteId">' + pilihanAtlet(f.athleteId) + "</select></div>" +
      '<div class="medan"><label for="acara-jenis">Acara</label>' +
      '<select id="acara-jenis" data-borang="acara" data-medan="event">' + pilihanAcaraAtlet(f.athleteId, f.event, f.semua) + "</select></div>" +
      '<div class="medan"><label for="acara-tarikh">Tarikh kejohanan <span class="nota-kecil">(pilihan)</span></label>' +
      '<input id="acara-tarikh" type="date" value="' + esc(f.eventDate) + '" data-borang="acara" data-medan="eventDate"></div>' +
      '<div class="medan"><label for="acara-hari">Hari seminggu</label>' +
      '<select id="acara-hari" data-borang="acara" data-medan="daysPerWeek">' + pilihanHari(f.daysPerWeek, 3, 6) + "</select></div>" +
      '<div class="medan"><label for="acara-tahap">Tahap</label>' +
      '<select id="acara-tahap" data-borang="acara" data-medan="level">' +
      TAHAP.map(function (t) {
        return '<option value="' + esc(t[0]) + '"' + (t[0] === f.level ? " selected" : "") + ">" + esc(t[1]) + "</option>";
      }).join("") + "</select></div>" +
      "</div>" + notaAcara +
      '<div class="ralat-borang" id="ralat-acara" role="alert" tabindex="-1"' + (state.ralatAcara ? "" : " hidden") + ">" + esc(state.ralatAcara) + "</div>" +
      '<div class="tindakan"><button type="submit" class="btn btn-primary">Bina pelan acara</button></div>' +
      "</form></section>" +
      (state.acaraSemasa ? htmlHasilAcara(state.acaraSemasa, {
        simpan: { aksi: "simpan-acara", label: "Simpan pelan acara" }
      }) : "") +
      htmlSenaraiPelanAcaraDisimpan();
  }

  function tetapkanRalatAcara(mesej) {
    state.ralatAcara = mesej;
    renderTab();
    const el = $id("ralat-acara");
    if (el) {
      try { el.focus(); } catch (e) { /* abaikan */ }
    }
    tunjukToast(mesej, "ralat");
  }

  function binaPelanAcara() {
    const E = enjin();
    if (!enjinAcaraSedia()) {
      tetapkanRalatAcara("Enjin belum dikemas kini");
      return;
    }
    pastikanAcaraForm();
    const f = state.acaraForm;
    const kat = katalogAcara();
    const event = String(f.event || "").trim();
    if (!event || !kat.some(function (x) { return x && x.code === event; })) {
      tetapkanRalatAcara("Sila pilih acara yang sah.");
      return;
    }
    const hari = Number(f.daysPerWeek);
    if (!(hari >= 3 && hari <= 6)) {
      tetapkanRalatAcara("Hari seminggu mesti antara 3 dan 6.");
      return;
    }
    if (!["beginner", "intermediate", "advanced"].some(function (x) { return x === f.level; })) {
      tetapkanRalatAcara("Sila pilih tahap yang sah.");
      return;
    }
    const eventDate = String(f.eventDate || "").trim() || null;
    if (eventDate && !tarikhISOkeObj(eventDate)) {
      tetapkanRalatAcara("Tarikh kejohanan tidak sah.");
      return;
    }
    const atlet = state.atlet.find(function (x) { return x.id === f.athleteId; }) || null;
    let plan;
    try {
      plan = E.buildEventPlan({
        event: event,
        startDate: hariIniISO(),
        eventDate: eventDate,
        daysPerWeek: hari,
        level: f.level,
        athleteId: atlet ? atlet.id : undefined,
        athleteName: atlet ? atlet.nama : undefined
      });
    } catch (e) {
      tetapkanRalatAcara("Ralat semasa membina pelan acara: " + mesejRalat(e));
      return;
    }
    if (!plan || plan.error) {
      tetapkanRalatAcara(plan && plan.error ? String(plan.error) : "Enjin tidak dapat membina pelan acara dengan input ini.");
      return;
    }
    state.ralatAcara = "";
    state.acaraSemasa = plan;
    state.sync.hantar = null;
    state.sync.ralatHantar = "";
    state.buka = {};
    renderTab();
    tunjukToast("Pelan acara " + plan.weeksTotal + " minggu berjaya dibina.", "berjaya");
    const hasil = $id("tajuk-hasil-acara");
    if (hasil && typeof hasil.scrollIntoView === "function") {
      try { hasil.scrollIntoView({ block: "start" }); } catch (e) { /* abaikan */ }
    }
  }

  function simpanPelanAcara() {
    const plan = state.acaraSemasa;
    if (!plan) return Promise.resolve();
    const idx = state.pelanAcara.findIndex(function (p) { return p && p.id === plan.id; });
    const salinan = salinanJSON(plan);
    if (idx >= 0) state.pelanAcara[idx] = salinan;
    else state.pelanAcara.unshift(salinan);
    return simpanKv("pelanAcara", state.pelanAcara).then(function (ok) {
      renderTab();
      tunjukToast(ok ? "Pelan acara disimpan." : "Pelan acara disimpan dalam memori sahaja (storan gagal" + (state.dbRalat ? ": " + state.dbRalat : "") + ").", ok ? "berjaya" : "ralat");
    });
  }

  function lihatPelanAcara(id) {
    const p = state.pelanAcara.find(function (x) { return x && x.id === id; });
    if (!p) return;
    state.acaraSemasa = salinanJSON(p);
    state.sync.hantar = null;
    state.sync.ralatHantar = "";
    state.buka = {};
    state.ralatAcara = "";
    state.tab = "acara";
    simpanSettings();
    renderTab();
  }

  function padamPelanAcara(id) {
    const p = state.pelanAcara.find(function (x) { return x && x.id === id; });
    if (!p) return;
    tunjukDialog({
      tajuk: "Padam pelan acara",
      mesej: "Padam pelan \"" + teksTajukPelanAcara(p) + "\"? Tindakan ini tidak boleh dipulihkan.",
      okLabel: "Padam",
      bahaya: true,
      onOk: function () {
        denganSibuk(function () {
          state.pelanAcara = state.pelanAcara.filter(function (x) { return x && x.id !== id; });
          if (state.acaraSemasa && state.acaraSemasa.id === id) state.acaraSemasa = null;
          return simpanKv("pelanAcara", state.pelanAcara).then(function (ok) {
            renderTab();
            tunjukToast(ok ? "Pelan acara dipadam." : "Pelan acara dipadam dalam memori sahaja (storan gagal).", ok ? "berjaya" : "ralat");
          });
        });
      }
    });
  }

  /* =====================================================================
     TAB BEBAN (log sRPE + ACWR)
     ===================================================================== */
  function kiraAU(durationMin, rpe) {
    const d = angka(durationMin);
    const r = angka(rpe);
    if (d === null || r === null) return null;
    const E = enjin();
    if (!E || typeof E.sessionLoad !== "function") return null;
    try {
      const v = E.sessionLoad({ durationMin: d, rpe: r });
      return typeof v === "number" && isFinite(v) ? v : null;
    } catch (e) {
      return null;
    }
  }

  function teksAU(au) {
    if (au === null || au === undefined) return "—";
    return fmt(au, Math.abs(au % 1) > 0.0001 ? 1 : 0) + " AU";
  }

  function teksLencanaAU(durationMin, rpe) {
    const au = kiraAU(durationMin, rpe);
    if (au === null) {
      return (enjin() && typeof enjin().sessionLoad === "function") ? "Beban: — AU" : "Enjin belum dikemas kini";
    }
    return "Beban: " + teksAU(au);
  }

  function htmlPapanACWR() {
    if (!enjinBebanSedia()) {
      return kotakEnjinBelum("Fungsi pengiraan beban (sessionLoad, computeACWR, computeTeamLoad) belum tersedia dalam enjin.");
    }
    if (!state.atlet.length) {
      return '<p class="kosong">Tiada atlet untuk dipaparkan dalam papan pemuka beban.</p>';
    }
    const E = enjin();
    let senarai;
    try {
      senarai = E.computeTeamLoad(state.beban, state.atlet, hariIniISO());
    } catch (e) {
      return '<div class="kotak-amaran" role="alert"><strong>Ralat mengira beban</strong><p>' + esc(mesejRalat(e)) + "</p></div>";
    }
    if (!Array.isArray(senarai)) senarai = [];
    const kira = {};
    STATUS_BEBAN.forEach(function (s) { kira[s] = 0; });
    senarai.forEach(function (it) {
      const st = it && it.status;
      if (st && kira[st] !== undefined) kira[st]++;
    });
    const ringkasan = '<ul class="ringkasan-status" aria-label="Bilangan atlet mengikut status ACWR">' +
      STATUS_BEBAN.map(function (s) {
        return '<li class="ringkasan-status-item ' + esc(KELAS_STATUS_BEBAN[s] || "status-tiada") + '"><strong>' +
          esc(kira[s]) + "</strong> " + esc(s) + "</li>";
      }).join("") + "</ul>";
    if (!senarai.length) return ringkasan + '<p class="kosong">Tiada atlet untuk dipaparkan.</p>';

    const kad = senarai.map(function (it) {
      const data = it || {};
      const a = state.atlet.find(function (x) { return x.id === data.athleteId; }) || null;
      const nama = data.nama || (a && a.nama) || "(tanpa nama)";
      const bib = data.bib || (a && a.bib) || "";
      const acara = data.acara || (a && a.acara) || "";
      const status = data.status || "Tiada data";
      const kelas = KELAS_STATUS_BEBAN[status] || "status-tiada";
      const acwrNilai = angka(data.acwr);
      const acwrTeks = acwrNilai === null ? "—" : fmt(acwrNilai, 2);
      const daily = Array.isArray(data.daily) ? data.daily : [];
      let maks = 0;
      daily.forEach(function (d) {
        const l = angka(d && d.load);
        if (l !== null && l > maks) maks = l;
      });
      if (maks <= 0) maks = 1;
      const bar = daily.map(function (d) {
        const l = angka(d && d.load) || 0;
        const pct = l > 0 ? Math.max(4, Math.min(100, (l / maks) * 100)) : 0;
        const tajuk = (d && d.date ? formatTarikh(d.date, true) : "") + ": " + fmt(l, 0) + " AU";
        return '<span class="bar-mini-hari" style="height:' + pct.toFixed(1) + '%" title="' + esc(tajuk) + '"></span>';
      }).join("");
      const notaData = data.cukupData === false
        ? '<p class="nota-kecil beban-nota-data">Data < 14 hari — tafsiran terhad</p>' : "";
      const meta = [bib ? "Bib " + bib : "", acara].filter(Boolean).join(" · ");
      return '<li class="kad-beban">' +
        '<div class="kad-beban-kepala">' +
        '<div><span class="kad-nama">' + esc(nama) + "</span>" +
        (meta ? '<span class="kad-meta">' + esc(meta) + "</span>" : "") + "</div>" +
        '<span class="lencana status-lencana ' + esc(kelas) + '">' + esc(status) + "</span>" +
        "</div>" +
        '<div class="kad-beban-stat">' +
        '<div class="stat-mini"><span class="stat-label">Beban akut (7 hari)</span><span class="stat-nilai stat-nilai-kecil">' + esc(teksAU(data.acuteLoad)) + "</span></div>" +
        '<div class="stat-mini"><span class="stat-label">Purata mingguan (28 hari)</span><span class="stat-nilai stat-nilai-kecil">' + esc(teksAU(data.chronicWeeklyLoad)) + "</span></div>" +
        '<div class="stat-mini"><span class="stat-label">ACWR</span><span class="stat-nilai stat-nilai-kecil">' + esc(acwrTeks) + "</span></div>" +
        "</div>" +
        '<div class="bar-mini" role="img" aria-label="Graf beban harian 28 hari untuk ' + esc(nama) + '">' + bar + "</div>" +
        notaData +
        "</li>";
    }).join("");
    return ringkasan +
      '<ul class="papan-beban">' + kad + "</ul>" +
      '<p class="nota-kecil">Ambang ACWR (Gabbett 2016): &lt; 0.8 Kurang beban · 0.8–1.3 Optimum · &gt; 1.3–1.5 Waspada · &gt; 1.5 Risiko tinggi. Berdasarkan log sehingga ' + esc(formatTarikh(hariIniISO(), true)) + ".</p>";
  }

  function htmlSenaraiLogBeban() {
    if (!state.beban.length) {
      return '<p class="kosong">Belum ada log sesi. Isi borang di atas dan tekan "Simpan log".</p>';
    }
    const log = state.beban.slice().sort(function (a, b) {
      const da = String(a && a.date ? a.date : "");
      const db = String(b && b.date ? b.date : "");
      if (da < db) return 1;
      if (da > db) return -1;
      return String(b && b.id ? b.id : "").localeCompare(String(a && a.id ? a.id : ""));
    }).slice(0, 20);
    const rows = log.map(function (l) {
      const au = kiraAU(l.durationMin, l.rpe);
      const auTeks = au === null ? "—" : teksAU(au);
      return "<tr>" +
        '<td data-label="Tarikh">' + esc(formatTarikh(l.date, true)) + "</td>" +
        '<td data-label="Atlet">' + esc(namaAtlet(l.athleteId)) + "</td>" +
        '<td data-label="Jenis">' + esc(l.jenis || "—") + "</td>" +
        '<td data-label="Tempoh">' + esc(fmt(l.durationMin, 0)) + " min</td>" +
        '<td data-label="RPE">' + esc(l.rpe !== undefined && l.rpe !== null ? l.rpe : "—") + "</td>" +
        '<td data-label="Beban">' + esc(auTeks) + "</td>" +
        '<td data-label="Tindakan"><button type="button" class="btn btn-kecil btn-bahaya" data-action="padam-log" data-id="' + esc(l.id) + '">Padam</button></td>' +
        "</tr>";
    }).join("");
    return '<div class="jadual-balut"><table class="jadual jadual-responsif">' +
      '<thead><tr><th scope="col">Tarikh</th><th scope="col">Atlet</th><th scope="col">Jenis</th><th scope="col">Tempoh</th><th scope="col">RPE</th><th scope="col">Beban</th><th scope="col">Tindakan</th></tr></thead>' +
      "<tbody>" + rows + "</tbody></table></div>" +
      (state.beban.length > 20 ? '<p class="nota-kecil">Memaparkan 20 log terkini daripada ' + esc(state.beban.length) + " log.</p>" : "");
  }

  function htmlTabBeban() {
    pastikanAtletForm();
    const f = state.bebanForm;
    const sedia = enjinBebanSedia();
    return (sedia ? "" : kotakEnjinBelum("Fungsi log beban dan ACWR (sessionLoad, computeACWR, computeTeamLoad) belum tersedia dalam enjin.")) +
      '<section class="panel" aria-labelledby="tajuk-borang-beban">' +
      '<h2 id="tajuk-borang-beban">Log sesi latihan (sRPE)</h2>' +
      '<p class="nota-kecil">Beban sesi (AU) = tempoh (minit) × RPE. Log digunakan untuk mengira beban akut, beban kronik dan ACWR setiap atlet.</p>' +
      '<form id="borang-beban" class="borang" novalidate>' +
      '<div class="grid-2">' +
      '<div class="medan"><label for="beban-atlet">Atlet</label>' +
      '<select id="beban-atlet" data-borang="beban" data-medan="athleteId">' + pilihanAtlet(f.athleteId) + "</select></div>" +
      '<div class="medan"><label for="beban-tarikh">Tarikh</label>' +
      '<input id="beban-tarikh" type="date" value="' + esc(f.date) + '" data-borang="beban" data-medan="date"></div>' +
      '<div class="medan"><label for="beban-jenis">Jenis</label>' +
      '<select id="beban-jenis" data-borang="beban" data-medan="jenis">' +
      JENIS_BEBAN.map(function (j) {
        return '<option value="' + esc(j) + '"' + (j === f.jenis ? " selected" : "") + ">" + esc(j) + "</option>";
      }).join("") + "</select></div>" +
      '<div class="medan"><label for="beban-tempoh">Tempoh (min)</label>' +
      '<input id="beban-tempoh" type="number" inputmode="numeric" step="1" min="1" max="360" value="' + esc(f.durationMin) + '" data-borang="beban" data-medan="durationMin"></div>' +
      '<div class="medan"><label for="beban-rpe">RPE (1–10)</label>' +
      '<input id="beban-rpe" type="number" inputmode="numeric" step="1" min="1" max="10" value="' + esc(f.rpe) + '" data-borang="beban" data-medan="rpe"></div>' +
      '<div class="medan medan-penuh"><label for="beban-catatan">Catatan <span class="nota-kecil">(pilihan)</span></label>' +
      '<input id="beban-catatan" type="text" maxlength="200" placeholder="cth. Pecut maksimum 6×60m" value="' + esc(f.catatan) + '" data-borang="beban" data-medan="catatan"></div>' +
      "</div>" +
      '<p class="beban-au-baris"><span class="lencana lencana-au" id="beban-au" role="status" aria-live="polite">' + esc(teksLencanaAU(f.durationMin, f.rpe)) + "</span></p>" +
      '<div class="ralat-borang" id="ralat-beban" role="alert" tabindex="-1"' + (state.ralatBeban ? "" : " hidden") + ">" + esc(state.ralatBeban) + "</div>" +
      '<div class="tindakan"><button type="submit" class="btn btn-primary">Simpan log</button></div>' +
      "</form></section>" +
      '<section class="panel" aria-labelledby="tajuk-log-terkini">' +
      '<h2 id="tajuk-log-terkini">Log sesi terkini</h2>' +
      '<p class="nota-kecil">20 log terkini, tarikh terbaru dahulu.</p>' +
      htmlSenaraiLogBeban() +
      "</section>" +
      '<section class="panel" aria-labelledby="tajuk-papan-acwr">' +
      '<h2 id="tajuk-papan-acwr">Papan pemuka beban (ACWR)</h2>' +
      '<p class="nota-kecil">Beban akut = jumlah AU 7 hari terakhir (termasuk hari ini); beban kronik mingguan = jumlah AU 28 hari ÷ 4.</p>' +
      htmlPapanACWR() +
      "</section>";
  }

  function tetapkanRalatBeban(mesej) {
    state.ralatBeban = mesej;
    renderTab();
    const el = $id("ralat-beban");
    if (el) {
      try { el.focus(); } catch (e) { /* abaikan */ }
    }
    tunjukToast(mesej, "ralat");
  }

  function simpanLogBeban() {
    pastikanAtletForm();
    const f = state.bebanForm;
    if (!f.athleteId || !state.atlet.some(function (a) { return a.id === f.athleteId; })) {
      tetapkanRalatBeban("Sila pilih atlet yang sah.");
      return Promise.resolve();
    }
    const tarikh = String(f.date || "").trim();
    if (!tarikhISOkeObj(tarikh)) {
      tetapkanRalatBeban("Tarikh log tidak sah.");
      return Promise.resolve();
    }
    if (JENIS_BEBAN.indexOf(f.jenis) < 0) {
      tetapkanRalatBeban("Sila pilih jenis sesi yang sah.");
      return Promise.resolve();
    }
    const dur = angka(f.durationMin);
    if (dur === null || dur < 1 || dur > 360) {
      tetapkanRalatBeban("Tempoh mesti antara 1 dan 360 minit.");
      return Promise.resolve();
    }
    const rpe = angka(f.rpe);
    if (rpe === null || rpe < 1 || rpe > 10) {
      tetapkanRalatBeban("RPE mesti antara 1 dan 10.");
      return Promise.resolve();
    }
    const entri = {
      id: "log-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
      athleteId: f.athleteId,
      date: tarikh,
      jenis: f.jenis,
      durationMin: Math.round(dur * 10) / 10,
      rpe: rpe,
      catatan: String(f.catatan || "").trim()
    };
    state.beban.unshift(entri);
    state.ralatBeban = "";
    return simpanKv("beban", state.beban).then(function (ok) {
      state.bebanForm.catatan = "";
      renderTab();
      tunjukToast(ok ? "Log sesi disimpan." : "Log disimpan dalam memori sahaja (storan gagal" + (state.dbRalat ? ": " + state.dbRalat : "") + ").", ok ? "berjaya" : "ralat");
    });
  }

  function padamLogBeban(id) {
    const l = state.beban.find(function (x) { return x && x.id === id; });
    if (!l) return;
    tunjukDialog({
      tajuk: "Padam log sesi",
      mesej: "Padam log " + namaAtlet(l.athleteId) + " (" + formatTarikh(l.date, true) + ", " + l.jenis + ")? Tindakan ini tidak boleh dipulihkan.",
      okLabel: "Padam",
      bahaya: true,
      onOk: function () {
        denganSibuk(function () {
          state.beban = state.beban.filter(function (x) { return x && x.id !== id; });
          return simpanKv("beban", state.beban).then(function (ok) {
            renderTab();
            tunjukToast(ok ? "Log sesi dipadam." : "Log dipadam dalam memori sahaja (storan gagal).", ok ? "berjaya" : "ralat");
          });
        });
      }
    });
  }

  /* =====================================================================
     TAB DATA
     ===================================================================== */
  function htmlTabData() {
    const jumlahFoto = Object.keys(state.foto).length;
    let saizFoto = 0;
    Object.keys(state.foto).forEach(function (k) {
      const b = state.foto[k];
      if (b && typeof b.size === "number") saizFoto += b.size;
    });
    const saizData = saizJSON({
      athletes: state.atlet, plans: state.pelan, pelanAcara: state.pelanAcara,
      beban: state.beban, meta: state.meta
    });
    return '<section class="panel" aria-labelledby="tajuk-ringkasan-storan">' +
      '<h2 id="tajuk-ringkasan-storan">Storan data</h2>' +
      '<p class="nota-kecil">Semua data disimpan di dalam pelayar ini sahaja (IndexedDB <code>' + esc(DB_NAMA) + "</code>, storan <code>kv</code> dan <code>photos</code>).</p>" +
      (state.dbOk ? "" : '<div class="kotak-amaran" role="alert"><strong>Storan IndexedDB tidak tersedia</strong><p>' + esc(state.dbRalat || "Data hanya kekal untuk sesi ini.") + "</p></div>") +
      '<div class="grid-stat">' +
      '<div class="stat"><span class="stat-label">Atlet</span><span class="stat-nilai">' + esc(state.atlet.length) + "</span></div>" +
      '<div class="stat"><span class="stat-label">Gambar profil</span><span class="stat-nilai">' + esc(jumlahFoto) + '</span><span class="stat-nota">' + esc(fmtSaiz(saizFoto)) + "</span></div>" +
      '<div class="stat"><span class="stat-label">Pelan larian</span><span class="stat-nilai">' + esc(state.pelan.length) + "</span></div>" +
      '<div class="stat"><span class="stat-label">Pelan acara</span><span class="stat-nilai">' + esc(state.pelanAcara.length) + "</span></div>" +
      '<div class="stat"><span class="stat-label">Log beban</span><span class="stat-nilai">' + esc(state.beban.length) + "</span></div>" +
      '<div class="stat"><span class="stat-label">Saiz data teks</span><span class="stat-nilai stat-nilai-kecil">' + esc(fmtSaiz(saizData)) + "</span></div>" +
      "</div>" +
      "<h3>Sandaran dan pemulihan</h3>" +
      '<div class="tindakan">' +
      '<button type="button" class="btn btn-primary" data-action="eksport-data">Eksport semua data (.json)</button>' +
      '<button type="button" class="btn" data-action="pilih-import">Import fail (.json)</button>' +
      '<input id="input-import" type="file" accept=".json,application/json" class="sr-only" tabindex="-1" aria-hidden="true" data-borang="data-import" data-medan="fail">' +
      '<button type="button" class="btn" data-action="pulihkan-benih">Pulihkan data benih</button>' +
      '<button type="button" class="btn btn-bahaya" data-action="padam-semua">Padam semua data</button>' +
      "</div>" +
      '<p class="nota-kecil">Eksport mengandungi atlet, antropometri, pelan, pelanAcara, beban dan gambar (base64) dalam satu fail JSON. Import akan mengesahkan fail dan menggabungkan data dengan data sedia ada.</p>' +
      "</section>" +
      htmlBahagianSheet() +
      '<section class="panel" aria-labelledby="tajuk-privasi">' +
      '<h2 id="tajuk-privasi">Nota privasi PDPA</h2>' +
      "<p>Data peribadi dan data kesihatan atlet disimpan secara setempat dalam pelayar peranti ini sahaja. Tiada data dihantar ke pelayan atau pihak ketiga, dan app ini berfungsi tanpa sambungan Internet. Simpan fail eksport di tempat yang selamat dan hadkan akses kepada kakitangan latihan yang dibenarkan. Padam data melalui butang \"Padam semua data\" atau dengan memadam data pelayar.</p>" +
      "</section>";
  }

  function eksportData() {
    return new Promise(function (selesai) {
      const fotoData = {};
      const idFoto = Object.keys(state.foto);
      let i = 0;

      function selesaiEksport() {
        const obj = {
          app: "e-training-ipgkda",
          versi: 2,
          dieksportPada: new Date().toISOString(),
          athletes: state.atlet,
          plans: state.pelan,
          pelanAcara: state.pelanAcara,
          beban: state.beban,
          ujian: state.ujian,
          meta: state.meta,
          photos: fotoData
        };
        try {
          const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "e-training-ipgkda-" + hariIniISO() + ".json";
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () {
            try { URL.revokeObjectURL(url); } catch (e) { /* abaikan */ }
          }, 1500);
          tunjukToast("Fail eksport dimuat turun (" + state.atlet.length + " atlet, " + state.pelan.length + " pelan, " +
            state.pelanAcara.length + " pelan acara, " + state.beban.length + " log beban, " + Object.keys(fotoData).length + " gambar).", "berjaya");
        } catch (e) {
          tunjukToast("Gagal mengeksport data: " + mesejRalat(e), "ralat");
        }
        selesai();
      }

      function seterusnya() {
        if (i >= idFoto.length) {
          selesaiEksport();
          return;
        }
        const id = idFoto[i++];
        blobKeDataURL(state.foto[id]).then(function (d) {
          fotoData[id] = d;
          seterusnya();
        }).catch(function () {
          seterusnya();
        });
      }

      seterusnya();
    });
  }

  function bacaTeksFail(file) {
    return new Promise(function (resolve, reject) {
      const r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error || new Error("Fail tidak dapat dibaca.")); };
      r.readAsText(file);
    });
  }

  function mulakanImport(file) {
    if (!file) return Promise.resolve();
    if (file.size > 50 * 1024 * 1024) {
      tunjukToast("Saiz fail import melebihi 50 MB.", "ralat");
      return Promise.resolve();
    }
    return bacaTeksFail(file).then(function (teks) {
      teks = String(teks || "").replace(/^\uFEFF/, "");
      let obj;
      try {
        obj = JSON.parse(teks);
      } catch (e) {
        tunjukToast("Fail bukan JSON yang sah.", "ralat");
        return;
      }
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
        tunjukToast("Struktur fail import tidak dikenali.", "ralat");
        return;
      }
      const atletAsal = Array.isArray(obj.athletes) ? obj.athletes : [];
      const pelanAsal = Array.isArray(obj.plans) ? obj.plans : [];
      const atletMasuk = atletAsal.filter(function (a) {
        return a && typeof a === "object" && typeof a.id === "string" && a.id && typeof a.nama === "string" && a.nama.trim();
      });
      const pelanMasuk = pelanAsal.filter(function (p) {
        return p && typeof p === "object" && typeof p.id === "string" && p.id && Array.isArray(p.weeks);
      });
      const acaraAsal = Array.isArray(obj.pelanAcara) ? obj.pelanAcara : [];
      const bebanAsal = Array.isArray(obj.beban) ? obj.beban : [];
      const ujianAsal = Array.isArray(obj.ujian) ? obj.ujian : [];
      const acaraMasuk = acaraAsal.filter(function (p) {
        return p && typeof p === "object" && typeof p.id === "string" && p.id && Array.isArray(p.weeks);
      });
      const bebanMasuk = bebanAsal.filter(function (l) {
        return l && typeof l === "object" && typeof l.id === "string" && l.id &&
          typeof l.athleteId === "string" && l.athleteId && typeof l.date === "string" && l.date;
      });
      const ujianMasuk = ujianAsal.filter(function (u) {
        return u && typeof u === "object" && typeof u.id === "string" && u.id &&
          typeof u.athleteId === "string" && u.athleteId && typeof u.tarikh === "string" && u.tarikh;
      });
      const fotoMasuk = {};
      if (obj.photos && typeof obj.photos === "object" && !Array.isArray(obj.photos)) {
        Object.keys(obj.photos).forEach(function (k) {
          if (typeof obj.photos[k] === "string" && obj.photos[k].indexOf("data:") === 0) fotoMasuk[k] = obj.photos[k];
        });
      }
      const tidakSah = (atletAsal.length - atletMasuk.length) + (pelanAsal.length - pelanMasuk.length) +
        (acaraAsal.length - acaraMasuk.length) + (bebanAsal.length - bebanMasuk.length) + (ujianAsal.length - ujianMasuk.length);
      if (!atletMasuk.length && !pelanMasuk.length && !acaraMasuk.length && !bebanMasuk.length && !Object.keys(fotoMasuk).length) {
        tunjukToast("Tiada data atlet, pelan, pelan acara, log beban atau gambar yang sah dalam fail import.", "ralat");
        return;
      }
      tunjukDialog({
        tajuk: "Sahkan import data",
        mesej: "Fail mengandungi " + atletMasuk.length + " atlet, " + pelanMasuk.length + " pelan, " +
          acaraMasuk.length + " pelan acara, " + bebanMasuk.length + " log beban dan " +
          Object.keys(fotoMasuk).length + " gambar. Data dengan ID sama akan ditulis ganti; data lain dikekalkan." +
          (tidakSah > 0 ? " " + tidakSah + " rekod tidak sah akan diabaikan." : ""),
        okLabel: "Import & gabung",
        onOk: function () {
          denganSibuk(function () {
            return laksanaImport(atletMasuk, pelanMasuk, fotoMasuk, acaraMasuk, bebanMasuk, ujianMasuk);
          });
        }
      });
    }).catch(function (e) {
      tunjukToast("Gagal membaca fail: " + mesejRalat(e), "ralat");
    });
  }

  function laksanaImport(atletMasuk, pelanMasuk, fotoMasuk, acaraMasuk, bebanMasuk, ujianMasuk) {
    atletMasuk = Array.isArray(atletMasuk) ? atletMasuk : [];
    pelanMasuk = Array.isArray(pelanMasuk) ? pelanMasuk : [];
    acaraMasuk = Array.isArray(acaraMasuk) ? acaraMasuk : [];
    bebanMasuk = Array.isArray(bebanMasuk) ? bebanMasuk : [];
    ujianMasuk = Array.isArray(ujianMasuk) ? ujianMasuk : [];
    const petaA = {};
    state.atlet.forEach(function (a) { petaA[a.id] = a; });
    const susunanA = state.atlet.map(function (a) { return a.id; });
    atletMasuk.forEach(function (a) {
      if (!petaA[a.id]) susunanA.push(a.id);
      petaA[a.id] = a;
    });
    state.atlet = susunanA.map(function (id) { return petaA[id]; });

    const petaP = {};
    state.pelan.forEach(function (p) { petaP[p.id] = p; });
    const susunanP = state.pelan.map(function (p) { return p.id; });
    pelanMasuk.forEach(function (p) {
      if (!petaP[p.id]) susunanP.push(p.id);
      petaP[p.id] = p;
    });
    state.pelan = susunanP.map(function (id) { return petaP[id]; });

    const petaAcara = {};
    state.pelanAcara.forEach(function (p) { if (p && p.id) petaAcara[p.id] = p; });
    const susunanAcara = state.pelanAcara.map(function (p) { return p && p.id; });
    acaraMasuk.forEach(function (p) {
      if (!petaAcara[p.id]) susunanAcara.push(p.id);
      petaAcara[p.id] = p;
    });
    state.pelanAcara = susunanAcara.map(function (id) { return petaAcara[id]; }).filter(Boolean);

    const petaBeban = {};
    state.beban.forEach(function (l) { if (l && l.id) petaBeban[l.id] = l; });
    const susunanBeban = state.beban.map(function (l) { return l && l.id; });
    bebanMasuk.forEach(function (l) {
      if (!petaBeban[l.id]) susunanBeban.push(l.id);
      petaBeban[l.id] = l;
    });
    state.beban = susunanBeban.map(function (id) { return petaBeban[id]; }).filter(Boolean);

    const petaUjian = {};
    state.ujian.forEach(function (u) { if (u && u.id) petaUjian[u.id] = u; });
    ujianMasuk.forEach(function (u) { petaUjian[u.id] = u; });
    state.ujian = Object.keys(petaUjian).map(function (k) { return petaUjian[k]; });

    const idFoto = Object.keys(fotoMasuk);
    let fotoOk = 0;
    let i = 0;
    function seterusnya() {
      if (i >= idFoto.length) {
        return Promise.all([
          simpanKv("athletes", state.atlet),
          simpanKv("plans", state.pelan),
          simpanKv("pelanAcara", state.pelanAcara),
          simpanKv("beban", state.beban),
          simpanKv("ujian", state.ujian)
        ]).then(function (hasil) {
          state.atletUI = ciptaAtletUI();
          renderTab();
          const ok = hasil[0] && hasil[1] && hasil[2] && hasil[3];
          tunjukToast("Import selesai: " + atletMasuk.length + " atlet, " + pelanMasuk.length + " pelan, " +
            acaraMasuk.length + " pelan acara, " + bebanMasuk.length + " log beban, " +
            fotoOk + " gambar digabungkan." + (ok ? "" : " (Sebahagian data hanya dalam memori kerana storan gagal.)"),
            ok ? "berjaya" : "ralat");
        });
      }
      const id = idFoto[i++];
      const blob = dataURLKeBlob(fotoMasuk[id]);
      if (!blob) return seterusnya();
      return dbPut(STOR_FOTO, id, blob).then(function () {
        tetapkanFoto(id, blob);
        fotoOk++;
        return seterusnya();
      }).catch(function () {
        return seterusnya();
      });
    }
    return seterusnya();
  }

  function pulihkanBenih() {
    tunjukDialog({
      tajuk: "Pulihkan data benih",
      mesej: "Senarai atlet akan diganti dengan atlet benih asal. Pelan, gambar dan tetapan lain dikekalkan. Teruskan?",
      okLabel: "Pulihkan benih",
      onOk: function () {
        denganSibuk(function () {
          state.atlet = salinanSeed();
          state.atletUI = ciptaAtletUI();
          state.carian = "";
          return simpanKv("athletes", state.atlet).then(function (ok) {
            renderTab();
            tunjukToast(ok ? "Data benih dipulihkan (" + state.atlet.length + " atlet)." : "Data benih dipulihkan dalam memori sahaja (storan gagal).", ok ? "berjaya" : "ralat");
          });
        });
      }
    });
  }

  function padamSemua() {
    tunjukDialog({
      tajuk: "Padam semua data",
      mesej: "Semua atlet, pelan, pelan acara, log beban, gambar dan rekod tetapan dalam pelayar ini akan dipadam. Tindakan ini tidak boleh dipulihkan.",
      okLabel: "Padam semua",
      bahaya: true,
      onOk: function () {
        denganSibuk(function () {
          state.atlet = [];
          state.pelan = [];
          state.pelanAcara = [];
          state.beban = [];
          state.meta = { dipadamPada: new Date().toISOString() };
          state.pelanSemasa = null;
          state.musimSemasa = null;
          state.acaraSemasa = null;
          state.atletUI = ciptaAtletUI();
          state.laras = { pelanId: null, hariIni: hariIniISO(), tertinggal: {}, hasil: null };
          state.ralatPelan = "";
          state.ralatLaras = "";
          state.ralatMusim = "";
          state.ralatAcara = "";
          state.ralatBeban = "";
          state.acaraForm = ciptaAcaraForm();
          state.bebanForm = ciptaBebanForm();
          state.buka = {};
          state.carian = "";
          Object.keys(state.fotoUrl).forEach(function (id) {
            try { URL.revokeObjectURL(state.fotoUrl[id]); } catch (e) { /* abaikan */ }
          });
          state.foto = {};
          state.fotoUrl = {};
          return Promise.all([
            dbKosongkan(STOR_FOTO),
            dbPut(STOR_KV, "athletes", []),
            dbPut(STOR_KV, "plans", []),
            dbPut(STOR_KV, "pelanAcara", []),
            dbPut(STOR_KV, "beban", []),
            dbPut(STOR_KV, "meta", state.meta)
          ]).then(function () {
            state.dbOk = true;
            state.dbRalat = "";
          }).catch(function (e) {
            state.dbOk = false;
            state.dbRalat = mesejRalat(e);
          }).then(function () {
            renderTab();
            tunjukToast(state.dbOk ? "Semua data telah dipadam." : "Data dipadam dalam memori sahaja (storan gagal: " + state.dbRalat + ").", state.dbOk ? "berjaya" : "ralat");
          });
        });
      }
    });
  }

  /* =====================================================================
     Pengendali peristiwa
     ===================================================================== */
  function denganSibuk(fn) {
    if (state.sibuk) return;
    state.sibuk = true;
    Promise.resolve().then(fn).catch(function (e) {
      tunjukToast("Ralat: " + mesejRalat(e), "ralat");
    }).then(function () {
      state.sibuk = false;
    });
  }

  /* ================= EKSPORT PDF (cetak pelayar) ================= */
  function htmlCetakKepala(tajuk, subtajuk) {
    return '<header class="cetak-kepala"><div>' +
      '<p class="cetak-jenama">e-Training IPGKDA · IPGK Darulaman · v' + esc(VERSI_APP) + "</p>" +
      "<h1>" + esc(tajuk) + "</h1>" +
      (subtajuk ? '<p class="cetak-sub">' + esc(subtajuk) + "</p>" : "") +
      '</div><p class="cetak-tarikh">Dicetak: ' + esc(formatTarikh(hariIniISO())) + "</p></header>";
  }

  function htmlCetakKaki(nota) {
    return '<footer class="cetak-kaki">' + esc(nota) +
      " Dokumen dijana setempat oleh App e-Training IPGKDA v" + esc(VERSI_APP) + " — berfungsi luar talian, tiada data dihantar ke internet.</footer>";
  }

  function htmlCetakJadualKv(baris) {
    return '<table class="cetak-jadual"><tbody>' + baris.map(function (b) {
      const v = b[1] === undefined || b[1] === null || b[1] === "" ? "—" : b[1];
      return '<tr><th style="width:32%">' + esc(b[0]) + "</th><td>" + esc(v) + "</td></tr>";
    }).join("") + "</tbody></table>";
  }

  function htmlCetakProfil(a) {
    const antro = a.antropometri || {};
    const k = kiraAntro(antro, a.jantina, a.tarikhLahir, new Date());
    const foto = state.fotoUrl[a.id] ? '<img class="cetak-foto" src="' + esc(state.fotoUrl[a.id]) + '" alt="Gambar profil ' + esc(a.nama || "") + '">' : "";
    let umur = "—";
    if (a.tarikhLahir) {
      const u = umurTahunPenuh(a.tarikhLahir, new Date());
      umur = u === null ? "—" : u + " tahun";
    } else if (a.umur) umur = a.umur + " tahun";
    let html = htmlCetakKepala("Profil Atlet — " + (a.nama || ""), "Biodata, antropometri dan metrik terbitan");
    html += foto;
    html += htmlCetakJadualKv([
      ["Nama penuh", a.nama], ["Bib", a.bib], ["Jantina", a.jantina],
      ["Tarikh lahir", a.tarikhLahir ? formatTarikh(a.tarikhLahir) : "—"], ["Umur", umur],
      ["Acara", a.acara], ["Rekod peribadi (PB)", a.pb || "Belum direkod"],
      ["Institusi", a.institusi], ["E-mel", a.emel], ["No. telefon", a.noTelefon],
      ["Persetujuan PDPA", a.persetujuanPDPA ? "Ya" + (a.tarikhPersetujuan ? " (" + formatTarikh(a.tarikhPersetujuan) + ")" : "") : "Belum"]
    ]);
    if (a.bio) html += "<h2>Bio ringkas</h2><p>" + esc(a.bio) + "</p>";
    html += "<h2>Antropometri</h2>";
    const adaAntro = MEDAN_ANTRO.some(function (f) { return angka(antro[f.kunci]) !== null; });
    if (adaAntro) {
      html += '<table class="cetak-jadual"><thead><tr><th>Ukuran</th><th>Nilai</th><th>Unit</th></tr></thead><tbody>' +
        MEDAN_ANTRO.map(function (f) {
          const v = angka(antro[f.kunci]);
          return "<tr><td>" + esc(f.label) + "</td><td>" + esc(v === null ? "—" : v) + "</td><td>" + esc(f.unit) + "</td></tr>";
        }).join("") + "</tbody></table>";
    } else {
      html += '<p class="nota-kecil">Tiada ukuran antropometri direkod.</p>';
    }
    html += "<h2>Dikira automatik</h2>" + htmlCetakJadualKv([
      ["BMI", k.bmi ? k.bmi.teks : "—"],
      ["Nisbah tinggi duduk / tinggi", k.nisbahDuduk !== null ? k.nisbahDuduk.toFixed(2) : "—"],
      ["Nisbah rentang tangan / tinggi", k.nisbahRentang !== null ? k.nisbahRentang.toFixed(2) : "—"],
      ["PHV anggaran (Mirwald 2002)", k.phv !== null ? k.phv.toFixed(1) + " tahun" : (k.phvNota || "—")]
    ]);
    html += '<p class="nota-kecil">PHV ialah anggaran berdasarkan formula Mirwald et al. (2002) — anggaran, bukan diagnosis perubatan.</p>';
    html += htmlCetakKaki("Data peribadi & kesihatan — dikendalikan di bawah Akta Perlindungan Data Peribadi 2010. Gunakan untuk tujuan latihan sukan sahaja.");
    return html;
  }

  function htmlCetakPelanAcara(plan) {
    const atlet = (state.atlet || []).find(function (x) { return x.id === plan.athleteId; });
    const namaAtlet = plan.athleteName || (atlet && atlet.nama) || "";
    const bib = atlet && atlet.bib ? " · " + atlet.bib : "";
    const totalSesi = (plan.weeks || []).reduce(function (s, w) { return s + ((w.sessions || []).length); }, 0);
    let html = htmlCetakKepala("Pelan Latihan Acara — " + (plan.eventLabel || plan.eventCode),
      (namaAtlet ? namaAtlet + bib : "Tanpa nama atlet") + " · " + (plan.groupLabel || labelKumpulanAcara(plan.group)));
    html += htmlCetakJadualKv([
      ["Acara", (plan.eventLabel || "") + " (" + (plan.eventCode || "") + ")"],
      ["Kumpulan", plan.groupLabel || labelKumpulanAcara(plan.group)],
      ["Tahap", labelTahap(plan.level)],
      ["Tarikh mula", formatTarikh(plan.startDate)],
      ["Tarikh kejohanan", plan.eventDate ? formatTarikh(plan.eventDate) : "Tiada tarikh kejohanan"],
      ["Tempoh", plan.weeksTotal + " minggu · " + plan.daysPerWeek + " hari/minggu · " + totalSesi + " sesi"]
    ]);
    html += '<h2>Fasa latihan</h2><table class="cetak-jadual"><thead><tr><th>Fasa</th><th>Minggu</th><th>Fokus</th><th>Sesi utama</th></tr></thead><tbody>' +
      (plan.phases || []).map(function (f) {
        return "<tr><td>" + esc(f.name) + "</td><td>" + esc(f.startWeek === f.endWeek ? "Minggu " + f.startWeek : "Minggu " + f.startWeek + "–" + f.endWeek) + "</td><td>" + esc(f.focus || "") + "</td><td>" +
          (f.keySessions || []).map(function (ks) { return esc(ks.title) + " (" + esc(ks.component) + ")"; }).join("; ") + "</td></tr>";
      }).join("") + "</tbody></table>";
    html += "<h2>Semua minggu dan sesi</h2>";
    (plan.weeks || []).forEach(function (w) {
      html += '<section class="cetak-minggu"><h3>Minggu ' + esc(w.weekNo) + " · " + esc(formatTarikh(w.startDate, true)) + "–" + esc(formatTarikh(w.endDate, true)) +
        " · " + esc(w.phase || "") + " · " + esc(w.totalMin || 0) + " min" + (w.isPeak ? " · Minggu puncak" : "") + (w.isCutback ? " · Minggu pemulihan" : "") + "</h3>";
      html += '<table class="cetak-jadual cetak-sesi"><thead><tr><th>Tarikh</th><th>Komponen</th><th>Tajuk</th><th>Minit</th><th>Keterangan</th></tr></thead><tbody>' +
        (w.sessions || []).map(function (s) {
          return "<tr><td>" + esc(formatTarikh(s.date, true)) + "</td><td>" + esc(s.component || "") + "</td><td>" + esc(s.title || "") + "</td><td>" + esc(s.durationMin) + "</td><td>" + esc(s.detail || "") + "</td></tr>";
        }).join("") + "</tbody></table></section>";
    });
    html += htmlCetakKaki("Pelan latihan acara dijana daripada peraturan fasa Asas/Khusus/Puncak/Taper dan templat sesi mengikut kumpulan acara.");
    return html;
  }

  function cetakKandungan(html) {
    let wadah = document.getElementById("cetak");
    if (!wadah) {
      wadah = document.createElement("div");
      wadah.id = "cetak";
      wadah.className = "cetak-sahaja";
      wadah.setAttribute("aria-hidden", "true");
      document.body.appendChild(wadah);
    }
    wadah.innerHTML = html;
    window.setTimeout(function () {
      try { window.print(); } catch (e) { tunjukToast("Pelayar tidak menyokong cetakan.", "ralat"); }
      window.setTimeout(function () { if (wadah) wadah.innerHTML = ""; }, 1200);
    }, 120);
  }

  function cetakProfilAtlet() {
    const u = state.atletUI;
    const a = (state.atlet || []).find(function (x) { return x.id === u.id; });
    if (u.baru || !a) { tunjukToast("Simpan biodata atlet dahulu sebelum cetak PDF.", "ralat"); return; }
    cetakKandungan(htmlCetakProfil(a));
  }

  function cetakPelanAcaraSemasa() {
    const plan = state.acaraSemasa;
    if (!plan) { tunjukToast("Bina atau buka pelan acara dahulu.", "ralat"); return; }
    cetakKandungan(htmlCetakPelanAcara(plan));
  }

  function padaKlik(e) {
    const sasaran = e.target && e.target.closest ? e.target.closest("[data-action]") : null;
    if (!sasaran) return;
    const aksi = sasaran.getAttribute("data-action");
    switch (aksi) {
      case "tab":
        tukarTab(sasaran.getAttribute("data-tab"));
        break;
      case "tukar-tema":
        tukarTema();
        break;
      case "tambah-atlet":
        tambahAtlet();
        renderTab();
        if ($id("atlet-nama")) $id("atlet-nama").focus();
        break;
      case "pilih-atlet":
        pilihAtlet(sasaran.getAttribute("data-id"));
        renderTab();
        break;
      case "batal-atlet":
        batalAtlet();
        break;
      case "padam-atlet":
        konfirmPadamAtlet();
        break;
      case "pilih-foto":
        if ($id("input-foto")) $id("input-foto").click();
        break;
      case "buang-foto":
        buangFoto();
        break;
      case "simpan-pelan":
        denganSibuk(function () { return simpanPelanKeStoran(state.pelanSemasa, "Pelan disimpan."); });
        break;
      case "cetak-profil":
        cetakProfilAtlet();
        break;
      case "cetak-pelan-acara":
        cetakPelanAcaraSemasa();
        break;
      case "simpan-acara":
        denganSibuk(function () { return simpanPelanAcara(); });
        break;
      case "hantar-sheet":
        bukaHantarSheet(sasaran.getAttribute("data-jenis"));
        break;
      case "batal-hantar":
        state.sync.hantar = null;
        state.sync.ralatHantar = "";
        renderTab();
        break;
      case "hantar-pelan-sheet":
        hantarPelanKeSheet();
        break;
      case "uji-sambungan":
        ujiSambunganSheet();
        break;
      case "muat-atlet-sheet":
        muatSenaraiAtletSheet();
        break;
      case "muat-tugasan":
        muatTugasanSheet();
        break;
      case "tapis-tugasan":
        state.sync.tugasanTapisan = sasaran.getAttribute("data-tapis") || "semua";
        renderTab();
        break;
      case "padam-pelan-sheet":
        konfirmPadamPelanSheet(sasaran.getAttribute("data-idatlet"));
        break;
      case "hantar-semula-pelan":
        konfirmHantarSemulaPelan(sasaran.getAttribute("data-idatlet"));
        break;
      case "an-muat-sheet":
        anMuatLogSheet();
        break;
      case "an-simpan-ai":
        anSimpanAi();
        break;
      case "an-jana-ai":
        anJanaAi();
        break;
      case "padam-ujian":
        padamUjian(sasaran.getAttribute("data-id"));
        break;
      case "pilih-atlet-analisis":
        state.analisis.atletId = sasaran.getAttribute("data-pilih-atlet") || "";
        renderTab();
        break;
      case "simpan-sync":
        simpanTetapanSheet();
        break;
      case "lihat-acara":
        lihatPelanAcara(sasaran.getAttribute("data-id"));
        break;
      case "padam-acara":
        padamPelanAcara(sasaran.getAttribute("data-id"));
        break;
      case "padam-log":
        padamLogBeban(sasaran.getAttribute("data-id"));
        break;
      case "lihat-pelan":
        lihatPelan(sasaran.getAttribute("data-id"));
        break;
      case "laras-pelan":
        bukaLarasUntuk(sasaran.getAttribute("data-id"));
        break;
      case "toggle-akordion": {
        const kunci = sasaran.getAttribute("data-kunci");
        const buka = !state.buka[kunci];
        state.buka[kunci] = buka;
        sasaran.setAttribute("aria-expanded", buka ? "true" : "false");
        const panel = document.getElementById(sasaran.getAttribute("aria-controls"));
        if (panel) panel.hidden = !buka;
        break;
      }
      case "tick-minggu":
        tickMinggu(Number(sasaran.getAttribute("data-minggu")));
        break;
      case "kosong-tick":
        kosongkanTick();
        break;
      case "bina-larasan":
        binaLarasan();
        break;
      case "simpan-larasan":
        denganSibuk(function () { return simpanLarasan(); });
        break;
      case "eksport-data":
        denganSibuk(function () { return eksportData(); });
        break;
      case "pilih-import":
        if ($id("input-import")) $id("input-import").click();
        break;
      case "pulihkan-benih":
        pulihkanBenih();
        break;
      case "padam-semua":
        padamSemua();
        break;
      case "dialog-ok": {
        const d = state.dialog;
        if (d && typeof d.onOk === "function") {
          const cb = d.onOk;
          tutupDialog();
          cb();
        } else {
          tutupDialog();
        }
        break;
      }
      case "dialog-batal":
        tutupDialog();
        break;
      default:
        break;
    }
  }

  function padaInput(e) {
    const t = e.target;
    if (!t || !t.dataset) return;
    const borang = t.getAttribute("data-borang");
    const medan = t.getAttribute("data-medan");
    if (!borang || !medan) return;
    if (borang === "carian") {
      state.carian = t.value;
      kemasKiniSenaraiAtlet();
      return;
    }
    if (borang === "atlet") {
      if (medan === "pdpa" || medan === "foto") return;
      state.atletUI.medan[medan] = t.value;
      return;
    }
    if (borang === "antro") {
      state.atletUI.antro[medan] = t.value;
      kemasKiniKiraanAtlet();
      return;
    }
    if (borang === "pelan") {
      state.pelanForm[medan] = t.value;
      return;
    }
    if (borang === "laras") {
      if (medan === "hariIni") state.laras.hariIni = t.value;
      return;
    }
    if (borang === "musim") {
      state.musimForm[medan] = t.value;
      return;
    }
    if (borang === "acara") {
      state.acaraForm[medan] = t.value;
      return;
    }
    if (borang === "beban") {
      state.bebanForm[medan] = t.value;
      if (medan === "durationMin" || medan === "rpe") {
        const elAu = $id("beban-au");
        if (elAu) elAu.textContent = teksLencanaAU(state.bebanForm.durationMin, state.bebanForm.rpe);
      }
      return;
    }
    if (borang === "sync") {
      if (medan === "apiUrl") state.sync.apiUrl = t.value;
      else if (medan === "kod") state.sync.kod = t.value;
      return;
    }
    if (borang === "hantar") {
      if (medan === "idAtlet" && state.sync.hantar) state.sync.hantar.idAtlet = t.value;
      return;
    }
    if (borang === "analisis") {
      if (medan === "atletId") state.analisis.atletId = t.value;
      else if (medan === "sumber") {
        state.analisis.sumber = t.value;
        if (!atletAnalitik() && state.analisis.atletId) state.analisis.atletId = "";
      }
      if (t.tagName === "SELECT") renderTab();
      return;
    }
    if (borang === "ai") {
      if (medan === "url") state.analisis.ai.url = t.value;
      else if (medan === "model") state.analisis.ai.model = t.value;
      else if (medan === "kunci") state.analisis.ai.kunci = t.value;
      return;
    }
    if (borang === "ujian") {
      state.ujianForm[medan] = t.value;
    }
  }

  function padaChange(e) {
    const t = e.target;
    if (!t || !t.dataset) return;
    if (t.hasAttribute("data-tukar-mod")) {
      state.pelanForm.mod = t.value;
      const kl = $id("kumpulan-lumba");
      const km = $id("kumpulan-mudah");
      if (kl) kl.hidden = t.value !== "lumba";
      if (km) km.hidden = t.value !== "mudah";
      return;
    }
    if (t.getAttribute("data-borang") === "atlet" && t.getAttribute("data-medan") === "pdpa") {
      const u = state.atletUI;
      u.pdpa = !!t.checked;
      u.tarikhPersetujuan = u.pdpa ? (u.tarikhPersetujuan || hariIniISO()) : null;
      const nota = $id("pdpa-nota");
      if (nota) {
        nota.textContent = u.pdpa && u.tarikhPersetujuan
          ? "Tarikh persetujuan: " + formatTarikh(u.tarikhPersetujuan)
          : "Tarikh persetujuan direkodkan secara automatik apabila kotak ditanda.";
      }
      return;
    }
    if (t.getAttribute("data-borang") === "atlet" && t.getAttribute("data-medan") === "foto") {
      const fail = t.files && t.files[0];
      t.value = "";
      if (fail) denganSibuk(function () { return prosesFailFoto(fail); });
      return;
    }
    if (t.hasAttribute("data-tick-sesi")) {
      const id = t.getAttribute("data-id");
      if (t.checked) state.laras.tertinggal[id] = true;
      else delete state.laras.tertinggal[id];
      if (state.laras.hasil) {
        state.laras.hasil = null;
        renderTab();
        fokusSemakSesi(id);
      } else {
        kemasKiniSenaraiLarasSesi(id);
      }
      return;
    }
    if (t.getAttribute("data-borang") === "laras") {
      const medan = t.getAttribute("data-medan");
      if (medan === "hariIni") {
        state.laras.hariIni = t.value || hariIniISO();
        state.laras.hasil = null;
        state.ralatLaras = "";
        renderTab();
      } else if (medan === "pelanId") {
        state.laras.pelanId = t.value;
        state.laras.tertinggal = {};
        state.laras.hasil = null;
        state.ralatLaras = "";
        renderTab();
      }
      return;
    }
    if (t.getAttribute("data-borang") === "musim" && t.getAttribute("data-medan") === "sport") {
      state.musimForm.sport = t.value;
      const sukan = SUKAN.find(function (s) { return s.id === t.value; }) || SUKAN[0];
      state.musimForm.event = sukan.acara[0][0];
      const sel = $id("musim-acara");
      if (sel) {
        sel.innerHTML = pilihanAcara(state.musimForm.sport, state.musimForm.event);
        sel.focus();
      }
      return;
    }
    if (t.getAttribute("data-borang") === "acara") {
      const medanAcara = t.getAttribute("data-medan");
      if (medanAcara === "athleteId") {
        state.acaraForm.athleteId = t.value;
        state.acaraForm.semua = false;
        state.acaraForm.event = "";
        state.ralatAcara = "";
        renderTab();
        return;
      }
      if (medanAcara === "event") {
        if (t.value === "__semua__") {
          state.acaraForm.semua = true;
          state.acaraForm.event = "";
          renderTab();
        } else {
          state.acaraForm.event = t.value;
        }
        return;
      }
      padaInput(e);
      return;
    }
    if (t.getAttribute("data-borang") === "data-import") {
      const fail = t.files && t.files[0];
      t.value = "";
      if (fail) denganSibuk(function () { return mulakanImport(fail); });
      return;
    }
    /* Input tarikh/select lain: kemas kini keadaan melalui laluan yang sama seperti input. */
    if (t.getAttribute("data-borang") && t.getAttribute("data-medan")) {
      padaInput(e);
      if (t.getAttribute("data-borang") === "atlet") kemasKiniKiraanAtlet();
    }
  }

  function padaSubmit(e) {
    e.preventDefault();
    const id = e.target && e.target.id;
    if (id === "borang-atlet") denganSibuk(function () { return simpanAtlet(); });
    else if (id === "borang-pelan") binaPelan();
    else if (id === "borang-musim") binaMusim();
    else if (id === "borang-acara") binaPelanAcara();
    else if (id === "borang-beban") denganSibuk(function () { return simpanLogBeban(); });
    else if (id === "borang-ujian") tambahUjian();
  }

  function padaKunci(e) {
    if (!state.dialog) return;
    if (e.key === "Escape") {
      e.preventDefault();
      tutupDialog();
      return;
    }
    if (e.key === "Tab") {
      const akar = $id("dialog-akar");
      if (!akar) return;
      const butang = akar.querySelectorAll("button");
      if (!butang.length) return;
      const pertama = butang[0];
      const akhir = butang[butang.length - 1];
      if (!akar.contains(document.activeElement)) {
        e.preventDefault();
        pertama.focus();
      } else if (e.shiftKey && document.activeElement === pertama) {
        e.preventDefault();
        akhir.focus();
      } else if (!e.shiftKey && document.activeElement === akhir) {
        e.preventDefault();
        pertama.focus();
      }
    }
  }

  function padaGerakTip(e) {
    const tip = $id("an-tip");
    if (!tip) return;
    const t = e.target && e.target.closest ? e.target.closest("[data-tip]") : null;
    if (!t) { tip.hidden = true; return; }
    tip.textContent = t.getAttribute("data-tip") || "";
    tip.hidden = false;
    tip.style.left = Math.min(e.clientX + 14, (window.innerWidth || 800) - 240) + "px";
    tip.style.top = Math.max(e.clientY - 34, 8) + "px";
  }

  function sembunyiTip() {
    const tip = $id("an-tip");
    if (tip) tip.hidden = true;
  }

  function pasangPendengar(akar) {
    akar.addEventListener("click", padaKlik);
    akar.addEventListener("input", padaInput);
    akar.addEventListener("change", padaChange);
    akar.addEventListener("submit", padaSubmit);
    akar.addEventListener("mousemove", padaGerakTip);
    akar.addEventListener("mouseleave", sembunyiTip);
    document.addEventListener("keydown", padaKunci);
  }

  /* =====================================================================
     Muat data & init
     ===================================================================== */
  function muatData() {
    return Promise.all([
      dbGet(STOR_KV, "athletes"),
      dbGet(STOR_KV, "plans"),
      dbGet(STOR_KV, "pelanAcara"),
      dbGet(STOR_KV, "beban"),
      dbGet(STOR_KV, "meta"),
      dbSemua(STOR_FOTO),
      dbGet(STOR_KV, "ujian")
    ]).then(function (hasil) {
      const athletes = hasil[0];
      const plans = hasil[1];
      const acaraPlans = hasil[2];
      const bebanLog = hasil[3];
      const meta = hasil[4];
      const photos = hasil[5] || {};
      const ujian = hasil[6];
      state.ujian = Array.isArray(ujian) ? ujian : [];
      state.dbOk = true;
      state.dbRalat = "";
      state.pelan = Array.isArray(plans) ? plans : [];
      state.pelanAcara = Array.isArray(acaraPlans) ? acaraPlans : [];
      state.beban = Array.isArray(bebanLog) ? bebanLog : [];
      state.meta = meta && typeof meta === "object" ? meta : {};
      Object.keys(photos).forEach(function (id) { tetapkanFoto(id, photos[id]); });
      if (Array.isArray(athletes)) {
        state.atlet = athletes;
        return null;
      }
      state.atlet = salinanSeed();
      return simpanKv("athletes", state.atlet).then(function () { return null; });
    }).catch(function (e) {
      state.dbOk = false;
      state.dbRalat = mesejRalat(e);
      state.atlet = salinanSeed();
      state.pelan = [];
      state.pelanAcara = [];
      state.beban = [];
      state.meta = {};
      return null;
    });
  }

  function init() {
    if (state.sedia || state.memulakan) return;
    const akar = document.getElementById("app");
    if (!akar) {
      document.addEventListener("DOMContentLoaded", function () { init(); }, { once: true });
      return;
    }
    state.memulakan = true;
    state.tema = bacaTema();
    gunaTema();
    akar.innerHTML = htmlShell();
    pasangPendengar(akar);
    const s = bacaSettings();
    if (s && typeof s.tab === "string" && SENARAI_TAB.some(function (t) { return t.id === s.tab; })) {
      state.tab = s.tab;
    }
    const ai = bacaAiSettings();
    if (ai && typeof ai === "object") {
      if (typeof ai.url === "string" && ai.url.trim()) state.analisis.ai.url = ai.url.trim();
      if (typeof ai.model === "string" && ai.model.trim()) state.analisis.ai.model = ai.model.trim();
      if (typeof ai.kunci === "string") state.analisis.ai.kunci = ai.kunci;
    }
    if (s && s.sync && typeof s.sync === "object") {
      if (typeof s.sync.apiUrl === "string" && s.sync.apiUrl.trim()) state.sync.apiUrl = s.sync.apiUrl.trim();
      if (typeof s.sync.kod === "string") state.sync.kod = s.sync.kod;
      state.sync.tersimpan = { apiUrl: state.sync.apiUrl, kod: state.sync.kod };
    }
    kemasKiniNav();
    const k = $id("kandungan");
    if (k) k.innerHTML = '<p class="memuatkan">Memuatkan data…</p>';
    muatData().then(function () {
      state.sedia = true;
      state.memulakan = false;
      renderTab();
    }).catch(function (e) {
      state.dbOk = false;
      state.dbRalat = mesejRalat(e);
      state.atlet = salinanSeed();
      state.pelan = [];
      state.sedia = true;
      state.memulakan = false;
      renderTab();
    });
  }

  window.AppUI = {
    init: init,
    versi: VERSI_APP
  };
})();
