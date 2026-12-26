// Market Roulette, mesin duel. Tidak menyentuh layar: masukannya keadaan dan aksi, keluarannya daftar kejadian. Aturan yang sama ditulis juga di server/duel.sql untuk duel dua pemain.
const DU = {
  hp: 100, hijau: 20, emas: 35, maks: 60, tahan: .5, sabar: 1.5, dobel: 2, lindung: 10, pulih: 25, panasMulai: 4, panas: .25,
  // isi magasin: [hijau, emas, kosong]. Tertutup untuk kedua pihak. Yang terlihat hanya banyaknya candle; Market Scan membukanya sebentar, sisanya diingat sendiri
  magasin: [[3, 0, 3], [3, 1, 2], [2, 1, 3], [3, 1, 3], [4, 0, 2]],
  skill: {
    intip: {n: 'Market Scan', s: 'Buka semua candle sebentar', j: 1}, dobel: {n: 'Leverage', s: 'Serangan berikutnya dua kali lipat', j: 1},
    lindung: {n: 'Stop Loss', s: 'Pukulan berikutnya paling besar 10', j: 1}, pulih: {n: 'Recovery', s: 'HP bertambah 25', j: 1}
  },
  // sifat lawan: kemampuan khusus yang selalu aktif. buff: penyeimbang untuk pemain saat melawannya
  sifat: {
    fomo: {n: 'Overtrading', t: 'Tiap giliran keempat, dia menyerang dua kali.', tiap: 4, buff: 'dingin'}, naif: {n: 'Psycho Mode', t: 'Begitu HP-nya 50 ke bawah, serangannya 50% lebih sakit.', batas: 50, kali: 1.5, buff: 'cek'},
    grit: {n: 'Haus Profit', t: 'Sepertiga damage-nya jadi HP untuk dirinya.', hisap: .33, buff: 'untung'}, void: {n: 'Balas Dendam', t: 'Setelah kamu pukul, pukulan balasannya 30% lebih sakit.', kali: 1.3, buff: 'cut'}
  },
  buff: {
    dingin: {n: 'Kepala Dingin', t: 'Lupa? Market Scan-mu bisa dua kali di tiap magasin.', intip: 1}, cek: {n: 'Cek Ulang', t: 'Kamu punya satu Stop Loss tambahan.', lindung: 1},
    untung: {n: 'Take Profit', t: 'Tiap seranganmu yang kena memulihkan 6 HP.', hp: 6}, cut: {n: 'Cut Loss', t: 'Tahan-mu menahan 80% serangan.', tahan: .8}
  },
  // tiga tingkat: asal = seberapa sering bergerak tanpa berpikir, acau = seberapa meleset hitungannya, dalam = berapa langkah ke depan yang dihitung, ingat = berapa candle yang masih diingat lawan sesudah Market Scan, lihat = berapa detik candle terbuka untuk pemain
  tingkat: {easy: {n: 'Easy', asal: .6, acau: 16, dalam: 1, skill: .3, ingat: 1, lihat: 3.4}, medium: {n: 'Medium', asal: .26, acau: 9, dalam: 2, skill: .8, ingat: 2, lihat: 2.6}, hard: {n: 'Hard', asal: .1, acau: 5, dalam: 3, skill: .9, ingat: 3, lihat: 1.9}},
  skor: {menang: 500, hp: 4, tingkat: {easy: 1, medium: 1.25, hard: 1.5}, runtun: 25, kalah: 40}
};
const DU_SKILL = Object.keys(DU.skill), DU_TOKOH = Object.keys(DU.sifat);
const DUM = (() => {
  const lain = (s) => s === 'p' ? 'k' : 'p', JENIS = ['h', 'e', 'k'];
  // acak yang bisa diulang dari seed yang sama. Tiap keperluan punya alirannya sendiri
  const sidik = (t) => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };
  const undi = (S, a) => { let t = S.acak[a] = ((S.acak[a] ?? sidik(`${S.seed}|${a}`)) + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const seedBaru = () => { try { return crypto.getRandomValues(new Uint32Array(2)).join('-'); } catch { return `${Date.now()}-${Math.random()}`; } };
  const sisi = (o = {}) => { const b = DU.buff[o.buff] || {}; return {hp: o.hp ?? DU.hp, sifat: o.sifat || null, buff: o.buff || null, skill: {intip: DU.skill.intip.j + (b.intip || 0), dobel: 1, lindung: 1 + (b.lindung || 0), pulih: 1}, ef: {tahan: false, sabar: false, dobel: false, lindung: false, dendam: false, psycho: false}, tahu: null, pakai: false, akhir: null, gil: 0, lagi: false}; };
  const hitung = (M) => M.reduce((a, t) => { a[JENIS.indexOf(t)]++; return a; }, [0, 0, 0]);
  function isi(S, ev) { S.n++; const L = DU.magasin[Math.floor(undi(S, 'pasar') * DU.magasin.length)], M = JENIS.flatMap((t, i) => Array(L[i]).fill(t)); for (let i = M.length - 1; i > 0; i--) { const j = Math.floor(undi(S, 'mag') * (i + 1)); [M[i], M[j]] = [M[j], M[i]]; } pasangMag(S, M, ev); }
  function pasangMag(S, M, ev) { S.mag = [...M]; S.jml = M.length; S.buka = []; for (const s of ['p', 'k']) { const X = S.sisi[s]; X.tahu = null; X.skill.intip = Math.max(X.skill.intip, DU.skill.intip.j + ((DU.buff[X.buff] || {}).intip || 0)); } ev.push({e: 'magasin', n: S.n, jml: S.jml}); }
  function mulaiGiliran(S, s, ev) { S.giliran = s; const X = S.sisi[s]; X.gil++; X.pakai = false; X.ef.tahan = false; X.lagi = X.sifat === 'fomo' && X.gil % DU.sifat.fomo.tiap === 0; ev.push({e: 'giliran', s, lagi: X.lagi}); }
  function baru({seed = seedBaru(), p = {}, k = {}, tingkat = 'medium', mulai = 'p'} = {}) { const S = {v: 2, seed: String(seed), acak: {}, n: 0, mag: [], jml: 0, buka: [], giliran: mulai, usai: null, tingkat, sisi: {p: sisi(p), k: sisi(k)}}, ev = []; isi(S, ev); mulaiGiliran(S, mulai, ev); return {S, ev}; }

  const panas = (n) => 1 + Math.max(0, n - DU.panasMulai + 1) * DU.panas;
  // satu-satunya rumus damage. Dipakai mesin, lawan komputer, dan angka di tombol, jadi yang tertulis selalu sama dengan yang terjadi
  function damage(t, A, B, n = 1) { if (t === 'k') return 0; let d = t === 'e' ? DU.emas : DU.hijau; if (A.ef.sabar) d *= DU.sabar; if (A.ef.dobel) d *= DU.dobel; if (A.ef.psycho) d *= DU.sifat.naif.kali; if (A.ef.dendam) d *= DU.sifat.void.kali; d = Math.min(DU.maks, d * panas(n)); if (B.ef.tahan) d *= 1 - ((DU.buff[B.buff] || {}).tahan || DU.tahan); if (B.ef.lindung) d = Math.min(d, DU.lindung); return Math.max(1, Math.round(d)); }
  function alasan(S, a, s = S.giliran) { if (S.usai) return 'usai'; if (s !== S.giliran) return 'giliran'; const X = S.sisi[s]; if (a.j === 'serang') return null; if (a.j === 'tahan') return X.akhir === 'tahan' ? 'beruntun' : null; if (a.j !== 'skill' || !DU.skill[a.id]) return 'salah'; if (X.pakai) return 'jatah'; if (X.skill[a.id] < 1) return 'habis'; if (a.id === 'pulih') return X.hp >= DU.hp ? 'penuh' : null; if (a.id === 'intip') return null; return X.ef[a.id] ? 'aktif' : null; }
  // akibat satu candle. Dipisah supaya server dan penghitung langkah memakai urutan yang persis sama
  function kenai(S, s, t, ev) {
    const X = S.sisi[s], Y = S.sisi[lain(s)]; if (t === 'k') { X.ef.sabar = X.ef.dobel = false; ev.push({e: 'kosong', s}); return; }
    const d = Math.min(damage(t, X, Y, S.n), Y.hp), pol = damage(t, X, Y, S.n); Y.hp -= d; ev.push({e: 'kena', s, ke: lain(s), t, d: pol, hp: Y.hp, tahan: Y.ef.tahan, lindung: Y.ef.lindung, dendam: X.ef.dendam}); X.ef.sabar = X.ef.dobel = X.ef.dendam = false; Y.ef.lindung = false;
    if (X.sifat === 'grit') { const h = Math.min(DU.hp - X.hp, Math.round(d * DU.sifat.grit.hisap)); if (h > 0) { X.hp += h; ev.push({e: 'hisap', s, d: h, hp: X.hp}); } } const u = (DU.buff[X.buff] || {}).hp; if (u && Y.hp > 0) { const h = Math.min(DU.hp - X.hp, u); if (h > 0) { X.hp += h; ev.push({e: 'untung', s, d: h, hp: X.hp}); } }
    if (Y.hp <= 0) { S.usai = s; ev.push({e: 'usai', s}); return; } if (Y.sifat === 'void' && !Y.ef.dendam) { Y.ef.dendam = true; ev.push({e: 'dendam', s: lain(s)}); } if (Y.sifat === 'naif' && !Y.ef.psycho && Y.hp <= DU.sifat.naif.batas) { Y.ef.psycho = true; ev.push({e: 'psycho', s: lain(s)}); }
  }
  function jalan(S, a) {
    const z = alasan(S, a); if (z) return {sah: false, alasan: z, ev: []}; const s = S.giliran, X = S.sisi[s], ev = [];
    if (a.j === 'skill') { X.skill[a.id]--; X.pakai = true; const v = {e: 'skill', s, id: a.id}; if (a.id === 'pulih') { v.d = Math.min(DU.pulih, DU.hp - X.hp); X.hp += v.d; v.hp = X.hp; } else if (a.id === 'intip') { X.tahu = s === 'k' ? S.mag.slice(0, (DU.tingkat[S.tingkat] || DU.tingkat.medium).ingat) : [...S.mag]; if (s === 'p') v.lihat = [...S.mag]; } else X.ef[a.id] = true; ev.push(v); return {sah: true, ev}; }
    X.akhir = a.j; if (a.j === 'tahan') { X.ef.tahan = X.ef.sabar = true; X.lagi = false; ev.push({e: 'tahan', s}); }
    else { const t = S.mag.shift(); S.jml--; S.buka.push(t); for (const Y of [S.sisi.p, S.sisi.k]) Y.tahu = Y.tahu && Y.tahu.length > 1 ? Y.tahu.slice(1) : null; ev.push({e: 'tembak', s, t}); kenai(S, s, t, ev); if (S.usai) return {sah: true, ev}; if (!S.mag.length) isi(S, ev); if (X.lagi) { X.lagi = false; X.pakai = false; ev.push({e: 'lagi', s}); return {sah: true, ev}; } }
    mulaiGiliran(S, lain(s), ev); return {sah: true, ev};
  }
  const semua = (S) => [{j: 'serang'}, {j: 'tahan'}, ...DU_SKILL.map((id) => ({j: 'skill', id}))].filter((a) => !alasan(S, a));
  // isi yang paling mungkin, dihitung dari resep magasin dan candle yang sudah keluar. Hanya memakai yang memang dilihat kedua pihak
  const pilihN = (n, k) => { let v = 1; for (let i = 0; i < k; i++) v = v * (n - i) / (i + 1); return v; };
  function taksir(S) { const b = hitung(S.buka), N = S.buka.length + S.jml, r = [0, 0, 0]; let W = 0; for (const L of DU.magasin) { if (L[0] + L[1] + L[2] !== N || L.some((x, i) => x < b[i])) continue; const w = L.reduce((a, x, i) => a * pilihN(x, b[i]), 1); W += w; L.forEach((x, i) => { r[i] += w * (x - b[i]); }); } return W ? r.map((x) => x / W) : [S.jml / 2, 0, S.jml / 2]; }
  // yang boleh dilihat satu pihak: taksiran isi, dan urutan yang masih diingat dari Market Scan miliknya sendiri
  function pandang(S, s) { const c = (X) => ({...X, skill: {...X.skill}, ef: {...X.ef}, tahu: null}), q = S.sisi[s].tahu; return {n: S.n, sisa: taksir(S), A: c(S.sisi[s]), B: c(S.sisi[lain(s)]), tahu: q && q.length ? [...q] : null, lawan: false}; }
  const peluang = (O) => { if (O.tahu) { const t = O.tahu[0]; return {h: +(t === 'h'), e: +(t === 'e'), k: +(t === 'k')}; } const n = O.sisa[0] + O.sisa[1] + O.sisa[2]; return {h: O.sisa[0] / n, e: O.sisa[1] / n, k: O.sisa[2] / n}; }, kenaP = (O) => 1 - peluang(O).k;

  // PENGHITUNG LANGKAH. Hanya memakai pandang(), jadi lawan komputer tidak bisa mengintip
  const HARGA = {intip: 5, dobel: 9, lindung: 10, pulih: 16}, RATA = [3, .6, 2.6];
  const modal = (X) => X.hp + DU_SKILL.reduce((a, k) => a + X.skill[k] * HARGA[k], 0) + (X.ef.sabar ? 5 : 0) + (X.ef.dobel ? 9 : 0) + (X.ef.lindung ? 9 : 0) + (X.ef.dendam ? 5 : 0) + (X.ef.psycho ? 6 : 0);
  const salin = (X) => ({...X, skill: X.skill, ef: {...X.ef}});
  function tembakN(O, t, dalam) {
    const S = {n: O.n, usai: null, sisi: {p: salin(O.A), k: salin(O.B)}}; kenai(S, 'p', t, []); if (S.usai) return 130 + S.sisi.p.hp * .2; const m = O.sisa[0] + O.sisa[1] + O.sisa[2] - 1; let r = O.sisa.map((x, i) => Math.max(0, x - (JENIS[i] === t))), n = O.n, q = O.tahu && O.tahu.length > 1 ? O.tahu.slice(1) : null; const v = r[0] + r[1] + r[2]; if (m < .5 || !v) { n++; r = RATA; q = null; } else r = r.map((x) => x * m / v);
    if (O.A.lagi) { const A = S.sisi.p; A.lagi = false; return nilaiO({n, sisa: r, A, B: S.sisi.k, tahu: q, lawan: O.lawan}, dalam); } return -ganti({n, sisa: r, A: S.sisi.p, B: S.sisi.k, tahu: q, lawan: O.lawan}, dalam);
  }
  function ganti(O, dalam) { const B = salin(O.B); B.ef.tahan = false; B.gil++; B.lagi = B.sifat === 'fomo' && B.gil % DU.sifat.fomo.tiap === 0; return nilaiO({n: O.n, sisa: O.sisa, A: B, B: O.A, tahu: O.tahu, lawan: !O.lawan}, dalam - 1); }
  const vSerang = (O, d) => { const P = peluang(O); return (P.h ? P.h * tembakN(O, 'h', d) : 0) + (P.e ? P.e * tembakN(O, 'e', d) : 0) + (P.k ? P.k * tembakN(O, 'k', d) : 0); }, vTahan = (O, d) => { const A = salin(O.A); A.ef.tahan = A.ef.sabar = true; A.akhir = 'tahan'; A.lagi = false; return -ganti({...O, A}, d); };
  // yang sudah kita intip belum tentu diketahui lawan, jadi lawan dianggap menyerang seperti biasa
  function nilaiO(O, d) { if (d <= 0) return modal(O.A) - modal(O.B); const a = {...O, A: {...O.A, akhir: 'serang'}}, v = vSerang(a, d); return O.A.akhir === 'tahan' || (O.lawan && O.tahu) ? v : Math.max(v, vTahan(O, d)); }
  function nilaiAksi(O, a, d) { if (a.j === 'serang') return vSerang({...O, A: {...O.A, akhir: 'serang'}}, d); if (a.j === 'tahan') return vTahan(O, d); const A = salin(O.A); A.skill = {...A.skill, [a.id]: A.skill[a.id] - 1}; if (a.id === 'pulih') A.hp = Math.min(DU.hp, A.hp + DU.pulih); else if (a.id !== 'intip') A.ef[a.id] = true; const Q = {...O, A}; if (a.id !== 'intip') return nilaiO(Q, d); if (O.tahu) return nilaiO(Q, d) - 2; const P = peluang(O), n = O.sisa[0] + O.sisa[1] + O.sisa[2]; return JENIS.reduce((v, t) => v + (P[t] ? P[t] * nilaiO({...Q, tahu: [t]}, d) : 0), 0) + Math.min(6, n * 1.5 - 1.5); }
  function pikir(S, s = S.giliran, acak = () => undi(S, 'pikir')) { const T = DU.tingkat[S.tingkat] || DU.tingkat.medium, B = semua(S).filter((a) => a.id !== 'intip' || !S.sisi[s].tahu), L = B.filter((a) => a.j !== 'skill' || acak() < T.skill); if (acak() < T.asal) return L[Math.floor(acak() * L.length)]; const O = pandang(S, s); return L.map((a) => ({a, v: nilaiAksi(O, a, T.dalam) + (acak() + acak() - 1) * T.acau})).sort((x, y) => y.v - x.v)[0].a; }
  // mutu keputusan pemain: dibandingkan dengan langkah terbaik dari informasi yang sama. Hasil acaknya tidak dilihat
  function mutu(S, a) { const O = pandang(S, S.giliran), V = semua(S).map((x) => [x, nilaiAksi(O, x, 3)]), maks = Math.max(...V.map((x) => x[1])), v = V.find(([x]) => x.j === a.j && x.id === a.id); return {ok: !!v && maks - v[1] <= 6, selisih: v ? maks - v[1] : 99}; }
  const terbaik = (S) => { const O = pandang(S, S.giliran); return semua(S).map((a) => ({a, v: nilaiAksi(O, a, 3)})).sort((x, y) => y.v - x.v)[0].a; };
  return {baru, jalan, alasan, semua, pandang, taksir, peluang, kenaP, damage, pikir, mutu, terbaik, undi, sidik, lain, seedBaru, panas, pasangMag, mulaiGiliran, nilaiAksi};
})();
