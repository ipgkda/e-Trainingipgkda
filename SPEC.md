# SPEC — App e-Training IPGKDA (IPGK Darulaman) (v1.0.0)

Kontrak kerja untuk Supervisor (enjin) dan pekerja-frontend (UI). Bahasa Melayu Malaysia sahaja.
App luar talian: TIADA CDN, TIADA panggilan rangkaian, TIADA MCP. Semua fail di `C:\Users\HP\Downloads\app-latihan-serius\`.

## Struktur fail
```
SPEC.md                      (ini)
seeds/athletes.json          (benih 20 atlet, disediakan Bos)
src/seed.js                  (window.SEED_ATHLETES, disediakan Bos)
src/engine.js                (Supervisor) — window.AthleteEngine + module.exports
src/engine.test.js           (Supervisor) — ujian Node, exit 0 jika lulus
src/styles.css               (pekerja-frontend)
src/ui.js                    (pekerja-frontend) — window.AppUI.init()
src/index.template.html      (Bos) — placeholder <!--INLINE_CSS--> <!--INLINE_SEED--> <!--INLINE_ENGINE--> <!--INLINE_UI-->
build.mjs                    (Bos) — inline semua -> e-training-ipgkda.html
e-training-ipgkda.html       (hasil binaan — SATU FAIL, kena buka terus dalam pelayar; juga disalin sebagai index.html)
```

---

## 1. ENJIN (`src/engine.js`) — `window.AthleteEngine`

Dual export: `if (typeof module !== "undefined") module.exports = AthleteEngine;` dan `window.AthleteEngine = AthleteEngine` (jika window ada).
Semua fungsi tulen (tiada DOM, tiada rangkaian, tiada tarikh semasa kecuali parameter `startDate`/`todayISO` diberi).

### 1.1 Masa & pace
- `parseTime(str) -> number|null` — terima `"19:57"`, `"1:31:35"`, `"0:19:57"`; pulangkan saat. Tolak jika tidak sah.
- `formatTime(sec) -> "h:mm:ss" | "mm:ss"`.
- `formatPace(secPerKm) -> "m:ss/km"`.
- `kes`: `parseTime("1:31:35") === 5495`.

### 1.2 VDOT (Jack Daniels, *Daniels' Running Formula*)
Persamaan kos oksigen: `VO2(v) = -4.60 + 0.182258*v + 0.000104*v*v` (v dalam m/min).
Pecahan VO2max vs masa larian (minit): `p(t) = 0.8 + 0.1894393*e^(-0.012778*t) + 0.2989558*e^(-0.1932605*t)`.
- `vdotFromPerformance(distKm, timeSec) -> number` = `VO2(distKm*1000/(timeSec/60)) / p(timeSec/60)`.
- `predictFromVdot(vdot, distKm) -> seconds` — cari `t` (bisection ~60 lelaran, julat 0.5–1000 min) supaya `VO2(D*1000/t)/p(t) === vdot`.
- `predictTimes(vdot) -> { d5k, d10k, dHalf, dMarathon }` (saat; 5, 10, 21.0975, 42.195 km).
- `paceFromVdotPct(vdot, pct) -> secPerKm` — selesaikan `v` dari `VO2(v)=pct*vdot` (rumus kuadratik), pace = 60000/v.
- `trainingPaces(vdot) -> { easy:{min,max}, marathon:{min,max}, threshold:{min,max}, interval:{min,max}, repetition:{min,max}, easyTarget, marathonTarget, thresholdTarget, intervalTarget, repetitionTarget }`
  Jalur %VDOT: easy 65–79 (sasaran 68), marathon 80–89 (84), threshold 88–92 (90), interval 98–100 (99), repetition 105–110 (107). `min` = pace lebih laju (saat/km lebih kecil).
- `vdotFromEasyPace(easyPaceSecPerKm) -> vdot` = `VO2(60000/pace) / 0.68`.

**Ujian wajib (toleransi):**
| input | jangkaan |
|---|---|
| `vdotFromPerformance(5, 1197)` | 50 ± 0.6 |
| `vdotFromPerformance(42.195, 11449)` | 50 ± 0.8 |
| `predictTimes(50).d5k` | 1197 ± 25 s |
| `predictTimes(50).d10k` | 2484 ± 45 s |
| `predictTimes(50).dHalf` | 5495 ± 90 s |
| `predictTimes(50).dMarathon` | 11449 ± 240 s |
| `trainingPaces(50).thresholdTarget` | 251 ± 6 s/km |
| `trainingPaces(50).easyTarget` | 314 ± 12 s/km |
| `trainingPaces(50).intervalTarget` | 232 ± 6 s/km |
| `vdotFromEasyPace(314)` | 50 ± 1.0 |
| `parseTime("1:31:35")` | 5495 |

### 1.3 `buildRunningPlan(input) -> plan`

`input = { goalRace: "5K"|"10K"|"HM"|"M", raceDate:"YYYY-MM-DD", startDate:"YYYY-MM-DD", currentWeeklyKm:number, daysPerWeek:3..7, recentRace:{distanceKm,timeSec}|null, easyPaceSecPerKm:number|null }`

Validasi (pulangkan `{error:"..."}` jika gagal; UI papar mesej):
- mesti ada `recentRace` ATAU `easyPaceSecPerKm`.
- `daysPerWeek` 3–7; `currentWeeklyKm` ≥ 5 dan ≤ 250; `raceDate` selepas `startDate`.
- `weeksTotal = ceil((raceDate - startDate)/7 hari)`; minimum: 5K/10K 4 minggu, HM 8, M 12. Jika kurang → tetap bina tetapi masuk `warnings` (BM).

Langkah:
1. `vdot` = dari recentRace (`vdotFromPerformance`) atau dari easy pace. `paces` = `trainingPaces(vdot)`. `predicted` = `predictTimes(vdot)`.
2. Fasa: `taperWeeks` = M:3, HM:2, 10K:2, 5K:1 (jika `weeksTotal` kecil: min 1). Baki minggu dipecah: Asas 40%, Bina 35%, Puncak 25% (Puncak min 1). Nama fasa: "Asas", "Bina", "Puncak", "Taper". Race week = minggu terakhir (fasa "Perlumbaan" jika race week berasingan; jika tidak, dalam Taper).
3. Isipadu mingguan: `v1 = currentWeeklyKm`; setiap minggu seterusnya `×1.08` (had 8% seminggu), minggu ke-4, 8, 12… = "minggu pemulihan" `0.75 ×` minggu sebelumnya (tanda `isCutback`). Had atas: `min(currentWeeklyKm*1.75, capMax[goal])` dengan capMax {5K:60, 10K:75, HM:95, M:120}. Lantai sasaran puncak `capMin` {5K:20, 10K:28, HM:40, M:55} — jika ada ruang minggu cukup, naik sehingga `min(capMin, current*1.75)`.
   Taper: pekali dari minggu pra-taper terakhir: HM/10K/5K `[0.75, 0.55]`; M `[0.85, 0.70, 0.55]`; race week `×0.45` bagi 5K/10K/HM dan `×0.40` bagi M (race week ialah minggu terakhir).
4. Pengagihan hari (Isnin=0 … Ahad=6): long run sentiasa Ahad (6). Hari kualiti: Selasa (1) dan Khamis (3) (jika 3 hari: hanya Selasa; jika 4–5 hari: Selasa & Khamis; 6–7 hari: tambah Sabtu).
   Slot sesi mengikut `daysPerWeek`:
   - 3: [kuat1, mudah, panjang]
   - 4: [kuat1, mudah, kuat2, panjang]
   - 5: [kuat1, mudah, kuat2, mudah, panjang]
   - 6: [kuat1, mudah, kuat2, mudah, kuat3(stride/ringan), panjang]
   - 7: [kuat1, mudah, kuat2, mudah, kuat3, mudah(rec), panjang]
5. Jarak sesi: long run = `min(0.30×isipadu minggu, capLong[goal])`, capLong {5K:14, 10K:18, HM:24, M:32}, min 8 km. Sesi kualiti ≈ 0.22–0.28 × isipadu (termasuk pemanasan/penyejukan), selebihnya diagih ke sesi mudah. Jumlah jarak dibundar 0.1 km mesti ≈ `targetKm` (±0.3 km).
6. Jenis sesi (`type`) dan struktur mengikut fasa:
   - Asas: `threshold` (tempo berterusan 15–25 min @ pace threshold), `strides` pada hari mudah (6×20 s @ pace repetition).
   - Bina: `interval` (contoh 5×1000 m @ pace I, rehat 2 min joging; untuk M: `marathon` 2×4 km @ pace M), `threshold`.
   - Puncak: khusus acara: 5K `interval` 6×1000 m; 10K `interval` 5×1600 m; HM `threshold` 3×2 km + `marathon` blok; M `marathon` 3×5 km.
   - Taper: isipadu dikurang, kekalkan 1 sesi `interval`/`threshold` pendek (50–60% ulangan).
   - Race week: sesi `race` pada tarikh `raceDate` (jarak = jarak acara, `paceTarget` = pace lumba sasaran = `predictFromVdot(vdot, goalDist)` → pace), 2 sesi `easy`/`shakeout` pendek.
   Semua `description` dalam BM, termasuk pemanasan & penyejukan.
7. Struktur output:
```js
{
  id: "plan-<race>-<epoch-ish unik>", createdAt: ISO, goalRace, goalDistanceKm, raceDate, startDate,
  weeksTotal, vdot, paces, predicted, input, warnings: [],
  summary: { peakWeeklyKm, totalKm, phases: [{name, startWeek, endWeek, weeks}] },
  weeks: [ {
     weekNo, startDate, endDate, phase, isCutback, focus,
     targetKm,
     sessions: [ { id:"w1s1", weekNo, day, date, type, zone, title, distanceKm, paceTarget, paceZoneLabel, description } ]
  } ]
}
```
`type` ∈ `easy|long|threshold|interval|repetition|marathon|race|recovery|cross`.
`zone` ∈ `easy|marathon|threshold|interval|repetition|null`.
`focus` BM ringkas (cth "Asas aerobik + tempo ringan").

### 1.4 `adjustPlanForMissed(plan, missedIds, todayISO) -> { plan, changes, summary }`
- Salin `plan` (deep clone), id baharu `plan-...-adj-<n>` (berdasarkan `Date.now()` atau `plan.adjustCount+1`), `adjustedFrom: plan.id`, `adjustCount`.
- Tanda sesi dalam `missedIds` sebagai `status:"missed"` (kekal dalam senarai untuk rekod, `distanceKm` disimpan).
- Kumpul `poolKm` = jumlah `distanceKm` sesi tertinggal (hanya sesi yang tarikhnya ≤ todayISO dan dalam minggu yang sudah berlalu; jika tidak, abaikan dengan nota).
- Minggu boleh ubah: minggu yang `endDate >= todayISO` DAN bukan fasa "Taper"/"Perlumbaan"/race week.
- Setiap minggu boleh ubah menyerap maksimum `+10%` daripada `targetKm` asal; agih tambahan: 60% ke sesi `easy`/`recovery` (sama rata), 40% ke `long` (tetapi long tidak melebihi 35% isipadu baharu atau `capLong[goal]`).
- Berhenti bila `poolKm` habis atau semua minggu tepu. Baki tidak diserap → `warnings` BM ("X km dibuang kerana tidak boleh dimuatkan tanpa risiko").
- Semua sesi diubah suai: kemas kini `distanceKm`, `description` (tambah nota "dilaraskan +Y km"), dan `targetKm` minggu; kekalkan `type`, `zone`, `paceTarget`.
- `changes: [{weekNo, beforeKm, afterKm, addedKm, note}]` untuk setiap minggu yang berubah.
- `summary: { missedCount, missedKm, redistributedKm, droppedKm }`.
- Ujian: pelan 12 minggu VDOT 50, 4 sesi tertinggal (2 easy 8 km, 1 long 18 km, 1 interval 10 km) → `missedKm = 44`, `redistributedKm + droppedKm = 44`, tiada minggu Taper bertambah, setiap minggu naik ≤ 10.01%.

### 1.5 `buildSeason(input) -> season`

`input = { sport, event, level:"beginner"|"intermediate"|"advanced", hoursPerWeek, daysPerWeek, eventDate:"YYYY-MM-DD"|null, startDate:"YYYY-MM-DD" }`

Senarai `sport` & `event`:
- `triathlon`: `sprint` | `70.3` | `ironman`
- `hyrox`: `open` | `pro`
- `cycling`: `general` | `gran-fondo` | `criterium`
- `crossfit`: `general`
- `swimming`: `pool` | `open-water`
- `running-strength`: `5K` | `10K` | `HM` | `general`

`weeksTotal`: jika `eventDate` → `ceil((eventDate-startDate)/7)` (min 4, maks 52); jika tiada → 12 (musim penyelenggaraan).
Fasa (ikut urutan, jumlah = weeksTotal): Asas 40%, Bina 35%, Puncak 15%, Taper 10% (min 1 setiap satu; Taper min 1, Puncak min 1, Bina min 1).
`weeklyHours` minggu: `hoursPerWeek × fakta` — Asas 0.85, Bina 1.0, Puncak 0.95, Taper 0.6 (minggu terakhir 0.45). Bundar 0.5 jam.
Bilangan hari latihan setiap minggu = `min(daysPerWeek, 7)`; hari rehat diagihkan.

Kandungan sesi wajib mengikut sukan (contoh; enjin mesti hasilkan variasi mengikut `level` & fasa):
- **triatlon**: renang (teknik/drills, interval CSS, renang berterusan), basikal (endurance, tempo/SS, interval kuasa), larian (mudah, tempo, interval), `brick` (basikal→larian), kekuatan 1–2×. Sesi utama: "Long ride", "Long run", "Brick", "CSS intervals".
- **hyrox**: larian (mudah, interval, compromised running), ski erg, sled push/pull, rowing, burpee broad jumps, sandbag lunges, wall balls, farmers carry; sesi utama: "Compromised run (sled)", "HYROX simulation".
- **cycling**: endurance ride, tempo (sweet spot), threshold interval (4×8 min), sprint (criterium: 15 s sprint, VO2max 3–5 min), kemahiran (gran-fondo: pacing, fuelling).
- **crossfit**: kekuatan (squat/deadlift/press), angkat berat (snatch/clean), gimnastik (pull-up, HSPU), WOD/conditioning; sesi utama: "WOD benchmark", "Strength 5×5".
- **swimming**: kolam (teknik, set interval CSS, endurance), air terbuka (renang berterusan + sighting, drafting, navigasi); sesi utama: "CSS set", "Open-water continuous swim".
- **running-strength**: larian mudah, kualiti (threshold/interval), panjang, + 2 sesi kekuatan (A: squat/hinge, B: unilateral/core).

Output:
```js
{ id, createdAt, sport, event, level, weeksTotal, startDate, eventDate, hoursPerWeek, daysPerWeek,
  phases: [ { name, startWeek, endWeek, weeks, weeklyHours, focus, keySessions: [{discipline, title, detail}] } ],
  weeks: [ { weekNo, phase, hours, isPeak, days: [ { day, sessions: [ {discipline, title, durationMin, detail} ] } ] } ],
  peakWeekNo, warnings: []
}
```
Sesi mesti diisi untuk **minggu 1, 2, minggu puncak** (dan digalakkan semua minggu); `durationMin` setiap sesi dijumlahkan ≈ `hours × 60` (±10%). `level` mengubah isipadu/keamatan (beginner kurang 15–20%, lebih banyak teknik).

Ujian: 6 sukan × sekurang-kurangnya 1 event setiap satu → tiada `error`, `phases.length >= 3`, jumlah `phases[].weeks === weeksTotal`, minggu 1/2/puncak ada sesi, jumlah `durationMin` dalam julat ±10% `hours*60`, semua teks BM.

---

## 2. UI (`src/ui.js`, `src/styles.css`)

- HTML disuntik ke `<div id="app">`; `window.AppUI.init()` dipanggil oleh `index.template.html` selepas semua skrip dimuatkan.
- Kod dalam IIFE, tiada `eval`, tiada `fetch`/XHR, tiada CDN/img luaran.
- Guna `window.AthleteEngine`, `window.SEED_ATHLETES` (array atlet benih), IndexedDB nama DB `latihan-serius`, versi 1, object store `kv` (kunci: `athletes`, `plans`, `meta`) dan `photos` (blob, kunci = id atlet). localStorage hanya untuk `settings` (import/eksport backup kecil).
- Semua teks BM Malaysia. `esc()` untuk semua output HTML. Tiada MCP, tiada "Claude", tiada placeholder palsu.

### 2.1 Navigasi (tab bawah / atas)
`Atlet` · `Pelan Larian` · `Laras Pelan` · `Musim` · `Data`

### 2.2 Tab Atlet — Biodata + Antropometri + Gambar
- Senarai 20 atlet benih (`SEED_ATHLETES`) + butang "Tambah atlet". Carian nama/bib. Setiap kad: gambar profil (bulat) atau inisial, nama, bib, jantina, umur (dari `tarikhLahir` jika ada, jika tidak `umur` benih), acara, BMI.
- Borang atlet: `nama`, `bib`, `jantina` (Lelaki/Perempuan), `tarikhLahir` (date), `acara` (teks), `pb` (teks, pilihan), `bio` (textarea, pilihan), `institusi` (pilihan), `emel` (pilihan), `noTelefon` (pilihan).
- Kebenaran PDPA: checkbox wajib "Atlet bersetuju data peribadi & kesihatan disimpan untuk tujuan latihan sukan (Akta Perlindungan Data Peribadi 2010)" + tarikh persetujuan automatik. Tanpa tick → tidak boleh simpan biodata antropometri.
- **Gambar profil**: `<input type="file" accept="image/*">` → kecilkan guna canvas (`max` sisi = 512 px), `toBlob("image/jpeg", 0.82)` → simpan di IndexedDB `photos` (kunci id atlet) → papar `URL.createObjectURL`. Butang "Buang gambar". Had saiz fail asal 10 MB (mesej BM jika lebih).
- **Antropometri** (15 medan, semua pilihan; unit dicetak):
  `tinggiBerdiriCm`, `beratKg`, `rentangTanganCm`, `lemakBadanPct`, `tinggiDudukCm`, `inseamCm`, `tibiaCm`, `femurCm`, `lilitanPinggangCm`, `lilitanPahaCm`, `lilitanLenganCm`, `saizTanganCm`, `saizKakiCm`, `jisimOtotKg`, `umurPuncakKetinggian` (PHV, tahun).
- **Dikira automatik**: BMI = berat/(tinggi/100)² + kategori (Kurang <18.5, Normal 18.5–24.9, Lebih 25–29.9, Obes 30+); nisbah tinggi duduk/tinggi; nisbah rentang tangan/tinggi; **PHV anggaran (Mirwald et al. 2002)** jika `tinggiBerdiriCm`, `tinggiDudukCm`, `beratKg`, `tarikhLahir` ada:
  - Lelaki: `MO = -9.236 + 0.0002708*(LL*SH) - 0.001663*(age*LL) + 0.007216*(age*SH) + 0.02292*(berat/tinggi*100)`
  - Perempuan: `MO = -9.376 + 0.0001882*(LL*SH) - 0.0022*(age*LL) + 0.0058413*(age*SH) + 0.002658*(age*berat) + 0.07693*(berat/tinggi*100)`
  - `LL = tinggi - tinggi duduk` (cm), `age` = umur perpuluhan (tahun). `PHV umur = age - MO`. Papar dengan nota "anggaran, bukan diagnosis perubatan".
- Validasi julat wajar (contoh tinggi 100–230 cm, berat 20–200 kg, % lemak 3–60) — mesej BM. Butang Simpan / Batal / Padam atlet (pengesahan).

### 2.3 Tab Pelan Larian
- Borang: `Acara sasaran` (5K/10K/HM/M), `Tarikh perlumbaan`, `Jarak mingguan semasa (km)`, `Hari seminggu` (3–7), mod input radio: "Keputusan lumba terkini" (jarak km + masa `mm:ss`/`h:mm:ss`) ATAU "Kadar mudah (min/km)".
- Butang "Bina pelan". Ralat validasi BM dari enjin.
- Keputusan: kad VDOT, jadual pace (mudah, maraton, ambang, interval, ulangan — sasaran + julat), ramalan masa 5K/10K/21.1K/42.2K, amaran.
- Senarai minggu (accordion): header "Minggu N · tarikh–tarikh · fasa · XX km"; tekan → senarai sesi (lencana jenis, tajuk, jarak, pace, keterangan). Minggu cutback & taper berlabel. Minggu perlumbaan diserlahkan.
- Butang "Simpan pelan" → IndexedDB; senarai pelan disimpan (pilih untuk Laras Pelan).

### 2.4 Tab Laras Pelan
- Pilih pelan tersimpan → senarai sesi minggu lepas/tarikh ≤ hari ini dengan kotak semak (tick = tertinggal) + butang "Tick semua sesi minggu N". Input tarikh hari ini (lalai hari ini). Butang "Bina semula pelan".
- Keputusan: ringkasan (missedCount, missedKm, redistributedKm, droppedKm), senarai `changes` per minggu, dan pelan baharu boleh dilihat (accordion sama seperti 2.3) + butang "Simpan pelan larasan".

### 2.5 Tab Musim
- Borang: `Sukan` (6), `Acara` (pilihan bergantung sukan), `Tahap` (Pemula/Perantaraan/Mahir), `Jam seminggu`, `Hari seminggu` (2–7), `Tarikh acara` (pilihan).
- Keputusan: jadual fasa (nama, minggu, jam/minggu, fokus, chip sesi utama); senarai jam mingguan; accordion minggu dengan semua sesi untuk **minggu 1, 2 dan minggu puncak** (dan mana-mana minggu lain jika ada data).

### 2.6 Tab Data
- Ringkasan storan (bilangan atlet, gambar, pelan), butang "Eksport semua data (.json)" (atlet + antropometri + pelan + gambar base64), "Import fail (.json)" (sahkan & gabung), "Pulihkan data benih", "Padam semua data" (pengesahan).
- Nota privasi PDPA ringkas.

### 2.7 Reka bentuk & kebolehcapaian
- Tema melalui `:root` pemboleh ubah CSS (terang + gelap via `prefers-color-scheme`): `--bg`, `--surface`, `--surface-2`, `--border`, `--text`, `--muted`, `--primary`, `--primary-fg`, `--success`, `--warning`, `--danger`, `--chart-1..5`. Semua `var()` mesti ditakrif (tiada `var()` yatim).
- Responsif 360–1200 px, guna grid/flex, tiada overflow mendatar pada 360 px.
- Butang `type="button"` atau `submit` betul; label `<label for>`; `aria-expanded` pada accordion; fokus kelihatan (`:focus-visible`); kontras teks ≥ 4.5:1; `prefers-reduced-motion`.
- Tiada `alert()`/`confirm()` untuk mesej utama (boleh guna dialog tersuai atau inline); `confirm()` hanya untuk padam jika perlu.

## 3. Kriteria lulus keseluruhan
1. `node src/engine.test.js` lulus 100% (semua ujian dalam Seksyen 1).
2. `node build.mjs` menghasilkan `e-training-ipgkda.html` tanpa ralat.
3. Dibuka dalam pelayar: tiada ralat konsol, tiada permintaan rangkaian selain fail itu sendiri, semua 5 tab berfungsi, borang pelan menghasilkan pelan lengkap, gambar boleh dimuat naik & kekal selepas muat semula.
4. Tiada perkataan "MCP" atau "Claude" dalam app.

---

# v1.1.0 — TAMBAHAN (Pelan Acara Atlet + Papan Pemuka Beban ACWR)

Semua peraturan v1.0 kekal. Nilai kerja (default, boleh ditukar): skop semua acara, pilih atlet → acara auto,
tarikh kejohanan + 3–6 hari seminggu, semua komponen sesi, log sesi sebenar + ACWR.

## 4. ENJIN — tambahan dalam `src/engine.js`

### 4.1 Katalog acara
```js
AthleteEngine.EVENT_CATALOG = [
  { code:"100m",  label:"100m",                 group:"pecut" },
  { code:"200m",  label:"200m",                 group:"pecut" },
  { code:"400m",  label:"400m",                 group:"pecut" },
  { code:"100mH", label:"100m Lari Berpagar",   group:"pagar" },
  { code:"110mH", label:"110m Lari Berpagar",   group:"pagar" },
  { code:"400mH", label:"400m Lari Berpagar",   group:"pagar" },
  { code:"800m",  label:"800m",                 group:"sederhana" },
  { code:"1500m", label:"1500m",                group:"sederhana" },
  { code:"3000mSC", label:"3000m Lari Berhalangan", group:"jauh" },
  { code:"5000m", label:"5000m",                group:"jauh" },
  { code:"10000m", label:"10000m",              group:"jauh" },
  { code:"10000mW", label:"10000m Jalan Kaki",  group:"jalan" },
  { code:"LJ",    label:"Lompat Jauh",          group:"lompat" },
  { code:"TJ",    label:"Lompat Kijang",        group:"lompat" },
  { code:"HJ",    label:"Lompat Tinggi",        group:"lompat" },
  { code:"SP",    label:"Lontar Peluru",        group:"lontar" },
  { code:"DT",    label:"Lempar Cakera",        group:"lontar" },
  { code:"JT",    label:"Rejam Lembing",        group:"lontar" },
  { code:"RELAY", label:"Kuartet / Relay",      group:"relay" }
];
AthleteEngine.resolveEventCodes(teks) -> [kod...]
```
`resolveEventCodes` membaca teks `acara`/`events` atlet (cth "Lompat Jauh, Lompat Kijang" → ["LJ","TJ"];
"100m Lari Berpagar" → ["100mH"]; "Simpanan / Kuartet" → ["RELAY"]; "10000m Jalan Kaki" → ["10000mW"];
"3000m Lari Berhalangan" → ["3000mSC"]; "Rejam Lembing" → ["JT"]; "Lontar Peluru" → ["SP"]).
Peraturan penting: "10000m Jalan Kaki" mesti jadi `10000mW` sahaja (bukan `10000m`); "Lompat Jauh" bukan `100m`.

### 4.2 `buildEventPlan(input) -> plan | {error}`
```js
input = { event:"100m", startDate:"YYYY-MM-DD", eventDate:"YYYY-MM-DD"|null,
          daysPerWeek:3..6, level:"beginner"|"intermediate"|"advanced",
          athleteId?:string, athleteName?:string }
