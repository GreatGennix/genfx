"""Mesin analisis GenFX: D1 tren besar, H4 struktur, H1 setup dan konfirmasi. Dipanggil oleh perbarui.py."""
import json
import math
import re
import sys
from bisect import bisect_left
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

import numpy as np

UTC, NY = timezone.utc, ZoneInfo("America/New_York")
STEP = {"H1": 3600, "H4": 14400, "D1": 86400}
KEEP = {"H1": 1500, "H4": 900, "D1": 420}
SWING = {"D1": 2, "H4": 3, "H1": 3}
MIN_BARS = {"D1": 100, "H4": 350, "H1": 150}
TRIGGERS = {1: "retest", 2: "liquidity sweep", 4: "pin bar", 8: "engulfing", 16: "false breakout lawan arah"}
P = dict(adx_min=20.0, min_rr=1.5, target_r=2.0, max_r=3.0, zone_atr=0.6, sl_buffer=0.25, sl_min=1.0, sl_max=3.0, drift=0.25,
         atr_max=2.5, hold=72, spread=0.30, slip=0.10, day_max=2, loss_max=2)


def dt(t):
    return datetime.fromtimestamp(t, UTC)


def iso(t):
    return dt(t).strftime("%Y-%m-%dT%H:%M:%SZ")


def market_open(t):
    ny = dt(t).astimezone(NY)
    return not (ny.hour == 17 or ny.weekday() == 5 or (ny.weekday() == 4 and ny.hour >= 17) or (ny.weekday() == 6 and ny.hour < 18))


def trading_day(t):
    ny = dt(t).astimezone(NY)
    return (ny.date() + timedelta(days=1 if ny.hour >= 17 else 0)).isoformat()


# data ------------------------------------------------------------------------
class BadInput(SystemExit):
    pass


