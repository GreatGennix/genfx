// Uji mesin duel Market Roulette: taksiran lawan jujur, lawan tidak mengintip, Market Scan benar, aksi tidak sah ditolak, dan tidak ada lawan yang mustahil dikalahkan. Jalankan: node uji/mesin.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const {DU, DUM, DU_SKILL, DU_TOKOH} = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'duel-mesin.js'), 'utf8') + '\n;({DU, DUM, DU_SKILL, DU_TOKOH})', {console, Math, Date, JSON, Uint32Array, crypto: require('crypto').webcrypto});
const J = JSON.stringify, salin = (x) => JSON.parse(J(x)); let gagal = 0; const cek = (n, ok, x = '') => { console.log(ok ? 'OK   ' : 'GAGAL', n, x); if (!ok) gagal++; };
const T = Object.keys(DU.tingkat), duel = (i, o = {}) => DUM.baru({seed: `u${i}`, p: {buff: DU.sifat[DU_TOKOH[i % 4]].buff}, k: {sifat: DU_TOKOH[i % 4]}, tingkat: T[(i / 4 | 0) % 3], mulai: i % 2 ? 'k' : 'p', ...o}).S;

// 1. isi magasin tertutup, jadi lawan hanya boleh menaksir. Taksirannya harus sama dengan yang benar-benar terjadi, selama belum ada yang memakai Market Scan
{
  const G = {}; for (let i = 0; i < 6000; i++) { const S = duel(i); let q = 0; while (!S.usai && q++ < 300) { const a = {j: 'serang'}; { const O = DUM.pandang(S, S.giliran), p = DUM.kenaP(O), k = p.toFixed(2); (G[k] = G[k] || [0, 0, 0]); G[k][0]++; G[k][1] += p; G[k][2] += +(S.mag[0] !== 'k'); } DUM.jalan(S, a); } }
  let maks = 0, n = 0; for (const [m, p, h] of Object.values(G)) { if (m < 500) continue; n++; maks = Math.max(maks, Math.abs(h / m - p / m)); } cek('taksiran lawan sama dengan kenyataan', maks < .035, `${n} kelompok, selisih terbesar ${(maks * 100).toFixed(1)} poin`);
}
// 2. lawan tidak bisa mengintip: urutan tersembunyi dikocok ulang, keputusannya tetap sama
{
  let beda = 0, n = 0; for (let i = 0; i < 1200; i++) { const S = duel(i); let q = 0; while (!S.usai && q++ < 60) { if (S.giliran === 'k' && !S.sisi.k.tahu) { const U = salin(S); U.mag.reverse(); n++; if (J(DUM.pikir(salin(S))) !== J(DUM.pikir(U))) beda++; } DUM.jalan(S, DUM.pikir(S)); } }
  cek('lawan tidak mengintip urutan candle', !beda, `${n} keputusan`); const O = DUM.pandang(duel(1), 'k'); cek('pandangan lawan tidak berisi magasin', !('mag' in O) && O.B.tahu === null);
  let lupa = 0, m = 0; for (const tk of T) for (let i = 0; i < 400; i++) { const S = duel(i, {tingkat: tk, mulai: 'k'}), I = DU.tingkat[tk].ingat; DUM.jalan(S, {j: 'skill', id: 'intip'}); const U = salin(S), M = U.mag; U.mag = [...M.slice(0, I), ...M.slice(I).reverse()]; m++; if (S.sisi.k.tahu.length > I || J(DUM.pikir(salin(S))) !== J(DUM.pikir(U))) lupa++; } cek('sesudah Market Scan, lawan hanya mengingat 1 sampai 3 candle', !lupa, `${m} keputusan`);
}
// 2b. Market Scan memperlihatkan urutan yang benar, dan sedikitnya separuh magasin berisi
{
  let salah = 0, sepi = 0, n = 0; for (let i = 0; i < 2000; i++) { const S = duel(i, {mulai: 'p'}), r = DUM.jalan(S, {j: 'skill', id: 'intip'}), L = r.ev.find((e) => e.lihat).lihat; if (L.filter((t) => t !== 'k').length * 2 < L.length) sepi++; for (const s of Object.values(S.sisi)) s.hp = 100; for (const t of L) { if (S.usai) break; for (const X of Object.values(S.sisi)) X.hp = 100; const h = DUM.jalan(S, {j: 'serang'}).ev.find((e) => e.e === 'tembak'); n++; if (h.t !== t) salah++; } }
  cek('Market Scan memperlihatkan urutan yang benar', !salah, `${n} candle`); cek('sedikitnya separuh candle berisi', !sepi);
}
// 3. aksi tidak sah ditolak tanpa mengubah apa pun, dan batasnya terjaga
{
  let tolak = 0, ubah = 0, rusak = 0, tak = 0; for (let i = 0; i < 1500; i++) { const S = duel(i, {p: {sifat: DU_TOKOH[(i + 1) % 4]}}); let q = 0; while (!S.usai && q++ < 400) {
    const A = [{j: 'serang'}, {j: 'tahan'}, {j: 'xx'}, {j: 'skill', id: 'salah'}, ...DU_SKILL.map((id) => ({j: 'skill', id}))], a = A[Math.floor(Math.random() * A.length)], s0 = J(S), r = DUM.jalan(S, a); if (!r.sah) { tolak++; if (J(S) !== s0) ubah++; }
    for (const X of Object.values(S.sisi)) if (X.hp < 0 || X.hp > DU.hp || Object.values(X.skill).some((v) => v < 0)) rusak++; for (const e of r.ev) if (e.e === 'kena' && e.d > DU.maks * DUM.panas(S.n) + 1) rusak++; }
    if (!S.usai) tak++; }
  cek('aksi tidak sah ditolak tanpa mengubah keadaan', tolak > 1000 && !ubah, `${tolak} ditolak`); cek('HP, skill, dan damage selalu dalam batas', !rusak); cek('setiap duel berakhir', !tak);
  const S = duel(0, {mulai: 'p'}); DUM.jalan(S, {j: 'tahan'}); DUM.jalan(S, {j: 'serang'}); cek('Tahan tidak bisa dua kali berturut-turut', S.usai || S.giliran !== 'p' || DUM.jalan(S, {j: 'tahan'}).alasan === 'beruntun');
  let maksP = 0; for (let i = 0; i < 300; i++) { const D = duel(i); let n = 0, q = 0; while (!D.usai && q++ < 300) { const s = D.giliran, a = DUM.semua(D).find((x) => x.id === 'pulih') || {j: 'serang'}; if (s === 'p' && a.id === 'pulih') n++; DUM.jalan(D, a); } maksP = Math.max(maksP, n); } cek('Recovery hanya sekali per duel', maksP === 1);
}
// 4. kemampuan khas empat lawan
{
  const atur = (t, f) => { const S = duel(0, {k: {sifat: t}, p: {}, mulai: 'k'}); S.n = 1; f && f(S); return S; };
  let S = atur('fomo'), lagi = 0; for (let i = 0; i < 8 && !S.usai; i++) { S.sisi.p.hp = S.sisi.k.hp = 100; if (S.giliran === 'k' && S.sisi.k.lagi) lagi++; DUM.jalan(S, {j: 'serang'}); } cek('Annoying menyerang dua kali di giliran keempat', lagi === 1);
  S = atur('naif', (S) => { S.giliran = 'p'; S.mag[0] = 'h'; S.sisi.k.hp = 60; }); DUM.jalan(S, {j: 'serang'}); cek('Innocent berubah di HP 50 ke bawah, damage +50%', S.sisi.k.ef.psycho && DUM.damage('h', S.sisi.k, S.sisi.p, 1) === 30);
  S = atur('grit', (S) => { S.mag[0] = 'e'; S.sisi.k.hp = 50; }); DUM.jalan(S, {j: 'serang'}); cek('Grit memulihkan sepertiga damage', S.sisi.k.hp === 62, S.sisi.k.hp);
  S = atur('void', (S) => { S.giliran = 'p'; S.mag[0] = 'h'; }); DUM.jalan(S, {j: 'serang'}); cek('Void membalas 30% lebih sakit', S.sisi.k.ef.dendam && DUM.damage('h', S.sisi.k, {ef: {}}, 1) === 26);
}
// 5. seed sama hasilnya sama, dan kocokannya rata
{
  cek('seed sama, duelnya sama', J(DUM.baru({seed: 'harian|2026-12-25'}).S) === J(DUM.baru({seed: 'harian|2026-12-25'}).S)); const N = 40000, C = [0, 0, 0, 0, 0, 0]; let m = 0; for (let i = 0; i < N; i++) { const M = DUM.baru({seed: `f${i}`}).S.mag, j = M.indexOf('e'); if (M.length === 6 && j >= 0) { C[j]++; m++; } } const e = m / 6, x = C.reduce((a, c) => a + (c - e) ** 2 / e, 0); cek('candle emas tersebar rata di enam posisi', x < 20.5, `chi2 ${x.toFixed(1)}`);
}
// 6. seimbang: pemain yang berpikir sederhana tetap punya peluang di semua lawan
{
  // pemain santai: memakai Market Scan empat dari lima magasin dan hanya mengingat dua candle pertama. Pemain teliti mengingat empat
  const orang = (ingat, pakai, acak) => { let mem = []; return {lihat: (ev) => { for (const e of ev) { if (e.e === 'tembak') mem.shift(); if (e.e === 'magasin') mem = []; if (e.lihat) mem = e.lihat.slice(0, ingat); } }, pilih: (S) => { const X = S.sisi.p, B = DUM.semua(S), b = (id) => B.find((x) => x.id === id), t = mem[0]; return (!t && S.jml > 1 && acak() < pakai && b('intip')) || (X.hp <= 60 && b('pulih')) || (X.hp <= 40 && b('lindung')) || (t === 'k' && B.find((x) => x.j === 'tahan')) || (t && t !== 'k' && b('dobel')) || {j: 'serang'}; }}; };
  const angka = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, menang = (t, tk, ingat, pakai) => { let w = 0; const n = 400, acak = angka(7); for (let i = 0; i < n; i++) { const S = DUM.baru({seed: `s${t}${tk}${i}`, p: {buff: DU.sifat[t].buff}, k: {sifat: t}, tingkat: tk, mulai: i % 2 ? 'p' : 'k'}).S, P = orang(ingat, pakai, acak); let q = 0; while (!S.usai && q++ < 500) P.lihat(DUM.jalan(S, S.giliran === 'p' ? P.pilih(S) : DUM.pikir(S)).ev); if (S.usai === 'p') w++; } return w / n * 100; };
  const R = {}; for (const [tk, a, b] of [['easy', 55, 90], ['medium', 33, 62], ['hard', 12, 40]]) { const L = DU_TOKOH.map((t) => menang(t, tk, 2, .8)); R[tk] = L; cek(`${tk}: semua lawan bisa dikalahkan`, L.every((v) => v >= a && v <= b), L.map((v) => `${Math.round(v)}%`).join(' ')); }
  const teliti = DU_TOKOH.map((t) => menang(t, 'medium', 4, 1)), nekat = DU_TOKOH.map((t) => menang(t, 'medium', 0, 0)), r = (L) => L.reduce((x, y) => x + y, 0) / 4; cek('ingatan dibayar: teliti di atas santai, nekat di bawahnya', r(teliti) > r(R.medium) && r(nekat) < r(R.medium) - 8, `${Math.round(r(teliti))}% ${Math.round(r(R.medium))}% ${Math.round(r(nekat))}%`);
}
process.exitCode = gagal ? 1 : 0; console.log(gagal ? `${gagal} GAGAL` : 'SEMUA LOLOS');