```
- `event` mesti ada dalam EVENT_CATALOG; `daysPerWeek` 3–6; `level` sah.
- `weeksTotal`: jika `eventDate` → `floor(days/7)+1` (min 4, maks 32; amaran jika <4 atau >32 dipotong);
  jika `null` → 8 minggu (amaran "Tarikh kejohanan tidak diberi: pelan 8 minggu dijana.").
- Fasa: `pecahFasa` sedia ada (Asas 40% / Khusus 35% / Puncak 15% / Taper 10%, min 1 setiap satu).
  Nama fasa: "Asas", "Khusus", "Puncak", "Taper". `peakWeekNo` = minggu terakhir fasa Puncak (atau Khusus jika tiada).
- Setiap minggu mesti ada `daysPerWeek` sesi (hari tersebar Isnin–Sabtu: `dayIdx = round(i*6/(n-1))`).
  Minggu terakhir (minggu kejohanan, jika `eventDate` ada dalam minggu itu) mesti ada sesi `type:"simulasi"`
  pada tarikh `eventDate` (tajuk "SIMULASI PERTANDINGAN — <label>"), dan bilangan sesi lain dikurangkan (boleh < daysPerWeek).
- Setiap sesi: `{ id:"a<minggu>s<idx>", weekNo, day, date, component, title, durationMin, detail }`
  `component` ∈ "Kelajuan" | "Teknik" | "Kekuatan" | "Pliometrik" | "Aerobik" | "Pemulihan" | "Simulasi".
- Kandungan sesi mengikut `group` acara (wajib ada, semua BM):
  - **pecut** (100m/200m/400m): pecut maksimum 60m, blok permulaan, ulangan pecut, teknik larian/drill A-B-C,
    pliometrik (box jump, bounding), kekuatan maksimum (squat/hip thrust), tempo ringan.
  - **pagar**: latihan pagar (lead/trail leg, 5×5 pagar), ritma 3 langkah, pecut kelajuan, kekuatan & pliometrik.
  - **sederhana** (800m/1500m): interval 200–600m @ pace lumba, tempo berterusan, larian bukit, aerobik mudah, kekuatan.
  - **jauh** (3000mSC/5000m/10000m): larian aerobik, tempo ambang, interval VO2, larian bukit/rintangan (steeple), larian panjang.
  - **jalan** (10000mW): teknik jalan kaki (tumit-ke-jari, lutut lurus), tempo jalan, jarak berterusan, kekuatan teras.
  - **lompat** (LJ/TJ/HJ): pendekatan & take-off, lompat penuh (4–6 ulangan), fasa terbang/landing, pecut run-up,
    pliometrik, kekuatan maksimum; untuk HJ tambah "lompat tinggin (flop) & ukur ketinggian".
  - **lontar** (SP/DT/JT): teknik pegangan & kedudukan, lontaran penuh (X ulangan), kuasa (medicine ball, power clean),
    kekuatan maksimum, mobiliti; DT: rotasi/glide, JT: run-up & delivery.
  - **relay**: pertukaran baton (dalam zon), pecut 30m, larian lengkung 200m, 4×100 ujian masa.
- Isipadu: `durationMin` setiap sesi 45–110 min; jumlah minit mingguan mesti naik ≤ 12% (kecuali Taper),
  Taper ≤ 70% jumlah minggu Puncak; `level` mengubah isipadu: beginner 0.85, intermediate 1.0, advanced 1.1.
- Output:
```js
{ id:"acara-<code>-<eventDate|8w>-<weeks>w", createdAt, eventCode, eventLabel, group,
  athleteId, athleteName, level, startDate, eventDate, weeksTotal, daysPerWeek, peakWeekNo,
  phases:[ {name, startWeek, endWeek, weeks, focus, keySessions:[{component,title,detail}]} ],
  weeks:[ {weekNo, startDate, endDate, phase, focus, isPeak, totalMin, sessions:[...]} ],
  warnings:[] }
