/* engine.test.js — ujian enjin (node src/engine.test.js) */
const E = require("./engine.js");

let pass = 0, fail = 0;
const fails = [];
function ok(cond, name) { if (cond) pass++; else { fail++; fails.push(name); } }
function near(a, b, tol) { return Math.abs(a - b) <= tol; }
function pad2(n) { return (n < 10 ? "0" : "") + n; }
function addDays(iso, n) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/* ---------- 1. masa & pace ---------- */
ok(E.parseTime("19:57") === 1197, "parseTime 19:57");
ok(E.parseTime("1:31:35") === 5495, "parseTime 1:31:35");
ok(E.parseTime("0:19:57") === 1197, "parseTime 0:19:57");
ok(E.parseTime("19:75") === null, "parseTime tolak saat >= 60");
ok(E.parseTime("abc") === null, "parseTime tolak teks");
ok(E.formatTime(5495) === "1:31:35", "formatTime 5495");
ok(E.formatTime(1197) === "19:57", "formatTime 1197");
ok(E.formatPace(251) === "4:11/km", "formatPace 251");

/* ---------- 2. VDOT ---------- */
ok(near(E.vdotFromPerformance(5, 1197), 50, 0.6), "VDOT 5K 19:57 = 50");
ok(near(E.vdotFromPerformance(42.195, 11449), 50, 0.8), "VDOT M 3:10:49 = 50");
ok(near(E.vdotFromPerformance(10, 2484), 50, 0.6), "VDOT 10K 41:24 = 50");
const pt = E.predictTimes(50);
ok(near(pt.d5k, 1197, 25), "ramalan 5K VDOT 50 (" + pt.d5k + ")");
ok(near(pt.d10k, 2484, 45), "ramalan 10K VDOT 50 (" + pt.d10k + ")");
ok(near(pt.dHalf, 5495, 90), "ramalan HM VDOT 50 (" + pt.dHalf + ")");
ok(near(pt.dMarathon, 11449, 240), "ramalan M VDOT 50 (" + pt.dMarathon + ")");
const p50 = E.trainingPaces(50);
ok(near(p50.thresholdTarget, 251, 6), "pace ambang VDOT 50 (" + p50.thresholdTarget + ")");
ok(near(p50.easyTarget, 314, 12), "pace mudah VDOT 50 (" + p50.easyTarget + ")");
ok(near(p50.intervalTarget, 232, 6), "pace interval VDOT 50 (" + p50.intervalTarget + ")");
ok(near(p50.marathonTarget, 266, 10), "pace maraton VDOT 50 (" + p50.marathonTarget + ")");
ok(near(p50.repetitionTarget, 213, 8), "pace ulangan VDOT 50 (" + p50.repetitionTarget + ")");
ok(p50.easy.min <= p50.easyTarget && p50.easyTarget <= p50.easy.max, "jalur mudah mengandungi sasaran");
ok(p50.interval.min <= p50.intervalTarget && p50.intervalTarget <= p50.interval.max, "jalur interval mengandungi sasaran");
ok(near(E.vdotFromEasyPace(314), 50, 1.0), "VDOT dari kadar mudah 5:14/km (" + E.vdotFromEasyPace(314) + ")");

/* ---------- 3. pelan larian ---------- */
function buatPelan(goal, weeks, days, weekly, ref) {
  const start = "2027-01-04";
  const race = addDays(start, weeks * 7 - 1);
  const out = E.buildRunningPlan({
    goalRace: goal, raceDate: race, startDate: start, currentWeeklyKm: weekly, daysPerWeek: days,
    recentRace: ref || { distanceKm: 10, timeSec: E.parseTime("41:24") }
  });
  return { start, race, plan: out };
}

