// Market Roulette, meja trading di antara pemain dan lawan. Komputernya memutar 15 pola chart, berganti tiap 3 detik. Chart-nya gambar latihan, bukan harga sungguhan.
const DU_POLA = [
  ['Uptrend', [[0, .14], [.2, .42], [.32, .3], [.55, .64], [.68, .5], [1, .92]], [[0, .05, 1, .76]]],
  ['Downtrend', [[0, .9], [.2, .6], [.32, .72], [.55, .38], [.68, .5], [1, .1]], [[0, .97, 1, .26]]],
  ['Sideways', [[0, .5], [.12, .72], [.28, .3], [.44, .72], [.6, .3], [.76, .72], [.9, .3], [1, .52]], [[0, .8, 1, .8], [0, .22, 1, .22]]],
  ['Double Top', [[0, .14], [.27, .82], [.47, .45], [.68, .82], [1, .14]], [[.16, .9, .8, .9], [.32, .43, 1, .43]]],
  ['Double Bottom', [[0, .88], [.27, .18], [.47, .56], [.68, .18], [1, .88]], [[.16, .1, .8, .1], [.32, .58, 1, .58]]],
  ['Head and Shoulders', [[0, .12], [.17, .58], [.3, .38], [.49, .9], [.67, .38], [.81, .58], [1, .12]], [[.14, .36, 1, .36]]],
  ['Inverse Head and Shoulders', [[0, .88], [.17, .42], [.3, .62], [.49, .1], [.67, .62], [.81, .42], [1, .88]], [[.14, .64, 1, .64]]],
  ['Ascending Triangle', [[0, .16], [.15, .72], [.29, .32], [.45, .72], [.57, .48], [.69, .72], [.79, .6], [1, .95]], [[.06, .79, .88, .79], [.02, .1, .86, .62]]],
  ['Descending Triangle', [[0, .84], [.15, .28], [.29, .68], [.45, .28], [.57, .52], [.69, .28], [.79, .4], [1, .05]], [[.06, .21, .88, .21], [.02, .9, .86, .38]]],
  ['Bull Flag', [[0, .1], [.36, .8], [.47, .62], [.55, .7], [.66, .54], [.75, .62], [1, .95]], [[.34, .87, .8, .66], [.4, .6, .82, .42]]],
  ['Bear Flag', [[0, .9], [.36, .2], [.47, .38], [.55, .3], [.66, .46], [.75, .38], [1, .05]], [[.34, .13, .8, .34], [.4, .4, .82, .58]]],
  ['Cup and Handle', [[0, .78], [.13, .46], [.31, .24], [.5, .23], [.66, .5], [.76, .78], [.86, .62], [1, .95]], [[0, .84, .92, .84]]],
  ['Falling Wedge', [[0, .86], [.15, .48], [.27, .7], [.45, .32], [.57, .48], [.71, .22], [.79, .34], [1, .84]], [[.02, .95, .84, .4], [.08, .48, .8, .13]]],
  ['Breakout', [[0, .34], [.13, .5], [.27, .27], [.41, .5], [.55, .3], [.69, .5], [.79, .46], [1, .95]], [[0, .57, .86, .57]]],
  ['V Reversal', [[0, .88], [.47, .1], [1, .9]], []]
];
// gambar meja: letak layar komputer dan tepi jauh meja, dalam ukuran gambar aslinya
const DU_MEJA = {w: 2560, h: 860, x0: 1010, y0: 33, x1: 1550, y1: 278.5, tepi: 152, kaki: 335};