```
- Ujian: untuk SEMUA 19 kod dalam EVENT_CATALOG × hari 3,5,6: tiada error, `weeks.length === weeksTotal`,
  jumlah minggu fasa = weeksTotal, setiap minggu ada sesi (> 0), `totalMin` Taper ≤ 0.7 × Puncak,
  tiada `undefined`/`NaN`, semua tajuk/keterangan BM bukan kosong, `resolveEventCodes` lulus contoh di atas.

### 4.3 Beban latihan (sRPE) & ACWR
```js
AthleteEngine.sessionLoad({durationMin, rpe}) -> number           // durationMin × rpe (AU)
AthleteEngine.computeACWR(log, athleteId, todayISO) -> {
  athleteId, asOf, acuteLoad,        // jumlah AU 7 hari terakhir (termasuk hari ini)
  chronicWeeklyLoad,                 // jumlah AU 28 hari / 4
  acwr,                              // acuteLoad / chronicWeeklyLoad (null jika chronic 0)
  status,                            // "Tiada data" | "Kurang beban" | "Optimum" | "Waspada" | "Risiko tinggi"
  daysWithData,                      // bilangan hari ada log dalam 28 hari
  cukupData,                         // daysWithData >= 14
  daily: [ {date, load} ]            // 28 hari, urut lama → baru
}
AthleteEngine.computeTeamLoad(log, athletes, todayISO) -> [ {athleteId, nama, bib, acara, ...sama seperti di atas} ]
```
Ambang (Gabbett 2016): `tiada data` jika chronicWeeklyLoad = 0; `< 0.8` "Kurang beban"; `0.8–1.3` "Optimum";
`> 1.3–1.5` "Waspada"; `> 1.5` "Risiko tinggi". Log = tatasusunan `{id, athleteId, date, jenis, durationMin, rpe, catatan}`.
Tapis: hanya `athleteId` sama dan `date <= todayISO`.
Ujian: 4×400 AU seminggu selama 4 minggu + minggu terakhir 4 sesi → acwr 1.0 "Optimum";
6 sesi pada minggu terakhir → acwr 1.5 "Waspada"; log kosong → "Tiada data", acwr null; `daily.length === 28`.

## 5. UI — tambahan dalam `src/ui.js` (+ `styles.css` jika perlu)

Tab baharu (susunan): **Atlet · Pelan Larian · Pelan Acara · Laras Pelan · Musim · Beban · Data**

### 5.1 Tab "Pelan Acara"
- Borang: `Atlet` (select semua atlet; lalai atlet pertama) → `Acara` (select daripada `EVENT_CATALOG`;
  pilihan ditapis kepada acara atlet melalui `resolveEventCodes(athlete.acara)`; ada pilihan "Semua acara" untuk lihat senarai penuh
  jika atlet tiada acara dikenali), `Tarikh kejohanan` (pilihan, boleh kosong), `Hari seminggu` (3–6), `Tahap` (Pemula/Perantaraan/Mahir).
- Butang "Bina pelan acara" → hasil: kad ringkasan (acara, kumpulan, bilangan minggu, hari/minggu, jumlah sesi),
  jadual fasa (nama, minggu, fokus, sesi utama), senarai minggu akordion (sama rupa dengan Pelan Larian):
  tekan minggu → sesi (lencana komponen, tajuk, tempoh minit, keterangan).
- Butang "Simpan pelan acara" → IndexedDB `kv` kunci `pelanAcara` (tatasusunan); senarai pelan acara disimpan
  dengan butang "Lihat" dan "Padam".

### 5.2 Tab "Beban" (log sRPE + ACWR)
- Borang log sesi: `Atlet`, `Tarikh` (lalai hari ini), `Jenis` (Pecut/Gym/Lari/Lompat/Lontar/Pemulihan/Lain-lain),
  `Tempoh (min)` (1–360), `RPE` (1–10, slaid atau nombor), `Catatan` (pilihan). Lencana langsung "Beban: N AU"
  semasa menaip (min × RPE). Butang "Simpan log".
- Senarai log terkini (20 terakhir, terbaru dahulu): tarikh, atlet, jenis, min, RPE, AU, butang Padam.
- Papan pemuka ACWR: kad setiap atlet (nama, bib, acuteLoad, chronicWeeklyLoad, acwr, status berwarna:
  Optimum = success, Kurang beban = muted, Waspada = warning, Risiko tinggi = danger, Tiada data = border),
  bar mini 28 hari (`daily`), nota "Data < 14 hari — tafsiran terhad" jika `cukupData === false`.
  Ringkasan atas: bilangan atlet setiap status. Guna `computeTeamLoad` dengan log sebenar.
- Data disimpan dalam IndexedDB `kv` kunci `beban`. Eksport/import JSON mesti sertakan `beban` dan `pelanAcara`.
- Semua teks BM; tiada MCP/Claude/CDN/rangkaian; 20 var CSS sedia ada mesti kekal lengkap (tambah var baharu jika perlu dan takrifkan).

---

# v1.2.0 — TAMBAHAN (App Atlet + Hantar Pelan ke Sheet)

API Google Apps Script (disahkan hidup, CORS `Access-Control-Allow-Origin: *`, POST 200):
`https://script.google.com/macros/s/AKfycbyLk0Vgzob3TYSff0k5hhm5bqpej7Bbd8rnb1EV5LHqpczUAD95XEa48dAIv4MhlTRAnQ/exec`