const senario = [["5K", 6, 3, 25], ["5K", 10, 5, 40], ["10K", 10, 4, 35], ["HM", 12, 5, 30], ["HM", 14, 6, 45], ["M", 16, 5, 55], ["M", 18, 6, 70], ["HM", 8, 3, 20]];
senario.forEach(([goal, weeks, days, weekly]) => {
  const { start, race, plan } = buatPelan(goal, weeks, days, weekly);
  const tag = goal + " " + weeks + "m " + days + "h";
  ok(!plan.error, "pelan " + tag + " tiada ralat" + (plan.error ? " -> " + plan.error : ""));
  if (plan.error) return;
  ok(plan.weeks.length === plan.weeksTotal && plan.weeksTotal === weeks, tag + ": bilangan minggu");
  ok(plan.summary.phases.reduce((s, p) => s + p.weeks, 0) <= weeks && plan.summary.phases.reduce((s, p) => s + p.weeks, 0) === weeks, tag + ": jumlah minggu fasa");
  const teks = JSON.stringify(plan);
  ok(!/undefined|NaN/.test(teks), tag + ": tiada undefined/NaN dalam pelan");

  let longOk = true, countOk = true, sumOk = true, growthOk = true, paceOk = true;
  plan.weeks.forEach((wk, i) => {
    const sum = wk.sessions.reduce((s, x) => s + x.distanceKm, 0);
    if (!near(sum, wk.targetKm, 0.35)) sumOk = false;
    const raceWk = wk.phase === "Perlumbaan";
    if (!raceWk && wk.sessions.length !== days) countOk = false;
    wk.sessions.forEach((s) => {
      if (!s.description || !s.title) paceOk = false;
      if (s.paceTarget === null || s.paceTarget === undefined || !(s.paceTarget > 0)) paceOk = false;
      if (s.type === "long") {
        if (s.distanceKm > wk.targetKm * 0.35 + 0.11) longOk = false;
        if (s.distanceKm > E.trainingPaces(plan.vdot) && false) longOk = false;
      }
    });
    if (i > 0 && !raceWk && wk.phase !== "Taper" && plan.weeks[i - 1].phase !== "Perlumbaan") {
      const prev = plan.weeks[i - 1].targetKm;
      if (!wk.isCutback && !plan.weeks[i - 1].isCutback && wk.targetKm > prev * 1.0801 + 0.11) growthOk = false;
    }
  });
  ok(sumOk, tag + ": jumlah sesi ≈ targetKm");
  ok(countOk, tag + ": bilangan sesi = hari seminggu (minggu biasa)");
  ok(longOk, tag + ": long run ≤ 35% isipadu");
  ok(growthOk, tag + ": kenaikan ≤ 8% (kecuali cutback/taper)");
  ok(paceOk, tag + ": setiap sesi ada judul, keterangan, pace");
  const last = plan.weeks[plan.weeks.length - 1];
  const raceS = last.sessions.find((s) => s.type === "race");
  ok(!!raceS && raceS.date === race, tag + ": sesi perlumbaan pada tarikh acara");
  ok(!!raceS && raceS.distanceKm === plan.goalDistanceKm, tag + ": jarak sesi perlumbaan");
  ok(plan.weeks.some((w) => w.isCutback), tag + ": ada minggu pemulihan");
  ok(plan.weeks.some((w) => w.phase === "Taper") || (goal === "5K" && last.targetKm <= plan.weeks[plan.weeks.length - 2].targetKm * 0.6), tag + ": ada fasa Taper atau minggu perlumbaan dipendekkan");
  ok(plan.predicted && plan.predicted.d5k > 0 && plan.predicted.dMarathon > 0, tag + ": ramalan masa lengkap");
  ok(plan.weeks[0].startDate === start, tag + ": minggu 1 mula pada tarikh mula");
});

/* pelan melalui kadar mudah sahaja */
const easyPlan = E.buildRunningPlan({ goalRace: "10K", raceDate: addDays("2027-01-04", 69), startDate: "2027-01-04", currentWeeklyKm: 30, daysPerWeek: 4, easyPaceSecPerKm: 314 });
ok(!easyPlan.error && near(easyPlan.vdot, 50, 1.0), "pelan dari kadar mudah sahaja (VDOT " + easyPlan.vdot + ")");

