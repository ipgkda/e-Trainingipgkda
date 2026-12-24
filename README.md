# e-Training IPGKDA — Aplikasi Latihan Sukan IPGK Darulaman

**Versi:** 1.4.0 · **Label keluaran:** `2026.12.24-5` · **Tarikh:** 24 Disember 2026

Aplikasi latihan sukan **luar talian** dalam satu fail HTML untuk jurulatih dan atlet olahraga
IPG Kampus Darulaman (MSIPGM 2026).

## Pautan utama

- **App jurulatih (GitHub Pages):** https://ipgkda.github.io/e-Trainingipgkda/ (fail `index.html`)
- **App atlet (GitHub Pages):** https://ipgkda.github.io/e-Trainingipgkda/app-atlet.html
- **Repo:** https://github.com/ipgkda/e-Trainingipgkda

## Ciri

1. **Atlet** — biodata, gambar profil, 15 medan antropometri, BMI automatik, PHV anggaran (Mirwald et al. 2002),
   nisbah antropometri, persetujuan PDPA wajib.
2. **Pelan Larian** — penjana pelan larian 5K/10K/separuh maraton/maraton daripada keputusan lumba terkini
   atau kadar mudah: VDOT, kadar latihan (mudah, maraton, ambang, interval, ulangan), ramalan masa 5K/10K/21.1K/42.2K,
   pelan mingguan dengan taper dan minggu pemulihan.
3. **Pelan Acara** — 19 acara balapan & padang (pecut, pagar, jarak sederhana/jauh, jalan kaki, lompat, lontar, relay),
   fasa Asas → Khusus → Puncak → Taper, sesi mengikut kumpulan acara, simulasi pertandingan pada tarikh kejohanan.
4. **Tugasan** — semua atlet dari Google Sheet dalam satu skrin: pelan aktif, sesi, tarikh dihantar, ringkasan log;
   butang **Hantar semula** dan **Padam pelan**.
5. **Laras Pelan** — bina semula pelan di sekeliling sesi tertinggal (maksimum +10% seminggu, taper tidak diubah).
6. **Musim** — triatlon (Sprint/70.3/Ironman), HYROX (Open/Pro), berbasikal (umum/gran fondo/kriterium),
   CrossFit, renang (kolam/air terbuka), larian + kekuatan.
7. **Beban** — log sRPE (minit × RPE) dan papan pemuka ACWR (akut 7 hari : kronik 28 hari ÷ 4).
8. **PDF** — eksport cetak profil atlet dan pelan acara melalui dialog cetak pelayar.
9. **Analisis** — graf interaktif (SVG tanpa pustaka luar): beban mingguan, ACWR 7:28 dengan zon risiko,
   pematuhan pelan, monotoni & strain, trend prestasi (ujian masa/PB), antropometri dan kalendar konsistensi;
   ringkasan pasukan atau setiap atlet; panel AI DeepSeek melalui TokenRouter melalui proksi Apps Script (kunci API dalam Script Properties, bukan dalam app).
10. **Hantar ke Sheet** — hantar pelan acara/larian (dengan fasa) ke Google Sheet jurulatih melalui API Apps Script.
11. **App Atlet** (`app-atlet.html`) — atlet buka https://ipgkda.github.io/e-Trainingipgkda/app-atlet.html,
    masukkan kod jemputan, pilih nama, isi biodata/antropometri, muat naik gambar dan log sesi. Log tanpa internet
    masuk antrian dan dihantar kemudian.

## Pangkalan data Google Sheets (GAS)

- `gas/Code.gs` — kod Apps Script: mencipta tab `Atlet`, `Pelan`, `PelanSesi`, `LogSesi`, `Tetapan`, `Panduan`
  secara automatik; menu Sheet **e-Training IPGKDA** (setup, import 20 atlet MSIPGM, kod jemputan baharu).
- API JSON: `bootstrap`, `getAtlet`, `simpanProfil`, `muatNaikFoto`, `getFoto`, `simpanLog`, `hantarPelan`,
  `getTugasan`, `padamPelan`, `getLog`.
- `gas/uji-mock.mjs` — 66 ujian mock Apps Script (`node gas/uji-mock.mjs`).
- `gas/mock-tugasan-server.py` — pelayan API tiruan (`http://127.0.0.1:18765/exec`, kod `TESTKOD`) untuk ujian UI.
- `gas/uji-api-sebenar.mjs` — ujian pantas API sebenar (`node gas/uji-api-sebenar.mjs <KOD>`).
- Gambar atlet disimpan dalam folder Drive yang ditetapkan dan dipaparkan melalui proksi API `getFoto`.

## Buka app

- Buka fail `e-training-ipgkda.html` (app jurulatih) atau `index.html` (salinan sama) terus dalam pelayar
  (Chrome/Edge/Firefox), atau guna https://ipgkda.github.io/e-Trainingipgkda/.
- Semua data luar talian disimpan dalam pelayar peranti itu sahaja (IndexedDB `latihan-serius` + localStorage
  `settings`), dengan eksport/import JSON. Data pelan/jurulatih boleh dihantar ke Google Sheet melalui tab **Data**.

## Pembangunan

```bash
node src/engine.test.js   # ujian enjin (957 ujian)
node gas/uji-mock.mjs     # ujian mock Code.gs (66 ujian)
node build.mjs            # bina e-training-ipgkda.html daripada src/
```

Sumber dalam `src/`: `engine.js` (enjin tulen, dual export), `ui.js` (UI), `styles.css`, `seed.js` (20 atlet),
`index.template.html`. Kontrak penuh dalam `SPEC.md`.

## Data peribadi

Data atlet ialah data peribadi + data kesihatan di bawah **Akta Perlindungan Data Peribadi 2010**.
`seeds/athletes.json` dan `src/seed.js` mengandungi nama penuh 20 atlet pendaftaran MSIPGM 2026 (tanpa nombor KP) —
diuruskan untuk tujuan latihan sukan sahaja.

## Tema & warna

- Dua tema: **terang** dan **gelap** (ikut sistem; butang tukar dalam kepala, pilihan disimpan dalam `localStorage`).
- Aksen mengikut fasa latihan: **Asas** hijau · **Khusus** amber · **Puncak** merah · **Taper** biru.
- Aksen jenama `--aksen` (trek merah) untuk butang utama dan tanda jenama.
- Kedua-dua app menggunakan sistem token yang sama; tiada CDN/fon luar.

## UX moden (v1.7.0)

- Papan skor pasukan (jubin boleh klik) di tab Atlet + legenda fasa.
- Kiraan angka beranimasi, kad masuk berperingkat, kepala melekit dengan bayang skrol.
- App atlet: hero profil (ACWR berwarna zon, beban 7 hari, sesi minggu ini, meter pematuhan).
- Panduan reka bentuk: [ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill).

## AI (DeepSeek/TokenRouter)

1. Dalam Google Sheet: menu **e-Training IPGKDA → 4) Tetapkan kunci API AI** dan tampal kunci (disimpan dalam Script Properties Apps Script, bukan dalam Sheet atau repo).
2. Tampal semula `gas/Code.gs` dan deploy semula Web App.
3. Dalam app jurulatih: tab **Analisis** → pilih atlet → **Jana analisis AI**.

## Avatar

Atlet yang belum memuat naik gambar dipaparkan dengan **ikon atlet** dalam senarai, profil, app atlet dan cetakan PDF.
