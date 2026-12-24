/* =====================================================================
   AthleteEngine v1.0.0 — enjin pengiraan App e-Training IPGKDA
   Tulen (tiada DOM, tiada rangkaian). Dual export: window / module.exports
   Semua teks dalam Bahasa Melayu Malaysia.
   ===================================================================== */
(function (globalScope) {
  "use strict";

  var VERSION = "1.0.0";
  var KM = { "5K": 5, "10K": 10, "HM": 21.0975, "M": 42.195 };
  var LABEL_ACARA = { "5K": "5K", "10K": "10K", "HM": "Separuh Maraton (21.1 km)", "M": "Maraton (42.2 km)" };
  var CAP_MAX = { "5K": 60, "10K": 75, "HM": 95, "M": 120 };
  var CAP_MIN = { "5K": 20, "10K": 28, "HM": 40, "M": 55 };
  var CAP_LONG = { "5K": 14, "10K": 18, "HM": 24, "M": 32 };
  var MIN_WEEKS = { "5K": 4, "10K": 4, "HM": 8, "M": 12 };

  /* ---------- utiliti ---------- */
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function round(x, d) { var p = Math.pow(10, d || 0); return Math.round((x + (x >= 0 ? 1 : -1) * 1e-12) * p) / p; }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  function fromISO(s) {
    var p = String(s).split("-").map(Number);
    return new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  }
  function toISO(d) {
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
  }
  function addDays(iso, n) {
    var d = fromISO(iso);
    d.setUTCDate(d.getUTCDate() + n);
    return toISO(d);
  }
  function weekday(iso) { return (fromISO(iso).getUTCDay() + 6) % 7; } // Isnin=0 … Ahad=6
  function daysBetween(a, b) { return Math.round((fromISO(b).getTime() - fromISO(a).getTime()) / 86400000); }
  function isValidISO(s) {
    if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    var d = fromISO(s);
    return !isNaN(d.getTime()) && toISO(d) === s;
  }

  /* ---------- masa & pace ---------- */
  function parseTime(str) {
    if (typeof str === "number") return isFinite(str) && str > 0 ? str : null;
    if (typeof str !== "string") return null;
    var t = str.trim();
    if (!/^\d{1,3}(:\d{1,2}){1,2}$/.test(t)) return null;
    var p = t.split(":").map(Number);
    for (var i = 1; i < p.length; i++) if (p[i] >= 60) return null;
    if (p.length === 2) return p[0] * 60 + p[1];
    return p[0] * 3600 + p[1] * 60 + p[2];
  }
  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) return "-";
    var s = Math.round(sec);
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    return h > 0 ? h + ":" + pad2(m) + ":" + pad2(ss) : m + ":" + pad2(ss);
  }
  function formatPace(secPerKm) {
    if (!isFinite(secPerKm) || secPerKm <= 0) return "-";
    var s = Math.round(secPerKm);
    return Math.floor(s / 60) + ":" + pad2(s % 60) + "/km";
  }

  /* ---------- VDOT (Daniels) ---------- */
  function vo2AtSpeed(v) { return -4.60 + 0.182258 * v + 0.000104 * v * v; }
  function pctVo2maxAt(tMin) {
    return 0.8 + 0.1894393 * Math.exp(-0.012778 * tMin) + 0.2989558 * Math.exp(-0.1932605 * tMin);
  }
  function vdotRaw(vdot, distKm, tMin) {
    return vo2AtSpeed((distKm * 1000) / tMin) / pctVo2maxAt(tMin);
  }
  function vdotFromPerformance(distKm, timeSec) {
    distKm = Number(distKm); timeSec = Number(timeSec);
    if (!(distKm > 0) || !(timeSec > 0)) return null;
    var t = timeSec / 60;
    var v = vdotRaw(null, distKm, t);
    return isFinite(v) ? round(v, 2) : null;
  }
  function predictFromVdot(vdot, distKm) {
    vdot = Number(vdot); distKm = Number(distKm);
    if (!(vdot > 0) || !(distKm > 0)) return null;
    var lo = 0.5, hi = 1800, mid, f;
    for (var i = 0; i < 90; i++) {
      mid = (lo + hi) / 2;
      f = vdotRaw(null, distKm, mid) - vdot;
      if (f > 0) lo = mid; else hi = mid;
    }
    return Math.round(((lo + hi) / 2) * 60);
  }
  function predictTimes(vdot) {
    vdot = Number(vdot);
    if (!(vdot > 0)) return null;
    return {
      d5k: predictFromVdot(vdot, 5),
      d10k: predictFromVdot(vdot, 10),
      dHalf: predictFromVdot(vdot, 21.0975),
      dMarathon: predictFromVdot(vdot, 42.195)
    };
  }
  function paceFromVdotPct(vdot, pct) {
    var target = vdot * pct;
    var a = 0.000104, b = 0.182258, c = -(target + 4.60);
    var v = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
    return 60000 / v; // saat per km
  }
  function band(vdot, lo, hi) {
    var a = paceFromVdotPct(vdot, lo), b = paceFromVdotPct(vdot, hi);
    return { min: Math.round(Math.min(a, b)), max: Math.round(Math.max(a, b)) };
  }
  function trainingPaces(vdot) {
    vdot = Number(vdot);
    if (!(vdot > 0)) return null;
    return {
      easy: band(vdot, 0.65, 0.79),
      marathon: band(vdot, 0.80, 0.89),
      threshold: band(vdot, 0.88, 0.92),
      interval: band(vdot, 0.98, 1.00),
      repetition: band(vdot, 1.05, 1.10),
      easyTarget: Math.round(paceFromVdotPct(vdot, 0.68)),
      marathonTarget: Math.round(paceFromVdotPct(vdot, 0.84)),
      thresholdTarget: Math.round(paceFromVdotPct(vdot, 0.90)),
      intervalTarget: Math.round(paceFromVdotPct(vdot, 0.99)),
      repetitionTarget: Math.round(paceFromVdotPct(vdot, 1.07))
    };
  }
  function vdotFromEasyPace(easyPaceSecPerKm) {
    easyPaceSecPerKm = Number(easyPaceSecPerKm);
    if (!(easyPaceSecPerKm > 120 && easyPaceSecPerKm < 900)) return null;
    var v = 60000 / easyPaceSecPerKm;
    return round(vo2AtSpeed(v) / 0.68, 2);
  }

  /* =====================================================================
     PELAN LARIAN
     ===================================================================== */
  var SLOTS = {
    3: [{ day: 1, role: "q1" }, { day: 3, role: "easy" }, { day: 6, role: "long" }],
    4: [{ day: 1, role: "q1" }, { day: 3, role: "q2" }, { day: 4, role: "easy" }, { day: 6, role: "long" }],
    5: [{ day: 1, role: "q1" }, { day: 2, role: "easy" }, { day: 3, role: "q2" }, { day: 4, role: "easy" }, { day: 6, role: "long" }],
    6: [{ day: 1, role: "q1" }, { day: 2, role: "easy" }, { day: 3, role: "q2" }, { day: 4, role: "easy" }, { day: 5, role: "q3" }, { day: 6, role: "long" }],
    7: [{ day: 0, role: "rec" }, { day: 1, role: "q1" }, { day: 2, role: "easy" }, { day: 3, role: "q2" }, { day: 4, role: "easy" }, { day: 5, role: "q3" }, { day: 6, role: "long" }]
  };
  var ROLE_W = { long: 0.32, q1: 0.22, q2: 0.18, q3: 0.14, easy: 0.12, rec: 0.08 };
  var FOKUS_FASA = {
    "Asas": "Asas aerobik + tempo ringan",
    "Bina": "Bina isipadu + interval",
    "Puncak": "Khusus acara + simulasi",
    "Taper": "Taper — kurangkan isipadu, kekalkan keamatan",
    "Perlumbaan": "Minggu perlumbaan"
  };

  function tarikhDalamMinggu(weekStart, day) {
    var off = ((day - weekday(weekStart)) + 7) % 7;
    return addDays(weekStart, off);
  }
  function labelZon(zone, paces, racePace) {
    if (zone === "easy") return "Mudah " + formatPace(paces.easyTarget);
    if (zone === "recovery") return "Pemulihan " + formatPace(paces.easy.max + 20);
    if (zone === "long") return "Panjang " + formatPace(paces.easyTarget);
    if (zone === "threshold") return "Ambang " + formatPace(paces.thresholdTarget);
    if (zone === "interval") return "Interval " + formatPace(paces.intervalTarget);
    if (zone === "repetition") return "Ulangan " + formatPace(paces.repetitionTarget);
    if (zone === "marathon") return "Maraton " + formatPace(paces.marathonTarget);
    if (zone === "race") return "Sasaran lumba " + formatPace(racePace);
    return "";
  }

  function bangunSesi(item, weekNo, idx, ctx, phase) {
    var paces = ctx.paces, goal = ctx.goal, km = item.km;
    var type = "easy", zone = "easy", title = "Larian mudah", desc = "", paceTarget = paces.easyTarget;
    var P = {
      mudah: formatPace(paces.easyTarget), ambang: formatPace(paces.thresholdTarget),
      interval: formatPace(paces.intervalTarget), ulangan: formatPace(paces.repetitionTarget),
      maraton: formatPace(paces.marathonTarget)
    };

    function tempoSesi() {
      type = "threshold"; zone = "threshold"; paceTarget = paces.thresholdTarget;
      var main = Math.max(1, km - 3.5);
      var min = Math.max(10, Math.min(35, Math.round((main * paces.thresholdTarget / 60) / 5) * 5));
      title = "Tempo ambang";
      desc = "Panaskan 2 km mudah (" + P.mudah + "). Tempo berterusan " + min + " min @ pace ambang (" + P.ambang + "). Sejukkan 1.5 km mudah.";
    }
    function intervalSesi(jenis) {
      type = "interval"; zone = "interval"; paceTarget = paces.intervalTarget;
      var main = Math.max(1.5, km - 3.5);
      if (jenis === "1600") {
        var r16 = Math.max(3, Math.min(5, Math.floor(main / 1.6)));
        title = "Interval VO2max " + r16 + " × 1600 m";
        desc = "Panaskan 2 km mudah (" + P.mudah + "). " + r16 + " × 1600 m @ pace interval (" + P.interval + "), rehat 2 min joging. Sejukkan 1.5 km mudah.";
      } else if (jenis === "400") {
        title = "Interval ringan 6 × 400 m";
        desc = "Panaskan 2 km mudah (" + P.mudah + "). 6 × 400 m @ pace interval (" + P.interval + "), rehat 90 s joging. Sejukkan 1.5 km mudah.";
      } else {
        var r1k = Math.max(3, Math.min(6, Math.round(main)));
        title = "Interval VO2max " + r1k + " × 1000 m";
        desc = "Panaskan 2 km mudah (" + P.mudah + "). " + r1k + " × 1000 m @ pace interval (" + P.interval + "), rehat 2 min joging. Sejukkan 1.5 km mudah.";
      }
    }
    function maratonSesi() {
      type = "marathon"; zone = "marathon"; paceTarget = paces.marathonTarget;
      var main = Math.max(2, km - 3.5);
      if (goal === "M") {
        title = "Blok pace maraton 2 × 4 km";
        desc = "Panaskan 2 km mudah (" + P.mudah + "). 2 × 4 km @ pace maraton (" + P.maraton + "), rehat 1 km joging. Sejukkan 1.5 km mudah.";
      } else if (goal === "HM") {
        title = "Blok pace maraton 2 × 3 km";
        desc = "Panaskan 2 km mudah (" + P.mudah + "). 2 × 3 km @ pace maraton (" + P.maraton + "), rehat 1 km joging. Sejukkan 1.5 km mudah.";
      } else {
        title = "Blok pace maraton " + Math.max(2, Math.round(main)) + " km";
        desc = "Panaskan 2 km mudah (" + P.mudah + "). " + Math.max(2, Math.round(main)) + " km berterusan @ pace maraton (" + P.maraton + "). Sejukkan 1.5 km mudah.";
      }
    }

    if (item.role === "long") {
      type = "long"; zone = "long"; title = "Larian panjang"; paceTarget = paces.easyTarget;
      if (phase === "Asas") {
        desc = "Larian panjang " + round(km, 1) + " km @ pace mudah (" + P.mudah + "), kekal Zon 2. RPE 3–4/10.";
      } else if (phase === "Taper") {
        desc = "Larian panjang ringan " + round(km, 1) + " km @ pace mudah (" + P.mudah + "). Tidak perlu blok laju.";
      } else {
        var blok = goal === "M" ? 6 : (goal === "HM" ? 5 : 3);
        desc = "Larian panjang " + round(km, 1) + " km @ pace mudah (" + P.mudah + "). " + blok + " km terakhir pada pace maraton (" + P.maraton + ").";
      }
    } else if (item.role === "q1") {
      if (phase === "Asas") tempoSesi();
      else if (phase === "Bina") {
        if (goal === "M") maratonSesi(); else intervalSesi("1000");
      } else if (phase === "Puncak") {
        if (goal === "5K") intervalSesi("1000");
        else if (goal === "10K") intervalSesi("1600");
        else if (goal === "HM") {
          type = "threshold"; zone = "threshold"; paceTarget = paces.thresholdTarget;
          title = "Tempo ambang 3 × 2 km";
          desc = "Panaskan 2 km mudah (" + P.mudah + "). 3 × 2 km @ pace ambang (" + P.ambang + "), rehat 90 s joging. Sejukkan 1.5 km mudah.";
        } else maratonSesi();
      } else if (phase === "Taper") {
        intervalSesi("400");
      } else tempoSesi();
    } else if (item.role === "q2") {
      if (phase === "Asas") {
        type = "threshold"; zone = "threshold"; paceTarget = paces.thresholdTarget;
        title = "Tempo berpecah 3 × 8 min";
        desc = "Panaskan 2 km mudah (" + P.mudah + "). 3 × 8 min @ pace ambang (" + P.ambang + "), rehat 2 min joging. Sejukkan 1.5 km mudah.";
      } else if (phase === "Taper") {
        type = "threshold"; zone = "threshold"; paceTarget = paces.thresholdTarget;
        title = "Tempo ringan 2 × 1.5 km";
        desc = "Panaskan 2 km mudah (" + P.mudah + "). 2 × 1.5 km @ pace ambang (" + P.ambang + "), rehat 2 min joging. Sejukkan 1.5 km mudah.";
      } else if (goal === "HM") maratonSesi();
      else if (goal === "M") tempoSesi();
      else {
        type = "threshold"; zone = "threshold"; paceTarget = paces.thresholdTarget;
        title = "Tempo berpecah 4 × 6 min";
        desc = "Panaskan 2 km mudah (" + P.mudah + "). 4 × 6 min @ pace ambang (" + P.ambang + "), rehat 90 s joging. Sejukkan 1.5 km mudah.";
      }
    } else if (item.role === "q3") {
      type = "repetition"; zone = "repetition"; paceTarget = paces.repetitionTarget;
      title = "Larian mudah + stride";
      var n = phase === "Taper" ? 4 : 6;
      desc = "Larian mudah " + round(Math.max(1, km - 0.5), 1) + " km (" + P.mudah + ") + " + n + " × 20 s pecut @ pace ulangan (" + P.ulangan + "), rehat 60 s berjalan. Sejukkan 0.5 km mudah.";
    } else if (item.role === "rec") {
      type = "recovery"; zone = "recovery"; title = "Larian pemulihan"; paceTarget = paces.easy.max + 20;
      desc = "Larian pemulihan " + round(km, 1) + " km sangat mudah (" + formatPace(paces.easy.max + 20) + "), RPE 2–3/10.";
    } else {
      type = "easy"; zone = "easy"; title = "Larian mudah"; paceTarget = paces.easyTarget;
      desc = "Larian mudah " + round(km, 1) + " km @ pace mudah (" + P.mudah + "). Sasaran RPE 3–4/10, boleh bercakap.";
      if (phase === "Taper") desc = "Larian mudah " + round(km, 1) + " km @ pace mudah (" + P.mudah + ") + 4 × 20 s stride ringan.";
    }

    return {
      id: "w" + weekNo + "s" + (idx + 1), weekNo: weekNo, day: item.day, date: item.date,
      type: type, zone: zone, title: title, distanceKm: round(km, 1),
      paceTarget: paceTarget, paceZoneLabel: labelZon(zone, paces, ctx.racePace), description: desc
    };
  }

  function agihJarak(slots, targetKm, capLong) {
    var totalW = slots.reduce(function (s, x) { return s + ROLE_W[x.role]; }, 0);
    var items = slots.map(function (x) { return { day: x.day, role: x.role, date: x.date, km: targetKm * ROLE_W[x.role] / totalW }; });
    var li = items.filter(function (i) { return i.role === "long"; })[0];
    if (li) {
      var maxLong = Math.min(capLong, targetKm * 0.35);
      if (li.km > maxLong) {
        var ex = li.km - maxLong; li.km = maxLong;
        var lain = items.filter(function (i) { return i !== li; });
        var ow = lain.reduce(function (s, i) { return s + ROLE_W[i.role]; }, 0) || 1;
        lain.forEach(function (o) { o.km += ex * ROLE_W[o.role] / ow; });
      }
    }
    items.forEach(function (i) { i.km = round(Math.max(1, i.km), 1); });
    var sum = items.reduce(function (s, i) { return s + i.km; }, 0);
    var diff = round(targetKm - sum, 1);
    if (Math.abs(diff) >= 0.05) {
      var calon = items.filter(function (i) { return i.role !== "long"; }).sort(function (a, b) { return b.km - a.km; })[0] || items[0];
      calon.km = round(Math.max(1, calon.km + diff), 1);
    }
    return items;
  }

  function buildRunningPlan(input) {
    input = input || {};
    var goal = input.goalRace;
    if (!KM[goal]) return { error: "Acara sasaran tidak sah. Pilih 5K, 10K, HM atau M." };
    var startDate = input.startDate || todayISO();
    var raceDate = input.raceDate;
    if (!isValidISO(startDate)) return { error: "Tarikh mula tidak sah." };
    if (!isValidISO(raceDate)) return { error: "Tarikh perlumbaan tidak sah." };
    var hariKeLumba = daysBetween(startDate, raceDate);
    if (hariKeLumba < 6) return { error: "Tarikh perlumbaan mesti sekurang-kurangnya 7 hari selepas tarikh mula." };
    var daysPerWeek = Number(input.daysPerWeek);
    if (!(daysPerWeek >= 3 && daysPerWeek <= 7) || Math.round(daysPerWeek) !== daysPerWeek) {
      return { error: "Hari seminggu mesti 3 hingga 7." };
    }
    var currentWeeklyKm = Number(input.currentWeeklyKm);
    if (!(currentWeeklyKm >= 5 && currentWeeklyKm <= 250)) {
      return { error: "Jarak mingguan semasa mesti antara 5 dan 250 km." };
    }
    var vdot = null;
    if (input.recentRace && Number(input.recentRace.timeSec) > 0 && Number(input.recentRace.distanceKm) > 0) {
      vdot = vdotFromPerformance(Number(input.recentRace.distanceKm), Number(input.recentRace.timeSec));
    } else if (Number(input.easyPaceSecPerKm) > 0) {
      vdot = vdotFromEasyPace(Number(input.easyPaceSecPerKm));
    }
    if (!vdot || !isFinite(vdot)) return { error: "Sila berikan keputusan lumba terkini atau kadar mudah yang sah." };
    if (vdot < 25 || vdot > 85) return { error: "Prestasi rujukan di luar julat munasabah (VDOT 25–85)." };
    vdot = round(vdot, 1);

    var paces = trainingPaces(vdot);
    var predicted = predictTimes(vdot);
    var goalDist = KM[goal];
    var raceSec = predictFromVdot(vdot, goalDist);
    var racePace = Math.round(raceSec / goalDist);
    var weeksTotal = Math.floor(hariKeLumba / 7) + 1;
    var warnings = [];
    var minW = MIN_WEEKS[goal];
    if (weeksTotal < minW) {
      warnings.push("Masa persediaan hanya " + weeksTotal + " minggu; disyorkan sekurang-kurangnya " + minW + " minggu untuk " + LABEL_ACARA[goal] + ".");
    }
    if (daysPerWeek === 3 && goal === "M") warnings.push("3 hari seminggu mungkin tidak cukup untuk maraton; pertimbangkan 4–5 hari.");
    if (currentWeeklyKm < CAP_MIN[goal] * 0.4) {
      warnings.push("Jarak mingguan semasa (" + round(currentWeeklyKm, 1) + " km) rendah; puncak pelan dihadkan kepada 1.75× isipadu semasa.");
    }

    /* fasa */
    var taperWeeks = goal === "M" ? 3 : (goal === "5K" ? 1 : 2);
    taperWeeks = Math.max(1, Math.min(taperWeeks, Math.max(1, weeksTotal - 2)));
    var preWeeks = weeksTotal - taperWeeks;
    var baseW, buildW, peakW;
    if (preWeeks >= 3) {
      baseW = Math.max(1, Math.round(preWeeks * 0.40));
      buildW = Math.max(1, Math.round(preWeeks * 0.35));
      peakW = preWeeks - baseW - buildW;
      while (peakW < 1) {
        if (baseW > buildW) baseW--; else if (buildW > 1) buildW--; else baseW--;
        peakW = preWeeks - baseW - buildW;
      }
    } else if (preWeeks === 2) { baseW = 1; buildW = 1; peakW = 0; }
    else { baseW = preWeeks; buildW = 0; peakW = 0; }

    var phaseOf = [];
    var w;
    for (w = 0; w < baseW; w++) phaseOf.push("Asas");
    for (w = 0; w < buildW; w++) phaseOf.push("Bina");
    for (w = 0; w < peakW; w++) phaseOf.push("Puncak");
    for (w = 0; w < taperWeeks - 1; w++) phaseOf.push("Taper");
    phaseOf.push("Perlumbaan");
    while (phaseOf.length < weeksTotal) phaseOf.splice(phaseOf.length - 1, 0, "Bina");

    /* isipadu */
    var peakCap = Math.min(currentWeeklyKm * 1.75, CAP_MAX[goal]);
    var volsRaw = [];
    for (w = 1; w <= preWeeks; w++) {
      var v;
      if (w === 1) v = Math.min(currentWeeklyKm, peakCap);
      else if (w % 4 === 0) v = volsRaw[w - 2] * 0.75;
      else v = volsRaw[w - 2] * 1.08;
      v = Math.min(v, peakCap);
      volsRaw.push(v);
    }
    var lastPre = volsRaw.length ? volsRaw[volsRaw.length - 1] : currentWeeklyKm;
    var taperRatio = goal === "M" ? [0.85, 0.70] : (taperWeeks >= 2 ? [0.75] : []);
    for (w = 0; w < taperWeeks; w++) {
      var isRaceWk = w === taperWeeks - 1;
      var ratio = isRaceWk ? (goal === "M" ? 0.40 : 0.45) : (taperRatio[w] != null ? taperRatio[w] : 0.75);
      volsRaw.push(lastPre * ratio);
    }

    /* minggu & sesi */
    var ctx = { goal: goal, daysPerWeek: daysPerWeek, paces: paces, vdot: vdot, racePace: racePace };
    var weeks = [];
    var totalKm = 0, peakWeeklyKm = 0;
    for (w = 1; w <= weeksTotal; w++) {
      var weekStart = addDays(startDate, 7 * (w - 1));
      var weekEnd = addDays(weekStart, 6);
      var phase = phaseOf[w - 1];
      var targetKm = round(volsRaw[w - 1], 1);
      var isCutback = w <= preWeeks && w % 4 === 0;
      var sessions = [];
      if (phase === "Perlumbaan") {
        var senarai = [];
        var d4 = addDays(raceDate, -4), d2 = addDays(raceDate, -2);
        if (d4 >= weekStart) senarai.push({ day: weekday(d4), role: "easy", date: d4, km: 4 });
        if (d2 >= weekStart) senarai.push({ day: weekday(d2), role: "easy", date: d2, km: 3 });
        senarai.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
        senarai.forEach(function (it, i) {
          sessions.push(bangunSesi(it, w, i, ctx, "Taper"));
        });
        sessions.push({
          id: "w" + w + "s" + (sessions.length + 1), weekNo: w, day: weekday(raceDate), date: raceDate,
          type: "race", zone: "race", title: "HARI PERLUMBAAN — " + LABEL_ACARA[goal],
          distanceKm: goalDist, paceTarget: racePace, paceZoneLabel: labelZon("race", paces, racePace),
          description: "Panaskan 15 min joging + 4 × 20 s stride + mobiliti. Lumba " + goalDist + " km pada pace sasaran " + formatPace(racePace) + " (ramalan " + formatTime(raceSec) + ")."
        });
        var raceWeekKm = Math.round(sessions.reduce(function (s, x) { return s + x.distanceKm; }, 0) * 10) / 10;
        targetKm = raceWeekKm;
      } else {
        var slots = SLOTS[daysPerWeek].map(function (sl) {
          return { day: sl.day, role: sl.role, date: tarikhDalamMinggu(weekStart, sl.day) };
        });
        var items = agihJarak(slots, targetKm, CAP_LONG[goal]);
        items.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
        sessions = items.map(function (it, i) { return bangunSesi(it, w, i, ctx, phase); });
        targetKm = Math.round(sessions.reduce(function (s, x) { return s + x.distanceKm; }, 0) * 10) / 10;
        if (phase !== "Taper") peakWeeklyKm = Math.max(peakWeeklyKm, targetKm);
      }
      totalKm += targetKm;
      weeks.push({
        weekNo: w, startDate: weekStart, endDate: weekEnd, phase: phase,
        isCutback: isCutback, focus: FOKUS_FASA[phase], targetKm: targetKm, sessions: sessions
      });
    }

    /* ringkasan fasa */
    var phases = [];
    weeks.forEach(function (wk) {
      var last = phases[phases.length - 1];
      if (last && last.name === wk.phase) {
        last.endWeek = wk.weekNo; last.weeks++;
      } else {
        phases.push({ name: wk.phase, startWeek: wk.weekNo, endWeek: wk.weekNo, weeks: 1 });
      }
    });

    return {
      id: "plan-" + goal.toLowerCase() + "-" + raceDate + "-" + weeksTotal + "w",
      createdAt: new Date().toISOString(),
      goalRace: goal, goalDistanceKm: goalDist, raceDate: raceDate, startDate: startDate,
      weeksTotal: weeksTotal, vdot: vdot, paces: paces, predicted: predicted,
      input: {
        goalRace: goal, raceDate: raceDate, startDate: startDate, currentWeeklyKm: currentWeeklyKm,
        daysPerWeek: daysPerWeek,
        recentRace: input.recentRace || null, easyPaceSecPerKm: input.easyPaceSecPerKm || null
      },
      warnings: warnings,
      summary: {
        peakWeeklyKm: round(peakWeeklyKm, 1), totalKm: round(totalKm, 1), phases: phases
      },
      weeks: weeks
    };
  }

  /* =====================================================================
     LARAS PELAN (sesi tertinggal)
     ===================================================================== */
  function adjustPlanForMissed(plan, missedIds, todayISOArg) {
    if (!plan || !Array.isArray(plan.weeks)) return { error: "Pelan tidak sah." };
    var today = isValidISO(todayISOArg) ? todayISOArg : todayISO();
    var ids = {};
    (Array.isArray(missedIds) ? missedIds : []).forEach(function (x) { ids[x] = true; });
    var p = JSON.parse(JSON.stringify(plan));
    var goal = p.goalRace || "HM";
    var missedCount = 0, missedKm = 0, ignored = 0;

    p.weeks.forEach(function (wk) {
      wk.sessions.forEach(function (s) {
        if (ids[s.id]) {
          if (s.date <= today) {
            s.status = "missed"; missedCount++; missedKm += Number(s.distanceKm) || 0;
          } else ignored++;
        }
      });
    });

    var pool = missedKm, redistributed = 0;
    var changes = [];
    var warnings = (p.warnings || []).slice();
    if (ignored > 0) warnings.push(ignored + " sesi bertanda bertarikh hadapan dan diabaikan (belum berlaku).");

    p.weeks.forEach(function (wk) {
      if (pool <= 0.05) return;
      if (wk.endDate < today) return;
      if (wk.phase === "Taper" || wk.phase === "Perlumbaan") return;
      if (wk.sessions.some(function (s) { return s.type === "race"; })) return;
      var before = Number(wk.targetKm) || 0;
      if (!(before > 0)) return;
      var allow = before * 0.10;
      var add = Math.min(allow, pool);
      var longs = wk.sessions.filter(function (s) { return s.type === "long"; });
      var easys = wk.sessions.filter(function (s) { return s.type === "easy" || s.type === "recovery"; });
      if (!easys.length && !longs.length) return;

      var addLong = 0, addEasy = 0, actual = 0;
      var longS = longs[0];
      if (longS) {
        var maxLong = Math.min(CAP_LONG[goal] || 32, (before + add) * 0.35);
        addLong = Math.min(add * 0.4, Math.max(0, maxLong - longS.distanceKm));
        addLong = Math.max(0, Math.floor(addLong * 10) / 10);
      }
      addEasy = add - addLong;
      if (easys.length) {
        var per = Math.floor((addEasy / easys.length) * 10) / 10;
        if (per > 0) {
          easys.forEach(function (s) {
            s.distanceKm = round(s.distanceKm + per, 1);
            s.description = s.description + " (dilaraskan +" + per.toFixed(1) + " km)";
          });
          actual += per * easys.length;
        }
      } else { addLong += addEasy; }
      if (addLong > 0 && longS) {
        longS.distanceKm = round(longS.distanceKm + addLong, 1);
        longS.description = longS.description + " (dilaraskan +" + addLong.toFixed(1) + " km)";
        actual += addLong;
      }
      if (actual <= 0.05) return;
      wk.targetKm = round(wk.sessions.reduce(function (s, x) {
        return s + (x.status === "missed" ? 0 : Number(x.distanceKm) || 0);
      }, 0), 1);
      pool -= actual; redistributed += actual;
      changes.push({
        weekNo: wk.weekNo, beforeKm: round(before, 1), afterKm: wk.targetKm,
        addedKm: round(actual, 1),
        note: "Minggu " + wk.weekNo + ": +" + round(actual, 1) + " km diagihkan kepada sesi mudah dan larian panjang."
      });
    });

    var dropped = Math.max(0, round(pool, 1));
    if (dropped > 0.05) warnings.push(round(dropped, 1) + " km tidak dapat diagihkan dan dibuang untuk mengelak risiko kelebihan beban.");

    p.adjustCount = (plan.adjustCount || 0) + 1;
    p.id = plan.id + "-adj-" + p.adjustCount;
    p.adjustedFrom = plan.id;
    p.warnings = warnings;
    p.weeks.forEach(function (wk) {
      if (wk.phase === "Perlumbaan") {
        wk.targetKm = round(wk.sessions.reduce(function (s, x) { return s + x.distanceKm; }, 0), 1);
      }
    });
    if (p.summary) {
      p.summary.totalKm = round(p.weeks.reduce(function (s, wk) { return s + wk.targetKm; }, 0), 1);
    }

    return {
      plan: p,
      changes: changes,
      summary: {
        missedCount: missedCount, missedKm: round(missedKm, 1),
        redistributedKm: round(redistributed, 1), droppedKm: dropped
      },
      warnings: warnings
    };
  }

  /* =====================================================================
     MUSIM PELBAGAI SUKAN
     ===================================================================== */
  function T(d, t, x, w, key) { return { d: d, t: t, x: x, w: w, key: !!key }; }

  var SUKAN = {
    triathlon: {
      label: "Triatlon",
      events: { sprint: "Sprint (750 m renang · 20 km basikal · 5 km larian)", "70.3": "70.3 (1.9 km renang · 90 km basikal · 21.1 km larian)", ironman: "Ironman (3.8 km · 180 km · 42.2 km)" },
      fasa: {
        "Asas": [
          T("Renang", "Teknik renang", "Drill catch-up & fingertip drag, 8×50 m fokus, 6×100 m tempo mudah (jumlah ~1.5–2 km).", 1.0, true),
          T("Basikal", "Basikal endurance", "Ride Zon 2, kadens 85–95 rpm, 60–90 min; fokus duduk tetap.", 1.6),
          T("Larian", "Larian mudah", "Larian Zon 2, 30–45 min, RPE 3–4/10.", 1.0),
          T("Kekuatan", "Kekuatan umum", "Squat, deadlift, row, tekan tubi, plank; 3×8–10 setiap satu.", 0.8),
          T("Renang", "Renang berterusan", "Renang berterusan 1–1.5 km tempo mudah.", 1.0)
        ],
        "Bina": [
          T("Renang", "CSS interval", "6–8×100 m @ CSS (dari ujian 400 m/200 m), rehat 20 s.", 1.0, true),
          T("Basikal", "Basikal tempo", "3×10 min @ Zon 3, rehat 3 min; kekal kadens 90 rpm.", 1.6),
          T("Larian", "Interval larian", "5×1000 m @ pace 10K, rehat 90 s joging.", 1.0),
          T("Brick", "Brick asas", "Basikal 60 min + larian 15 min @ pace 10K serta-merta.", 1.4, true),
          T("Kekuatan", "Kekuatan spesifik", "Lunge, step-up, hip thrust, core; 3×8.", 0.8),
          T("Basikal", "Basikal endurance", "Ride Zon 2, 90–120 min.", 1.6)
        ],
        "Puncak": [
          T("Basikal", "Long ride", "Ride 2.5–4 jam Zon 2 dengan 2×20 min @ Zon 3.", 2.4, true),
          T("Larian", "Long run", "Larian 60–90 min Zon 2, 20 min terakhir @ pace separuh maraton.", 1.4, true),
          T("Brick", "Brick simulasi", "Ride 60 min @ Zon 2–3 + larian 30 min @ pace sasaran.", 1.6, true),
          T("Renang", "Renang air terbuka", "Renang berterusan 1.5–2 km dengan sighting setiap 6 stroke.", 1.0),
          T("Renang", "CSS interval", "6×200 m @ CSS, rehat 30 s.", 1.0)
        ],
        "Taper": [
          T("Renang", "Renang ringan", "8×100 m tempo mudah, rehat 30 s.", 0.8),
          T("Basikal", "Basikal ringan", "Ride Zon 2 45 min + 4×1 min @ Zon 4.", 1.0),
          T("Larian", "Larian ringan", "Larian 25 min Zon 2 + 4×20 s stride.", 0.8)
        ]
      }
    },
    hyrox: {
      label: "HYROX",
      events: { open: "Open (8 stesen · 8×1 km larian)", pro: "Pro (8 stesen · 8×1 km larian, beban lebih berat)" },
      fasa: {
        "Asas": [
          T("Larian", "Larian mudah", "Larian Zon 2, 30–45 min.", 1.0),
          T("Ski Erg", "Ski erg asas", "Ski erg 4×500 m, rehat 90 s; fokus teknik.", 0.8),
          T("Sled", "Sled push/pull", "Sled push 4×25 m + sled pull 4×25 m, rehat 2 min.", 1.0, true),
          T("Kekuatan", "Kekuatan penuh badan", "Squat, deadlift, row, tekan tubi; 3×8.", 1.0),
          T("Wall ball", "Wall ball & lunges", "Wall ball 4×20 + sandbag lunge 4×20 langkah.", 0.9)
        ],
        "Bina": [
          T("Larian", "Interval larian", "6×800 m @ pace 5K–10K, rehat 90 s.", 1.1),
          T("Sled", "Sled push/pull", "Sled push 6×25 m @ beban lumba, rehat 90 s.", 1.0, true),
          T("Rowing", "Rowing", "Rowing 4×500 m, rehat 90 s; kadar 24–26 spm.", 0.8),
          T("Burpee", "Burpee & broad jumps", "Burpee broad jump 4×20 m, rehat 2 min.", 0.9),
          T("Larian", "Compromised running", "Larian 4×400 m selepas 2 stesen (skier/sled), rehat 2 min.", 1.2, true)
        ],
        "Puncak": [
          T("Larian", "HYROX simulasi", "Simulasi separa: 4 stesen + 1 km larian × 2 pusingan @ keamatan lumba.", 2.0, true),
          T("Sled", "Compromised run (sled)", "Sled push 50 m + larian 800 m × 4, rehat 2 min.", 1.2, true),
          T("Farmers carry", "Farmers carry & lunges", "Farmers carry 4×100 m + sandbag lunge 4×20.", 0.9),
          T("Larian", "Larian tempo", "Tempo 20 min @ pace 10K.", 1.0)
        ],
        "Taper": [
          T("Larian", "Larian ringan", "Larian 20 min Zon 2 + 4×20 s stride.", 0.8),
          T("Kekuatan", "Stesen ringan", "4 stesen pendek (skier, sled, wall ball, carry) pada 60% keamatan.", 1.0)
        ]
      }
    },
    cycling: {
      label: "Berbasikal",
      events: { general: "Kecergasan umum", "gran-fondo": "Gran fondo (100–160 km)", criterium: "Kriterium (40–60 min pecut)" },
      fasa: {
        "Asas": [
          T("Basikal", "Endurance ride", "Zon 2, 60–90 min, kadens 85–95 rpm.", 1.8, true),
          T("Basikal", "Sweet spot ringan", "2×10 min @ 88–92% FTP, rehat 5 min.", 1.2),
          T("Kekuatan", "Kekuatan kaki", "Squat, deadlift, step-up, core; 3×8.", 0.8),
          T("Basikal", "Kemahiran & kadens", "Drill kadens tinggi, pedal satu kaki; 45 min.", 0.9)
        ],
        "Bina": [
          T("Basikal", "Threshold interval", "4×8 min @ 95–100% FTP, rehat 4 min.", 1.3, true),
          T("Basikal", "Sweet spot", "3×15 min @ 88–92% FTP, rehat 5 min.", 1.5),
          T("Basikal", "Long ride", "Ride 2–3 jam Zon 2 dengan 3×10 min tempo.", 2.2, true),
          T("Basikal", "Kemahiran", "Simulasi pusingan/pecut (kriterium: 10×1 min @ 105% FTP).", 1.0)
        ],
        "Puncak": [
          T("Basikal", "Gran fondo simulasi", "Ride 3–4 jam dengan blok bukit 4×10 min @ Zon 4.", 2.6, true),
          T("Basikal", "Criterium pace", "12×30 s @ 150% FTP, rehat 4 min.", 1.2, true),
          T("Basikal", "Threshold", "3×12 min @ 98% FTP, rehat 5 min.", 1.4),
          T("Kekuatan", "Kekuatan ringan", "2×6 squat, hip thrust, core.", 0.6)
        ],
        "Taper": [
          T("Basikal", "Ride ringan", "Zon 2 45 min + 3×1 min @ Zon 4.", 1.0),
          T("Basikal", "Aktivasi", "20 min mudah + 3×20 s pecut.", 0.6)
        ]
      }
    },
    crossfit: {
      label: "CrossFit",
      events: { general: "Kecergasan CrossFit umum" },
      fasa: {
        "Asas": [
          T("Kekuatan", "Squat", "Back squat 5×5 @ 70–75% 1RM, rehat 2–3 min.", 1.1, true),
          T("Kekuatan", "Tekan & tarik", "Press 4×6, pull-up 4×6–8, row 4×500 m.", 1.0),
          T("Gimnastik", "Gimnastik asas", "Kip swing, handstand hold, double-under; 3 set teknik.", 0.9),
          T("WOD", "WOD pendek", "AMRAP 12 min: 8 burpee, 10 snatch, 12 air squat.", 1.0),
          T("Kekuatan", "Angkat berat", "Clean & jerk teknik 5×2 @ 60–70%.", 1.0)
        ],
        "Bina": [
          T("Kekuatan", "Deadlift", "Deadlift 5×3 @ 80–85% 1RM.", 1.1, true),
          T("WOD", "WOD benchmark", "Fran atau Helen pada keamatan tinggi.", 1.2, true),
          T("Gimnastik", "Gimnastik lanjutan", "Muscle-up progresi / HSPU 4×6 / toes-to-bar 4×10.", 0.9),
          T("Kekuatan", "Angkat berat", "Snatch 6×2 @ 75–80%.", 1.0),
          T("WOD", "Conditioning", "EMOM 20 min: 5 thruster, 10 box jump, 15 kal row.", 1.1)
        ],
        "Puncak": [
          T("WOD", "WOD simulasi pertandingan", "2 pusingan: 20 kal row, 15 burpee, 10 thruster, 200 m run.", 1.8, true),
          T("Kekuatan", "Kekuatan puncak", "Back squat 3×3 @ 85–90%, deadlift 3×3 @ 85–90%.", 1.1, true),
          T("Gimnastik", "Gimnastik kompetitif", "Muscle-up / HSPU dalam WOD pendek.", 0.9)
        ],
        "Taper": [
          T("WOD", "WOD ringan", "AMRAP 8 min @ 60% keamatan.", 0.8),
          T("Kekuatan", "Aktivasi", "Squat 3×3 @ 70%, mobiliti bahu.", 0.7)
        ]
      }
    },
    swimming: {
      label: "Renang",
      events: { pool: "Kolam (50 m / 25 m)", "open-water": "Air terbuka (1–3 km)" },
      fasa: {
        "Asas": [
          T("Renang", "Teknik", "Drill catch-up, fingertip drag, 6-beat kick; 8×50 m, 6×100 m mudah.", 1.2, true),
          T("Renang", "Tempo berterusan", "Renang berterusan 1–1.5 km tempo mudah.", 1.2),
          T("Kekuatan", "Kekuatan & mobiliti bahu", "Row, pull-up, band pull-apart 3×10; mobiliti bahu 10 min.", 0.7),
          T("Renang", "Set CSS ringan", "6×100 m @ CSS, rehat 20 s.", 1.0)
        ],
        "Bina": [
          T("Renang", "CSS interval", "8×100 m @ CSS, rehat 20 s; atau 6×200 m rehat 30 s.", 1.3, true),
          T("Renang", "Endurance", "Renang berterusan 2 km Zon 2.", 1.4),
          T("Renang", "Air terbuka: sighting", "Renang 1.5 km dengan sighting setiap 6 stroke, tanpa garisan.", 1.2, true),
          T("Kekuatan", "Kekuatan teras", "Plank, dead bug, band pull-apart; 3×12.", 0.6)
        ],
        "Puncak": [
          T("Renang", "Renang berterusan air terbuka", "Renang 2–3 km air terbuka, drafting & navigasi.", 1.8, true),
          T("Renang", "Set lumba", "4×400 m @ pace sasaran lumba, rehat 45 s.", 1.3, true),
          T("Renang", "Pecutan", "10×50 m pecut, rehat 45 s.", 0.9)
        ],
        "Taper": [
          T("Renang", "Renang ringan", "6×100 m tempo mudah, rehat 30 s.", 0.9),
          T("Renang", "Aktivasi", "300 m mudah + 4×50 m @ pace lumba.", 0.7)
        ]
      }
    },
    "running-strength": {
      label: "Larian + Kekuatan",
      events: { "5K": "5K", "10K": "10K", HM: "Separuh Maraton", general: "Kecergasan larian umum" },
      fasa: {
        "Asas": [
          T("Larian", "Larian mudah", "Zon 2, 30–45 min, RPE 3–4/10.", 1.0, true),
          T("Larian", "Larian panjang", "Larian panjang Zon 2, 60–90 min.", 1.4, true),
          T("Kekuatan", "Kekuatan A", "Squat, hip thrust, calf raise, plank; 3×8–10.", 0.8),
          T("Kekuatan", "Kekuatan B", "Lunge, step-up, hamstring curl, core; 3×8–10.", 0.8),
          T("Larian", "Tempo ringan", "2×10 min @ pace ambang, rehat 3 min.", 1.0)
        ],
        "Bina": [
          T("Larian", "Interval", "5×1000 m @ pace 5K–10K, rehat 90 s.", 1.1, true),
          T("Larian", "Tempo", "20–30 min berterusan @ pace ambang.", 1.1),
          T("Larian", "Larian panjang", "Larian panjang 90–120 min Zon 2.", 1.5, true),
          T("Kekuatan", "Kekuatan A", "Squat, hinge, calf raise; 4×6.", 0.8),
          T("Kekuatan", "Kekuatan B", "Unilateral & plyometrik ringan; 3×8.", 0.7)
        ],
        "Puncak": [
          T("Larian", "Khusus acara", "Simulasi pace sasaran: 3×1600 m @ pace 10K/HM.", 1.2, true),
          T("Larian", "Larian panjang", "Larian panjang 90–120 min dengan 20 min @ pace sasaran.", 1.6, true),
          T("Kekuatan", "Kekuatan penyelenggaraan", "2×6 squat, hip thrust, core.", 0.6)
        ],
        "Taper": [
          T("Larian", "Larian ringan", "Larian 25–30 min Zon 2 + 4×20 s stride.", 0.8),
          T("Kekuatan", "Aktivasi", "Mobiliti + 2×6 squat ringan, plyometrik rendah.", 0.5)
        ]
      }
    }
  };

  var FAKTA_FASA_MUSIM = { "Asas": 0.85, "Bina": 1.0, "Puncak": 0.95, "Taper": 0.6 };
  var FAKTA_TAHAP = { beginner: 0.85, intermediate: 1.0, advanced: 1.05 };
  var FOKUS_MUSIM = {
    "Asas": "Bina asas aerobik, teknik dan kekuatan umum",
    "Bina": "Tambah isipadu dan keamatan spesifik acara",
    "Puncak": "Simulasi perlumbaan dan keamatan tertinggi",
    "Taper": "Kurangkan isipadu, kekalkan keamatan, pulih penuh"
  };

  function pecahFasa(total) {
    if (total < 4) return [{ name: "Bina", weeks: total }];
    var a = Math.max(1, Math.round(total * 0.40));
    var b = Math.max(1, Math.round(total * 0.35));
    var c = Math.max(1, Math.round(total * 0.15));
    var d = total - a - b - c;
    if (d < 1) {
      d = 1;
      var over = a + b + c + d - total;
      while (over > 0) {
        if (a >= b && a > 1) { a--; over--; }
        else if (b > 1) { b--; over--; }
        else if (c > 1) { c--; over--; }
        else if (a > 1) { a--; over--; }
        else break;
      }
    }
    return [{ name: "Asas", weeks: a }, { name: "Bina", weeks: b }, { name: "Puncak", weeks: c }, { name: "Taper", weeks: d }];
  }

  function buildSeason(input) {
    input = input || {};
    var sport = input.sport;
    if (!SUKAN[sport]) return { error: "Sukan tidak sah. Pilih triathlon, hyrox, cycling, crossfit, swimming atau running-strength." };
    var cfg = SUKAN[sport];
    var event = input.event || Object.keys(cfg.events)[0];
    if (!cfg.events[event]) return { error: "Acara tidak sah untuk " + cfg.label + ". Pilihan: " + Object.keys(cfg.events).join(", ") + "." };
    var level = input.level || "intermediate";
    if (!FAKTA_TAHAP[level]) return { error: "Tahap tidak sah. Pilih beginner, intermediate atau advanced." };
    var hoursPerWeek = Number(input.hoursPerWeek);
    if (!(hoursPerWeek >= 2 && hoursPerWeek <= 40)) return { error: "Jam seminggu mesti antara 2 dan 40." };
    var daysPerWeek = Number(input.daysPerWeek);
    if (!(daysPerWeek >= 2 && daysPerWeek <= 7) || Math.round(daysPerWeek) !== daysPerWeek) {
      return { error: "Hari seminggu mesti 2 hingga 7." };
    }
    var startDate = input.startDate || todayISO();
    if (!isValidISO(startDate)) return { error: "Tarikh mula tidak sah." };
    var eventDate = input.eventDate || null;
    var weeksTotal = 12;
    if (eventDate) {
      if (!isValidISO(eventDate)) return { error: "Tarikh acara tidak sah." };
      var hari = daysBetween(startDate, eventDate);
      if (hari < 6) return { error: "Tarikh acara mesti sekurang-kurangnya 7 hari selepas tarikh mula." };
      weeksTotal = Math.min(52, Math.max(4, Math.floor(hari / 7) + 1));
    }
    var warnings = [];
    if (!eventDate) warnings.push("Tarikh acara tidak diberi: musim penyelenggaraan 12 minggu dijana.");
    if (hoursPerWeek < 4) warnings.push("Jam seminggu rendah (" + hoursPerWeek + " j); sesi akan dipendekkan.");
    if (sport === "triathlon" && hoursPerWeek < 7) warnings.push("Triatlon biasanya memerlukan sekurang-kurangnya 7 jam seminggu.");

    var blok = pecahFasa(weeksTotal);
    var phaseOfWeek = [];
    blok.forEach(function (b) { for (var i = 0; i < b.weeks; i++) phaseOfWeek.push(b.name); });
    while (phaseOfWeek.length < weeksTotal) phaseOfWeek.push("Bina");

    var faktaTahap = FAKTA_TAHAP[level];
    var peakWeekNo = 0;
    phaseOfWeek.forEach(function (ph, idx) { if (ph === "Puncak") peakWeekNo = idx + 1; });
    if (!peakWeekNo) {
      phaseOfWeek.forEach(function (ph, idx) { if (ph === "Bina") peakWeekNo = idx + 1; });
    }

    var weeks = [];
    for (var w = 1; w <= weeksTotal; w++) {
      var phase = phaseOfWeek[w - 1];
      var isLast = w === weeksTotal;
      var fakta = isLast ? 0.45 : FAKTA_FASA_MUSIM[phase];
      var hours = Math.max(1, Math.round(hoursPerWeek * fakta * faktaTahap * 2) / 2);
      var templat = cfg.fasa[phase] || cfg.fasa["Bina"];
      var count = Math.min(daysPerWeek, templat.length);
      var pilih = [];
      for (var i = 0; i < count; i++) pilih.push(templat[(i + (w - 1)) % templat.length]);
      var jumlahW = pilih.reduce(function (s, t) { return s + t.w; }, 0) || 1;
      var totalMin = hours * 60;
      var durs = pilih.map(function (t) { return Math.max(15, Math.round((totalMin * t.w / jumlahW) / 5) * 5); });
      var beza = totalMin - durs.reduce(function (s, x) { return s + x; }, 0);
      if (durs.length) durs[durs.length - 1] = Math.max(15, durs[durs.length - 1] + beza);

      var days = [];
      for (var j = 0; j < pilih.length; j++) {
        var dayIdx = pilih.length === 1 ? 3 : Math.round((j * 6) / (pilih.length - 1));
        days.push({
          day: dayIdx,
          sessions: [{
            discipline: pilih[j].d, title: pilih[j].t, durationMin: durs[j], detail: pilih[j].x
          }]
        });
      }
      weeks.push({
        weekNo: w, phase: phase, hours: hours, isPeak: w === peakWeekNo,
        days: days
      });
    }

    var phases = [];
    var mula = 1;
    blok.forEach(function (b) {
      if (!b.weeks) return;
      var akhir = mula + b.weeks - 1;
      var hours = Math.max(1, Math.round(hoursPerWeek * FAKTA_FASA_MUSIM[b.name] * faktaTahap * 2) / 2);
      var templat = cfg.fasa[b.name] || cfg.fasa["Bina"];
      var utama = templat.slice().sort(function (x, y) { return (y.key ? 1 : 0) - (x.key ? 1 : 0) || y.w - x.w; }).slice(0, 3);
      phases.push({
        name: b.name, startWeek: mula, endWeek: akhir, weeks: b.weeks,
        weeklyHours: hours, focus: FOKUS_MUSIM[b.name],
        keySessions: utama.map(function (t) { return { discipline: t.d, title: t.t, detail: t.x }; })
      });
      mula = akhir + 1;
    });

    return {
      id: "musim-" + sport + "-" + event + "-" + weeksTotal + "w",
      createdAt: new Date().toISOString(),
      sport: sport, sportLabel: cfg.label, event: event, eventLabel: cfg.events[event], level: level,
      hoursPerWeek: hoursPerWeek, daysPerWeek: daysPerWeek,
      startDate: startDate, eventDate: eventDate, weeksTotal: weeksTotal,
      peakWeekNo: peakWeekNo || 1, warnings: warnings, phases: phases, weeks: weeks
    };
  }

  /* =====================================================================
     v1.1: PELAN ACARA (balapan & padang) + BEBAN sRPE / ACWR
     ===================================================================== */
  var EVENT_CATALOG = [
    { code: "100m", label: "100m", group: "pecut" },
    { code: "200m", label: "200m", group: "pecut" },
    { code: "400m", label: "400m", group: "pecut" },
    { code: "100mH", label: "100m Lari Berpagar", group: "pagar" },
    { code: "110mH", label: "110m Lari Berpagar", group: "pagar" },
    { code: "400mH", label: "400m Lari Berpagar", group: "pagar" },
    { code: "800m", label: "800m", group: "sederhana" },
    { code: "1500m", label: "1500m", group: "sederhana" },
    { code: "3000mSC", label: "3000m Lari Berhalangan", group: "jauh" },
    { code: "5000m", label: "5000m", group: "jauh" },
    { code: "10000m", label: "10000m", group: "jauh" },
    { code: "10000mW", label: "10000m Jalan Kaki", group: "jalan" },
    { code: "LJ", label: "Lompat Jauh", group: "lompat" },
    { code: "TJ", label: "Lompat Kijang", group: "lompat" },
    { code: "HJ", label: "Lompat Tinggi", group: "lompat" },
    { code: "SP", label: "Lontar Peluru", group: "lontar" },
    { code: "DT", label: "Lempar Cakera", group: "lontar" },
    { code: "JT", label: "Rejam Lembing", group: "lontar" },
    { code: "RELAY", label: "Kuartet / Relay", group: "relay" }
  ];
  var LABEL_KUMPULAN = {
    pecut: "Pecut", pagar: "Pagar", sederhana: "Jarak Sederhana", jauh: "Jarak Jauh",
    jalan: "Jalan Kaki", lompat: "Lompat", lontar: "Lontar", relay: "Relay"
  };
  var PETUNJUK_ACARA = {
    "100m": "Fokus: blok berlepas, fasa pecutan maksimum 30–60 m.",
    "200m": "Fokus: pecutan lengkung dan kekal kelajuan hingga 180 m.",
    "400m": "Fokus: agihan rentak 200 m + 200 m dan daya tahan kelajuan.",
    "100mH": "Fokus: ritma 3 langkah dan lead leg pantas.",
    "110mH": "Fokus: ritma 3 langkah, tinggi pagar dan trail leg lurus.",
    "400mH": "Fokus: ritma 15–17 langkah dan agihan rentak lengkung.",
    "800m": "Fokus: rentak 400 m + 400 m dan kick 150 m akhir.",
    "1500m": "Fokus: agihan rentak 3 pusingan dan kick 300 m akhir.",
    "3000mSC": "Fokus: teknik melepasi halangan dan rintangan air.",
    "5000m": "Fokus: rentak malar dan kick 400 m akhir.",
    "10000m": "Fokus: ekonomi larian dan rentak malar.",
    "10000mW": "Fokus: lutut lurus, kaki tumit-ke-jari, tanpa fasa terbang.",
    "LJ": "Fokus: pendekatan konsisten, take-off satu kaki, fasa terbang & pendaratan.",
    "HJ": "Fokus: pendekatan melengkung, take-off dan gaya flop; ukur ketinggian.",
    "SP": "Fokus: pegangan, glide atau putaran, delivery dan sekatan sektor.",
    "DT": "Fokus: putaran, pelepasan cakera dan keseimbangan akhir.",
    "JT": "Fokus: run-up, langkah silang (cross-over) dan delivery lembing.",
    "RELAY": "Fokus: pertukaran baton dalam zon dan larian lengkung."
  };
  PETUNJUK_ACARA.TJ = "Fokus: fasa hop–step–jump dan pendaratan dua kaki.";

  function ET(c, t, d, m, key) { return { c: c, t: t, d: d, m: m, key: !!key }; }

  var SESI_ACARA = {
    pecut: {
      "Asas": [
        ET("Kelajuan", "Teknik larian & drill", "Drill A-B-C, larian kadar 4×40 m @ 80%, tumpu bentuk badan.", 60, true),
        ET("Kekuatan", "Kekuatan asas", "Squat 3×8, hip thrust 3×8, calf raise 3×10, plank 3×30 s.", 60),
        ET("Pliometrik", "Pliometrik asas", "Lompat kotak 3×8, skip A 3×20 m, anjal ringan.", 45),
        ET("Aerobik", "Kecergasan aerobik", "Larian tempo ringan 15–20 min, RPE 4/10.", 45),
        ET("Kelajuan", "Pecutan 30 m", "6×30 m akselerasi @ 85%, rehat 2 min berjalan.", 50),
        ET("Pemulihan", "Mobiliti & pemulihan", "Regangan dinamik 20 min, foam roll, mobiliti pinggul.", 40)
      ],
      "Khusus": [
        ET("Kelajuan", "Pecut maksimum 4×60 m", "4×60 m @ 95–100%, rehat penuh 4–5 min.", 70, true),
        ET("Kelajuan", "Blok permulaan", "6×20 m dari blok/kedudukan mula, rehat 2 min.", 60),
        ET("Kekuatan", "Kekuatan maksimum", "Squat 4×4 @ 80–85% 1RM, hip thrust 3×6.", 65),
        ET("Pliometrik", "Pliometrik lanjutan", "Box jump 4×6, bounding 3×30 m, depth jump ringan.", 50),
        ET("Kelajuan", "Ulang pecut 3×(4×30 m)", "Rehat 60 s antara ulangan, 3 min antara set.", 65),
        ET("Aerobik", "Tempo ringan", "2×5 min tempo ringan, rehat 2 min.", 40)
      ],
      "Puncak": [
        ET("Kelajuan", "Ujian masa acara", "2 ulangan masa penuh pada keamatan pertandingan, rehat 8 min.", 70, true),
        ET("Kelajuan", "Pecut 3×80 m", "3×80 m @ 95%, rehat 5 min.", 65),
        ET("Kelajuan", "Blok & reaksi", "4×30 m dari blok, fokus reaksi.", 50),
        ET("Kekuatan", "Kekuatan penyelenggaraan", "Squat 3×3 @ 75%, plyo ringan 2×6.", 55),
        ET("Pemulihan", "Mobiliti & regangan", "Sesi lembut 30 min.", 35),
        ET("Kelajuan", "Larian kelajuan ringan", "4×40 m @ 85%, rehat 3 min.", 50)
      ],
      "Taper": [
        ET("Kelajuan", "Kelajuan ringan 3×40 m", "@ 85%, rehat 2 min.", 40, true),
        ET("Pemulihan", "Aktivasi & mobiliti", "Drill ringan 10 min, mobiliti, 4×20 s stride.", 35),
        ET("Kelajuan", "Blok ringan", "3×20 m dari blok @ 90%.", 35),
        ET("Kekuatan", "Kekuatan ringan", "Squat 2×4 @ 70%, hip thrust 2×6.", 35),
        ET("Pemulihan", "Regangan", "15 min regangan, semak hidrasi.", 25),
        ET("Aerobik", "Joging ringan", "10 min joging sangat mudah.", 25)
      ]
    },
    pagar: {
      "Asas": [
        ET("Teknik", "Teknik asas pagar", "Drill lead leg & trail leg berjalan, 3×8 setiap sisi.", 55, true),
        ET("Kelajuan", "Drill larian & pecut", "4×40 m @ 85%, rehat 2 min.", 60),
        ET("Kekuatan", "Kekuatan asas", "Squat 3×8, hip thrust 3×8, core 3×30 s.", 60),
        ET("Pliometrik", "Pliometrik asas", "Lompat kotak 3×8, skip A 3×20 m.", 45),
        ET("Teknik", "5×5 pagar berjalan", "Teknik melepasi 5 pagar rendah, fokus ritma.", 50),
        ET("Pemulihan", "Mobiliti pinggul & hamstring", "Regangan dinamik 20 min, foam roll.", 40)
      ],
      "Khusus": [
        ET("Teknik", "5×5 pagar @ kelajuan", "5 set 5 pagar, rehat 3 min.", 65, true),
        ET("Kelajuan", "Pecut 4×60 m", "4×60 m @ 95%, rehat penuh.", 70),
        ET("Teknik", "Ritma 3 langkah antara pagar", "6×3 pagar dengan blok mula.", 65, true),
        ET("Kekuatan", "Kekuatan maksimum", "Squat 4×4, hip thrust 3×6.", 65),
        ET("Pliometrik", "Pliometrik lanjutan", "Box jump 4×6, bounding 3×30 m.", 50),
        ET("Aerobik", "Tempo ringan", "2×5 min tempo ringan.", 40)
      ],
      "Puncak": [
        ET("Teknik", "Ujian masa pagar", "2 ulangan masa penuh, rehat 8 min.", 70, true),
        ET("Teknik", "Pagar permulaan & lengkung", "4×3 pagar dari blok.", 60),
        ET("Kelajuan", "Pecut 3×80 m", "3×80 m @ 95%, rehat 5 min.", 65),
        ET("Kekuatan", "Kekuatan penyelenggaraan", "Squat 3×3 @ 75%, plyo ringan.", 55),
        ET("Pemulihan", "Mobiliti", "Sesi lembut 30 min.", 35),
        ET("Kelajuan", "Larian kelajuan ringan", "4×40 m @ 85%.", 50)
      ],
      "Taper": [
        ET("Teknik", "3×3 pagar ringan", "Keamatan 85%, rehat 3 min.", 40, true),
        ET("Pemulihan", "Aktivasi & mobiliti", "Drill ringan, mobiliti, 4×20 s stride.", 35),
        ET("Teknik", "Langkah pagar teknik", "Trail leg & lead leg 4×6.", 35),
        ET("Kekuatan", "Kekuatan ringan", "Squat 2×4 @ 70%.", 35),
        ET("Pemulihan", "Stride & regangan", "4×30 m stride + regangan.", 25),
        ET("Aerobik", "Joging ringan", "10 min joging sangat mudah.", 25)
      ]
    },
    sederhana: {
      "Asas": [
        ET("Aerobik", "Larian aerobik 30–40 min", "Zon 2, RPE 4/10.", 60, true),
        ET("Aerobik", "Tempo ambang 15–20 min", "Berterusan @ ambang, rehat 3 min mudah.", 65, true),
        ET("Kekuatan", "Kekuatan larian", "Squat, hip thrust, calf raise, core; 3×8.", 55),
        ET("Kelajuan", "Larian mudah + stride", "30 min mudah + 6×20 s stride.", 45),
        ET("Aerobik", "Larian bukit 8×60 s", "Rehat joging turun.", 55),
        ET("Pemulihan", "Larian pemulihan", "20 min sangat mudah.", 40)
      ],
      "Khusus": [
        ET("Kelajuan", "Interval 6×400 m @ pace lumba", "Rehat 2 min joging.", 70, true),
        ET("Aerobik", "Tempo berterusan 20 min", "Pace ambang, panaskan/sejukkan 10 min.", 65),
        ET("Kelajuan", "Interval 8×200 m", "Pace 800 m/1500 m, rehat 90 s.", 65),
        ET("Aerobik", "Larian panjang 60–75 min", "Zon 2.", 80, true),
        ET("Kekuatan", "Kekuatan & pliometrik ringan", "Squat 3×6, box jump 3×6.", 50),
        ET("Aerobik", "Larian mudah 35 min", "+ 4×20 s stride.", 45)
      ],
      "Puncak": [
        ET("Kelajuan", "Ujian masa acara", "Masa penuh pada keamatan pertandingan.", 70, true),
        ET("Kelajuan", "3×300 m @ pace lumba", "Rehat 4 min.", 65),
        ET("Aerobik", "Tempo 2×10 min", "Rehat 3 min.", 60),
        ET("Kekuatan", "Kekuatan penyelenggaraan", "Squat 2×5, core.", 45),
        ET("Aerobik", "Larian mudah 30 min", "Zon 2.", 40),
        ET("Pemulihan", "Pemulihan aktif", "20 min joging + mobiliti.", 35)
      ],
      "Taper": [
        ET("Kelajuan", "4×200 m @ pace lumba", "Rehat 3 min.", 45, true),
        ET("Aerobik", "Larian mudah + stride", "25 min + 4×20 s.", 35),
        ET("Kelajuan", "3×150 m @ pace lumba", "Rehat 3 min.", 40),
        ET("Aerobik", "Joging ringan", "20 min.", 25),
        ET("Pemulihan", "Mobiliti & regangan", "Sesi lembut.", 25),
        ET("Kelajuan", "Stride 4×80 m", "Rehat 90 s.", 30)
      ]
    },
    jauh: {
      "Asas": [
        ET("Aerobik", "Larian aerobik 40–50 min", "Zon 2, RPE 4/10.", 70, true),
        ET("Aerobik", "Tempo ambang 20 min", "Berterusan @ ambang.", 70, true),
        ET("Aerobik", "Larian panjang 60–75 min", "Zon 2.", 80, true),
        ET("Kekuatan", "Kekuatan larian", "Squat, hip thrust, calf raise; 3×8.", 55),
        ET("Kelajuan", "Larian mudah + stride", "35 min mudah + 6×20 s stride.", 50),
        ET("Aerobik", "Larian bukit 6×90 s", "Rehat joging turun.", 60)
      ],
      "Khusus": [
        ET("Kelajuan", "Interval 5×1000 m", "Pace 5K–10K, rehat 2 min.", 75, true),
        ET("Aerobik", "Tempo 25–30 min", "Pace ambang.", 70),
        ET("Aerobik", "Larian panjang 75–90 min", "Zon 2.", 90, true),
        ET("Kelajuan", "Interval 6×200 m halangan", "Untuk 3000 m berhalangan; rehat 90 s.", 60),
        ET("Kekuatan", "Kekuatan & core", "3×8 setiap satu.", 50),
        ET("Pemulihan", "Larian pemulihan", "25 min sangat mudah.", 40)
      ],
      "Puncak": [
        ET("Kelajuan", "Ujian masa 3000 m/5000 m", "Pada keamatan pertandingan.", 75, true),
        ET("Kelajuan", "4×1000 m @ pace lumba", "Rehat 2 min.", 70),
        ET("Aerobik", "Tempo 20 min", "Pace ambang.", 60),
        ET("Aerobik", "Larian panjang 60 min", "Zon 2.", 70),
        ET("Kelajuan", "Stride 6×100 m", "Rehat 90 s.", 45),
        ET("Pemulihan", "Pemulihan aktif", "20 min joging + mobiliti.", 35)
      ],
      "Taper": [
        ET("Kelajuan", "3×600 m @ pace lumba", "Rehat 2 min.", 45, true),
        ET("Aerobik", "Larian mudah", "25 min Zon 2.", 35),
        ET("Kelajuan", "Stride 6×100 m", "Rehat 90 s.", 30),
        ET("Aerobik", "Joging ringan", "20 min.", 25),
        ET("Pemulihan", "Mobiliti & regangan", "Sesi lembut.", 25),
        ET("Kelajuan", "Aktivasi 4×200 m", "Pace lumba, rehat 2 min.", 35)
      ]
    },
    jalan: {
      "Asas": [
        ET("Teknik", "Teknik jalan kaki", "Tumit-ke-jari, lutut lurus, ayunan tangan; 4×400 m.", 55, true),
        ET("Aerobik", "Jarak berterusan 40–50 min", "Kadar sederhana.", 65, true),
        ET("Aerobik", "Tempo jalan 15–20 min", "Kadar lebih pantas.", 60),
        ET("Kekuatan", "Kekuatan teras & kaki", "Squat, calf raise, core; 3×8.", 50),
        ET("Teknik", "Drill jalan kaki & kadar", "4×200 m fokus kadar langkah.", 45),
        ET("Pemulihan", "Jalan mudah", "25 min sangat mudah.", 40)
      ],
      "Khusus": [
        ET("Aerobik", "Tempo jalan 3×8 min", "Rehat 2 min.", 65, true),
        ET("Aerobik", "Jarak berterusan 60 min", "Kadar sederhana.", 75, true),
        ET("Teknik", "Teknik & kadar tinggi", "4×400 m, fokus lutut lurus.", 55),
        ET("Kekuatan", "Kekuatan & mobiliti pinggul", "3×8.", 45),
        ET("Aerobik", "Jalan bukit 6×90 s", "Rehat turun mudah.", 55),
        ET("Aerobik", "Jalan pemulihan", "25 min.", 35)
      ],
      "Puncak": [
        ET("Aerobik", "Ujian masa 5000 m jalan", "Pada keamatan pertandingan.", 70, true),
        ET("Aerobik", "Tempo jalan 20 min", "Kadar pertandingan.", 60),
        ET("Teknik", "Kadar & teknik 6×200 m", "Fokus kadar langkah.", 50),
        ET("Kekuatan", "Kekuatan penyelenggaraan", "2×6.", 40),
        ET("Aerobik", "Jalan mudah", "25 min.", 35),
        ET("Pemulihan", "Mobiliti & regangan", "Sesi lembut.", 30)
      ],
      "Taper": [
        ET("Aerobik", "Tempo jalan 2×5 min", "Rehat 2 min.", 40, true),
        ET("Aerobik", "Jalan mudah", "20 min.", 25),
        ET("Teknik", "Drill ringan", "20 min.", 25),
        ET("Pemulihan", "Mobiliti", "Sesi lembut.", 25),
        ET("Aerobik", "Jalan ringan", "15 min.", 20),
        ET("Aerobik", "Aktivasi kadar 4×100 m", "Rehat 60 s.", 30)
      ]
    },
    lompat: {
      "Asas": [
        ET("Kelajuan", "Pecutan run-up 4×40 m", "Rehat 2 min.", 55, true),
        ET("Teknik", "Teknik asas lompat", "Fasa pendekatan, take-off, terbang & mendarat; 4×4 ulangan.", 60, true),
        ET("Pliometrik", "Pliometrik asas", "Lompat kotak 3×8, skip, lompat tambah.", 45),
        ET("Kekuatan", "Kekuatan asas", "Squat 3×8, hip thrust 3×8, calf raise.", 60),
        ET("Aerobik", "Larian mudah 20 min", "Zon 2 ringan.", 40),
        ET("Pemulihan", "Mobiliti & teras", "Plank 3×30 s, mobiliti pinggul.", 40)
      ],
      "Khusus": [
        ET("Teknik", "Pendekatan & take-off", "6–8 ulangan, fokus tanda & langkah terakhir.", 70, true),
        ET("Teknik", "Lompat penuh 4–6 ulangan", "Rekod jarak/tinggi setiap ulangan.", 70, true),
        ET("Kelajuan", "Pecut 4×50 m", "Rehat 2 min.", 55),
        ET("Pliometrik", "Pliometrik lanjutan", "Depth jump ringan 4×5, bounding 3×30 m.", 50),
        ET("Kekuatan", "Kekuatan maksimum", "Squat 4×4, hip thrust 3×6.", 60),
        ET("Aerobik", "Tempo ringan", "15 min.", 35)
      ],
      "Puncak": [
        ET("Teknik", "Simulasi 3 lompat penuh", "Keamatan pertandingan, rehat 5 min.", 65, true),
        ET("Kelajuan", "Run-up & pecut 4×60 m", "Rehat penuh.", 55),
        ET("Teknik", "Fasa terbang & pendaratan", "Drill 6×4 ulangan.", 50),
        ET("Kekuatan", "Kekuatan penyelenggaraan", "Squat 2×5, plyo ringan.", 45),
        ET("Pemulihan", "Mobiliti & regangan", "Sesi lembut.", 30),
        ET("Aerobik", "Joging ringan", "15 min.", 25)
      ],
      "Taper": [
        ET("Teknik", "3 lompat pendek teknik", "Keamatan 80%.", 40, true),
        ET("Kelajuan", "2×40 m run-up", "Rehat 2 min.", 30),
        ET("Pemulihan", "Aktivasi & mobiliti", "Drill ringan.", 30),
        ET("Kekuatan", "Kekuatan ringan", "Squat 2×4 @ 65%.", 30),
        ET("Pemulihan", "Regangan", "Sesi lembut.", 20),
        ET("Aerobik", "Joging ringan", "10 min.", 20)
      ]
    },
    lontar: {
      "Asas": [
        ET("Teknik", "Teknik pegangan & kedudukan", "Pegangan, kedudukan badan, fasa akhir; 20 lontaran lembut.", 60, true),
        ET("Kekuatan", "Kekuatan umum", "Squat, bench, row, tekan atas; 3×8.", 60),
        ET("Teknik", "Lontaran asas", "20–30 ulangan keamatan rendah.", 55),
        ET("Pliometrik", "Kuasa medicine ball", "Lontar medicine ball 4×8, slam 4×8.", 40),
        ET("Aerobik", "Kecergasan ringan", "15 min.", 35),
        ET("Pemulihan", "Mobiliti bahu & pinggul", "Sesi lembut.", 35)
      ],
      "Khusus": [
        ET("Teknik", "Lontaran penuh 25–35 ulangan", "Rekod jarak terbaik.", 75, true),
        ET("Kekuatan", "Kekuatan maksimum", "Squat 4×4, power clean 4×3, bench 4×4.", 65),
        ET("Teknik", "Teknik spesifik", "Pusingan/glide (peluru/cakera) atau run-up & delivery (lembing); 15 ulangan.", 60, true),
        ET("Pliometrik", "Kuasa eksplosif", "Medicine ball throw 4×8, box jump 3×6.", 45),
        ET("Kekuatan", "Kekuatan teras & putaran", "3×8 setiap satu.", 45),
        ET("Pemulihan", "Mobiliti & regangan", "Sesi lembut.", 30)
      ],
      "Puncak": [
        ET("Teknik", "Simulasi lontaran penuh", "3×6 ulangan pada keamatan pertandingan.", 70, true),
        ET("Kekuatan", "Kekuatan penyelenggaraan", "Squat 2×5, power clean 2×3.", 45),
        ET("Teknik", "Ujian lontaran penuh", "6 ulangan, rekod jarak.", 55),
        ET("Pliometrik", "Kuasa ringan", "Medicine ball 2×6.", 35),
        ET("Pemulihan", "Mobiliti", "Sesi lembut.", 30),
        ET("Pemulihan", "Regangan", "Sesi lembut.", 25)
      ],
      "Taper": [
        ET("Teknik", "Teknik ringan 15 lontaran", "Keamatan 75%.", 45, true),
        ET("Kekuatan", "Kekuatan ringan", "Squat 2×4 @ 65%.", 35),
        ET("Teknik", "Teknik delivery 10 ulangan", "Fokus fasa akhir.", 35),
        ET("Pemulihan", "Mobiliti", "Sesi lembut.", 25),
        ET("Pemulihan", "Regangan", "Sesi lembut.", 20),
        ET("Aerobik", "Jalan ringan", "10 min.", 20)
      ]
    },
    relay: {
      "Asas": [
        ET("Teknik", "Pertukaran baton dalam zon", "4×4 pertukaran, fokus tanda & sempadan zon.", 55, true),
        ET("Kelajuan", "Pecut 4×30 m", "Rehat 2 min.", 50),
        ET("Kelajuan", "Larian lengkung 200 m", "4×200 m @ 85%.", 60),
        ET("Kekuatan", "Kekuatan asas", "Squat 3×8, hip thrust 3×8.", 55),
        ET("Pliometrik", "Pliometrik asas", "Lompat kotak 3×8, skip.", 45),
        ET("Pemulihan", "Mobiliti & teras", "Sesi lembut.", 40)
      ],
      "Khusus": [
        ET("Teknik", "4×100 m ujian pasukan", "Rekod masa setiap pertukaran.", 75, true),
        ET("Kelajuan", "Pecut maksimum 4×60 m", "Rehat penuh.", 70),
        ET("Teknik", "Pertukaran @ kelajuan lumba", "6 pertukaran penuh dalam zon.", 65, true),
        ET("Kekuatan", "Kekuatan maksimum", "Squat 4×4, hip thrust 3×6.", 60),
        ET("Pliometrik", "Pliometrik lanjutan", "Bounding 3×30 m, box jump 4×6.", 50),
        ET("Aerobik", "Tempo ringan", "15 min.", 40)
      ],
      "Puncak": [
        ET("Teknik", "Simulasi 4×100 m/400 m", "Keamatan pertandingan.", 70, true),
        ET("Kelajuan", "Pecut 3×80 m", "Rehat 5 min.", 60),
        ET("Teknik", "Pertukaran akhir & lengkung", "4 pertukaran penuh.", 55),
        ET("Kekuatan", "Kekuatan penyelenggaraan", "Squat 2×5.", 45),
        ET("Pemulihan", "Mobiliti", "Sesi lembut.", 30),
        ET("Aerobik", "Joging ringan", "15 min.", 25)
      ],
      "Taper": [
        ET("Teknik", "3 pertukaran ringan", "Keamatan 85%.", 40, true),
        ET("Kelajuan", "3×40 m @ 85%", "Rehat 2 min.", 35),
        ET("Kelajuan", "Stride 4×30 m", "Rehat 90 s.", 30),
        ET("Kekuatan", "Kekuatan ringan", "Squat 2×4 @ 65%.", 30),
        ET("Pemulihan", "Mobiliti", "Sesi lembut.", 25),
        ET("Aerobik", "Joging ringan", "10 min.", 20)
      ]
    }
  };

  var FOKUS_ACARA = {
    "Asas": "Asas fizikal, teknik dan kelajuan",
    "Khusus": "Isipadu khusus acara dan keamatan meningkat",
    "Puncak": "Keamatan tertinggi dan simulasi pertandingan",
    "Taper": "Taper — kurangkan isipadu, kekalkan kelajuan/teknik"
  };

  function resolveEventCodes(teks) {
    if (teks && typeof teks === "object") {
      teks = [teks.acara || "", (teks.events || []).join(", ")].join(", ");
    }
    if (Array.isArray(teks)) teks = teks.join(", ");
    var s = " " + String(teks || "").toLowerCase() + " ";
    var peraturan = [
      [/10\s?000\s?m\s*(lari\s*)?(jalan\s*kaki|w)\b|jalan\s*kaki/, "10000mW"],
      [/lempar\s*cakera|cakera/, "DT"],
      [/lontar\s*peluru/, "SP"],
      [/rejam\s*lembing|lembing/, "JT"],
      [/lompat\s*jauh/, "LJ"],
      [/lompat\s*kijang/, "TJ"],
      [/lompat\s*tinggi/, "HJ"],
      [/(3000\s?m)[^,;]{0,24}(berhalangan|steeple|rintangan)/, "3000mSC"],
      [/(400\s?m)[^,;]{0,14}(berpagar|pagar)/, "400mH"],
      [/(110\s?m)[^,;]{0,14}(berpagar|pagar)/, "110mH"],
      [/(100\s?m)[^,;]{0,14}(berpagar|pagar)/, "100mH"],
      [/10000\s?m/, "10000m"],
      [/5000\s?m/, "5000m"],
      [/1500\s?m/, "1500m"],
      [/800\s?m/, "800m"],
      [/400\s?m/, "400m"],
      [/200\s?m/, "200m"],
      [/100\s?m/, "100m"],
      [/kuartet|relay|4\s*[x×]\s*100|4\s*[x×]\s*400/, "RELAY"]
    ];
    var keluar = [];
    peraturan.forEach(function (r) {
      var m = r[0].exec(s);
      if (m) {
        if (keluar.indexOf(r[1]) === -1) keluar.push(r[1]);
        s = s.replace(new RegExp(r[0].source, "g"), " ");
      }
    });
    return keluar;
  }

  function buildEventPlan(input) {
    input = input || {};
    var ev = null;
    EVENT_CATALOG.forEach(function (e) { if (e.code === input.event) ev = e; });
    if (!ev) return { error: "Acara tidak sah. Pilih acara daripada senarai." };
    var startDate = input.startDate || todayISO();
    if (!isValidISO(startDate)) return { error: "Tarikh mula tidak sah." };
    var daysPerWeek = Number(input.daysPerWeek);
    if (!(daysPerWeek >= 3 && daysPerWeek <= 6) || Math.round(daysPerWeek) !== daysPerWeek) {
      return { error: "Hari seminggu mesti 3 hingga 6." };
    }
    var level = input.level || "intermediate";
    if (!FAKTA_TAHAP[level]) return { error: "Tahap tidak sah. Pilih beginner, intermediate atau advanced." };
    var eventDate = input.eventDate || null;
    var warnings = [];
    var weeksTotal = 8;
    if (eventDate) {
      if (!isValidISO(eventDate)) return { error: "Tarikh kejohanan tidak sah." };
      var hari = daysBetween(startDate, eventDate);
      if (hari < 6) return { error: "Tarikh kejohanan mesti sekurang-kurangnya 7 hari selepas tarikh mula." };
      weeksTotal = Math.floor(hari / 7) + 1;
      if (weeksTotal < 4) warnings.push("Masa persediaan hanya " + weeksTotal + " minggu; pelan acara disyorkan sekurang-kurangnya 6–8 minggu.");
      if (weeksTotal > 32) warnings.push("Tempoh " + weeksTotal + " minggu agak panjang; pertimbangkan blok latihan berasingan.");
    } else {
      warnings.push("Tarikh kejohanan tidak diberi: pelan 8 minggu dijana.");
    }

    var blok = pecahFasa(weeksTotal);
    blok.forEach(function (b) { if (b.name === "Bina") b.name = "Khusus"; });
    var phaseOfWeek = [];
    blok.forEach(function (b) { for (var i = 0; i < b.weeks; i++) phaseOfWeek.push(b.name); });
    while (phaseOfWeek.length < weeksTotal) phaseOfWeek.push("Khusus");

    var faktaTahap = FAKTA_TAHAP[level];
    var FAKTOR = { "Asas": 0.95, "Khusus": 1.0, "Bina": 1.0, "Puncak": 1.0, "Taper": 0.6 };
    var templat = SESI_ACARA[ev.group];
    var cue = PETUNJUK_ACARA[ev.code] || "";
    var peakWeekNo = 0;
    phaseOfWeek.forEach(function (ph, idx) { if (ph === "Puncak") peakWeekNo = idx + 1; });
    if (!peakWeekNo) phaseOfWeek.forEach(function (ph, idx) { if (ph === "Khusus") peakWeekNo = idx + 1; });

    var weeks = [];
    for (var w = 1; w <= weeksTotal; w++) {
      var weekStart = addDays(startDate, 7 * (w - 1));
      var weekEnd = addDays(weekStart, 6);
      var phase = phaseOfWeek[w - 1];
      var senaraiT = templat[phase] || templat["Khusus"];
      var isCutback = (phase === "Asas" || phase === "Khusus") && w % 4 === 0;
      var target = 65 * daysPerWeek * faktaTahap * FAKTOR[phase] * (isCutback ? 0.85 : 1);
      var count = Math.min(daysPerWeek, senaraiT.length);
      var pilih = [];
      for (var i = 0; i < count; i++) pilih.push(senaraiT[(i + (w - 1)) % senaraiT.length]);
      var jumlahW = pilih.reduce(function (s, t) { return s + t.m; }, 0) || 1;
      var durs = pilih.map(function (t) { return Math.max(30, Math.round((target * t.m / jumlahW) / 5) * 5); });
      var beza = Math.round(target) - durs.reduce(function (s, x) { return s + x; }, 0);
      if (durs.length) durs[durs.length - 1] = Math.max(30, durs[durs.length - 1] + beza);

      var sessions = [];
      var adaPerlumbaanMinggu = eventDate && eventDate >= weekStart && eventDate <= weekEnd;
      if (adaPerlumbaanMinggu) {
        var ringan = templat["Taper"] || senaraiT;
        var d1 = addDays(eventDate, -3), d2 = addDays(eventDate, -1);
        var calon = [];
        if (d1 >= weekStart) calon.push({ date: d1, t: ringan[1 % ringan.length], menit: 35 });
        if (d2 >= weekStart) calon.push({ date: d2, t: ringan[2 % ringan.length], menit: 30 });
        calon.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
        calon.forEach(function (c, idx) {
          sessions.push({
            id: "a" + w + "s" + (idx + 1), weekNo: w, day: weekday(c.date), date: c.date,
            component: c.t.c, title: c.t.t, durationMin: c.menit,
            detail: c.t.d + (c.t.c === "Teknik" && cue ? " " + cue : "")
          });
        });
        sessions.push({
          id: "a" + w + "s" + (sessions.length + 1), weekNo: w, day: weekday(eventDate), date: eventDate,
          component: "Simulasi", title: "SIMULASI PERTANDINGAN — " + ev.label, durationMin: 90,
          detail: "Panaskan 20 min, teknik ringan, kemudian simulasi penuh acara pada keamatan pertandingan. Rekod keputusan." + (cue ? " " + cue : "")
        });
      } else {
        var hari = pilih.map(function (t, idx) {
          var dayIdx = count === 1 ? 3 : Math.round((idx * 6) / (count - 1));
          return { day: dayIdx, date: tarikhDalamMinggu(weekStart, dayIdx), t: t, m: durs[idx] };
        }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
        sessions = hari.map(function (h, idx) {
          return {
            id: "a" + w + "s" + (idx + 1), weekNo: w, day: h.day, date: h.date,
            component: h.t.c, title: h.t.t, durationMin: h.m,
            detail: h.t.d + (h.t.c === "Teknik" && cue ? " " + cue : "")
          };
        });
      }
      var totalMin = sessions.reduce(function (s, x) { return s + x.durationMin; }, 0);
      weeks.push({
        weekNo: w, startDate: weekStart, endDate: weekEnd, phase: phase,
        focus: FOKUS_ACARA[phase], isPeak: w === peakWeekNo, isCutback: isCutback,
        totalMin: totalMin, sessions: sessions
      });
    }

    var phases = [];
    blok.forEach(function (b) {
      if (!b.weeks) return;
      var list = templat[b.name] || templat["Khusus"];
      var utama = list.filter(function (t) { return t.key; });
      if (!utama.length) utama = list.slice(0, 3);
      phases.push({
        name: b.name,
        startWeek: phases.reduce(function (s, p) { return s + p.weeks; }, 0) + 1,
        endWeek: phases.reduce(function (s, p) { return s + p.weeks; }, 0) + b.weeks,
        weeks: b.weeks, focus: FOKUS_ACARA[b.name],
        keySessions: utama.slice(0, 4).map(function (t) { return { component: t.c, title: t.t, detail: t.d }; })
      });
    });

    var jumlahSesi = weeks.reduce(function (s, wk) { return s + wk.sessions.length; }, 0);
    return {
      id: "acara-" + ev.code + "-" + (eventDate || "8m") + "-" + weeksTotal + "w",
      createdAt: new Date().toISOString(),
      eventCode: ev.code, eventLabel: ev.label, group: ev.group, groupLabel: LABEL_KUMPULAN[ev.group] || ev.group,
      athleteId: input.athleteId || null, athleteName: input.athleteName || null,
      level: level, startDate: startDate, eventDate: eventDate,
      weeksTotal: weeksTotal, daysPerWeek: daysPerWeek, peakWeekNo: peakWeekNo || 1,
      phases: phases, weeks: weeks, warnings: warnings,
      summary: { totalSessions: jumlahSesi, peakWeekNo: peakWeekNo || 1 }
    };
  }

  /* ---------- Beban latihan (sRPE) & ACWR ---------- */
  function sessionLoad(entry) {
    if (!entry) return 0;
    var d = Number(entry.durationMin), r = Number(entry.rpe);
    if (!(d > 0) || !(r > 0)) return 0;
    return round(d * Math.min(10, r), 1);
  }

  function computeACWR(log, athleteId, todayISOArg) {
    var today = isValidISO(todayISOArg) ? todayISOArg : todayISO();
    var entries = (Array.isArray(log) ? log : []).filter(function (e) {
      return e && e.athleteId === athleteId && isValidISO(e.date) && e.date <= today;
    });
    var peta = {};
    entries.forEach(function (e) {
      peta[e.date] = (peta[e.date] || 0) + sessionLoad(e);
    });
    var acute = 0, chronic = 0, days = 0;
    var daily = [];
    for (var off = 27; off >= 0; off--) {
      var d = addDays(today, -off);
      var load = peta[d] || 0;
      daily.push({ date: d, load: round(load, 1) });
      if (load > 0) days++;
      if (off <= 6) acute += load;
      chronic += load;
    }
    var chronicWeekly = chronic / 4;
    var acwr = chronicWeekly > 0 ? acute / chronicWeekly : null;
    var status = "Tiada data";
    if (chronicWeekly > 0) {
      if (acwr < 0.8) status = "Kurang beban";
      else if (acwr <= 1.3) status = "Optimum";
      else if (acwr <= 1.5) status = "Waspada";
      else status = "Risiko tinggi";
    }
    return {
      athleteId: athleteId, asOf: today,
      acuteLoad: round(acute, 1), chronicWeeklyLoad: round(chronicWeekly, 1),
      acwr: acwr === null ? null : round(acwr, 2),
      status: status, daysWithData: days, cukupData: days >= 14,
      daily: daily
    };
  }

  function computeTeamLoad(log, athletes, todayISOArg) {
    var senarai = Array.isArray(athletes) ? athletes : [];
    return senarai.map(function (a) {
      var r = computeACWR(log, a.id || a.athleteId, todayISOArg);
      return {
        athleteId: r.athleteId, nama: a.nama || a.name || "", bib: a.bib || "",
        acara: a.acara || "", acuteLoad: r.acuteLoad, chronicWeeklyLoad: r.chronicWeeklyLoad,
        acwr: r.acwr, status: r.status, daysWithData: r.daysWithData, cukupData: r.cukupData,
        asOf: r.asOf, daily: r.daily
      };
    }).sort(function (x, y) {
      if (x.acwr === null && y.acwr === null) return 0;
      if (x.acwr === null) return 1;
      if (y.acwr === null) return -1;
      return y.acwr - x.acwr;
    });
  }


  /* =====================================================================
     ANALITIK KEMAJUAN ATLET (v1.5.0)
     ===================================================================== */
  function tarikhSah_(iso) { return isValidISO(iso); }

  function isninMinggu_(iso) {
    var d = new Date(iso + "T00:00:00Z");
    var dow = d.getUTCDay();
    var undur = dow === 0 ? 6 : dow - 1;
    return addDays(iso, -undur);
  }

  function petaBeban_(log, athleteId) {
    var peta = {}, kira = {};
    (Array.isArray(log) ? log : []).forEach(function (e) {
      if (!e || !isValidISO(e.date)) return;
      if (athleteId !== undefined && athleteId !== null && String(e.athleteId) !== String(athleteId)) return;
      peta[e.date] = (peta[e.date] || 0) + sessionLoad(e);
      kira[e.date] = (kira[e.date] || 0) + 1;
    });
    return { beban: peta, kira: kira };
  }

  function statusAcwr_(acwr, cukup) {
    if (acwr === null || acwr === undefined || !cukup) return "Tiada data";
    if (acwr < 0.8) return "Kurang beban";
    if (acwr <= 1.3) return "Optimum";
    if (acwr <= 1.5) return "Waspada";
    return "Risiko tinggi";
  }

  function computeWeeklyLoads(log, athleteId, todayISOArg, weeksArg) {
    var today = isValidISO(todayISOArg) ? todayISOArg : todayISO();
    var weeks = Math.round(Number(weeksArg) || 8);
    if (!(weeks >= 1)) weeks = 8;
    if (weeks > 52) weeks = 52;
    var pb = petaBeban_(log, athleteId);
    var mula = addDays(isninMinggu_(today), -(weeks - 1) * 7);
    var keluar = [];
    for (var i = 0; i < weeks; i++) {
      var ws = addDays(mula, i * 7), we = addDays(ws, 6);
      var load = 0, sesi = 0, hari = 0;
      for (var o = 0; o < 7; o++) {
        var d = addDays(ws, o);
        load += pb.beban[d] || 0;
        if (pb.kira[d]) { sesi += pb.kira[d]; hari++; }
      }
      keluar.push({ weekStart: ws, weekEnd: we, load: round(load, 1), sessions: sesi, daysActive: hari });
    }
    return { weeks: keluar };
  }

  function computeAcwrSeries(log, athleteId, todayISOArg, daysArg) {
    var today = isValidISO(todayISOArg) ? todayISOArg : todayISO();
    var days = Math.round(Number(daysArg) || 56);
    if (days < 28) days = 28;
    if (days > 180) days = 180;
    var pb = petaBeban_(log, athleteId);
    var harian = {};
    var d0 = addDays(today, -(days - 1) - 27);
    for (var x = 0; x <= days + 27; x++) {
      var dd = addDays(d0, x);
      harian[dd] = pb.beban[dd] || 0;
    }
    var keluar = [];
    for (var i = days - 1; i >= 0; i--) {
      var date = addDays(today, -i);
      var akut = 0, kronik = 0, hariData = 0;
      for (var o = 0; o < 28; o++) {
        var d = addDays(date, -o);
        var l = harian[d] || 0;
        kronik += l;
        if (o < 7) akut += l;
        if (l > 0) hariData++;
      }
      var kronikMingguan = kronik / 4;
      var cukup = hariData >= 14;
      var acwr = (kronikMingguan > 0 && cukup) ? round(akut / kronikMingguan, 2) : null;
      keluar.push({
        date: date, acute: round(akut, 1), chronicWeekly: round(kronikMingguan, 1),
        acwr: acwr, status: statusAcwr_(acwr, cukup), daysWithData: hariData
      });
    }
    return { series: keluar };
  }

  function computeMonotonyStrain(log, athleteId, todayISOArg, weeksArg) {
    var wl = computeWeeklyLoads(log, athleteId, todayISOArg, weeksArg);
    var pb = petaBeban_(log, athleteId);
    var keluar = wl.weeks.map(function (w) {
      var harian = [], jumlah = 0;
      for (var o = 0; o < 7; o++) {
        var l = pb.beban[addDays(w.weekStart, o)] || 0;
        harian.push(l);
        jumlah += l;
      }
      var min = jumlah / 7;
      var varian = 0;
      harian.forEach(function (v) { varian += Math.pow(v - min, 2); });
      var sd = Math.sqrt(varian / 7);
      var monotoni = sd > 0 ? round(min / sd, 2) : null;
      return {
        weekStart: w.weekStart, weeklyLoad: round(jumlah, 1),
        monotony: monotoni, strain: monotoni === null ? null : round(jumlah * monotoni, 1)
      };
    });
    return { weeks: keluar };
  }

  function computeCompliance(sesiPelan, log, athleteId, todayISOArg) {
    var today = isValidISO(todayISOArg) ? todayISOArg : todayISO();
    var pelan = (Array.isArray(sesiPelan) ? sesiPelan : []).filter(function (s) {
      return s && isValidISO(s.tarikh) && s.tarikh <= today;
    }).slice();
    pelan.sort(function (a, b) { return a.tarikh < b.tarikh ? -1 : a.tarikh > b.tarikh ? 1 : 0; });
    var tarikhLog = {};
    (Array.isArray(log) ? log : []).forEach(function (e) {
      if (!e || !isValidISO(e.date) || e.date > today) return;
      if (athleteId !== undefined && athleteId !== null && String(e.athleteId) !== String(athleteId)) return;
      tarikhLog[e.date] = (tarikhLog[e.date] || 0) + 1;
    });
    var tarikhPelan = {};
    var senarai = pelan.map(function (s) {
      tarikhPelan[s.tarikh] = true;
      return { tarikh: s.tarikh, tajuk: s.tajuk || s.title || "", ada: !!tarikhLog[s.tarikh] };
    });
    var dilaksana = senarai.filter(function (x) { return x.ada; }).length;
    var dirancang = senarai.length;
    var lebih = 0;
    Object.keys(tarikhLog).forEach(function (d) { if (!tarikhPelan[d]) lebih++; });
    return {
      dirancang: dirancang, dilaksana: dilaksana, lebih: lebih,
      pct: dirancang > 0 ? round((dilaksana / dirancang) * 100, 1) : null,
      senarai: senarai
    };
  }

  function computeConsistency(log, athleteId, todayISOArg, weeksArg) {
    var wl = computeWeeklyLoads(log, athleteId, todayISOArg, weeksArg);
    var pb = petaBeban_(log, athleteId);
    var sesi = 0, hariAktif = 0;
    var minggu = wl.weeks.map(function (w) {
      sesi += w.sessions;
      hariAktif += w.daysActive;
      return { weekStart: w.weekStart, sesi: w.sessions, hariAktif: w.daysActive };
    });
    var n = wl.weeks.length || 1;
    return { sesi: sesi, hariAktif: hariAktif, purataSesiMinggu: round(sesi / n, 1), weeks: minggu };
  }

  function computePerformanceTrend(ujian) {
    var senarai = (Array.isArray(ujian) ? ujian : []).filter(function (u) {
      return u && isValidISO(u.tarikh);
    }).map(function (u) {
      var masa = u.masa;
      var masaSaat = null;
      if (typeof masa === "number" && isFinite(masa)) masaSaat = masa;
      else if (typeof masa === "string") {
        var t = masa.trim();
        if (t.indexOf(":") >= 0) { var p = parseTime(t); if (p !== null && isFinite(p)) masaSaat = p; }
        else if (t !== "" && isFinite(Number(t))) masaSaat = Number(t);
      }
      var jarak = Number(u.jarakKm);
      if (!(jarak > 0)) jarak = 0;
      var vdot = null;
      if (jarak >= 1.5 && masaSaat > 0) {
        try { var v = vdotFromPerformance(jarak, masaSaat); if (isFinite(v)) vdot = round(v, 1); } catch (e) { vdot = null; }
      }
      var teks;
      if (masaSaat === null) teks = String(masa === undefined || masa === null ? "" : masa);
      else if (jarak > 0) teks = masaSaat < 60 ? (Math.round(masaSaat * 100) / 100).toFixed(2) + " s" : formatTime(masaSaat);
      else teks = String(masa);
      return {
        tarikh: u.tarikh, acara: String(u.acara || ""), jarakKm: jarak,
        masaTeks: teks,
        masaSaat: masaSaat !== null ? round(masaSaat, 2) : null, vdot: vdot
      };
    }).sort(function (a, b) { return a.tarikh < b.tarikh ? -1 : a.tarikh > b.tarikh ? 1 : 0; });
    return { senarai: senarai };
  }

  function buildAnalisisPrompt(data) {
    var d = data && typeof data === "object" ? data : {};
    var a = d.atlet && typeof d.atlet === "object" ? d.atlet : {};
    var ant = a.antropometri && typeof a.antropometri === "object" ? a.antropometri : {};
    var acwr = d.acwr || {};
    var baris = [];
    baris.push("Anda seorang jurulatih sains sukan (strength & conditioning) untuk atlet olahraga IPG Kampus Darulaman, Malaysia.");
    baris.push("Analisis data atlet di bawah dan beri cadangan penambahbaikan dalam Bahasa Melayu Malaysia yang ringkas dan praktikal.");
    baris.push("");
    baris.push("== PROFIL ATLET ==");
    baris.push("Nama: " + (a.nama || "(tiada)") + " (" + (a.bib || "-") + ")");
    baris.push("Jantina: " + (a.jantina || "-") + " · Umur: " + (a.umur === undefined || a.umur === null || a.umur === "" ? "-" : a.umur + " tahun"));
    baris.push("Acara: " + (a.acara || "-"));
    var antTeks = [];
    if (ant.tinggiBerdiriCm !== undefined && ant.tinggiBerdiriCm !== "") antTeks.push("tinggi " + ant.tinggiBerdiriCm + " cm");
    if (ant.beratKg !== undefined && ant.beratKg !== "") antTeks.push("berat " + ant.beratKg + " kg");
    if (ant.bmi !== undefined && ant.bmi !== "") antTeks.push("BMI " + ant.bmi);
    if (ant.phvTahun !== undefined && ant.phvTahun !== "") antTeks.push("PHV " + ant.phvTahun + " tahun");
    baris.push("Antropometri: " + (antTeks.length ? antTeks.join(", ") : "Belum direkod"));
    baris.push("");
    baris.push("== BEBAN & ACWR (tarikh rujukan " + (d.tarikh || "") + ") ==");
    baris.push("ACWR: " + (acwr.acwr === null || acwr.acwr === undefined ? "Tiada data" : acwr.acwr + " (" + (acwr.status || "-") + ")") +
      " · Beban akut 7 hari: " + (acwr.acuteLoad === undefined ? "-" : acwr.acuteLoad) + " AU" +
      " · Kronik mingguan: " + (acwr.chronicWeeklyLoad === undefined ? "-" : acwr.chronicWeeklyLoad) + " AU" +
      " · Hari ada data: " + (acwr.daysWithData === undefined ? "-" : acwr.daysWithData));
    baris.push("Zon: <0.8 Kurang beban · 0.8-1.3 Optimum · 1.3-1.5 Waspada · >1.5 Risiko tinggi");
    if (Array.isArray(d.mingguan) && d.mingguan.length) {
      baris.push("Beban mingguan (Isnin-Ahad): " + d.mingguan.map(function (w) {
        return w.weekStart + ": " + w.load + " AU (" + w.sessions + " sesi, " + w.daysActive + " hari)";
      }).join(" | "));
    }
    if (Array.isArray(d.monotoni) && d.monotoni.length) {
      baris.push("Monotoni & strain: " + d.monotoni.map(function (w) {
        return w.weekStart + ": monotoni " + (w.monotony === null ? "-" : w.monotony) + ", strain " + (w.strain === null ? "-" : w.strain);
      }).join(" | "));
    }
    if (d.pematuhan && typeof d.pematuhan === "object") {
      baris.push("Pematuhan pelan: " + (d.pematuhan.dilaksana || 0) + "/" + (d.pematuhan.dirancang || 0) +
        " sesi" + (d.pematuhan.pct === null || d.pematuhan.pct === undefined ? "" : " (" + d.pematuhan.pct + "%)"));
    }
    if (d.konsistensi && typeof d.konsistensi === "object") {
      baris.push("Konsistensi: " + (d.konsistensi.sesi || 0) + " sesi, " + (d.konsistensi.hariAktif || 0) +
        " hari aktif, purata " + (d.konsistensi.purataSesiMinggu || 0) + " sesi/minggu");
    }
    if (Array.isArray(d.prestasi) && d.prestasi.length) {
      baris.push("Ujian prestasi: " + d.prestasi.map(function (u) {
        return u.tarikh + " " + (u.acara || "-") + " " + (u.masaTeks || "-") + (u.vdot ? " (VDOT " + u.vdot + ")" : "");
      }).join(" | "));
    } else {
      baris.push("Ujian prestasi: Belum direkod");
    }
    baris.push("");
    baris.push("Jawab dengan format tepat ini (Bahasa Melayu Malaysia, gunakan angka daripada data):");
    baris.push("1. RINGKASAN (3 ayat maksimum)");
    baris.push("2. RISIKO KECEDERAAN & BEBAN (1 perenggan, sebut ACWR/monotoni/strain)");
    baris.push("3. TIGA CADANGAN LATIHAN (setiap satu: tajuk, isipadu/intensiti dalam AU atau % , sebab berasaskan data, tempoh)");
    baris.push("4. SASARAN PEMANTAUAN 2 MINGGU (2-3 perkara yang jurulatih perlu pantau)");
    baris.push("5. AMARAN PERUBATAN (bila perlu rujuk doktor/fisioterapi; jangan diagnosis penyakit)");
    return baris.join("\n");
  }

  var api = {
    version: VERSION,
    KM: KM,
    computeWeeklyLoads: computeWeeklyLoads,
    computeAcwrSeries: computeAcwrSeries,
    computeMonotonyStrain: computeMonotonyStrain,
    computeCompliance: computeCompliance,
    computeConsistency: computeConsistency,
    computePerformanceTrend: computePerformanceTrend,
    buildAnalisisPrompt: buildAnalisisPrompt,
    parseTime: parseTime,
    formatTime: formatTime,
    formatPace: formatPace,
    vdotFromPerformance: vdotFromPerformance,
    predictFromVdot: predictFromVdot,
    predictTimes: predictTimes,
    paceFromVdotPct: paceFromVdotPct,
    trainingPaces: trainingPaces,
    vdotFromEasyPace: vdotFromEasyPace,
    buildRunningPlan: buildRunningPlan,
    adjustPlanForMissed: adjustPlanForMissed,
    buildSeason: buildSeason,
    EVENT_CATALOG: EVENT_CATALOG,
    resolveEventCodes: resolveEventCodes,
    buildEventPlan: buildEventPlan,
    sessionLoad: sessionLoad,
    computeACWR: computeACWR,
    computeTeamLoad: computeTeamLoad,
    SUKAN_SENARAI: Object.keys(SUKAN).reduce(function (o, k) { o[k] = { label: SUKAN[k].label, events: Object.keys(SUKAN[k].events) }; return o; }, {})
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (globalScope) globalScope.AthleteEngine = api;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