/* pengesahan input */
ok(!!E.buildRunningPlan({ goalRace: "10K", raceDate: "2027-01-04", startDate: "2027-01-04", currentWeeklyKm: 30, daysPerWeek: 4 }).error, "tolak: tiada rujukan prestasi");
ok(!!E.buildRunningPlan({ goalRace: "10K", raceDate: addDays("2027-01-04", 70), startDate: "2027-01-04", currentWeeklyKm: 30, daysPerWeek: 2, recentRace: { distanceKm: 10, timeSec: 2484 } }).error, "tolak: hari < 3");
ok(!!E.buildRunningPlan({ goalRace: "10K", raceDate: "2027-01-01", startDate: "2027-01-04", currentWeeklyKm: 30, daysPerWeek: 4, recentRace: { distanceKm: 10, timeSec: 2484 } }).error, "tolak: tarikh lumba sebelum mula");
ok(!!E.buildRunningPlan({ goalRace: "10K", raceDate: addDays("2027-01-04", 70), startDate: "2027-01-04", currentWeeklyKm: 2, daysPerWeek: 4, recentRace: { distanceKm: 10, timeSec: 2484 } }).error, "tolak: jarak mingguan < 5");
const pendek = E.buildRunningPlan({ goalRace: "M", raceDate: addDays("2027-01-04", 20), startDate: "2027-01-04", currentWeeklyKm: 30, daysPerWeek: 4, recentRace: { distanceKm: 10, timeSec: 2484 } });
ok(!pendek.error && pendek.warnings.length > 0, "amaran diberi bila masa tidak cukup");

/* ---------- 4. laras pelan ---------- */
(function ujiLaras() {
  const { start, plan } = buatPelan("HM", 12, 5, 30);
  const today = addDays(start, 22); // dalam minggu 4
  const missed = [
    plan.weeks[0].sessions[0].id, plan.weeks[0].sessions[1].id, plan.weeks[0].sessions[2].id,
    plan.weeks[1].sessions[0].id
  ];
  const missedKm = plan.weeks[0].sessions[0].distanceKm + plan.weeks[0].sessions[1].distanceKm +
    plan.weeks[0].sessions[2].distanceKm + plan.weeks[1].sessions[0].distanceKm;
  const res = E.adjustPlanForMissed(plan, missed, today);
  ok(!res.error, "laras: tiada ralat");
  ok(res.summary.missedCount === 4, "laras: bilangan sesi tertinggal (dapat " + res.summary.missedCount + ")");
  ok(near(res.summary.missedKm, missedKm, 0.05), "laras: missedKm betul (dapat " + res.summary.missedKm + " vs " + missedKm + ")");
  ok(near(res.summary.redistributedKm + res.summary.droppedKm, res.summary.missedKm, 0.3), "laras: redistributed + dropped = missedKm");
  ok(res.plan.id !== plan.id && res.plan.adjustedFrom === plan.id, "laras: id pelan baharu & adjustedFrom");
  let capOk = true, taperOk = true, missedMarked = 0;
  res.plan.weeks.forEach((wk, i) => {
    const asal = plan.weeks[i];
    if (wk.phase === "Taper" || wk.phase === "Perlumbaan") {
      const s1 = JSON.stringify(wk.sessions.map((s) => s.distanceKm));
      const s0 = JSON.stringify(asal.sessions.map((s) => s.distanceKm));
      if (s1 !== s0) taperOk = false;
    }
    wk.sessions.forEach((s) => { if (s.status === "missed") missedMarked++; });
    if (wk.targetKm > asal.targetKm * 1.1001 + 0.11) capOk = false;
  });
  ok(capOk, "laras: tiada minggu naik > 10%");
  ok(taperOk, "laras: minggu Taper/Perlumbaan tidak diubah");
  ok(missedMarked === 4, "laras: sesi tertinggal ditanda");
  ok(res.changes.length > 0, "laras: ada senarai perubahan");
  ok(res.changes.every((c) => c.afterKm >= c.beforeKm && c.addedKm > 0), "laras: setiap perubahan menambah km");
  // sesi pada tarikh hadapan diabaikan
  const res2 = E.adjustPlanForMissed(plan, [plan.weeks[11].sessions[0].id], today);
  ok(res2.summary.missedCount === 0 && res2.summary.missedKm === 0, "laras: sesi tarikh hadapan diabaikan");
})();