Protokol API (semua POST JSON, `Content-Type: text/plain;charset=utf-8`, `redirect: follow`):
`{ action, kod, ... }` -> `{ ok:true, ... }` atau `{ ok:false, error:"mesej BM" }`.
Aksi: `bootstrap` (atlet+pelan ringkas), `getAtlet` (profil+sesi+log), `simpanProfil`, `muatNaikFoto`, `simpanLog`, `hantarPelan`.
Kod jemputan disimpan dalam `localStorage` app atlet; URL API boleh diubah.

## 6. `app-atlet.html` (fail baharu, SATU FAIL, luar talian-first)

Pemilik: pekerja-frontend. Fail penuh di `C:\Users\HP\Downloads\app-latihan-serius\app-atlet.html`.
Teks BM Malaysia sahaja; tiada CDN/fon/gambar luar; `esc()` untuk semua output; tema `:root` (terang + gelap
`prefers-color-scheme`); responsif 360–1200 px; fokus `:focus-visible`; `prefers-reduced-motion`.
`window.AppAtlet` diekspos untuk ujian: `{ state, sambung, pilihAtlet, hantarLog, hantarAntrian }`.

### 6.1 Skrin & aliran
1. **Sambungan** (jika tiada `ls_kod`): medan `URL API` (lalai = URL di atas) + `Kod jemputan` + butang "Sambung".
   Panggil `bootstrap`. Berjaya -> simpan `ls_api_url`, `ls_kod` (localStorage) dan pergi ke senarai atlet.
   Gagal -> mesej BM: "Kod jemputan tidak sah." atau "Tidak dapat menghubungi pelayan. Semak internet/URL."
