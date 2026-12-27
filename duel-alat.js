// Market Roulette, tiga alat energi: Revolver, Shotgun, dan Laser. Bentuknya mainan bercahaya dan pelurunya candle. Aturannya ada di duel-mesin.js, di sini hanya gambar dan efeknya.
// p: dari tangan pemain, k: di tangan lawan, s: tampak samping di meja. Angkanya letak ujung alat di dalam gambar
const DU_ALAT = {
  revolver: {c: '43,229,155', p: [.114, .096], k: [.268, .571], muat: 'sjMuatR', cas: .12, terbang: .17}, shotgun: {c: '255,170,60', p: [.128, .079], k: [.372, .604], muat: 'sjMuatS', cas: .14, terbang: .2}, laser: {c: '90,190,255', p: [.158, .128], k: [.403, .592], muat: 'sjMuatL', cas: .34, terbang: .24}
};
function alatDuel(G, letak, peluru) {
  const g = G.g, A = {w: null, naik: 0, tuju: 0, aku: true, rc: 0, cas: 0, kilat: 0, B: [], S: null, t: 0}, gb = (v) => A.w ? gbDG(`s-${A.w}-${v}`) : null, W = () => DU_ALAT[A.w] || DU_ALAT.revolver;
  // letak gambar dan ujungnya. naik 0: tersembunyi, .45: bersiap, 1: membidik
  function kotak(aku, n = A.naik) { const X = letak(), i = gb(aku ? 'p' : 'k'), r = i ? i.width / i.height : .8; if (aku) { const h = Math.max(210, Math.min(380, G.H * .41)), w = h * r, lebar = Math.min(G.W, 620), x = G.W / 2 + lebar / 2 - w + 10, y = G.H - X.bw + h * .42 - h * (.24 + n * .76) - Math.sin(A.t * 1.6) * 3; return {i, x, y, w, h}; } const h = X.h * (.2 + n * .2), w = h * r; return {i, x: X.cx - w * .5 + Math.sin(A.t * 1.3) * 4, y: X.yb - X.h * (.2 + n * .16) - h * .3, w, h}; }
  const ujung = (aku, n = 1) => { const K = kotak(aku, n), q = W()[aku ? 'p' : 'k']; return [K.x + K.w * q[0], K.y + K.h * q[1]]; };
  const pasang = (w) => { A.w = DU_ALAT[w] ? w : 'revolver'; ['p', 'k', 's'].forEach((v) => muatDG(`s-${A.w}-${v}`)); };
  // tembakan: revolver satu candle, shotgun tujuh serpihan menyebar, laser satu garis lurus
  function tembak(aku, w, tujuan, besar) {
    const [x0, y0] = ujung(aku), [x1, y1] = tujuan, d = W().terbang, s = G.s; A.rc = 1; A.kilat = 1; A.B = []; A.S = null;
    if (A.w === 'laser') { A.S = {x0, y0, x1, y1, t: 0, d: tenang ? .3 : .62, w, dekat: !aku, k: besar ? 1.5 : 1}; return; } if (A.w === 'revolver') { A.B = [{x0, y0, x1, y1, w, t: 0, d, k: besar ? 1.45 : 1.1, dekat: !aku}]; return; }
    for (let i = 0; i < 7; i++) { const a = (i - 3) / 3, r = (aku ? 86 : 150) * s; A.B.push({x0: x0 + a * 9 * s, y0, x1: x1 + a * r + (Math.random() - .5) * 26 * s, y1: y1 + (Math.random() - .5) * (aku ? 120 : 50) * s, w, t: -Math.random() * .035, d: d * (.8 + Math.random() * .2), k: besar ? .74 : .58, dekat: !aku}); }
  }
  const WARNA = {h: '43,229,155', e: '255,210,62', m: '255,59,78'};
  function garis(q, u) {
    const c = WARNA[q.w], l = Math.min(1, u * 9), a = u < .7 ? 1 : Math.max(0, 1 - (u - .7) / .3), x = q.x0 + (q.x1 - q.x0) * l, y = q.y0 + (q.y1 - q.y0) * l, ds = Math.hypot(x - q.x0, y - q.y0) || 1, nx = -(y - q.y0) / ds, ny = (x - q.x0) / ds, kd = 1 + Math.sin(A.t * 90) * .12, lebar = 7 * G.s * q.k * kd * a, akhir = q.dekat ? 11 : 1.25;
    g.save(); g.globalCompositeOperation = 'lighter'; [[5.2, .16], [2.6, .34], [1.25, .8]].forEach(([k, o]) => { const p = lebar * k, r = p * akhir; g.fillStyle = `rgba(${c},${o * a})`; g.beginPath(); g.moveTo(q.x0 + nx * p, q.y0 + ny * p); g.lineTo(x + nx * r, y + ny * r); g.lineTo(x - nx * r, y - ny * r); g.lineTo(q.x0 - nx * p, q.y0 - ny * p); g.fill(); });
    g.fillStyle = `rgba(255,255,255,${.95 * a})`; const p = lebar * .55, r = p * akhir; g.beginPath(); g.moveTo(q.x0 + nx * p, q.y0 + ny * p); g.lineTo(x + nx * r, y + ny * r); g.lineTo(x - nx * r, y - ny * r); g.lineTo(q.x0 - nx * p, q.y0 - ny * p); g.fill();
    const R = 1 + (q.dekat ? 190 : 112) * G.s * q.k * a, k = g.createRadialGradient(x, y, 0, x, y, R); k.addColorStop(0, `rgba(255,255,255,${.9 * a})`); k.addColorStop(.25, `rgba(${c},${.75 * a})`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(x - R, y - R, R * 2, R * 2); g.restore();
  }
  // kilat di ujung alat: cahaya bulat dan bintang tipis
  function kilat(x, y, r, a, c, n) { g.save(); g.globalCompositeOperation = 'lighter'; const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, `rgba(255,255,255,${a})`); k.addColorStop(.3, `rgba(${c},${.7 * a})`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(x - r, y - r, r * 2, r * 2); g.fillStyle = `rgba(255,255,255,${.85 * a})`; for (let i = 0; i < n; i++) { const b = i / n * 6.283 + .4, q = r * (i % 2 ? .6 : 1.05), w = .09; g.beginPath(); g.moveTo(x + Math.cos(b - w) * r * .12, y + Math.sin(b - w) * r * .12); g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); g.lineTo(x + Math.cos(b + w) * r * .12, y + Math.sin(b + w) * r * .12); g.fill(); } g.restore(); }
  function tangan(aku) {
    const K = kotak(aku); if (!K.i || A.naik < .02) return; const q = W()[aku ? 'p' : 'k'], c = W().c, r = A.rc * A.rc; g.save(); g.globalAlpha = Math.min(1, A.naik * 5);
    if (aku) { g.translate(K.x + K.w * .8, K.y + K.h); g.rotate(r * .16 + (1 - A.naik) * .1); g.drawImage(K.i, -K.w * .8 + r * 20 * G.s, -K.h + r * 26 * G.s, K.w, K.h); } else { const z = 1 + r * .16; g.translate(K.x + K.w / 2, K.y + K.h / 2 - r * 14 * G.s); g.scale(z, z); g.drawImage(K.i, -K.w / 2, -K.h / 2, K.w, K.h); } g.restore();
    const x = K.x + K.w * q[0], y = K.y + K.h * q[1]; if (A.cas > 0) { const u = Math.min(1, A.cas), R = (18 + u * 46) * G.s * (1 + Math.sin(A.t * 60) * .08); kilat(x, y, R, .35 + u * .5, c, 0); } if (A.kilat > 0) kilat(x, y, (A.w === 'shotgun' ? 150 : A.w === 'laser' ? 90 : 118) * G.s * (1.15 - A.kilat * .3), A.kilat, c, A.w === 'laser' ? 0 : A.w === 'shotgun' ? 11 : 8);
  }
  return {A, pasang, ujung, tembak, angkat(aku, n = 1) { if (A.aku !== aku) { A.naik = 0; A.aku = aku; } A.tuju = n; }, turun() { A.tuju = 0; A.cas = 0; }, cas() { A.cas = .001; }, bersih() { Object.assign(A, {naik: 0, tuju: 0, rc: 0, cas: 0, kilat: 0, B: [], S: null}); }, sibuk: () => A.naik > .03 || A.tuju > 0,
    waktu(d) { A.t += d; A.naik = tenang ? A.tuju : A.tuju > A.naik ? Math.min(A.tuju, A.naik + d * 6.5) : Math.max(A.tuju, A.naik - d * 4); A.rc = Math.max(0, A.rc - d * 3.4); A.kilat = Math.max(0, A.kilat - d * 7); if (A.cas > 0) A.cas = Math.min(1, A.cas + d * 3); },
    // beristirahat di samping komputer, jadi pemain selalu tahu alat apa yang dipakai
    meja(M, dy) { const i = gb('s'); if (!i || A.naik > .5) return; const w = Math.min(168, (G.W - M.sw) / 2 - 12); if (w < 44) return; const h = w * i.height / i.width, x = Math.min(G.W - w - 6, M.sx + M.sw + 10), y = M.sy + M.sh + 4 - h + dy; g.save(); g.globalAlpha = .45; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x + w / 2, y + h * .98, w * .46, h * .09, 0, 0, 6.283); g.fill(); g.globalAlpha = 1 - A.naik * 2; g.drawImage(i, x, y, w, h); g.restore(); },
    lawan() { if (!A.aku) tangan(false); }, pemain() { if (A.aku) tangan(true); },
    peluru(d) { let n = 0; for (const q of A.B) { q.t += d; if (q.t < 0) { A.B[n++] = q; continue; } const u = Math.min(1, q.t / q.d), p = peluru(q.w), rot = Math.atan2(q.y1 - q.y0, q.x1 - q.x0) + Math.PI / 2, m = A.B.length > 3 ? 3 : 5; for (let i = m; i >= 0; i--) { const v = Math.max(0, u * u - i * .07); g.globalAlpha = i ? .34 * (1 - i / 6) : 1; G.tempel(p, q.x0 + (q.x1 - q.x0) * v, q.y0 + (q.y1 - q.y0) * v, q.dekat ? 0 : rot, q.k * (q.dekat ? .5 + v * 2.6 : 1.25 - v * .35)); } g.globalAlpha = 1; if (u < 1) A.B[n++] = q; } A.B.length = n; if (A.S) { A.S.t += d; const u = Math.min(1, A.S.t / A.S.d); garis(A.S, u); if (u >= 1) A.S = null; } }
  };
}