/* ---------- 5. musim ---------- */
Object.keys(E.SUKAN_SENARAI).forEach((sport) => {
  E.SUKAN_SENARAI[sport].events.forEach((event) => {
    const start = "2027-01-04";
    const evDate = addDays(start, 12 * 7 - 1);
    const s = E.buildSeason({ sport, event, level: "intermediate", hoursPerWeek: 8, daysPerWeek: 5, eventDate: evDate, startDate: start });
    const tag = "musim " + sport + "/" + event;
    ok(!s.error, tag + " tiada ralat" + (s.error ? " -> " + s.error : ""));
    if (s.error) return;
    ok(s.weeksTotal === 12, tag + ": 12 minggu");
    ok(s.phases.length >= 3, tag + ": ≥ 3 fasa");
    ok(s.phases.reduce((a, p) => a + p.weeks, 0) === s.weeksTotal, tag + ": jumlah minggu fasa = mingguTotal");
    const teks = JSON.stringify(s);
    ok(!/undefined|NaN/.test(teks), tag + ": tiada undefined/NaN");
    [0, 1, s.peakWeekNo - 1].forEach((idx) => {
      const wk = s.weeks[idx];
      ok(wk && wk.days.length > 0 && wk.days.every((d) => d.sessions.length > 0), tag + ": minggu " + (idx + 1) + " ada sesi");
      const jum = wk.days.reduce((a, d) => a + d.sessions.reduce((b, x) => b + x.durationMin, 0), 0);
      ok(near(jum, wk.hours * 60, wk.hours * 60 * 0.10 + 1), tag + ": tempoh minggu " + (idx + 1) + " ≈ jam (" + jum + " vs " + wk.hours * 60 + ")");
    });
    ok(s.phases.every((p) => p.keySessions.length >= 1 && p.keySessions.every((k) => k.title && k.detail)), tag + ": sesi utama setiap fasa");
    ok(s.weeks.every((w) => w.days.length <= 5), tag + ": tiada lagi hari daripada hari seminggu");
  });
});

const sTanpaTarikh = E.buildSeason({ sport: "hyrox", event: "open", level: "beginner", hoursPerWeek: 5, daysPerWeek: 4, eventDate: null, startDate: "2027-01-04" });
ok(!sTanpaTarikh.error && sTanpaTarikh.weeksTotal === 12 && sTanpaTarikh.warnings.length > 0, "musim tanpa tarikh acara = 12 minggu + amaran");
const sLevel = ["beginner", "intermediate", "advanced"].map((lv) => E.buildSeason({ sport: "cycling", event: "gran-fondo", level: lv, hoursPerWeek: 8, daysPerWeek: 4, startDate: "2027-01-04" }));
ok(sLevel[0].weeks[5].hours < sLevel[1].weeks[5].hours && sLevel[1].weeks[5].hours < sLevel[2].weeks[5].hours, "tahap mengubah jam mingguan (" + sLevel.map((x) => x.weeks[5].hours).join(" < ") + ")");
ok(!!E.buildSeason({ sport: "lari", event: "5K", level: "beginner", hoursPerWeek: 5, daysPerWeek: 4 }).error, "tolak: sukan tidak sah");