2. **Pilih atlet**: senarai atlet dari `bootstrap` (gambar bulat atau inisial, nama, bib, acara), carian nama/bib.
   Butang "Muat semula" dan "Tukar kod jemputan" (padam `ls_kod` -> skrin 1). Pilih atlet -> `getAtlet` -> simpan
   cache `ls_cache` `{idAtlet, data, capMasa}`; jika gagal rangkaian dan ada cache -> papar cache dengan amaran
   "Memaparkan data tersimpan (luar talian)".
3. **Paparan atlet** dengan sub-tab: **Profil · Pelan · Log**.
   - **Profil**: gambar, nama, bib, jantina, umur, acara, PB, bio. Borang sunting: biodata (nama, bib, jantina,
     tarikh lahir, acara, PB, bio, institusi, emel, telefon) + **15 medan antropometri** yang sama nama dengan app
     jurulatih (`tinggiBerdiriCm` … `umurPuncakKetinggian`) + **kotak PDPA wajib** sebelum simpan.
     BMI/PHV (Mirwald) dipaparkan sebagai anggaran. Butang "Simpan" -> `simpanProfil` (atau masuk antrian jika luar talian).
   - **Gambar**: `input[type=file] accept="image/*"` -> kanvas maksimum 512 px -> `toBlob("image/jpeg", 0.82)` ->
     data URL -> `muatNaikFoto`. Had fail asal 10 MB. Papar gambar semasa + nota "disimpan dalam folder Drive".
   - **Pelan**: ringkasan pelan (acara, fasa, minggu, tarikh kejohanan) + akordion setiap minggu:
     lencana fasa (Asas/Khusus/Puncak/Taper), tarikh, jumlah minit, dan senarai sesi (tarikh, komponen, tajuk,
     tempoh/jarak, keterangan). Jika tiada pelan: "Jurulatih belum menghantar pelan untuk acara ini."
   - **Log**: borang: tarikh (lalai hari ini), jenis (Pecut/Gym/Lari/Lompat/Lontar/Pemulihan/Lain-lain),
     tempoh (1–360 min), RPE (1–10, papar lencana "Beban: N AU" langsung), catatan (pilihan).
     Butang "Simpan & hantar". Senarai log sendiri (dari `getAtlet`, terbaru dahulu) + log tempatan yang belum dihantar.
