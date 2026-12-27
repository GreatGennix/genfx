// Market Roulette, wajah empat lawan. Gambarnya diam; yang berganti hanya ekspresinya, dengan peralihan halus 0,2 detik. Kalimat dan sifatnya ada di duel-tokoh.js.
const WJ = (() => {
  // d: gambar dasar. k: kotak wajah di dalam gambar itu [x, y, lebar, tinggi]. g: ekspresi yang memakai gambar dasar lain, b: yang memakai badan lain
  const B = {
    fomo: {d: 'fomo-s', asli: 'santai', k: [164, 168, 483, 502], g: {tawa: 'fomo'}, e: ['kagum', 'kesal', 'marah', 'sedih', 'panik', 'cemas', 'hype']},
    grit: {d: 'grit', asli: 'asli', k: [294, 6, 413, 437], e: ['seringai', 'tawa', 'rakus', 'dingin', 'kaget', 'marah', 'gila', 'putusasa']},
    void: {d: 'void', asli: 'asli', k: [200, 264, 458, 438], e: ['tatap', 'dendam', 'luka', 'tekad', 'murka', 'berserk', 'kecewa']},
    naif: {d: 'naif', asli: 'asli', k: [282, 138, 441, 463], e: ['senang', 'tawa', 'girang', 'kagum', 'kesal', 'sedih', 'harap']},
    naifp: {d: 'naifp', asli: 'seringai', k: [282, 138, 441, 463], b: {lambai: 'naifp-l'}, e: ['tawa', 'obsesi', 'dingin', 'marah', 'seringai']}
  };
  // kejadian ke ekspresi. diam: bergantian saat menunggu, pojok: HP tinggal sedikit, unggul: HP pemain tinggal sedikit
  const KJ = ['masuk', 'bidik', 'lepas', 'kenaP', 'lesetP', 'lesetK', 'bidikP', 'ringan', 'berat', 'kritis', 'kalah', 'menang', 'marah', 'pulih', 'baik', 'buruk', 'kacau', 'kartu', 'tahanP', 'tahanK', 'skill', 'scan'], tabel = (diam, pojok, unggul, s) => ({diam, pojok, unggul, ...Object.fromEntries(s.split(' ').map((x, i) => [KJ[i], x]))});
  const R = {
    fomo: tabel(['santai', 'hype', 'tawa'], ['cemas', 'panik'], ['tawa', 'hype', 'santai'], 'hype hype tawa tawa tawa kesal cemas kesal panik kagum sedih tawa marah hype hype panik kagum kagum kesal santai hype cemas'),
    grit: tabel(['asli', 'seringai', 'dingin'], ['marah', 'putusasa'], ['seringai', 'tawa', 'rakus'], 'seringai seringai tawa tawa rakus dingin dingin kaget marah putusasa putusasa gila gila rakus rakus marah kaget rakus dingin seringai rakus dingin'),
    void: tabel(['asli', 'tatap'], ['dendam', 'tekad'], ['tatap', 'dendam'], 'tatap dendam murka dendam tatap kecewa tatap luka tekad berserk kecewa berserk berserk tatap dendam luka tatap tatap tatap tekad murka tatap'),
    naif: tabel(['asli', 'senang', 'harap'], ['sedih', 'harap'], ['tawa', 'senang'], 'senang senang girang tawa tawa kesal kagum kesal sedih kagum sedih girang kesal senang girang sedih kagum kagum harap senang girang harap'),
    naifp: tabel(['seringai', 'dingin', 'obsesi'], ['obsesi', 'seringai'], ['tawa', 'obsesi'], 'lambai seringai tawa tawa obsesi marah dingin dingin marah marah dingin lambai lambai obsesi tawa marah obsesi obsesi dingin dingin lambai dingin')
  };
  const PETA = {CHARACTER_ENTERS: 'masuk', CHARACTER_ATTACKED: 'bidik', PLAYER_HIT: 'kenaP', PLAYER_MISSED: 'lesetP', CHARACTER_MISSED: 'lesetK', PLAYER_ATTACKED: 'bidikP', CHARACTER_CRITICAL_DAMAGE: 'kritis', CHARACTER_LOSES: 'kalah', CHARACTER_WINS: 'menang', CHARACTER_ENRAGED: 'marah', CHARACTER_RECOVERS: 'pulih', CARD_GOOD: 'baik', CARD_BAD: 'buruk', CARD_CHAOS: 'kacau', CARD_APPEARS: 'kartu', PLAYER_DEFENDS: 'tahanP', CHARACTER_DEFENDS: 'tahanK', CHARACTER_SKILL: 'skill', PLAYER_SCANS: 'scan'};
  // berapa lama ekspresi bertahan sebelum kembali tenang, dalam detik
  const LAMA = {bidik: 1.2, bidikP: 1.4, lepas: 1.5, kritis: 2.8, berat: 2.5, marah: 2.6, masuk: 1.8}, GANTI = .2;
  const berkas = (b, n) => { const D = B[b]; return n === D.asli && !D.e.includes(n) ? D.d : D.g && D.g[n] || D.b && D.b[n] || `e-${b}-${n}`; };
  const semua = (b) => [...new Set([B[b].asli, ...Object.keys(B[b].g || {}), ...Object.keys(B[b].b || {}), ...B[b].e])];

  function buat(id) {
    let b = id, A = null, L = null, u = 1, tahan = 0, tetap = false, tunggu = 4, hp = 1, lw = 1, kv = new Map(), uk = null, pd = null, kilat = 0, pop = 0, buntu = '';
    // dimuat berurutan: gambar dasar dulu, lalu ekspresinya
    const urai = async (n) => { const i = await muatDG(n); if (i && i.decode) try { await i.decode(); } catch {} }, muat = async (x = b) => { await urai(B[x].d); for (const n of semua(x)) await urai(berkas(x, n)); if (id === 'naif' && x === 'naif') { await muatDG('naifp'); muatDG('naifp-l'); muatDG('e-naifp-seringai'); } return !!gbDG(B[x].d); };
    const badanD = (q) => B[q.b].b && B[q.b].b[q.n] || B[q.b].d;   // gambar badan yang dipakai satu ekspresi
    const ada = (x, n) => !!(gbDG(B[x].d) && gbDG(berkas(x, n)));
    const ke = (n, lama = 0, kagetkan = 0) => { if (O.pendek && B[b].b && B[b].b[n]) n = 'tawa'; if (!ada(b, n)) { buntu = n; if (!A && gbDG(B[b].d)) { const n0 = semua(b).find((z) => ada(b, z)); if (n0) A = {b, n: n0}; } return; } buntu = ''; tahan = lama; tunggu = 5 + Math.random() * 4; if (A && A.b === b && A.n === n) { if (kagetkan) pop = Math.max(pop, kagetkan); return; } if (A && u < .5 && L) u = 1; L = A; A = {b, n}; u = L ? 0 : 1; pop = Math.max(pop, kagetkan); if (L && badanD(L) !== badanD(A)) { L = null; u = 1; pop = 1; kilat = tenang ? 0 : 1; } };
    const santai = () => { const T = R[b], P = hp <= .25 ? T.pojok : lw <= .25 ? T.unggul : T.diam; return P[Math.floor(Math.random() * P.length)]; }, baru = () => { const n0 = A && A.n; let n = santai(); for (let i = 0; i < 6 && n === n0; i++) n = santai(); return n; };
    // Badan disusun sekali di ukuran layar, dan tiap wajah jadi tempelan kecil sendiri, lalu tinggal ditempel. Disiapkan satu per bingkai sejak awal, jadi pergantian wajah tidak pernah menunggu
    const pudar = (g, w, h) => { g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; const l = g.createLinearGradient(0, 0, w, 0); [[0, 0], [.05, .14], [.1, .5], [.15, .86], [.2, 1]].forEach(([v, o]) => { l.addColorStop(v, `rgba(0,0,0,${o})`); l.addColorStop(1 - v, `rgba(0,0,0,${o})`); }); g.fillStyle = l; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }, kosong = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(h)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; return [c, g]; };
    function badan(n) { const k = `#${n}`, c0 = kv.get(k); if (c0) return c0; const i = gbDG(n); if (!i) return null; const [c, g] = kosong(uk.lb, uk.lb * i.height / i.width); g.drawImage(i, 0, 0, c.width, c.height); c.rx = 0; c.ry = 0; c.rw = 1; c.rh = c.height / c.width; kv.set(k, c); return c; }
    function wajah(x, n) {
      const k = `${x}|${n}`, c0 = kv.get(k); if (c0) return c0; const D = B[x], i0 = gbDG(D.d), i1 = gbDG(berkas(x, n)); if (!i0 || !i1) return null; const z = uk.lb / i0.width, [x0, y0, a, t] = D.k, px = Math.round(x0 * z), py = Math.round(y0 * z), [c, g] = kosong(a * z, t * z), ox = x0 * z - px, oy = y0 * z - py;
      if (i1.width === i0.width) g.drawImage(i1, x0, y0, a, t, ox, oy, a * z, t * z); else g.drawImage(i1, ox, oy, a * z, t * z); c.rx = px / uk.lb; c.ry = py / uk.lb; c.rw = c.width / uk.lb; c.rh = c.height / uk.lb; kv.set(k, c); return c;
    }
    const lain = (q) => B[q.b].b && B[q.b].b[q.n], siapkan = () => { for (const n of semua(b)) { if (B[b].b && B[b].b[n]) { if (!kv.has(`#${B[b].b[n]}`) && gbDG(B[b].b[n])) { badan(B[b].b[n]); return; } } else if (!kv.has(`${b}|${n}`) && gbDG(berkas(b, n))) { wajah(b, n); return; } } };
    // pendek: di layar pendek komputer di meja menutupi wajah pada pose badan lain, jadi pose itu diganti tawa
    const O = {
      id, pendek: false, get mode() { return b === 'naifp'; }, get kini() { return A && A.n; }, get dasar() { return b; }, muat, siap: () => !!gbDG(B[b].d), ukuran: () => { const i = gbDG(B[b].d); return i ? [i.width, i.height] : null; }, daftar: () => semua(b),
      kejadian(n, o = {}) {
        if (o.hp != null) hp = o.hp; if (o.lawan != null) lw = o.lawan; if (n === 'CHARACTER_HP' || n.startsWith('TURN')) return; let j = PETA[n]; if (n === 'CHARACTER_DAMAGED') j = (o.d || 0) >= .28 ? 'berat' : 'ringan'; else if (n === 'CHARACTER_ATTACKED' && o.lepas) j = 'lepas'; if (!j) return;
        if (tetap && j !== 'masuk') return; if (j === 'kalah' || j === 'menang') tetap = true; ke(R[b][j], tetap ? 1e9 : LAMA[j] || 2.1, ['ringan', 'berat', 'kritis'].includes(j) ? (j === 'ringan' ? .5 : 1) : 0);
      },
      emosi(n, lama = 4) { ke(n, lama); }, ulang() { tetap = false; tahan = 0; tunggu = 1.2; }, psycho(y, langsung) { const x = y ? 'naifp' : id; if (x === b) return; b = x; L = null; if (y) muat('naifp'); else muat(); if (langsung) A = null; ke(langsung ? B[b].asli : R[b].marah, langsung ? 0 : 2.6, langsung ? 0 : 1); }, ucap() {},
      langkah(d) { if (u < 1) { u = Math.min(1, u + d / (tenang ? .01 : GANTI)); if (u >= 1) L = null; } pop = Math.max(0, pop - d * 3.2); kilat = Math.max(0, kilat - d * 4.5); if (buntu && ada(b, buntu)) ke(buntu, Math.max(tahan, 1)); if (!A) { ke(baru()); return; } if (tetap) return; if (tahan > 0) { tahan -= d; if (tahan <= 0) ke(baru()); return; } tunggu -= d; if (tunggu <= 0) ke(baru()); },
      // cx, yb: tengah dan kaki gambar. h: tinggi di layar. z: perbesaran sesaat, tidak menyusun ulang gambarnya. putih: kilat saat kena
      lukis(g, {cx, yb, h, z = 1, r = 1, samar = false, alfa = 1, putih = 0}) {
        const i = gbDG(B[b].d); if (!i || !A) return; putih = Math.max(putih, kilat * .42); const w0 = h * i.width / i.height, lb = Math.round(w0 * Math.min(2, r)), k = `${b}|${lb}|${samar}`; if (!uk || uk.k !== k) { for (const c of kv.values()) c.width = 0; kv.clear(); pd = null; uk = {k, lb, samar, w: w0}; }
        const w = w0 * z * (1 + (tenang ? 0 : Math.sin(pop * Math.PI) * .012)), e = u * u * (3 - 2 * u), t = (g, c, o, X, Y, w, tg) => { if (!c || o <= 0) return; g.globalAlpha = o; g.drawImage(c, X + c.rx * w, Y - tg + c.ry * w, c.rw * w, c.rh * w); }, tg = w * i.height / i.width;
        const susun = (g, X, Y, w, tg) => { const La = L && lain(L), Aa = lain(A); if (!Aa) t(g, badan(B[A.b].d), 1, X, Y, w, tg); else t(g, badan(Aa), La || !L ? 1 : Math.min(1, e * 1.45), X, Y, w, w * (badan(Aa) || {rh: 1}).rh); if (L && u < 1) { if (La) t(g, badan(La), Math.min(1, (1 - e) * 1.45), X, Y, w, w * (badan(La) || {rh: 1}).rh); else if (!Aa && L.b === A.b) { t(g, wajah(L.b, L.n), 1, X, Y, w, tg); } } if (!Aa) t(g, wajah(A.b, A.n), L && u < 1 && !La && L.b === A.b ? e : 1, X, Y, w, tg); };
        // saat memudar, atau saat tepinya dihaluskan di layar lebar, gambarnya digabung dulu supaya kotak wajahnya tidak pernah terlihat
        if (alfa < 1 || samar) {
          const n = `${A.b}|${A.n}`; if (!pd) pd = kosong(lb, lb * i.height / i.width); const [c, q] = pd; if (c.n !== n || u < 1) { q.clearRect(0, 0, c.width, c.height); susun(q, 0, c.height, c.width, c.height); q.globalAlpha = 1; if (samar) pudar(q, c.width, c.height); c.n = u < 1 ? '' : n; }
          const X = cx - w / 2, Y = yb - tg; g.globalAlpha = Math.max(0, alfa); g.drawImage(c, X, Y, w, tg); if (putih > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(.5, putih); g.drawImage(c, X, Y, w, tg); g.globalCompositeOperation = 'source-over'; }
        } else { susun(g, cx - w / 2, yb, w, tg); if (putih > 0) { g.globalCompositeOperation = 'lighter'; t(g, lain(A) ? badan(lain(A)) : badan(B[A.b].d), Math.min(.5, putih), cx - w / 2, yb, w, tg); g.globalCompositeOperation = 'source-over'; } } g.globalAlpha = 1; if (u >= 1) siapkan();
      }
    };
    return O;
  }
  return {buat, B, R, KJ, semua, berkas};
})();