/* ---------- 6. v1.1: pelan acara ---------- */
(function ujiAcara() {
  const k = (t) => E.resolveEventCodes(t).join(",");
  ok(k("Lompat Jauh, Lompat Kijang") === "LJ,TJ", "kod LJ,TJ -> " + k("Lompat Jauh, Lompat Kijang"));
  ok(k("100m, 400m, 100m Lari Berpagar") === "100mH,400m,100m", "kod DA1114 -> " + k("100m, 400m, 100m Lari Berpagar"));
  ok(k("800m, 5000m, 3000m Lari Berhalangan") === "3000mSC,5000m,800m", "kod DA1115 -> " + k("800m, 5000m, 3000m Lari Berhalangan"));
  ok(k("10000m Jalan Kaki") === "10000mW", "kod jalan kaki -> " + k("10000m Jalan Kaki"));
  ok(k("10000m") === "10000m", "kod 10000m -> " + k("10000m"));
  ok(k("Simpanan / Kuartet") === "RELAY", "kod kuartet -> " + k("Simpanan / Kuartet"));
  ok(k("110m Lari Berpagar") === "110mH", "kod 110mH -> " + k("110m Lari Berpagar"));
  ok(k("400m, 400m Lari Berpagar") === "400mH,400m", "kod DA1102 -> " + k("400m, 400m Lari Berpagar"));
  ok(k("Rejam Lembing") === "JT", "kod JT -> " + k("Rejam Lembing"));
  ok(k("Lontar Peluru, Lempar Cakera") === "DT,SP", "kod lontar -> " + k("Lontar Peluru, Lempar Cakera"));
  ok(k("Lompat Tinggi, Lompat Kijang") === "TJ,HJ", "kod HJ/TJ -> " + k("Lompat Tinggi, Lompat Kijang"));
  ok(k({ acara: "1500m, 400m Lari Berpagar" }).includes("1500m") && k({ acara: "1500m, 400m Lari Berpagar" }).includes("400mH"), "resolve dari objek atlet");

  const start = "2027-01-04";
  const evDate = addDays(start, 12 * 7 - 1);
  E.EVENT_CATALOG.forEach((ev) => {
    [3, 5, 6].forEach((days) => {
      const p = E.buildEventPlan({ event: ev.code, startDate: start, eventDate: evDate, daysPerWeek: days, level: "intermediate" });
      const tag = "acara " + ev.code + " " + days + "h";
      ok(!p.error, tag + " tiada ralat" + (p.error ? " -> " + p.error : ""));
      if (p.error) return;
      ok(p.weeks.length === p.weeksTotal && p.weeksTotal === 12, tag + ": bilangan minggu");
      ok(p.phases.length >= 3 && p.phases.reduce((s, x) => s + x.weeks, 0) === 12, tag + ": jumlah minggu fasa");
      const teks = JSON.stringify(p);
      ok(!/undefined|NaN/.test(teks), tag + ": tiada undefined/NaN");
      let semuaAda = true, judulOk = true, kiraOk = true;
      p.weeks.forEach((wk) => {
        if (!wk.sessions.length) semuaAda = false;
        const adaSim = wk.sessions.some((s) => s.component === "Simulasi");
        if (!adaSim && wk.sessions.length !== days) kiraOk = false;
        wk.sessions.forEach((s) => {
          if (!s.title || !s.detail || !(s.durationMin >= 20)) judulOk = false;
        });
      });
      ok(semuaAda, tag + ": setiap minggu ada sesi");
      ok(judulOk, tag + ": setiap sesi ada tajuk, keterangan, tempoh");
      ok(kiraOk, tag + ": bilangan sesi = hari seminggu (kecuali minggu kejohanan)");
      const puncak = p.weeks.filter((w) => w.phase === "Puncak").reduce((m, w) => Math.max(m, w.totalMin), 0);
      const taperW = p.weeks.filter((w) => w.phase === "Taper");
      const taperOk = taperW.every((w) => w.sessions.some((s) => s.component === "Simulasi")
        ? w.totalMin <= puncak * 0.85 + 0.01
        : w.totalMin <= puncak * 0.7 + 0.01);
      ok(taperOk, tag + ": taper ≤ 70% puncak (minggu kejohanan ≤ 85%)");
      const last = p.weeks[p.weeks.length - 1];
      const sim = last.sessions.find((s) => s.component === "Simulasi");
      ok(!!sim && sim.date === evDate && sim.title.indexOf("SIMULASI PERTANDINGAN") === 0, tag + ": simulasi pada tarikh kejohanan");
      ok(p.phases.every((f) => f.keySessions.length >= 1), tag + ": sesi utama setiap fasa");
    });
  });
  const tanpaTarikh = E.buildEventPlan({ event: "LJ", startDate: start, eventDate: null, daysPerWeek: 4, level: "beginner" });
  ok(!tanpaTarikh.error && tanpaTarikh.weeksTotal === 8 && tanpaTarikh.warnings.length > 0, "acara tanpa tarikh = 8 minggu + amaran");
  ok(!!E.buildEventPlan({ event: "abc", startDate: start, eventDate: null, daysPerWeek: 4, level: "beginner" }).error, "tolak acara tidak sah");
  const lv = ["beginner", "intermediate", "advanced"].map((l) => E.buildEventPlan({ event: "100m", startDate: start, eventDate: null, daysPerWeek: 5, level: l }));
  ok(lv[0].weeks[1].totalMin < lv[1].weeks[1].totalMin && lv[1].weeks[1].totalMin < lv[2].weeks[1].totalMin, "tahap mengubah isipadu pelan acara (" + lv.map((x) => x.weeks[1].totalMin).join(" < ") + ")");
})();