4. **Luar talian**: setiap panggilan rangkaian dibalut `try/catch`/timeout 20 s (`AbortController`).
   Jika gagal, tindakan masuk `ls_antrian` (array `{id, jenis:"log"|"profil"|"foto", muatan, capMasa, cubaan}`),
   papar sepanduk "Luar talian — N tindakan menunggu" + butang "Hantar sekarang". Auto-cuba bila `online` event
   atau app dibuka semula. Item foto yang > 1.5 MB data URL ditolak dengan mesej BM.
   Berjaya dihantar -> buang dari antrian dan kemas kini paparan.
5. Tiada data atlet lain dipanggil selain senarai ringkas daripada bootstrap.

### 6.2 Kriteria lulus UI atlet
- Tiada sebutan MCP/Claude; tiada permintaan rangkaian selain ke URL API yang dikonfigurasi (semak
  `performance.getEntriesByType('resource')`).
- `node --check` bersih; buka `file:///.../app-atlet.html` -> skrin sambungan dipaparkan tanpa ralat konsol.
- Dengan kod jemputan sah: senarai atlet muncul; pilih atlet -> profil, pelan (jika ada), log dipaparkan.
- Simpan log dalam talian -> baris baharu dalam tab LogSesi (semak melalui `getAtlet` selepas muat semula).
- Mod luar talian (matikan rangkaian/URL salah): simpan log -> masuk antrian dengan status "Belum dihantar";
  pulihkan rangkaian -> butang "Hantar sekarang" menghantar dan antrian kosong.

## 7. App jurulatih (`src/ui.js`) — Hantar Pelan ke Sheet

Pemilik: pekerja-integrasi (fail `src/ui.js` dan `src/styles.css` sahaja; JANGAN sentuh `engine.js`, `app-atlet.html`).
- Tab **Data**: bahagian "Sambungan Google Sheet": medan `URL API` (lalai URL di atas) + `Kod jemputan` +
  butang **"Uji sambungan"** (POST `bootstrap`; papar "Bersambung · N atlet" atau mesej ralat BM) +
  **"Muat senarai atlet"** (simpan dalam `state.sync.atlet`) + **"Simpan". URL/kod disimpan dalam localStorage `settings`**.
- Butang **"Hantar ke Sheet"** pada hasil **Pelan Acara** dan **Pelan Larian** (bukan Musim).
  Klik -> panel/dialog: pilih atlet (dropdown dari `state.sync.atlet`; jika kosong, tunjuk "Uji sambungan dahulu"),
  ringkasan "Pelan <acara> · N minggu · M sesi", butang **"Hantar"** dan **"Batal"**.
  Hantar -> POST `hantarPelan` dengan:
```js
{ action:"hantarPelan", kod, idAtlet,
  pelan: { idPelan: plan.id, jenisPelan: "Acara"|"Larian", acara, kumpulan, tahap, minggu: plan.weeksTotal,
           tarikhMula: plan.startDate, tarikhKejohanan: plan.raceDate|plan.eventDate,
           sesi: [ { idSesi, minggu, fasa, tarikh, komponen, tajuk, tempohMinit, jarakKm, keterangan } ] } }
```
  Pemetaan Pelan Acara: `minggu = week.weekNo`, `fasa = week.phase`, `tarikh = session.date`,
  `komponen = session.component`, `tajuk = session.title`, `tempohMinit = session.durationMin`,
  `jarakKm = ""`, `keterangan = session.detail`.
  Pemetaan Pelan Larian: `komponen = session.type`, `tempohMinit = ""`, `jarakKm = session.distanceKm`,
  `keterangan = session.description`, `fasa = week.phase`, `acara = goalRace`, `kumpulan = "Larian"`, `tahap = "VDOT " + vdot`.
  Berjaya -> toast "Pelan dihantar ke Sheet (N sesi)."; gagal -> mesej ralat BM dari API.
- Semua teks BM; tiada MCP/Claude; tiada perubahan pada bahagian lain app.

---
## Nota pelaksanaan v1.2 (diputuskan semasa ujian)
- Tambahan API `getFoto` (proksi Drive): pautan awam Drive tidak kembali gambar (0 bait), jadi gambar atlet dipaparkan melalui API sahaja; fail Drive kekal peribadi.
- App atlet ada aliran **"Saya tiada dalam senarai — daftar baharu"** (`simpanProfil` tanpa `idAtlet`) untuk atlet belum berdaftar.
- `baca_semua_` menukar objek `Date` Google Sheets kepada `yyyy-MM-dd` (elak tarikh bergeser sehari); klien juga tukar ISO timestamp guna zon Asia/Kuala_Lumpur.
- PHV anggaran (Mirwald) dihantar ke lajur `phvTahun` jika medan manual kosong.
- App atlet diterbitkan di GitHub Pages: `https://ipgkda.github.io/latihan-serius-atlet/` (repo awam `ipgkda/latihan-serius-atlet`).


---
## v1.3.0 (label keluaran 2026.12.24-4) — Tab Tugasan
- Tab baharu **Tugasan** dalam app jurulatih (selepas Pelan Acara): memuat `getTugasan` dari Sheet dan memaparkan semua atlet dengan pelan aktif (jenis pelan, acara, minggu, jumlah sesi, tarikh dihantar/kejohanan/mula), ringkasan log (bilangan sesi, jumlah AU, log terakhir) dan ringkasan keseluruhan (atlet, berpelan, tanpa pelan, sesi pelan, log sesi, jumlah beban AU).
- Tapisan: Semua / Berpelan / Tanpa pelan.
- Butang **Hantar semula** (jika pelan tempatan untuk `idPelan` sama masih ada pada pelayar ini — hantar semula sesi yang sama melalui `hantarPelan`) dan **Padam pelan** (dialog pengesahan → `padamPelan`, log sesi kekal).
- Butang **Bina pelan acara** / **Bina pelan larian** pada kad atlet tanpa pelan (tukar ke tab berkenaan).
- API baharu dalam `gas/Code.gs`: `getTugasan` (semua atlet + `pelan` aktif + `log` ringkasan + `ringkasan`) dan `padamPelan` (padam baris `Pelan` + `PelanSesi` bagi `idAtlet`, log kekal).
- Panel "Hantar ke Sheet" kini memuat senarai atlet secara automatik jika belum dimuatkan, dan memilih atlet pertama.
- Versi: app jurulatih `VERSI_APP = "1.3.0"`, `Code.gs` `VERSI = '1.2.0'`, app atlet `v1.2.1`.
- Ujian mock `gas/uji-mock.mjs`: 66 ujian LULUS (termasuk `getTugasan` dan `padamPelan`).


---
## v1.4.0 (label keluaran 2026.12.24-5) — Jenama e-Training IPGKDA & pemindahan repo
- Semua teks jenama "Latihan Serius" ditukar kepada **"e-Training IPGKDA"** (tajuk app jurulatih, app atlet, menu Sheet `e-Training IPGKDA`, teks cetak/PDF, README, SPEC).
- Fail binaan utama dinamakan `e-training-ipgkda.html` (dahulu `app-latihan-serius.html`); `index.html` dalam repo awam ialah salinan app jurulatih.
- Semua fail dipindahkan ke repo awam `ipgkda/e-Trainingipgkda` (GitHub Pages aktif):
  - App jurulatih: https://ipgkda.github.io/e-Trainingipgkda/ (`index.html`)
  - App atlet: https://ipgkda.github.io/e-Trainingipgkda/app-atlet.html