def merge_h1(old, raw):
    """raw: baris OKX [ts_ms, o, h, l, c, confirm]. Salah salin ketahuan karena open harus sama dengan close sebelumnya."""
    rows = sorted([int(r[0]) // 1000, *(float(x) for x in r[1:5]), str(r[5])] for r in raw)
    if len(rows) < 2:
        raise BadInput("GAGAL: candle kurang dari 2 baris")
    for i, (t, o, h, l, c, _) in enumerate(rows):
        if t % 3600 or not 500 < c < 20000 or l > min(o, c) + 0.02 or h < max(o, c) - 0.02 or h - l > 0.08 * c:
            raise BadInput(f"GAGAL: baris {t * 1000} tidak masuk akal, salin ulang")
        lompat = i and t - rows[i - 1][0] != 3600     # hanya jam pasar tutup yang boleh dilewati
        if lompat and any(market_open(x) for x in range(rows[i - 1][0] + 3600, t, 3600)) or i and not lompat and abs(o - rows[i - 1][4]) > 1.0:
            raise BadInput(f"GAGAL: baris {t * 1000} tidak menyambung dengan baris sebelumnya, salin ulang")
    closed = {r[0]: r[1:5] for r in rows if r[5] == "1"}
    data = {r[0]: r[1:] for r in old}
    last = max(data) if data else None
    data.update(closed)
    gap = last is not None and min(closed) > last + 3600 and any(market_open(t) for t in range(last + 3600, min(closed), 3600))
    live = rows[-1]
    return [[t, *data[t]] for t in sorted(data)][-KEEP["H1"]:], (live[0], live[4]), gap


def up(rows, step, keep_partial=False, now=None):
    out = {}
    for t, o, h, l, c in rows:
        k = t - t % step
        if k in out:
            b = out[k]
            b[1], b[2], b[3] = max(b[1], h), min(b[2], l), c
        else:
            out[k] = [o, h, l, c]
    return {k: v for k, v in out.items() if keep_partial or k + step <= now}


def frames(hist, now):
    h1 = [r for r in hist["H1"] if market_open(r[0])]
    first = h1[0][0]
    h4 = {r[0]: r[1:] for r in hist["H4"]}
    fresh = up(h1, STEP["H4"], now=now)
    edge = first - first % STEP["H4"] + STEP["H4"]      # bucket pertama bisa terpotong
    h4.update({k: v for k, v in fresh.items() if k >= edge or k not in h4})
    h4_rows = [[t, *h4[t]] for t in sorted(h4)][-KEEP["H4"]:]
    d1 = {r[0]: r[1:] for r in hist["D1"]}
    from_h4 = up(h4_rows, STEP["D1"], now=now)
    begin = h4_rows[0][0]
    d1.update({k: v for k, v in from_h4.items() if (k > begin or k not in d1) and dt(k).weekday() < 5})
    d1_rows = [[t, *d1[t]] for t in sorted(d1)][-KEEP["D1"]:]
    return {"H1": h1, "H4": h4_rows, "D1": d1_rows}


# indikator ---------------------------------------------------------------------
def smooth(x, n, alpha, first):
    out = np.full(len(x), np.nan)
    if len(x) < first + n:
        return out
    prev = x[first:first + n].mean()
    out[first + n - 1] = prev
    for i in range(first + n, len(x)):
        prev += alpha * (x[i] - prev)
        out[i] = prev
    return out


def ema(c, n):
    return smooth(c, n, 2 / (n + 1), 0)


def rsi(c, n=14):
    d = np.diff(c, prepend=c[0])
    u, v = smooth(np.maximum(d, 0), n, 1 / n, 1), smooth(np.maximum(-d, 0), n, 1 / n, 1)
    with np.errstate(invalid="ignore", divide="ignore"):
        return 100 * u / (u + v)


def true_range(h, l, c):
    p = np.concatenate([[c[0]], c[:-1]])
    return np.maximum(h - l, np.maximum(abs(h - p), abs(l - p)))


def adx(h, l, c, n=14):
    size = len(c)
    u, d = np.diff(h, prepend=h[0]), -np.diff(l, prepend=l[0])
    plus, minus = np.where((u > d) & (u > 0), u, 0.0), np.where((d > u) & (d > 0), d, 0.0)
    tr = true_range(h, l, c)
    pdi, mdi, dx = (np.full(size, np.nan) for _ in range(3))
    a, b, m = tr[1:n].sum(), plus[1:n].sum(), minus[1:n].sum()
    for i in range(n, size):
        a, b, m = a + tr[i] - a / n, b + plus[i] - b / n, m + minus[i] - m / n
        if a > 0:
            pdi[i], mdi[i] = 100 * b / a, 100 * m / a
            s = pdi[i] + mdi[i]
            dx[i] = 100 * abs(pdi[i] - mdi[i]) / s if s else 0.0
    return smooth(np.nan_to_num(dx), n, 1 / n, n), pdi, mdi


# struktur pasar -----------------------------------------------------------------
def clusters(levels, tol):
    mid, hits = [], []
    for lv in sorted(levels):
        if mid and lv - mid[-1] <= tol:
            hits[-1] += 1
            mid[-1] += (lv - mid[-1]) / hits[-1]
        else:
            mid.append(lv)
            hits.append(1)
    return mid, hits


def features(rows, tf):
    a = np.array(rows, float)
    t, o, h, l, c = a[:, 0].astype(int), a[:, 1], a[:, 2], a[:, 3], a[:, 4]
    n = len(c)
    f = dict(t=t, open=o, high=h, low=l, close=c, ema20=ema(c, 20), ema50=ema(c, 50), ema200=ema(c, 200), rsi=rsi(c))
    f["atr"] = atr = smooth(true_range(h, l, c), 14, 1 / 14, 1)
    f["adx"], f["pdi"], f["mdi"] = adx(h, l, c)
    fast, slow = (f["ema20"], f["ema50"]) if tf == "D1" else (f["ema50"], f["ema200"])
    f["ema_trend"] = np.where((fast > slow) & (c > slow if tf == "D1" else c > fast), 1,
                              np.where((fast < slow) & (c < slow if tf == "D1" else c < fast), -1, 0))
    pc, po = np.concatenate([[c[0]], c[:-1]]), np.concatenate([[o[0]], o[:-1]])
    body, pbody, rng = abs(c - o), abs(pc - po), h - l
    upw, dnw = h - np.maximum(o, c), np.minimum(o, c) - l
    with np.errstate(invalid="ignore"):
        # Harga indeks tidak punya celah antar candle, jadi open boleh sama dengan close sebelumnya.
        f["eng1"] = (pc < po) & (c > o) & (c >= po) & (o <= pc + 0.05) & (body > pbody) & (body >= 0.3 * atr)
        f["eng-1"] = (pc > po) & (c < o) & (c <= po) & (o >= pc - 0.05) & (body > pbody) & (body >= 0.3 * atr)
        f["pin1"] = (dnw >= 2 * body) & (dnw >= 0.6 * rng) & (rng >= 0.6 * atr)
        f["pin-1"] = (upw >= 2 * body) & (upw >= 0.6 * rng) & (rng >= 0.6 * atr)
    ratio = np.full(n, np.nan)
    for i in range(60, n):
        base = np.nanmedian(atr[max(0, i - 120):i])
        ratio[i] = atr[i] / base if base else np.nan
    f["atr_ratio"] = ratio
    k = SWING[tf]
    nh, nl = np.full(n, np.nan), np.full(n, np.nan)
    for i in range(k, n - k):
        if h[i] > h[i - k:i].max() and h[i] >= h[i + 1:i + k + 1].max():
            nh[i + k] = h[i]
        if l[i] < l[i - k:i].min() and l[i] <= l[i + 1:i + k + 1].min():
            nl[i + k] = l[i]
    nan, zero = (lambda: np.full(n, np.nan)), (lambda: np.zeros(n, int))
    sup, res, swing_h, swing_l, shits, rhits = nan(), nan(), nan(), nan(), zero(), zero()
    hk, lk, st, brk, fals, ret, swp, choch = (zero() for _ in range(8))
    highs, lows, mid, hits = [], [], [], []
    hb = lb = True
    last, memo = None, 0
    for j in range(n):
        new = False
        if not math.isnan(nh[j]):
            highs.append(nh[j]); hb = c[j] > nh[j]; new = True
        if not math.isnan(nl[j]):
            lows.append(nl[j]); lb = c[j] < nl[j]; new = True
        A = atr[j]
        if len(highs) > 1:
            hk[j] = 1 if highs[-1] > highs[-2] else -1
        if len(lows) > 1:
            lk[j] = 1 if lows[-1] > lows[-2] else -1
        if hk[j] == lk[j]:
            st[j] = hk[j]
        if math.isnan(A):
            continue
        if new or not mid:
            mid, hits = clusters(highs[-8:] + lows[-8:], 0.5 * A)
        if highs:
            swing_h[j] = highs[-1]
            if not hb:
                if c[j] > highs[-1]:
                    hb, brk[j], last = True, 1, (1, highs[-1], j)
                    choch[j] = 1 if memo == -1 else 0
                elif h[j] > highs[-1] and upw[j] >= 0.25 * A:
                    swp[j] = -1
        if lows:
            swing_l[j] = lows[-1]
            if not lb:
                if c[j] < lows[-1]:
                    lb, brk[j], last = True, -1, (-1, lows[-1], j)
                    choch[j] = -1 if memo == 1 else 0
                elif l[j] < lows[-1] and dnw[j] >= 0.25 * A:
                    swp[j] = 1
        memo = st[j] or memo
        if last and last[2] != j:
            side, level, at = last
            if (c[j] < level) if side == 1 else (c[j] > level):
                if j - at <= 3:
                    fals[j] = -side
                last = None
            elif j - at <= 14:
                if (l[j] <= level + 0.25 * A) if side == 1 else (h[j] >= level - 0.25 * A):
                    ret[j] = side
            else:
                last = None
        q = bisect_left(mid, c[j])
        if q:
            sup[j], shits[j] = mid[q - 1], hits[q - 1]
        if q < len(mid):
            res[j], rhits[j] = mid[q], hits[q]
    for s in (1, -1):
        m = (ret == s) * 1 + (swp == s) * 2 + f[f"pin{s}"] * 4 + f[f"eng{s}"] * 8 + (fals == s) * 16
        r = m.copy()
        r[1:] |= m[:-1]
        r[2:] |= m[:-2]
        f[f"trig{s}"] = r
        f[f"turn{s}"] = np.array([(choch[max(0, i - 11):i + 1] == s).any() for i in range(n)])
    f["recent_low"] = np.array([l[max(0, i - 3):i + 1].min() for i in range(n)])
    f["recent_high"] = np.array([h[max(0, i - 3):i + 1].max() for i in range(n)])
    f.update(support=sup, resistance=res, shits=shits, rhits=rhits, hk=hk, lk=lk, structure=st, breakout=brk, false_break=fals,
             retest=ret, sweep=swp, choch=choch, swing_high=swing_h, swing_low=swing_l)
    return f


class Row:
    def __init__(self, f, i):
        self.f, self.i = f, i

    def __getitem__(self, k):
        return self.f[k][self.i]


def rows_at(F, t):
    out = {}
    for tf, f in F.items():
        i = int(np.searchsorted(f["t"] + STEP[tf], t, side="right")) - 1
        if i + 1 < MIN_BARS[tf]:
            return None
        out[tf] = Row(f, i)
    return out


def trend(r):
    e, s = int(r["ema_trend"]), int(r["structure"])
    return e if e and s * e >= 0 else 0


def structure_text(r):
    a = {1: "Higher High", -1: "Lower High", 0: "puncak belum jelas"}[int(r["hk"])]
    b = {1: "Higher Low", -1: "Lower Low", 0: "lembah belum jelas"}[int(r["lk"])]
    return f"{a} dan {b}"


def clip(x):
    return 0.0 if math.isnan(x) else max(0.0, min(1.0, float(x)))


# sinyal ------------------------------------------------------------------------------
def evaluate(R):
    d, h4, h = R["D1"], R["H4"], R["H1"]
    td, t4 = trend(d), trend(h4)
    side = td or t4
    word_dir = {1: "Bullish", -1: "Bearish", 0: "Sideways"}
    direction = word_dir[td] if td == t4 else ("D1 dan H4 beda arah" if td and t4 else "Belum jelas")
    if not side:
        return dict(action="WAIT", bias="", direction=direction, checks=[], wait=["D1 dan H4 sama-sama belum punya arah yang jelas"])
    buy, s = side == 1, float(side)
    act, word = ("BUY", "bullish") if buy else ("SELL", "bearish")
    A, bid = float(h["atr"]), float(h["close"])
    entry = bid + P["spread"] if buy else bid
    ck = []

    def add(key, label, ok, text, strength, weight):
        ck.append(dict(kunci=key, syarat=label, lolos=bool(ok), catatan=text, _s=strength, _w=weight))

    add("d1", "Tren besar D1", td == side, f"D1 {word}, {structure_text(d)}, ADX {d['adx']:.0f}" if td == side
        else "D1 belum punya arah yang jelas", clip((d["adx"] - 10) / 25), 20)
    s4, turned, against = int(h4["structure"]), bool(h4[f"turn{side}"]), bool(h4[f"turn{-side}"])
    ok4 = ((t4 == side and s4 == side) or (turned and t4 != -side)) and not against
    note = f"H4 {structure_text(h4)}" + (", baru saja berbalik searah" if turned else "") + (
        ", tetapi baru muncul pembalikan lawan arah" if against else "")
    if not ok4 and t4 == 0 and not against:
        note += ", EMA dan struktur belum sejalan"
    add("h4", "Struktur H4", ok4, note, 1.0 if s4 == side and t4 == side else 0.6, 20)
    x4 = float(h4["adx"])
    add("adx", "Bukan sideways", x4 >= P["adx_min"], f"ADX H4 {x4:.0f}, batas {P['adx_min']:g}", clip((x4 - P["adx_min"]) / 20 + 0.3), 10)
    trig = int(h[f"trig{side}"])
    names = [v for b, v in TRIGGERS.items() if trig & b]
    add("trigger", "Retest atau rejection H1", names, "Terdeteksi " + ", ".join(names) if names
        else "Belum ada retest, sweep, pin bar, atau engulfing", clip(0.5 + 0.25 * (len(names) - 1)), 15)
    ph, pl = h.f["high"][h.i - 1], h.f["low"][h.i - 1]
    push = bid > ph if buy else bid < pl
    pat = bool(h[f"eng{side}"] or h[f"pin{side}"])
    okc = (bid - h["open"]) * s > 0 and (push or pat) and (bid - h["ema20"]) * s > 0
    add("candle", "Konfirmasi candle H1", okc, f"Candle H1 terakhir tutup {word} dan memberi konfirmasi" if okc
        else "Candle H1 terakhir belum memberi konfirmasi", 1.0 if push and pat else 0.7, 10)
    ref = float(h["recent_low"] if buy else h["recent_high"])
    near, key, hits = P["zone_atr"] * A, "support" if buy else "resistance", "shits" if buy else "rhits"
    spots = []
    for r, tf in ((h, "H1"), (h4, "H4")):
        lv = float(r[key])
        if not math.isnan(lv) and abs(ref - lv) <= near:
            spots.append((f"{key} {tf} {lv:.2f}", int(r[hits])))
    if trig & 1:
        spots.append(("level breakout yang diuji ulang", 2))
    e20, e50 = float(h["ema20"]), float(h["ema50"])
    if min(e20, e50) - near <= ref <= max(e20, e50) + near and (e20 - e50) * s > 0:
        spots.append((f"area {'demand' if buy else 'supply'} EMA 20 sampai 50 H1", 1))
    far = (entry - e20) * s > 2 * A
    add("lokasi", "Lokasi entry", bool(spots) and not far, "Harga sudah terlalu jauh dari EMA 20 H1, jangan dikejar" if far
        else "Harga bereaksi di " + ", ".join(x for x, _ in spots) if spots else f"Harga tidak berada di area {key}",
        clip(0.4 + 0.2 * len(spots) + 0.1 * max([x for _, x in spots], default=0)), 10)
    r1, lo, hi = float(h["rsi"]), *((45, 70) if buy else (30, 55))
    di = (h4["pdi"] - h4["mdi"]) * s > 0
    add("momentum", "Momentum", lo <= r1 <= hi and di, f"RSI H1 {r1:.0f} (zona {lo} sampai {hi}), DI H4 {'searah' if di else 'lawan arah'}",
        ((lo <= r1 <= hi) + di) / 2, 10)
    pad = P["sl_buffer"] * A
    sl = ref - s * pad + (0 if buy else P["spread"])
    dist = max((entry - sl) * s, P["sl_min"] * A)
    sl = entry - s * dist
    wall = float(h4["resistance"] if buy else h4["support"])
    tp = entry + s * P["target_r"] * dist
    if not math.isnan(wall) and (wall - entry) * s > 0:
        room = (wall - entry) * s - 0.1 * A - (0 if buy else P["spread"])
        tp = entry + s * min(max(room, 0.0), P["max_r"] * dist)
    rr = (tp - entry) * s / dist
    wide = dist > P["sl_max"] * A
    add("rr", "Risk/reward", rr >= P["min_rr"] and not wide, f"Stop loss harus sejauh ${dist:.2f}, terlalu lebar" if wide
        else f"RR 1:{rr:.2f}, minimal 1:{P['min_rr']:g}" + ("" if rr >= P["min_rr"] else ". Level lawan di H4 terlalu dekat"), clip((rr - 1) / 1.5), 5)
    wait = [f"{c['syarat']}: {c['catatan']}" for c in ck if not c["lolos"]]
    score = round(sum(c["_w"] * c["_s"] for c in ck if c["lolos"]) / sum(c["_w"] for c in ck) * 100)
    dr = P["drift"] * A
    zone = (entry - dr, entry + dr / 2) if buy else (entry - dr / 2, entry + dr)
    return dict(action="WAIT" if wait else act, bias=act, direction=direction, checks=ck, wait=wait, entry=entry, zone=zone, sl=sl, tp=tp,
                rr=rr, score=score, setup=" + ".join(names))


def blocked_market(R):
    x = float(R["H1"]["atr_ratio"])
    h = R["H1"]
    rng = np.mean(h.f["high"][h.i - 2:h.i + 1] - h.f["low"][h.i - 2:h.i + 1])
    if x > P["atr_max"]:
        return f"Volatilitas ekstrem, {x:.1f} kali dari biasanya"
    if rng < 0.15 * float(h["atr"]):
        return "Harga nyaris tidak bergerak, kemungkinan pasar libur"
    return ""


# uji setup otomatis --------------------------------------------------------------------
def news_block(t, events, before=3600, after=1800):
    for e in events:
        x = datetime.fromisoformat(e["waktu"].replace("Z", "+00:00")).timestamp()
        if e["dampak"] == "Tinggi" and x - before <= t <= x + after:
            return True
    return False


def follow(F, log, since, now, events, mode):
    """Catat setup yang lolos dan hasilnya, candle demi candle. Kalau SL dan TP kena bersamaan, dihitung SL."""
    h = F["H1"]
    live = next((x for x in log if x["status"] == "Berjalan"), None)
    for i in range(1, len(h["t"])):
        t, end = int(h["t"][i]), int(h["t"][i]) + 3600
        if end <= since or end > now:
            continue
        if live and t >= live["_t"]:
            s = 1 if live["arah"] == "BUY" else -1
            shift = 0 if s == 1 else P["spread"]
            hi, lo, c = h["high"][i] + shift, h["low"][i] + shift, h["close"][i] + shift
            ny = dt(end).astimezone(NY)
            px = why = None
            if (lo <= live["stop_loss"]) if s == 1 else (hi >= live["stop_loss"]):
                px, why = live["stop_loss"] - s * P["slip"], "Stop loss"
            elif (hi >= live["take_profit"]) if s == 1 else (lo <= live["take_profit"]):
                px, why = live["take_profit"], "Take profit"
            elif ny.weekday() == 4 and ny.hour >= 16:
                px, why = c, "Tutup sebelum akhir pekan"
            elif (end - live["_t"]) / 3600 >= P["hold"]:
                px, why = c, "Batas waktu"
            if px:
                risk = abs(live["entry"] - live["stop_loss"]) + P["slip"]
                live.update(status="Selesai", keluar=round(float(px), 2), waktu_keluar=iso(end), hasil=why, r=round(float((px - live["entry"]) * s / risk), 2))
                live = None
        if live:
            continue
        ny = dt(end).astimezone(NY)
        R = rows_at(F, end)
        if R is None or not market_open(end) or 16 <= ny.hour < 19 or (ny.weekday() == 4 and ny.hour >= 12):
            continue
        day = trading_day(end)
        today = [x for x in log if x["_hari"] == day]
        losses = 0
        for x in reversed(today):
            if x.get("r") is None or x["r"] >= 0:
                break
            losses += 1
        if len(today) >= P["day_max"] or losses >= P["loss_max"] or blocked_market(R) or news_block(end, events):
            continue
        e = evaluate(R)
        if e["action"] == "WAIT":
            continue
        s = 1 if e["action"] == "BUY" else -1
        live = dict(id=f"{iso(end)[:13]}-{e['action']}", waktu=iso(end), arah=e["action"], setup=e["setup"], entry=round(e["entry"] + s * P["slip"], 2),
                    stop_loss=round(e["sl"], 2), take_profit=round(e["tp"], 2), skor=e["score"], status="Berjalan", keluar=None, waktu_keluar=None,
                    hasil=None, r=None, mode=mode, _t=end, _hari=day)
        log.append(live)
    return log[-200:]


# keluaran ---------------------------------------------------------------------------------
def num(x, d=2):
    x = float(x)
    return None if math.isnan(x) else round(x, d)


LEVEL = {"high": "Tinggi", "medium": "Sedang", "low": "Rendah"}
HIGH = re.compile(r"\bfomc\b|federal funds rate|fed chair|\bcpi\b|\bpce\b|non-?farm (employment|payroll)|unemployment rate|\bnfp\b", re.I)


def clean_events(items):
    out = []
    for e in items:
        imp = str(e.get("impact", "")).lower()
        if e.get("country", "USD") != "USD":
            continue
        t = datetime.fromisoformat(e["date"])
        level = "Libur" if imp == "holiday" else "Tinggi" if HIGH.search(e["title"]) else LEVEL.get(imp, "Rendah")
        if level != "Rendah":
            out.append(dict(waktu=iso(t.timestamp()), acara=str(e["title"])[:90], dampak=level, perkiraan=e.get("forecast") or "", sebelumnya=e.get("previous") or ""))
    return sorted(out, key=lambda e: e["waktu"])


EVENTS = [("breakout", 1, "Breakout ke atas"), ("breakout", -1, "Breakout ke bawah"), ("retest", 1, "Retest support baru"),
          ("retest", -1, "Retest resistance baru"), ("sweep", 1, "Liquidity sweep di bawah"), ("sweep", -1, "Liquidity sweep di atas"),
          ("false_break", 1, "False breakout ke bawah"), ("false_break", -1, "False breakout ke atas"), ("choch", 1, "Struktur berbalik naik"),
          ("choch", -1, "Struktur berbalik turun"), ("eng1", 1, "Bullish engulfing"), ("eng-1", 1, "Bearish engulfing"),
          ("pin1", 1, "Pin bar bullish"), ("pin-1", 1, "Pin bar bearish")]


PASANGAN = (("EURUSD", 0, True, 5), ("GBPUSD", 1, True, 5), ("USDJPY", 2, False, 3))   # nama, kolom, dibalik, desimal


def valas(rates):
    """Pasangan mayor dari kurs acuan harian ECB. Hanya harga tutup, jadi ATR dan candle tidak dihitung."""
    hasil = []
    hari = sorted(rates)
    for nama, kol, balik, des in PASANGAN:
        c = np.array([1 / rates[h][kol] if balik else rates[h][kol] for h in hari], float)
        if len(c) < 60:
            continue
        e20, e50, r = ema(c, 20), ema(c, 50), rsi(c)
        e200 = ema(c, 200) if len(c) >= 200 else None
        m = ema(c, 12) - ema(c, 26)
        sinyal = ema(m[25:], 9)
        tengah, sd = c[-20:].mean(), c[-20:].std()
        arah = "Bullish" if c[-1] > e20[-1] > e50[-1] else "Bearish" if c[-1] < e20[-1] < e50[-1] else "Sideways"
        f = lambda x: round(float(x), des)  # noqa: E731
        hasil.append(dict(pasangan=nama, tanggal=hari[-1], nilai=f(c[-1]), ubah_1h=round(float(c[-1] / c[-2] - 1) * 100, 2), ubah_20h=round(float(c[-1] / c[-21] - 1) * 100, 2),
                          arah=arah, ema20=f(e20[-1]), ema50=f(e50[-1]), ema200=f(e200[-1]) if e200 is not None else None, rsi=round(float(r[-1]), 1),
                          macd=f(m[-1]), macd_sinyal=f(sinyal[-1]), pita_atas=f(tengah + 2 * sd), pita_bawah=f(tengah - 2 * sd),
                          tertinggi_20h=f(c[-20:].max()), terendah_20h=f(c[-20:].min()), tertinggi_60h=f(c[-60:].max()), terendah_60h=f(c[-60:].min()),
                          garis=[f(x) for x in c[-60:]], hari=len(c)))
    return hasil


def run(folder):
    d = Path(folder)
    inp, hist = json.loads((d / "in.json").read_text()), json.loads((d / "hist.json").read_text())
    now = int(inp.get("sekarang") or datetime.now(UTC).timestamp())
    hist["H1"], live, gap = merge_h1(hist["H1"], inp["candle"])
    if gap:
        raise BadInput("GAGAL: ada celah data sejak pembaruan terakhir. Ambil ulang candle dengan limit=100.")
    base = frames(hist, now)
    F = {tf: features(r, tf) for tf, r in base.items()}
    last_close = int(F["H1"]["t"][-1]) + 3600
    if now - last_close > 3 * 3600 and all(market_open(now - k * 3600) for k in (1, 2, 3)):
        raise BadInput(f"GAGAL: candle terakhir {iso(last_close)} sudah basi. Jangan tulis apa pun ke dashboard.")
    R = rows_at(F, last_close)
    if R is None:
        raise BadInput("GAGAL: riwayat kurang, " + str({k: len(v) for k, v in base.items()}))
    for key, fn in (("kalender", clean_events), ("fx", dict), ("judul", list), ("ringkasan", str)):
        if inp.get(key):
            hist[key], hist[key + "_at"] = fn(inp[key]), iso(now)
    for code, rows in (inp.get("fred") or {}).items():
        old = dict(map(tuple, hist.setdefault("fred", {}).get(code, [])))
        old.update({a: float(b) for a, b in rows if b not in ("", ".", None)})
        hist["fred"][code] = [[k, old[k]] for k in sorted(old)][-45:]
        hist["fred_at"] = iso(now)
    if inp.get("valas"):
        lama = hist.setdefault("valas", {})
        for h, v in inp["valas"].items():
            v = [v[k] for k in ("EUR", "GBP", "JPY")] if isinstance(v, dict) else v
            if len(h) == 10 and len(v) == 3 and .3 < float(v[0]) < 3 and .3 < float(v[1]) < 3 and 40 < float(v[2]) < 400:
                lama[h] = [float(x) for x in v]
        hist["valas"] = {h: lama[h] for h in sorted(lama)[-330:]}
        hist["valas_at"] = iso(now)
    events = hist.get("kalender", [])

    first_run = not hist.get("sampai")
    if first_run:
        warm = int(F["H1"]["t"][MIN_BARS["H1"] - 1])
        hist["log"] = follow(F, [], warm, last_close, events, "Uji mundur")
        hist["log"] = [x for x in hist["log"] if x["status"] == "Selesai"]
    else:
        hist["log"] = follow(F, hist["log"], hist["sampai"], last_close, events, "Uji maju")
    hist["sampai"] = last_close

    e, h = evaluate(R), R["H1"]
    pasar = blocked_market(R)
    if pasar:
        e["wait"].insert(0, pasar)
        e["action"] = "WAIT"
    has = "entry" in e
    ring = dict(diperbarui=iso(now), candle=iso(last_close), harga=round(live[1], 2), aksi=e["action"], bias=e["bias"], arah=e["direction"],
                kondisi=pasar, lolos=sum(c["lolos"] for c in e["checks"]), jumlah_syarat=len(e["checks"]),
                entry=num(e["entry"]) if has else None, zona_bawah=num(e["zone"][0]) if has else None, zona_atas=num(e["zone"][1]) if has else None,
                stop_loss=num(e["sl"]) if has else None, take_profit=num(e["tp"]) if has else None, jarak_sl=num(abs(e["entry"] - e["sl"])) if has else None,
                rr=num(e["rr"]) if has else None, skor=e.get("score"), setup=e.get("setup", ""), atr_h1=num(h["atr"]), volatilitas=num(h["atr_ratio"]),
                support_h4=num(R["H4"]["support"]), resistance_h4=num(R["H4"]["resistance"]), berlaku=iso(last_close + 5 * 3600))
    word = {1: "Bullish", -1: "Bearish", 0: "Sideways"}
    role = {"D1": "Tren besar", "H4": "Struktur pasar", "H1": "Setup dan entry"}
    tfs = [dict(tf=tf, peran=role[tf], arah=word[trend(r)], struktur=structure_text(r), tutup=num(r["close"]), adx=num(r["adx"], 0), rsi=num(r["rsi"], 0),
                atr=num(r["atr"]), ema20=num(r["ema20"]), ema50=num(r["ema50"]), ema200=num(r["ema200"]), support=num(r["support"]),
                resistance=num(r["resistance"])) for tf, r in R.items()]
    found = []
    for tf in ("H4", "H1"):
        f = F[tf]
        for i in range(max(0, len(f["t"]) - (18 if tf == "H4" else 24)), len(f["t"])):
            found += [dict(waktu=iso(int(f["t"][i]) + STEP[tf]), tf=tf, kejadian=name, harga=num(f["close"][i])) for k, v, name in EVENTS if int(f[k][i]) == v]
    found.sort(key=lambda x: x["waktu"], reverse=True)
    f4 = F["H4"]
    n = len(f4["t"])
    candles = [dict(waktu=iso(f4["t"][i]), buka=num(f4["open"][i]), tinggi=num(f4["high"][i]), rendah=num(f4["low"][i]), tutup=num(f4["close"][i]),
                    ema20=num(f4["ema20"][i]), ema50=num(f4["ema50"][i]), ema200=num(f4["ema200"][i]), rsi=num(f4["rsi"][i], 1)) for i in range(max(0, n - 110), n)]
    hist["riwayat"] = ([dict(waktu=iso(now), aksi=ring["aksi"], arah=ring["arah"], harga=ring["harga"], lolos=ring["lolos"], skor=ring["skor"])]
                       + [x for x in hist.get("riwayat", []) if x["waktu"][:13] != iso(now)[:13]])[:90]
    log = [{k: v for k, v in x.items() if not k.startswith("_")} for x in reversed(hist["log"])]
    pick = lambda c: [dict(seri=c, hari=a, nilai=b) for a, b in hist.get("fred", {}).get(c, [])]  # noqa: E731
    fx = hist.get("fx", {})
    out = d / "out"
    out.mkdir(exist_ok=True)
    dump = lambda name, x: (out / name).write_text(json.dumps(x, ensure_ascii=False, separators=(",", ":"), allow_nan=False))  # noqa: E731
    dump("emas.json", candles)
    dump("analisis.json", dict(ringkas=[ring], syarat=[{k: v for k, v in c.items() if k[0] != "_"} for c in e["checks"]], tunggu=[dict(alasan=w) for w in e["wait"]],
                               timeframe=tfs, kejadian=found[:14], setup=log, riwayat=hist["riwayat"]))
    dump("berita.json", dict(kalender=events, kalender_per=hist.get("kalender_at"), judul=hist.get("judul", []), ringkasan=[dict(teks=hist.get("ringkasan", ""), per=hist.get("ringkasan_at"))],
                             makro=pick("DGS10") + pick("DTWEXBGS"), kurs=[dict(nama="USD/IDR", nilai=fx.get("rate"), per=fx.get("date"))],
                             valas=valas(hist.get("valas", {}))))
    dump("hist.json", hist)
    print(json.dumps(dict(ok=True, bars={k: len(v) for k, v in base.items()}, candle=ring["candle"], umur_jam=round((now - last_close) / 3600, 1),
                          aksi=ring["aksi"], bias=ring["bias"], arah=ring["arah"], harga=ring["harga"], lolos=ring["lolos"], tunggu=e["wait"],
                          setup_tercatat=len(log), berjalan=sum(x["status"] == "Berjalan" for x in log)), ensure_ascii=False, indent=1))
