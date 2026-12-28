// Market Roulette, meja trading di antara pemain dan lawan. Komputernya memperlihatkan satu chart yang diam: tidak bergulir, tidak berkedip, dan tidak berputar.
// Isinya berganti satu kali tiap giliran selesai. Chart-nya simulasi, bukan harga sungguhan, jadi ditulis Simulasi dan tidak pernah memakai angka harga.
// n: nama instrumen, k: nama yang mudah dikenali, v: seberapa lincah gerak candle-nya
const DU_PASAR = [{n: 'XAU/USD', k: 'Gold', v: 1}, {n: 'NASDAQ', k: 'US Tech', v: .85}, {n: 'BTC/USD', k: 'Bitcoin', v: 1.35}, {n: 'USD/JPY', k: 'Yen', v: .72}];
// gambar meja: letak layar komputer dan tepi jauh meja, dalam ukuran gambar aslinya
const DU_MEJA = {w: 2560, h: 860, x0: 1010, y0: 33, x1: 1550, y1: 278.5, tepi: 152, kaki: 335};

function mejaDuel(G) {
  const g = G.g, N = 30, P = {i: 0, c: [], tren: 1, ke: 0, k: '', A: null, B: null, u: 1, m: null}; let X = {z: .43, x: 0, y: 0, sx: 0, sy: 0, sw: 100, sh: 50};
  // candle baru melanjutkan harga penutupan sebelumnya. arah: 1 pemain baru saja mengenai lawan, -1 pemain kena, 0 tidak ada yang kena
  function tambah(n, arah = 0) { const v = DU_PASAR[P.i].v; for (let k = 0; k < n; k++) { const o = P.c.length ? P.c[P.c.length - 1][1] : 50; if (!arah && Math.random() < .2) P.tren = -P.tren; const c = o + v * ((arah || P.tren * .42) * (.7 + Math.random() * 1.5) + (Math.random() - .5) * 2.7), r = v * .35 + Math.abs(c - o) * .5; P.c.push([o, c, Math.max(o, c) + Math.random() * r, Math.min(o, c) - Math.random() * r, .3 + Math.random() * .4 + Math.min(.3, Math.abs(c - o) * .1)]); } if (P.c.length > N) P.c.splice(0, P.c.length - N); }
  function mulai(i) { P.i = ((i % DU_PASAR.length) + DU_PASAR.length) % DU_PASAR.length; P.c = []; P.tren = Math.random() < .5 ? 1 : -1; P.ke = 0; tambah(N); P.k = ''; P.B = null; P.u = 1; } mulai(0);
  // satu giliran selesai: chart maju lima candle, sekali saja, dengan peralihan yang halus
  function giliran(arah = 0) { tambah(5, arah); P.ke++; P.B = tenang ? null : P.A; P.k = ''; P.u = P.B ? 0 : 1; }
  function ukur(X0) {
    const lebar = G.H < 520 ? Math.max(130, G.H * .38) : Math.max(200, Math.min(270, G.W * .6)), z = lebar / (DU_MEJA.x1 - DU_MEJA.x0), y = G.H - X0 - DU_MEJA.kaki * z, x = G.W / 2 - DU_MEJA.w * z / 2; X = {z, x, y, bw: X0, sx: x + DU_MEJA.x0 * z, sy: y + DU_MEJA.y0 * z, sw: (DU_MEJA.x1 - DU_MEJA.x0) * z, sh: (DU_MEJA.y1 - DU_MEJA.y0) * z, tepi: y + DU_MEJA.tepi * z}; return X;
  }
  // meja, disimpan jadi satu gambar sesuai ukuran layar. Sisi kiri dan kanan disambung kalau layarnya lebih lebar dari gambarnya
  function siap(aksen) { const k = `${G.W}|${G.H}|${Math.round(X.y)}|${aksen}`; if (P.k === k) return true; const i = gbDG('meja'); if (!i) return !!P.m; const t = G.H - X.y + 12, w = G.W + 24; P.k = k; P.m = G.kanvas(w, t, (q) => { const x = X.x + 12, W = DU_MEJA.w * X.z, H = DU_MEJA.h * X.z, ty = X.tepi - X.y; q.fillStyle = '#0A0705'; q.fillRect(0, ty + 1, w, t); if (x > 0) { q.drawImage(i, 0, 0, 30, i.height, 0, 0, x + 1, H); q.drawImage(i, i.width - 30, 0, 30, i.height, x + W - 1, 0, w - x - W + 1, H); } q.drawImage(i, x, 0, W, H); const l = q.createLinearGradient(0, ty, 0, t); l.addColorStop(0, 'rgba(2,8,6,0)'); l.addColorStop(.34, 'rgba(2,8,6,.1)'); l.addColorStop(.62, 'rgba(2,8,6,.5)'); l.addColorStop(1, 'rgba(2,8,6,.82)'); q.fillStyle = l; q.fillRect(0, ty + 1, w, t);
    // cahaya tempat duel yang jatuh di tepi meja ikut disimpan di gambar ini
    q.translate(12, -X.y); q.globalCompositeOperation = 'lighter'; const c = q.createLinearGradient(0, X.tepi, 0, X.tepi + 46); c.addColorStop(0, `${aksen}40`); c.addColorStop(.06, `${aksen}22`); c.addColorStop(1, `${aksen}00`); const c2 = q.createRadialGradient(G.W / 2, X.tepi, 0, G.W / 2, X.tepi, Math.max(G.W * .7, 300)); c2.addColorStop(0, `${aksen}26`); c2.addColorStop(1, `${aksen}00`); q.fillStyle = c; q.fillRect(-12, X.tepi, X.sx + 7, 46); q.fillRect(X.sx + X.sw + 5, X.tepi, G.W, 46); q.fillStyle = c2; q.fillRect(-12, X.tepi, G.W + 24, 90); }, Math.min(G.r, 2)); return true; }
  // chart digambar satu kali ke gambarnya sendiri, lalu gambar itu yang ditempel tiap bingkai
  function kertas() {
    const k = `${Math.round(X.sw)}|${Math.round(X.sh)}|${G.r}`; if (P.k === k && P.A) return P.A; P.k = k; const L = P.c, n = L.length;
    return P.A = G.kanvas(X.sw, X.sh, (q, w, h) => {
      const px = Math.max(11, h * .118), sb = w * .1, kiri = 5, atas = px + 12, bw = h - 7, lb = (w - sb - kiri - 3) / N, lc = lb * .66, hi = Math.max(...L.map((c) => c[2])), lo = Math.min(...L.map((c) => c[3])), y = (v) => atas + (hi - v) / (hi - lo || 1) * (bw - atas - h * .06), naik = (c) => c[1] >= c[0], W = (c) => naik(c) ? '#22C987' : '#E5535C';
      q.fillStyle = '#052018'; q.fillRect(0, 0, w, h); q.strokeStyle = 'rgba(244,247,243,.07)'; q.lineWidth = 1; q.beginPath(); for (let i = 1; i < 5; i++) { const b = Math.round(h * i / 5) + .5; q.moveTo(0, b); q.lineTo(w - sb, b); } for (let i = 1; i < 6; i++) { const b = Math.round((w - sb) * i / 6) + .5; q.moveTo(b, 0); q.lineTo(b, h); } q.stroke();
      q.fillStyle = 'rgba(244,247,243,.05)'; q.fillRect(w - sb, 0, sb, h); q.fillStyle = 'rgba(244,247,243,.34)'; for (let i = 1; i < 5; i++) q.fillRect(w - sb + 3, Math.round(h * i / 5), sb * .42, 1);
      L.forEach((c, i) => { const x = kiri + i * lb + (lb - lc) / 2; q.globalAlpha = .2; q.fillStyle = W(c); q.fillRect(x, h - h * .17 * c[4], lc, h * .17 * c[4]); q.globalAlpha = 1; q.fillRect(x + lc / 2 - .6, y(c[2]), 1.2, y(c[3]) - y(c[2])); const a = y(Math.max(c[0], c[1])), b = y(Math.min(c[0], c[1])); q.fillRect(x, a, lc, Math.max(1.4, b - a)); });
      const t = L[n - 1], yt = Math.round(y(t[1])) + .5; q.setLineDash([3, 4]); q.strokeStyle = 'rgba(244,247,243,.42)'; q.beginPath(); q.moveTo(0, yt); q.lineTo(w - sb, yt); q.stroke(); q.setLineDash([]); q.fillStyle = W(t); q.beginPath(); q.moveTo(w - sb - 4, yt); q.lineTo(w - sb + 2, yt - 5); q.lineTo(w - 2, yt - 5); q.lineTo(w - 2, yt + 5); q.lineTo(w - sb + 2, yt + 5); q.fill();
      const D = DU_PASAR[P.i]; q.textBaseline = 'top'; q.textAlign = 'left'; q.font = G.huruf(px, 800); const l1 = q.measureText(D.n).width; q.font = G.huruf(px * .86, 620); const l2 = q.measureText(D.k).width, S = 'Simulation', l3 = q.measureText(S).width; q.fillStyle = 'rgba(5,32,24,.9)'; q.fillRect(0, 0, w - sb, px + 9); q.fillStyle = '#F4F7F3'; q.font = G.huruf(px, 800); q.fillText(D.n, 7, 5); q.font = G.huruf(px * .86, 620); q.fillStyle = '#E8C766'; if (7 + l1 + 6 + l2 + 12 + l3 < w - sb) q.fillText(D.k, 7 + l1 + 6, 5 + px * .12); q.fillStyle = 'rgba(244,247,243,.72)'; q.textAlign = 'right'; q.fillText(S, w - sb - 5, 5 + px * .12);
    }, Math.min(3, G.r * 1.25));
  }
  // cahaya layar di meja: satu gambar kecil, lalu direntangkan. Warnanya tetap, jadi tidak pernah berkedip
  let ch = null; const cahaya = () => ch || (ch = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), l = q.createRadialGradient(64, 64, 0, 64, 64, 64); l.addColorStop(0, '#2FBF8A55'); l.addColorStop(1, '#2FBF8A00'); q.fillStyle = l; q.fillRect(0, 0, 128, 128); return c; })());
  function lukis(d, naik, aksen) {
    // naik: 0 meja belum terlihat, 1 meja di tempatnya
    if (!siap(aksen) || !P.m || naik <= 0) return; g.save(); g.translate(0, (1 - naik) * (G.H - X.y + 20)); g.drawImage(P.m, -12, X.y, P.m._w, P.m._h);
    const A = kertas(); if (P.u < 1) P.u = Math.min(1, P.u + d / .42); if (P.B && P.u < 1) { g.drawImage(P.B, X.sx, X.sy, X.sw, X.sh); g.globalAlpha = P.u * P.u * (3 - 2 * P.u); } else P.B = null; g.drawImage(A, X.sx, X.sy, X.sw, X.sh); g.globalAlpha = 1;
    { const cy = X.sy + X.sh + 10, r = X.sw * .72; g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5; g.drawImage(cahaya(), 0, 60, 128, 68, G.W / 2 - r, cy - r * .0625, r * 2, r * 1.0625); } g.restore();
  }
  return {ukur, lukis, mulai, giliran, tengah: () => [X.sx + X.sw / 2, X.sy + X.sh * .5], get X() { return X; }, P};
}