- Repo lama app atlet `ipgkda/latihan-serius-atlet` telah dipadam; repo privat `ipgkda/app-latihan-serius` dibiarkan sebagai salinan sandaran.
- Nama storan dalaman (IndexedDB `latihan-serius`, localStorage `settings`/`ls_*`) dikekalkan supaya data sedia ada dalam pelayar tidak hilang.
- Versi: app jurulatih `VERSI_APP = "1.4.0"`, `Code.gs` `VERSI = '1.3.0'`, app atlet `v1.3.0`.

---
## v1.5.0 (label 2026.12.24-8) — TAB ANALISIS: graf interaktif, indikator prestasi & AI (DeepSeek/OpenRouter)

### Keputusan Bos (tick)
1. Paparan: **kedua-dua app** — app jurulatih (tab baharu **Analisis**) + app atlet (sub tab **Kemajuan**, graf sendiri).
2. Metrik (semua A–F): (A) beban mingguan & ACWR 7:28 + zon risiko; (B) pematuhan pelan (dirancang vs log);
   (C) monotoni & strain (sRPE); (D) trend prestasi (ujian masa/PB → VDOT); (E) antropometri (berat/BMI/PHV);
   (F) konsistensi (bilangan sesi & hari aktif seminggu).
3. AI: **panggil API terus dari app** (tiada mod salin prompt).
4. Provider: **OpenRouter** `https://openrouter.ai/api/v1` (CORS `*` disahkan). Model lalai: `deepseek/deepseek-v4.1-flash-1214`
   (id `-free` tiada dalam senarai OpenRouter; medan model boleh diedit dalam app).
5. Data dihantar ke AI: **nama penuh + semua data** (pilihan Bos; app mesti papar nota PDPA sebelum hantar).

### Prinsip sains sukan (WAJIB)
- Risiko beban = ACWR akut (7 hari) : kronik mingguan (28 hari ÷ 4). Zon: <0.8 Kurang beban; 0.8–1.3 Optimum;
  1.3–1.5 Waspada; >1.5 Risiko tinggi; kurang 14 hari data = "Tiada data".
- **Ganti** risiko "peratus beban kumpulan" (≥20% = TINGGI) dalam tab Atlet kepada status ACWR.
- PB kosong dilabel "Belum direkod"; tiada sifar palsu.
- Kadar pematuhan hanya kira sesi pelan yang tarikhnya ≤ hari ini.
- Tiada status sambungan palsu; ralat API dipaparkan sebenar.
- Kunci API: disimpan dalam localStorage pelayar SAHAJA (`ai_settings`), tidak pernah dipaparkan semula, tidak dihantar ke mana-mana selain endpoint AI.

### Kontrak enjin baharu (src/engine.js, tulen, dual export window.AthleteEngine + module.exports)
Semua fungsi terima log bentuk sama seperti `computeACWR` (entries `{athleteId, date, durationMin, rpe, ...}`).
1. `computeWeeklyLoads(log, athleteId, todayISO, weeks=8)` → `{ weeks:[{weekStart, weekEnd, load, sessions, daysActive}] }`
   — minggu Isnin–Ahad; weeks terakhir di hujung; `load = round(sum(durationMin*rpe),1)`.
2. `computeAcwrSeries(log, athleteId, todayISO, days=56)` → `{ series:[{date, acute, chronicWeekly, acwr, status}] }`
   — satu titik sehari (hari terakhir = todayISO); acwr null bila chronicWeekly = 0 atau <14 hari data.
3. `computeMonotonyStrain(log, athleteId, todayISO, weeks=8)` → `{ weeks:[{weekStart, weeklyLoad, monotony, strain}] }`
   — monotoni Foster = purata beban harian 7 hari ÷ sisihan piawai populasi beban harian (null jika SD=0);
   strain = weeklyLoad × monotony (null jika monotony null).
4. `computeCompliance(sesiPelan, log, athleteId, todayISO)` → `{ dirancang, dilaksana, lebih, pct, senarai:[{tarikh, tajuk, ada}] }`
   — sesi pelan dengan `tarikh` ≤ todayISO dikira "dirancang"; "dilaksana" = tarikh itu ada ≥1 log atlet; `lebih` = log pada tarikh tanpa sesi pelan.
5. `computeConsistency(log, athleteId, todayISO, weeks=8)` → `{ sesi, hariAktif, purataSesiMinggu, weeks:[{weekStart, sesi, hariAktif}] }`.
6. `computePerformanceTrend(ujian)` → `{ senarai:[{tarikh, acara, jarakKm, masaTeks, masaSaat, vdot}] }`
   — input `[{tarikh, acara, jarakKm, masa}]`; masa boleh "12.4" (saat) atau "4:05" (mm:ss); `masaTeks` <60 s = "12.40 s" (jarak > 0), >=60 s = mm:ss, jarak 0 = teks asal; vdot hanya jika jarakKm >= 1.5 (VDOT tidak sah untuk pecut).
7. `buildAnalisisPrompt(data)` → rentetan prompt BM Malaysia untuk AI (nama penuh, bib, acara, ACWR, beban mingguan,
   pematuhan, monotoni/strain, prestasi, antropometri). Mesti meminta jawapan berstruktur: Ringkasan · Risiko kecederaan ·
   3 cadangan latihan (dengan alasan & angka) · pemantauan 2 minggu · amaran perubatan. Maksimum ~40 baris data.
8. `analisisPlaceholder` tidak perlu.

### API Google Sheets baharu (gas/Code.gs)
- `getLog` : `{action:'getLog', kod}` → `{ok:true, log:[{idLog,idAtlet,bib,nama,tarikh,jenis,tempohMinit,rpe,bebanAU,catatan}]}` disusun tarikh menaik.
  Wajib `kod`. Digunakan tab Analisis (app jurulatih) untuk memuat log semua atlet dari Sheet.
- `getTugasan` kekal. `getAtlet` kekal (app atlet guna `log` sedia ada).

### UI app jurulatih — tab **Analisis** (`data-tab="analisis"`, selepas Tugasan)
- Pemilih atlet (Semua atlet = ringkasan pasukan / seorang atlet) + butang "Muat log dari Sheet" (getLog) + "Guna log setempat".
- Kad KPI: ACWR (nilai + zon), Beban 7 hari (AU), Pematuhan (%), Sesi minggu ini, Monotoni, Strain, Hari aktif.
- Graf SVG interaktif (tiada pustaka luar, tiada CDN; tooltip pada hover; klik bar/titik memilih atlet):
  G1 beban mingguan 8 minggu (bar) + garis ACWR; G2 pematuhan per minggu (dirancang vs dilaksana);
  G3 monotoni & strain (garis); G4 trend prestasi ujian (ujian disimpan dalam kv `ujian`, borang tambah: tarikh, acara, jarakKm, masa);
  G5 antropometri pasukan (BMI/PHV setiap atlet, bar menegak); G6 kalendar konsistensi 8 minggu (grid hari aktif).