/* ---------- 7. v1.1: beban sRPE & ACWR ---------- */
(function ujiACWR() {
  ok(E.sessionLoad({ durationMin: 60, rpe: 7 }) === 420, "sessionLoad 60x7=420");
  ok(E.sessionLoad({ durationMin: 0, rpe: 7 }) === 0, "sessionLoad tempoh 0 = 0");
  ok(E.sessionLoad(null) === 0, "sessionLoad null = 0");

  const today = "2027-01-31";
  function logMinggu(minggu, hari) {
    const keluar = [];
    minggu.forEach((offs) => {
      offs.forEach((o) => {
        keluar.push({ id: "x" + keluar.length, athleteId: "A1", date: addDays(today, -o), jenis: "Lari", durationMin: 80, rpe: 5 });
      });
    });
    return keluar;
  }
  const empatMinggu = [[0, 2, 4, 6], [7, 9, 11, 13], [14, 16, 18, 20], [21, 23, 25, 27]];
  const log1 = logMinggu(empatMinggu);
  const r1 = E.computeACWR(log1, "A1", today);
  ok(r1.daily.length === 28, "ACWR: 28 hari harian");
  ok(near(r1.acuteLoad, 1600, 0.01) && near(r1.chronicWeeklyLoad, 1600, 0.01), "ACWR: akut 1600 & kronik 1600");
  ok(near(r1.acwr, 1.0, 0.01) && r1.status === "Optimum", "ACWR 1.0 = Optimum (" + r1.acwr + " " + r1.status + ")");
  ok(r1.cukupData === true && r1.daysWithData === 16, "ACWR: cukupData & hari data");

  const log2 = logMinggu([[0, 1, 2, 3, 4, 6]].concat(empatMinggu.slice(1)));
  const r2 = E.computeACWR(log2, "A1", today);
  ok(near(r2.acwr, 1.33, 0.02) && r2.status === "Waspada", "ACWR 1.33 = Waspada (" + r2.acwr + " " + r2.status + ")");

  const log3 = logMinggu([[0, 1, 2, 3, 4, 5, 6, 1]].concat(empatMinggu.slice(1)));
  const r3 = E.computeACWR(log3, "A1", today);
  ok(r3.acwr > 1.5 && r3.status === "Risiko tinggi", "ACWR >1.5 = Risiko tinggi (" + r3.acwr + " " + r3.status + ")");

  const kosong = E.computeACWR([], "A1", today);
  ok(kosong.acwr === null && kosong.status === "Tiada data" && kosong.daily.length === 28, "ACWR kosong = Tiada data");

  const kurang = E.computeACWR(logMinggu([[0, 2]]), "A1", today);
  ok(kurang.cukupData === false && kurang.daysWithData === 2, "ACWR kurang data ditanda");

  const pasukan = E.computeTeamLoad(log1, [{ id: "A1", nama: "Atlet Satu", bib: "B1", acara: "800m" }, { id: "A2", nama: "Atlet Dua", bib: "B2", acara: "100m" }], today);
  ok(pasukan.length === 2 && pasukan[0].athleteId === "A1" && pasukan[1].status === "Tiada data", "computeTeamLoad: susunan & status");
  ok(pasukan[0].nama === "Atlet Satu" && pasukan[0].bib === "B1", "computeTeamLoad: nama & bib");
  const abaikan = E.computeACWR([{ id: "z", athleteId: "A1", date: addDays(today, 5), durationMin: 60, rpe: 10 }], "A1", today);
  ok(abaikan.acuteLoad === 0 && abaikan.acwr === null, "ACWR abaikan log tarikh hadapan");
})();

