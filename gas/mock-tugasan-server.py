"""Pelayan tiruan API Apps Script untuk ujian UI tab Tugasan (port 18765)."""
import json
from http.server import BaseHTTPRequestHandler, HTTPServer

ATLET = [
    {"idAtlet": "DA1101", "bib": "DA1101", "nama": "Muhammad Hanif bin Md Hilmy", "acara": "Rejam Lembing", "jantina": "Lelaki"},
    {"idAtlet": "DA1102", "bib": "DA1102", "nama": "Hazim Syamil bin Hashim", "acara": "400m, 400m Lari Berpagar", "jantina": "Lelaki"},
    {"idAtlet": "DA1103", "bib": "DA1103", "nama": "Alif Rohaimi bin Azizan", "acara": "10000m", "jantina": "Lelaki"},
    {"idAtlet": "DA1114", "bib": "DA1114", "nama": "Farah Nabilah binti Jefri", "acana": "", "acara": "100m, 400m, 100m Lari Berpagar", "jantina": "Perempuan"},
]
PELAN = {
    "DA1101": {
        "idPelan": "plan-awal-1101", "idAtlet": "DA1101", "bib": "DA1101",
        "nama": "Muhammad Hanif bin Md Hilmy", "jenisPelan": "Acara", "acara": "Rejam Lembing",
        "kumpulan": "Lontar", "tahap": "intermediate", "minggu": 11,
        "tarikhMula": "2026-12-24", "tarikhKejohanan": "2027-03-07", "jumlahSesi": 43,
        "dihantarPada": "2026-12-24T13:50:00.000Z",
    }
}
LOG = {
    "DA1101": {"bilangan": 2, "bebanAU": 660, "tarikhTerakhir": "2026-12-24", "terakhir": "Lontar — Teknik 18 ulangan"},
    "DA1114": {"bilangan": 1, "bebanAU": 420, "tarikhTerakhir": "2026-12-23", "terakhir": "Pecut — Ujian masa 100m"},
}
REKOD = []


def proses(m):
    aksi = m.get("action")
    if aksi == "bootstrap":
        if m.get("kod") != "TESTKOD":
            return {"ok": False, "error": "Kod jemputan tidak sah."}
        return {"ok": True, "versi": "1.2.0", "atlet": ATLET, "pelan": list(PELAN.values())}
    if aksi == "getTugasan":
        if m.get("kod") != "TESTKOD":
            return {"ok": False, "error": "Kod jemputan tidak sah."}
        tugas = []
        for a in ATLET:
            tugas.append({
                "idAtlet": a["idAtlet"], "bib": a["bib"], "nama": a["nama"],
                "acara": a["acara"], "jantina": a["jantina"],
                "pelan": PELAN.get(a["idAtlet"]),
                "log": LOG.get(a["idAtlet"], {"bilangan": 0, "bebanAU": 0, "tarikhTerakhir": "", "terakhir": ""}),
            })
        berpelan = sum(1 for t in tugas if t["pelan"])
        return {
            "ok": True, "versi": "1.2.0", "tugasan": tugas,
            "ringkasan": {
                "jumlahAtlet": len(tugas), "berpelan": berpelan, "tanpaPelan": len(tugas) - berpelan,
                "jumlahSesiPelan": sum((p.get("jumlahSesi") or 0) for p in PELAN.values()),
                "jumlahLog": sum(v["bilangan"] for v in LOG.values()),
                "jumlahBebanAU": sum(v["bebanAU"] for v in LOG.values()),
            },
        }
    if aksi == "hantarPelan":
        ida = m.get("idAtlet")
        p = m.get("pelan") or {}
        sesi = len(p.get("sesi") or [])
        PELAN[ida] = {
            "idPelan": p.get("idPelan", ""), "idAtlet": ida, "bib": ida,
            "nama": next((a["nama"] for a in ATLET if a["idAtlet"] == ida), ""),
            "jenisPelan": p.get("jenisPelan", "Acara"), "acara": p.get("acara", ""),
            "kumpulan": p.get("kumpulan", ""), "tahap": p.get("tahap", ""),
            "minggu": p.get("minggu", 0), "tarikhMula": p.get("tarikhMula", ""),
            "tarikhKejohanan": p.get("tarikhKejohanan", ""), "jumlahSesi": sesi,
            "dihantarPada": "2026-12-24T14:10:00.000Z",
        }
        return {"ok": True, "idPelan": p.get("idPelan", ""), "jumlahSesi": sesi, "minggu": p.get("minggu", 0)}
    if aksi == "aiChat":
        if m.get("kod") != "TESTKOD":
            return {"ok": False, "error": "Kod jemputan tidak sah."}
        prompt = str(m.get("prompt") or "")
        if not prompt.strip():
            return {"ok": False, "error": "Prompt kosong."}
        return {
            "ok": True,
            "teks": "Analisis tiruan (pelayan tempatan):\n1. Beban 7 hari meningkat berbanding minggu lalu.\n2. ACWR dalam zon optimum (0.8-1.3).\n3. Kekalkan satu hari pemulihan aktif.",
            "model": "deepseek/deepseek-v4.1-flash-1214-free",
        }
    if aksi == "getLog":
        if m.get("kod") != "TESTKOD":
            return {"ok": False, "error": "Kod jemputan tidak sah."}
        log = []
        for i in range(18):
            tarikh = "2026-12-" + str(24 - i).zfill(2) if 24 - i >= 1 else "2026-11-" + str(30 + 24 - i).zfill(2)
            ida = "DA1114" if i % 2 == 0 else "ATL-UJIAN-01"
            log.append({
                "idLog": "log%02d" % i, "idAtlet": ida,
                "bib": "DA1114" if ida == "DA1114" else "C21",
                "nama": "Farah Nabilah binti Jefri" if ida == "DA1114" else "AHMAD",
                "tarikh": tarikh, "jenis": "Pecut" if i % 3 else "Gym",
                "tempohMinit": 45 + (i % 4) * 10, "rpe": 5 + (i % 4),
                "bebanAU": (45 + (i % 4) * 10) * (5 + (i % 4)),
                "catatan": "log tiruan",
            })
        log.sort(key=lambda r: r["tarikh"])
        return {"ok": True, "log": log}
    if aksi == "padamPelan":
        ida = m.get("idAtlet")
        if not ida:
            return {"ok": False, "error": "idAtlet diperlukan."}
        lama = PELAN.pop(ida, None)
        return {"ok": True, "idAtlet": ida, "dipadamPelan": 1 if lama else 0, "dipadamSesi": (lama or {}).get("jumlahSesi", 0)}
    return {"ok": False, "error": "Aksi tidak dikenali: " + str(aksi)}


class Pengendali(BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "*")

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_POST(self):
        n = int(self.headers.get("Content-Length") or 0)
        mentah = self.rfile.read(n).decode("utf-8") if n else "{}"
        try:
            mesej = json.loads(mentah)
        except Exception:
            mesej = {}
        REKOD.append({"action": mesej.get("action"), "idAtlet": mesej.get("idAtlet"), "kod": mesej.get("kod")})
        with open(r"C:\Users\HP\AppData\Local\hermes\cache\scratch\tugasan-rekod.json", "w", encoding="utf-8") as f:
            json.dump(REKOD, f, ensure_ascii=False, indent=1)
        jawab = json.dumps(proses(mesej)).encode("utf-8")
        self.send_response(200)
        self._cors()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(jawab)))
        self.end_headers()
        self.wfile.write(jawab)

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    HTTPServer(("127.0.0.1", 18765), Pengendali).serve_forever()