- Panel AI: medan kunci API (type=password), base URL (lalai https://openrouter.ai/api/v1), model (lalai deepseek/deepseek-v4.1-flash-1214),
  butang Simpan (localStorage `ai_settings`), butang **Jana analisis AI** → POST `{model, messages:[{role:'system',...},{role:'user', content: buildAnalisisPrompt(...)}]}`,
  papar jawapan (teks selamat di-escape, baris baru dikekalkan), ralat sebenar dipaparkan. Nota PDPA sebelum butang.
- Ujian pelayar: buka fail, tab Analisis, semak 6 graf wujud (`[data-graf]`), tooltip muncul pada hover (dispatch mousemove), tukar atlet menukar KPI.

### UI app atlet (`app-atlet.html`) — sub tab **Kemajuan**
- Sub tab baharu: `data-action="sub" data-sub="kemajuan"` selepas "Log sesi".
- Guna data `state.data` (getAtlet → `{atlet, pelan, sesi, log}`); kira di klien (fungsi kecil dalaman, tiada enjin luar).
- Kad: ACWR & zon, beban 7 hari, sesi minggu ini, pematuhan (%), hari aktif 4 minggu.
- Graf SVG: beban mingguan 8 minggu (bar), garis ACWR 28 hari, kalendar konsistensi 4 minggu.
- Teks ringkasan BM 2–3 ayat (naik/turun beban, status ACWR, pematuhan).
- Tiada kunci API / AI dalam app atlet. Tiada pustaka luar/CDN.

### Ujian wajib
- `node src/engine.test.js` — ujian sedia ada 957 + ujian baharu fungsi 1–7 (nombor tepat dalam SPEC; toleransi 0.01).
- `node gas/uji-mock.mjs` — 66 ujian sedia ada + ujian `getLog`.
- `node build.mjs` → `e-training-ipgkda.html`; `node --check` skrip inline app jurulatih & app atlet.
- Ujian pelayar: tab Analisis (6 graf, tooltip, tukar atlet, simpan tetapan AI tanpa kunci sebenar, ralat API dipaparkan bila kunci salah).

## v1.6.0 (label `2026.12.25-2`) — UX MODEN: DUA TEMA, AKSEN FASA, KEDUA-DUA APP

Keputusan Bos: dua tema (terang + gelap, ikut sistem + butang tukar); aksen ikut fasa latihan
(Asas hijau, Khusus amber, Puncak merah, Taper biru); skop kedua-dua app serentak.

1. **Tema**
   - `src/styles.css`: token `:root` (terang), `@media (prefers-color-scheme: dark) :root:not([data-tema="terang"])`
     dan `:root[data-tema="gelap"]`. Atribut `data-tema` diletakkan pada `<html>`.
   - `app-atlet.html`: token yang sama dalam gaya inline.
   - Butang `data-action="tukar-tema"` dalam kepala kedua-dua app; pilihan disimpan `localStorage["tema"]`
     (`""` = ikut sistem). Ikon matahari/bulan menunjukkan tema yang akan ditukar.
2. **Aksen fasa**
   - Pemboleh ubah `--fasa-asas`, `--fasa-khusus`, `--fasa-puncak`, `--fasa-taper` (terang & gelap).
   - Kelas `.fasa-asas`/`.fasa-khusus`/`.fasa-puncak`/`.fasa-taper` menetapkan `--fasa`; digunakan pada
     `.fasa-nama`, `.senarai-fasa li`, `.lencana-fasa` dan `.minggu` (sempadan kiri 3 px).
   - Enjin/UI: `kelasFasa(nama)` dalam `src/ui.js` dan `app-atlet.html` (Asas/Khusus/Bina/Puncak/Taper).
3. **Gaya moden**
   - Kepala + tab melekit berkaca (`backdrop-filter`), jenama "eT" dalam tile, sub tajuk.
   - Jalur fasa periodisasi 3 px di bawah tab (identiti app latihan).
   - Panel radius 14 px, bayang halus, animasi masuk `@keyframes masuk`; butang/kad mempunyai
     keadaan hover/aktif; `prefers-reduced-motion` dihormati.
   - App jurulatih: senarai atlet boleh tatal dalaman (desktop), panel butiran melekit, lencana kosong
     (BMI/PDPA direkod) disembunyikan, kiraan "Menunjukkan …" hanya dipaparkan semasa carian.
4. **AI**
   - Lalai provider bertukar daripada OpenRouter kepada **TokenRouter** `https://api.tokenrouter.com/v1`
     (model lalai `deepseek/deepseek-v4.1-flash-1214-free`); tetapan lama dimigrasi automatik.
   - AMARAN: TokenRouter memulangkan 403 Cloudflare untuk permintaan dengan `Origin` pelayar (tiada CORS),
     jadi panggilan terus dari halaman ini gagal dengan "Tidak dapat menghubungi AI". Untuk produksi,
     gunakan proksi Apps Script (`aiChat`) atau provider yang membenarkan CORS.

## v1.6.1 (label `2026.12.25-3`) — PROKSI AI APPS SCRIPT & AVATAR IKON

Keputusan Bos: pilihan **A** (proksi AI melalui Apps Script). Nota v1.6.0 tentang CORS TokenRouter
diselesaikan dengan cara ini.

1. **Proksi AI `aiChat`** dalam `gas/Code.gs`
   - `apiAiChat_(data)`: `semakKod_(data.kod)`, prompt wajib (maksimum 24,000 aksara), kunci dari
     `PropertiesService.getScriptProperties().getProperty('kunciAI')`.
   - Memanggil `UrlFetchApp.fetch(AI_URL + '/chat/completions', {method:'post', contentType:'application/json',
     headers:{Authorization:'Bearer <kunci>'}, payload, muteHttpExceptions:true})` ke
     `https://api.tokenrouter.com/v1` dengan model lalai `deepseek/deepseek-v4.1-flash-1214-free`.
   - Pulangan: `{ok:true, teks, model}` atau `{ok:false, error}` dalam BM.
   - Menu Sheet: `4) Tetapkan kunci API AI` → `tetapkanKunciAiMenu()` (simpan `kunciAI` dalam Script Properties;
     tidak pernah ditulis dalam Sheet atau repo awam).
2. **App jurulatih** (`src/ui.js`): panel AI tidak lagi mempunyai medan URL/model/kunci; butang `an-jana-ai`
   memanggil `panggilAPI({action:'aiChat', kod, prompt}, 120000)` dan memaparkan `teks`. `panggilAPI(muatan, tamatMasa)`
   kini menerima had masa pilihan (lalai 20 saat).
3. **Avatar ikon**: jika atlet belum memuat naik gambar, avatar memaparkan ikon atlet SVG
   (`avatarIkon(kelas)`, `.avatar-ikon`) dalam senarai atlet, borang profil, app atlet, dan cetakan PDF profil
   (`.cetak-foto-kosong`). Inisial tidak lagi digunakan sebagai avatar lalai.

## v1.7.0 (label `2026.12.25-4`) — UX MODEN 2: PAPAN SKOR, TIPOGRAFI PAPARAN, AKSEN JENAMA

Panduan reka bentuk: repo `nextlevelbuilder/ui-ux-pro-max-skill` (carian `--design-system` untuk
"sports training athlete performance dashboard" → gaya Vibrant & Block-based, gerak Stagger List
300–450ms, tipografi paparan besar, hover tegas, mod terang & gelap).

1. **Papan skor pasukan** (tab Atlet, `htmlPapanSkor()`): 4 jubin `button.skor[data-action="tab"]` —
   Atlet (bilangan + berpelan), Log 7 hari (bilangan + AU), ACWR pasukan (purata + status), PDPA (direkod/jumlah) —
   dan `.fasa-legenda` yang menerangkan makna warna fasa.
2. **Gerak & interaksi**: `.kandungan > *` animasi masuk berperingkat; `hidupkanAngka()` menganimasikan
   `.skor-nilai`/`.stat-nilai` (setInterval 460ms, dilangkau jika `prefers-reduced-motion`), hanya sekali
   setiap pertukaran tab (`state.tabDipapar`); `.atas.scrolled` menambah bayang apabila skrol.
3. **Tipografi paparan**: `--fon-paparan` (Arial Narrow/Roboto Condensed + fallback sistem), tajuk kepala
   `clamp(1.28rem, 2.6vw, 1.62rem)` berat 800, label huruf besar berjarak.
4. **Aksen jenama** `--aksen` (trek merah; gelap lebih cerah) untuk butang utama, tile jenama, fokus dan
   lencana jenama; aksen fasa (`--fasa-*`) kekal khusus untuk data fasa.
5. **App atlet**: hero profil (`.hero-atlet`, `.hero-stat-item`) memaparkan ACWR berwarna ikut zon,
   beban 7 hari, sesi minggu ini dan pematuhan dengan meter; `.zon-foto` menggantikan avatar berulang
   dalam kad gambar profil; input menggunakan latar permukaan (bukan kelabu).
6. **Master-detail**: atlet pertama dipilih automatik selepas data dimuatkan jika belum ada pilihan.