/* ---------- 9. analitik kemajuan (v1.5.0) ---------- */
(function () {
  const t = "2026-12-24"; // Khamis
  const l = [
    { athleteId: "A1", date: "2026-12-24", durationMin: 60, rpe: 7 }, // 420
    { athleteId: "A1", date: "2026-12-22", durationMin: 30, rpe: 5 }, // 150
    { athleteId: "A1", date: "2026-12-20", durationMin: 40, rpe: 5 }, // 200
    { athleteId: "A1", date: "2026-12-17", durationMin: 50, rpe: 6 }, // 300
    { athleteId: "A1", date: "2026-12-15", durationMin: 50, rpe: 6 }, // 300
    { athleteId: "A1", date: "2026-12-10", durationMin: 45, rpe: 6 }, // 270
    { athleteId: "B2", date: "2026-12-24", durationMin: 90, rpe: 8 }  // 720 atlet lain
  ];
  const w2 = E.computeWeeklyLoads(l, "A1", t, 2);
  ok(w2.weeks.length === 2, "weekly: 2 minggu");
  ok(w2.weeks[0].weekStart === "2026-12-14" && w2.weeks[0].weekEnd === "2026-12-20", "weekly: minggu Isnin-Ahad");
  ok(w2.weeks[0].load === 800 && w2.weeks[0].sessions === 3 && w2.weeks[0].daysActive === 3, "weekly: 800 AU, 3 sesi, 3 hari (dapat " + JSON.stringify(w2.weeks[0]) + ")");
  ok(w2.weeks[1].weekStart === "2026-12-21" && w2.weeks[1].load === 570 && w2.weeks[1].sessions === 2, "weekly: 570 AU, 2 sesi (minggu 21 Dis), atlet lain diabaikan");
  const w3 = E.computeWeeklyLoads(l, "A1", t, 3);
  ok(w3.weeks[0].weekStart === "2026-12-07" && w3.weeks[0].load === 270, "weekly: 3 minggu, 270 AU");
  ok(E.computeWeeklyLoads([], "A1", t, 8).weeks.every((w) => w.load === 0 && w.sessions === 0), "weekly: kosong = 0");

  const m2 = E.computeMonotonyStrain(l, "A1", t, 2).weeks;
  ok(near(m2[0].monotony, 0.84, 0.01) && m2[0].strain === 672, "monotoni/strain minggu 14 Dis = 0.84 / 672 (dapat " + m2[0].monotony + " / " + m2[0].strain + ")");
  ok(near(m2[1].monotony, 0.55, 0.01) && m2[1].strain === 313.5, "monotoni/strain minggu 21 Dis = 0.55 / 313.5 (dapat " + m2[1].monotony + " / " + m2[1].strain + ")");
  const mKosong = E.computeMonotonyStrain([], "A1", t, 1).weeks[0];
  ok(mKosong.monotony === null && mKosong.strain === null, "monotoni null bila tiada beban");

  const ser = E.computeAcwrSeries(l, "A1", t, 28).series;
  ok(ser.length === 28 && ser[27].date === t && ser[0].date === "2026-11-27", "acwrSeries: 28 titik, terakhir = hari ini");
  ok(ser[27].acute === 770 && ser[27].chronicWeekly === 410, "acwrSeries: akut 770, kronik 410 (dapat " + ser[27].acute + ", " + ser[27].chronicWeekly + ")");
  ok(ser[27].acwr === null && ser[27].status === "Tiada data", "acwrSeries: kurang 14 hari = Tiada data");
  const lPadat = [];
  for (let i = 0; i < 28; i++) lPadat.push({ athleteId: "A1", date: addDays(t, -i), durationMin: 60, rpe: 5 });
  const s2 = E.computeAcwrSeries(lPadat, "A1", t, 28).series;
  ok(near(s2[27].acwr, 1, 0.01) && s2[27].status === "Optimum", "acwrSeries: beban malar = 1.0 Optimum (dapat " + s2[27].acwr + ")");

  const sesi = [{ tarikh: "2026-12-22", tajuk: "Sesi A" }, { tarikh: "2026-12-24", tajuk: "Sesi B" }, { tarikh: "2026-12-26", tajuk: "Akan datang" }];
  const c = E.computeCompliance(sesi, l, "A1", t);
  ok(c.dirancang === 2 && c.dilaksana === 2 && c.pct === 100 && c.lebih === 4, "pematuhan: 2/2 = 100%, lebih 4 (dapat " + JSON.stringify([c.dirancang, c.dilaksana, c.pct, c.lebih]) + ")");
  ok(c.senarai.length === 2 && c.senarai[0].ada === true, "pematuhan: senarai hanya tarikh <= hari ini");
  const c2 = E.computeCompliance([{ tarikh: "2026-12-22", tajuk: "X" }, { tarikh: "2026-12-23", tajuk: "Y" }], l, "A1", t);
  ok(c2.dirancang === 2 && c2.dilaksana === 1 && c2.pct === 50, "pematuhan: 1/2 = 50%");
  ok(E.computeCompliance([], l, "A1", t).pct === null, "pematuhan: tiada pelan = null");

  const k = E.computeConsistency(l, "A1", t, 3);
  ok(k.sesi === 6 && k.hariAktif === 6 && k.purataSesiMinggu === 2, "konsistensi: 6 sesi, 6 hari, 2 sesi/minggu");

  const pr = E.computePerformanceTrend([
    { tarikh: "2026-12-01", acara: "100m", jarakKm: 0.1, masa: "12.4" },
    { tarikh: "2026-11-15", acara: "5K", jarakKm: 5, masa: "19:57" },
    { tarikh: "2026-12-10", acara: "Lontar Peluru", masa: "11.20" }
  ]).senarai;
  ok(pr.length === 3 && pr[0].tarikh === "2026-11-15" && pr[1].tarikh === "2026-12-01", "prestasi: disusun tarikh menaik");
  ok(pr[0].masaSaat === 1197 && pr[0].vdot === 50 && pr[0].masaTeks === "19:57", "prestasi: 5K 19:57 VDOT 50");
  ok(pr[1].masaSaat === 12.4 && pr[1].masaTeks === "12.40 s" && pr[1].vdot === null, "prestasi: 100m 12.40 s, tiada VDOT");
  ok(pr[2].vdot === null && pr[2].masaTeks === "11.20", "prestasi: acara padang simpan teks asal");

  const prompt = E.buildAnalisisPrompt({
    tarikh: t,
    atlet: { nama: "Farah Nabilah binti Jefri", bib: "DA1114", jantina: "Perempuan", umur: 20, acara: "100m, 400m", antropometri: { tinggiBerdiriCm: 160, beratKg: 52, bmi: 20.3, phvTahun: 15 } },
    acwr: { acwr: 1.12, status: "Optimum", acuteLoad: 570, chronicWeeklyLoad: 509.3, daysWithData: 18 },
    mingguan: w3.weeks, monotoni: m2, pematuhan: c, konsistensi: k, prestasi: pr
  });
  ok(typeof prompt === "string" && prompt.includes("Farah Nabilah binti Jefri") && prompt.includes("DA1114"), "prompt: nama & bib");
  ok(prompt.includes("ACWR: 1.12 (Optimum)") && prompt.includes("100m 12.40 s"), "prompt: ACWR & prestasi");
  ok(prompt.includes("1. RINGKASAN") && prompt.includes("CADANGAN LATIHAN") && prompt.includes("AMARAN PERUBATAN"), "prompt: format jawapan");
  ok(!/undefined|NaN/.test(prompt), "prompt: tiada undefined/NaN");
  ok(prompt.split("\n").length <= 40, "prompt: <= 40 baris (dapat " + prompt.split("\n").length + ")");
  const pKosong = E.buildAnalisisPrompt({ atlet: { nama: "X" } });
  ok(!/undefined|NaN/.test(pKosong) && pKosong.includes("Belum direkod"), "prompt: data kosong tiada undefined");
})();

/* ---------- laporan ---------- */
console.log("LULUS: " + pass + "  GAGAL: " + fail);
if (fail) {
  fails.forEach((f) => console.log("  ✗ " + f));
  process.exit(1);
}
console.log("Semua ujian enjin lulus.");
