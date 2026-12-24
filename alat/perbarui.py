"""Perbarui harga emas, analisis, dan data ekonomi GenFX. Dijalankan GitHub Actions, tanpa kunci dan tanpa login.

  python alat/perbarui.py            jalan normal, berhenti kalau pasar emas tutup
  python alat/perbarui.py --paksa    tetap jalan walau pasar tutup

Hanya membaca data publik. Kalau satu sumber gagal, data lamanya tetap dipakai. Kalau harga emas gagal, tidak ada yang diubah.
"""
import csv
import io
import json
import os
import sys
import tempfile
import time
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

import genfx_mesin as mesin

AKAR = Path(__file__).resolve().parent.parent
DATA = AKAR / "data"
UTC = timezone.utc
OKX = os.environ.get("GENFX_OKX", "https://www.okx.com")
KURS = os.environ.get("GENFX_KURS", "https://api.frankfurter.dev")
FRED = os.environ.get("GENFX_FRED", "https://fred.stlouisfed.org")
KALENDER = os.environ.get("GENFX_KALENDER", "https://nfs.faireconomy.media")
THEFED = os.environ.get("GENFX_THEFED", "https://www.federalreserve.gov")
BULAN = "Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember".split()


def ambil(url, coba=3):
    for i in range(coba):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (GenFX; pembaruan data belajar)", "Accept": "*/*"})
            with urllib.request.urlopen(req, timeout=25) as r:
                return r.read(3_000_000).decode("utf-8", "replace")
        except Exception as e:  # noqa: BLE001
            salah = e
            if i + 1 < coba:
                time.sleep(3 * (i + 1))
    raise RuntimeError(f"{url.split('?')[0]}: {salah}")


def candle(hist, now):
    """Semua candle 1 jam sejak pembaruan terakhir. OKX memberi paling banyak 100 baris per halaman."""
    butuh = (hist["H1"][-1][0] - 4 * 3600) * 1000
    sampai, baris = (int(now) // 3600 + 1) * 3600000, {}
    for _ in range(16):
        x = json.loads(ambil(f"{OKX}/api/v5/market/index-candles?instId=XAU-USDT&bar=1H&limit=100&after={sampai}"))
        if x.get("code") != "0":
            raise RuntimeError(f"OKX menjawab {x.get('code')}: {x.get('msg')}")
        if not x["data"]:
            break
        for r in x["data"]:
            baris[int(r[0])] = r[:6]
        sampai = min(baris)
        if sampai <= butuh:
            break
        time.sleep(0.3)
    return [baris[t] for t in sorted(baris) if t >= butuh]


def usang(hist, kunci, jam, now):
    x = hist.get(kunci)
    return not x or now - datetime.fromisoformat(x.replace("Z", "+00:00")).timestamp() > jam * 3600


def tgl(d):
    return f"{d.day} {BULAN[d.month - 1]}"


def ringkasan(hist, baru):
    """Dua kalimat dari angka resmi. Tidak ada ramalan dan tidak ada ajakan."""
    fred = {k: dict(map(tuple, v)) for k, v in hist.get("fred", {}).items()}
    for k, rows in baru.items():
        fred.setdefault(k, {}).update({a: float(b) for a, b in rows})
    bagian = []
    koma = lambda x, n: f"{x:.{n}f}".replace(".", ",")  # noqa: E731
    y = sorted(fred.get("DGS10", {}).items())
    if len(y) > 5:
        ubah, h = y[-1][1] - y[-6][1], datetime.fromisoformat(y[-1][0])
        arah = "naik" if ubah > 0.005 else "turun" if ubah < -0.005 else "hampir tidak berubah"
        bagian.append(f"Yield obligasi AS 10 tahun {koma(y[-1][1], 2)}% per {tgl(h)}, {arah}" + (f" {koma(abs(ubah), 2)} poin" if arah in ("naik", "turun") else "") + " dalam 5 hari kerja.")
    d = sorted(fred.get("DTWEXBGS", {}).items())
    if len(d) > 5:
        ubah = (d[-1][1] / d[-6][1] - 1) * 100
        arah = "menguat" if ubah > 0.05 else "melemah" if ubah < -0.05 else "hampir tidak berubah"
        bagian.append(f"Dolar AS {arah}" + (f" {koma(abs(ubah), 1)}%" if arah != "hampir tidak berubah" else "") + " di periode yang mirip.")
    if bagian:
        bagian.append("Emas sering bergerak berlawanan dengan keduanya, tetapi tidak selalu.")
    return " ".join(bagian)


def kabar_fed():
    teks = ambil(f"{THEFED}/feeds/press_monetary.xml")
    if "<!ENTITY" in teks or "<!DOCTYPE" in teks:
        raise RuntimeError("isi umpan tidak wajar")
    hasil = []
    for it in ET.fromstring(teks).iter("item"):
        judul, url = (it.findtext("title") or "").strip(), (it.findtext("link") or "").strip()
        if judul and url.startswith("https://www.federalreserve.gov/"):
            hasil.append(dict(teks=f"{tgl(parsedate_to_datetime(it.findtext('pubDate')))}: {judul[:180]}", sumber="Rilis resmi The Fed", url=url))
    return hasil[:4]


def coba(nama, fn, catat):
    try:
        x = fn()
        catat.append(f"{nama}: ok" if x else f"{nama}: kosong")
        return x
    except Exception as e:  # noqa: BLE001
        catat.append(f"{nama}: gagal, data lama dipakai ({e})")
        return None


def main():
    now = datetime.now(UTC).timestamp()
    if not mesin.market_open(now) and "--paksa" not in sys.argv:
        print("Pasar emas sedang tutup. Tidak ada yang diubah.")
        return
    hist, catat = json.loads((DATA / "riwayat.json").read_text("utf-8")), []
    masuk = dict(candle=candle(hist, now))
    if usang(hist, "fx_at", 20, now):
        def fx():
            x = json.loads(ambil(f"{KURS}/v1/latest?base=USD&symbols=IDR"))
            return dict(rate=x["rates"]["IDR"], date=x["date"])
        masuk["fx"] = coba("USD/IDR", fx, catat)
    if usang(hist, "valas_at", 20, now):
        mulai = max(hist.get("valas") or ["2025-09-01"])
        masuk["valas"] = coba("Kurs ECB", lambda: json.loads(ambil(f"{KURS}/v1/{(datetime.fromisoformat(mulai) - timedelta(days=5)).date()}..?base=USD&symbols=EUR,GBP,JPY"))["rates"], catat)
    if usang(hist, "kalender_at", 11, now):
        masuk["kalender"] = coba("Kalender", lambda: [e for e in json.loads(ambil(f"{KALENDER}/ff_calendar_thisweek.json")) if e.get("country") == "USD"], catat)
    if usang(hist, "fred_at", 20, now):
        sejak = (datetime.now(UTC) - timedelta(days=60)).date()

        def seri(kode):
            rows = list(csv.reader(io.StringIO(ambil(f"{FRED}/graph/fredgraph.csv?id={kode}&cosd={sejak}"))))[1:]
            return [[a, b] for a, b in rows if b not in ("", ".")]
        fred = {k: v for k in ("DGS10", "DTWEXBGS") if (v := coba(k, lambda k=k: seri(k), catat))}
        if fred:
            masuk["fred"], masuk["ringkasan"] = fred, ringkasan(hist, fred)
    if usang(hist, "judul_at", 11, now) or any(x.get("sumber") != "Rilis resmi The Fed" for x in hist.get("judul", [])):
        masuk["judul"] = coba("Rilis The Fed", kabar_fed, catat)
    with tempfile.TemporaryDirectory() as t:
        t = Path(t)
        (t / "in.json").write_text(json.dumps({k: v for k, v in masuk.items() if v}))
        (t / "hist.json").write_text(json.dumps(hist))
        mesin.run(t)      # berhenti sendiri dengan pesan GAGAL kalau datanya tidak masuk akal
        isi = {k: json.loads((t / "out" / f"{k}.json").read_text()) for k in ("emas", "analisis", "berita")}
        baru = json.loads((t / "out" / "hist.json").read_text())
    tulis = lambda f, x: (DATA / f).write_text(json.dumps(x, ensure_ascii=False, separators=(",", ":"), allow_nan=False), "utf-8")  # noqa: E731
    tulis("pasar.json", dict(pada=datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"), **isi))
    tulis("riwayat.json", baru)
    print("\n".join(catat))


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, KeyError, ValueError) as e:
        sys.exit(f"GAGAL: harga emas tidak bisa diambil, data lama tetap dipakai. {e}")
