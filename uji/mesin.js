// Uji mesin duel Market Roulette: peluang di tombol benar, lawan tidak mengintip, aksi tidak sah ditolak, dan tidak ada lawan yang mustahil dikalahkan. Jalankan: node uji/mesin.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const {DU, DUM, DU_SKILL, DU_TOKOH} = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'duel-mesin.js'), 'utf8') + '\n;({DU, DUM, DU_SKILL, DU_TOKOH})', {console, Math, Date, JSON, Uint32Array, crypto: require('crypto').webcrypto});
const J = JSON.stringify, salin = (x) => JSON.parse(J(x)); let gagal = 0; const cek = (n, ok, x = '') => { console.log(ok ? 'OK   ' : 'GAGAL', n, x); if (!ok) gagal++; };
const T = Object.keys(DU.tingkat), duel = (i, o = {}) => DUM.baru({seed: `u${i}`, p: {buff: DU.sifat[DU_TOKOH[i % 4]].buff}, k: {sifat: DU_TOKOH[i % 4]}, tingkat: T[(i / 4 | 0) % 3], mulai: i % 2 ? 'k' : 'p', ...o}).S;

// 1. angka persen di tombol Serang sama dengan yang benar-benar terjadi
{
  const G = {}; for (let i = 0; i < 6000; i++) { const S = duel(i); let q = 0; while (!S.usai && q++ < 300) { const a = DUM.pikir(S); if (a.j === 'serang') { const O = DUM.pandang(S, S.giliran), p = DUM.kenaP(O), k = p.toFixed(2); (G[k] = G[k] || [0, 0, 0]); G[k][0]++; G[k][1] += p; G[k][2] += +(S.mag[0] !== 'k'); } DUM.jalan(S, a); } }
  let maks = 0, n = 0; for (const [m, p, h] of Object.values(G)) { if (m < 500) continue; n++; maks = Math.max(maks, Math.abs(h / m - p / m)); } cek('persen di tombol sama dengan kenyataan', maks < .035, `${n} kelompok, selisih terbesar ${(maks * 100).toFixed(1)} poin`);
}
// 2. lawan tidak bisa mengintip: urutan tersembunyi dikocok ulang, keputusannya tetap sama
{
  let beda = 0, n = 0; for (let i = 0; i < 1200; i++) { const S = duel(i); let q = 0; while (!S.usai && q++ < 60) { if (S.giliran === 'k' && !S.sisi.k.tahu) { const U = salin(S); U.mag.reverse(); n++; if (J(DUM.pikir(salin(S))) !== J(DUM.pikir(U))) beda++; } DUM.jalan(S, DUM.pikir(S)); } }
  cek('lawan tidak mengintip urutan candle', !beda, `${n} keputusan`); const O = DUM.pandang(duel(1), 'k'); cek('pandangan lawan tidak berisi magasin', !('mag' in O) && O.B.tahu === null);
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
  S = atur('naif', (S) => { S.giliran = 'p'; S.mag[0] = 'h'; S.sisa = [3, 0, 3]; S.sisi.k.hp = 60; }); DUM.jalan(S, {j: 'serang'}); cek('Innocent berubah di HP 50 ke bawah, damage +50%', S.sisi.k.ef.psycho && DUM.damage('h', S.sisi.k, S.sisi.p, 1) === 30);
  S = atur('grit', (S) => { S.mag[0] = 'e'; S.sisi.k.hp = 50; }); DUM.jalan(S, {j: 'serang'}); cek('Grit memulihkan sepertiga damage', S.sisi.k.hp === 62, S.sisi.k.hp);
  S = atur('void', (S) => { S.giliran = 'p'; S.mag[0] = 'h'; }); DUM.jalan(S, {j: 'serang'}); cek('Void membalas 30% lebih sakit', S.sisi.k.ef.dendam && DUM.damage('h', S.sisi.k, {ef: {}}, 1) === 26);
}
// 5. seed sama hasilnya sama, dan kocokannya rata
{
  cek('seed sama, duelnya sama', J(DUM.baru({seed: 'harian|2026-12-25'}).S) === J(DUM.baru({seed: 'harian|2026-12-25'}).S)); const N = 40000, C = [0, 0, 0, 0, 0, 0]; let m = 0; for (let i = 0; i < N; i++) { const M = DUM.baru({seed: `f${i}`}).S.mag, j = M.indexOf('e'); if (M.length === 6 && j >= 0) { C[j]++; m++; } } const e = m / 6, x = C.reduce((a, c) => a + (c - e) ** 2 / e, 0); cek('candle emas tersebar rata di enam posisi', x < 20.5, `chi2 ${x.toFixed(1)}`);
}
// 6. seimbang: pemain yang berpikir sederhana tetap punya peluang di semua lawan
{
  const santai = (S) => { const O = DUM.pandang(S, 'p'), q = DUM.kenaP(O), B = DUM.semua(S), b = (id) => B.find((x) => x.id === id), X = S.sisi.p; return (X.hp <= 60 && b('pulih')) || (q > .6 && b('dobel')) || (q < .7 && b('intip')) || (X.hp <= 40 && b('lindung')) || (q < .5 && B.find((x) => x.j === 'tahan')) || {j: 'serang'}; };
  const menang = (t, tk) => { let w = 0; const n = 400; for (let i = 0; i < n; i++) { const S = DUM.baru({seed: `s${t}${tk}${i}`, p: {buff: DU.sifat[t].buff}, k: {sifat: t}, tingkat: tk, mulai: i % 2 ? 'p' : 'k'}).S; let q = 0; while (!S.usai && q++ < 400) DUM.jalan(S, S.giliran === 'p' ? santai(S) : DUM.pikir(S)); if (S.usai === 'p') w++; } return w / n * 100; };
  for (const [tk, a, b] of [['easy', 52, 85], ['medium', 33, 65], ['hard', 20, 52]]) { const L = DU_TOKOH.map((t) => menang(t, tk)); cek(`${tk}: semua lawan bisa dikalahkan`, L.every((v) => v >= a && v <= b), L.map((v) => `${Math.round(v)}%`).join(' ')); }
}
process.exitCode = gagal ? 1 : 0; console.log(gagal ? `${gagal} GAGAL` : 'SEMUA LOLOS');