function mejaDuel(G) {
  const g = G.g, N = 26, P = {n: 0, t: 0, L: [], c: [], mode: 'pola', u: 0, r: null, aku: true, kocok: 0, lompat: 0, m: null, k: ''}; let X = {z: .43, x: 0, y: 0, sx: 0, sy: 0, sw: 100, sh: 50};
  // tiap pola digambar ulang dengan goyangan yang berbeda, jadi tidak pernah terlihat sama persis
  const jalur = (T, x) => { let i = 0; while (i < T.length - 2 && x > T[i + 1][0]) i++; const [a, b] = [T[i], T[i + 1]], u = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))), e = u * u * (3 - 2 * u); return a[1] + (b[1] - a[1]) * (e * .55 + u * .45); };
  function buat(i) { const T = DU_POLA[i][1], c = []; let o = jalur(T, 0); for (let k = 0; k < N; k++) { const t = jalur(T, (k + 1) / N) + (Math.random() - .5) * .075, q = Math.max(.03, Math.min(.97, k === N - 1 ? jalur(T, 1) : t)), r = Math.abs(q - o); c.push([o, q, Math.min(.99, Math.max(o, q) + .015 + Math.random() * (.03 + r * .4)), Math.max(.01, Math.min(o, q) - .015 - Math.random() * (.03 + r * .4))]); o = q; } return c; }
  function ganti() { if (!P.L.length) { P.L = DU_POLA.map((_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); if (P.L[0] === P.n) P.L.push(P.L.shift()); } P.n = P.L.shift(); P.c = buat(P.n); P.t = 0; } ganti();
  function ukur(X0) {
    const lebar = G.H < 520 ? Math.max(130, G.H * .38) : Math.max(200, Math.min(270, G.W * .6)), z = lebar / (DU_MEJA.x1 - DU_MEJA.x0), y = G.H - X0 - DU_MEJA.kaki * z, x = G.W / 2 - DU_MEJA.w * z / 2; X = {z, x, y, bw: X0, sx: x + DU_MEJA.x0 * z, sy: y + DU_MEJA.y0 * z, sw: (DU_MEJA.x1 - DU_MEJA.x0) * z, sh: (DU_MEJA.y1 - DU_MEJA.y0) * z, tepi: y + DU_MEJA.tepi * z}; return X;
  }
  // meja, disimpan jadi satu gambar sesuai ukuran layar. Sisi kiri dan kanan disambung kalau layarnya lebih lebar dari gambarnya
  function siap(aksen) { const k = `${G.W}|${G.H}|${Math.round(X.y)}|${aksen}`; if (P.k === k) return true; const i = gbDG('meja'); if (!i) return !!P.m; const t = G.H - X.y + 12, w = G.W + 24; P.k = k; P.m = G.kanvas(w, t, (q) => { const x = X.x + 12, W = DU_MEJA.w * X.z, H = DU_MEJA.h * X.z, ty = X.tepi - X.y; q.fillStyle = '#0A0705'; q.fillRect(0, ty + 1, w, t); if (x > 0) { q.drawImage(i, 0, 0, 30, i.height, 0, 0, x + 1, H); q.drawImage(i, i.width - 30, 0, 30, i.height, x + W - 1, 0, w - x - W + 1, H); } q.drawImage(i, x, 0, W, H); const l = q.createLinearGradient(0, ty, 0, t); l.addColorStop(0, 'rgba(2,8,6,0)'); l.addColorStop(.34, 'rgba(2,8,6,.1)'); l.addColorStop(.62, 'rgba(2,8,6,.5)'); l.addColorStop(1, 'rgba(2,8,6,.82)'); q.fillStyle = l; q.fillRect(0, ty + 1, w, t);
    // cahaya tempat duel yang jatuh di tepi meja ikut disimpan di gambar ini
    q.translate(12, -X.y); q.globalCompositeOperation = 'lighter'; const c = q.createLinearGradient(0, X.tepi, 0, X.tepi + 46); c.addColorStop(0, `${aksen}40`); c.addColorStop(.06, `${aksen}22`); c.addColorStop(1, `${aksen}00`); const c2 = q.createRadialGradient(G.W / 2, X.tepi, 0, G.W / 2, X.tepi, Math.max(G.W * .7, 300)); c2.addColorStop(0, `${aksen}26`); c2.addColorStop(1, `${aksen}00`); q.fillStyle = c; q.fillRect(-12, X.tepi, X.sx + 7, 46); q.fillRect(X.sx + X.sw + 5, X.tepi, G.W, 46); q.fillStyle = c2; q.fillRect(-12, X.tepi, G.W + 24, 90); }, Math.min(G.r, 2)); return true; }
  // cahaya layar di meja: satu gambar kecil per warna, lalu direntangkan
  const CH = {}, cahaya = (w) => CH[w] || (CH[w] = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), l = q.createRadialGradient(64, 64, 0, 64, 64, 64); l.addColorStop(0, `${w}66`); l.addColorStop(1, `${w}00`); q.fillStyle = l; q.fillRect(0, 0, 128, 128); return c; })());

  const lilin = (x, w, o, c, a, b, warna) => { const y = (v) => X.sy + X.sh * (.93 - v * .8), y1 = y(Math.max(o, c)), y2 = y(Math.min(o, c)); g.fillStyle = warna; g.fillRect(x + w / 2 - .6, y(a), 1.2, y(b) - y(a)); g.fillRect(x, y1, w, Math.max(1.4, y2 - y1)); };
  function lukis(d, t, naik, aksen) {
    // naik: 0 meja belum terlihat, 1 meja di tempatnya
    if (!siap(aksen) || !P.m) return; P.lompat = Math.max(0, P.lompat - d * 2.6); const dy = (1 - naik) * (G.H - X.y + 20) - Math.abs(Math.sin(P.lompat * 9)) * P.lompat * 9; if (naik <= 0) return; g.save(); g.translate(0, dy);
    g.drawImage(P.m, -12, X.y, P.m._w, P.m._h);
    if (P.mode === 'pola') { P.t += d; if (P.t >= 3) ganti(); }
    const turun = P.mode !== 'pola' ? (P.r === 'k' ? '#8FA39B' : P.r === 'u' ? '#B47BFF' : P.r === 'e' ? '#FFC93A' : P.r === 'm' ? '#FF3B4E' : P.aku ? '#1FD68C' : '#FF4A55') : P.c[N - 1][1] >= P.c[0][0] ? '#1FD68C' : '#FF4A55';
    g.save(); g.beginPath(); g.rect(X.sx, X.sy, X.sw, X.sh); g.clip(); g.fillStyle = '#04120D'; g.fillRect(X.sx, X.sy, X.sw, X.sh); g.strokeStyle = 'rgba(140,255,212,.09)'; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < 4; i++) { const y = Math.round(X.sy + X.sh * i / 4) + .5; g.moveTo(X.sx, y); g.lineTo(X.sx + X.sw, y); } for (let i = 1; i < 6; i++) { const x = Math.round(X.sx + X.sw * i / 6) + .5; g.moveTo(x, X.sy); g.lineTo(x, X.sy + X.sh); } g.stroke();
    const x0 = X.sx + X.sw * .025, lb = X.sw * .95 / N, w = lb * .68, ya = (v) => X.sy + X.sh * (.93 - v * .8), xa = (v) => x0 + v * lb * N;
    if (P.mode === 'pola') {
      const u = tenang ? 1 : Math.min(1, P.t / 2.1), k = u * N, n = Math.min(N, Math.floor(k)); g.globalAlpha = Math.min(1, P.t * 6, (3 - P.t) * 7 + .15); for (let i = 0; i < n; i++) { const c = P.c[i]; lilin(x0 + i * lb + (lb - w) / 2, w, c[0], c[1], c[2], c[3], c[1] >= c[0] ? '#1FD68C' : '#FF4A55'); }
      let kini = P.c[Math.max(0, n - 1)][1]; if (n < N) { const c = P.c[n], f = k - n, q = c[0] + (c[1] - c[0]) * f + Math.sin(t * 40) * .02 * (1 - f); lilin(x0 + n * lb + (lb - w) / 2, w, c[0], q, Math.max(c[0], q) + .02, Math.min(c[0], q) - .02, q >= c[0] ? '#1FD68C' : '#FF4A55'); kini = q; }
      g.setLineDash([3, 4]); g.strokeStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(X.sx, ya(kini)); g.lineTo(X.sx + X.sw, ya(kini)); g.stroke(); g.setLineDash([]);
      const v = tenang ? 1 : Math.max(0, Math.min(1, (P.t - 1.9) / .45)); if (v) { g.strokeStyle = '#FFD23E'; g.lineWidth = 2; g.beginPath(); DU_POLA[P.n][2].forEach(([a, b, c, e]) => { g.moveTo(xa(a), ya(b)); g.lineTo(xa(a + (c - a) * v), ya(b + (e - b) * v)); }); g.stroke(); }
      g.globalAlpha = 1; const px = Math.max(10.5, X.sh * .115); g.font = G.huruf(px, 760); g.textAlign = 'left'; g.textBaseline = 'top'; const T = DU_POLA[P.n][0], lt = g.measureText(T).width; g.fillStyle = 'rgba(3,16,11,.78)'; g.fillRect(X.sx + 4, X.sy + 4, lt + 10, px + 6); g.fillStyle = '#EAF7F0'; g.fillText(T, X.sx + 9, X.sy + 7);
    } else {
      // candle berikutnya: naik turun makin pelan, lalu diam di hasilnya
      const n = 11, b = X.sw * .95 / (n + 4), w2 = b * .66, c0 = P.c[P.dari + n - 1][1]; for (let i = 0; i < n; i++) { const c = P.c[P.dari + i]; g.globalAlpha = .3 + .5 * i / n; lilin(x0 + i * b, w2, c[0], c[1], c[2], c[3], c[1] >= c[0] ? '#1FD68C' : '#FF4A55'); } g.globalAlpha = 1;
      const x = x0 + (n + .6) * b, wb = b * 1.9; let q, warna; if (P.mode === 'putar') { const f = P.kocok, h = [.42, -.2, .3, -.34, .5, 0][f % 6]; q = c0 + h * (.6 + .4 * Math.sin(t * 50)); warna = ['#1FD68C', '#8FA39B', '#FFC93A', '#B47BFF', '#1FD68C', '#8FA39B'][f % 6]; } else { P.u = Math.min(1, P.u + d * (P.r === 'k' ? 5 : 9)); const e = 1 - (1 - P.u) ** 3; q = P.r === 'k' ? c0 + .012 : P.r === 'u' ? c0 + .5 * e : c0 + (P.aku ? 1.4 : -1.4) * e; warna = P.r === 'k' ? '#8FA39B' : P.r === 'u' ? '#B47BFF' : P.r === 'e' ? '#FFC93A' : P.r === 'm' ? '#FF3B4E' : P.aku ? '#1FD68C' : '#FF4A55'; if (P.r !== 'k') { g.globalAlpha = .34 * (1 - P.u * .5); g.fillStyle = warna; g.fillRect(X.sx, X.sy, X.sw, X.sh); g.globalAlpha = 1; } }
      const a = Math.max(-.3, Math.min(1.4, q)); lilin(x, wb, c0, a, Math.max(c0, a) + .04, Math.min(c0, a) - .04, warna); P.ux = x + wb / 2; g.setLineDash([3, 4]); g.strokeStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(X.sx, ya(Math.max(.02, Math.min(.98, a)))); g.lineTo(X.sx + X.sw, ya(Math.max(.02, Math.min(.98, a)))); g.stroke(); g.setLineDash([]);
    }
    g.globalAlpha = .07; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(X.sx, X.sy); g.lineTo(X.sx + X.sw * .46, X.sy); g.lineTo(X.sx + X.sw * .2, X.sy + X.sh); g.lineTo(X.sx, X.sy + X.sh); g.fill(); g.globalAlpha = 1; g.restore();
    // cahaya layar di permukaan meja
    { const cy = X.sy + X.sh + 10, r = X.sw * .72; g.globalCompositeOperation = 'lighter'; g.globalAlpha = P.mode === 'hasil' && P.r !== 'k' ? 1 : .45; g.drawImage(cahaya(turun), 0, 60, 128, 68, G.W / 2 - r, cy - r * .0625, r * 2, r * 1.0625); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } g.restore();
  }
  return {ukur, lukis, get X() { return X; }, P,
    putar(aku) { P.mode = 'putar'; P.aku = aku; P.kocok = 0; P.r = null; P.dari = Math.floor(Math.random() * (N - 11)); }, tik() { P.kocok++; }, hasil(t) { P.mode = 'hasil'; P.r = t; P.u = 0; }, pola() { if (P.mode === 'pola') return; P.mode = 'pola'; ganti(); }, gebrak(v = 1) { P.lompat = Math.max(P.lompat, v); }, ujung: () => [P.ux || G.W / 2, P.aku ? X.sy : X.sy + X.sh]};
}
