// Market Roulette, mesin duel. Tidak menyentuh layar sama sekali: masukannya keadaan dan aksi, keluarannya daftar kejadian. Dengan bentuk ini duel bisa diuji, diulang dari seed yang sama, dan nanti dipakai untuk dua pemain.
const ROM = (() => {
  const lain = (s) => s === 'p' ? 'k' : 'p';
  // acak yang bisa diulang: seed yang sama selalu memberi urutan yang sama. Tiap keperluan punya alirannya sendiri, jadi pilihan pemain tidak mengubah isi magasin ronde berikutnya
  const sidik = (t) => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };
  const undi = (S, a) => { let t = S.acak[a] = (S.acak[a] + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const kocok = (S, a, L) => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(undi(S, a) * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  const seedBaru = () => { try { return `${crypto.getRandomValues(new Uint32Array(2)).join('-')}`; } catch { return `${Date.now()}-${Math.random()}`; } };

  const sisiBaru = (sj, o = {}) => ({hp: o.hp ?? RO.hp, hpMaks: RO.hp, sj, mag: [], keluar: [], stok: null, item: Object.fromEntries(RO_ITEM.map((k) => [k, (o.item || {})[k] ?? RO.item[k].j])), kartu: o.kartu ? [...o.kartu] : [], isiTahu: false, depan: null, scan: 1, jeda: 0, dipakai: 0, jatah: RO.bantuan, pulih: 0, efek: {da: false, dd: false, papar: false, kunci: false, tameng: false, lemah: false, terbuka: false, jaga: false, ganggu: false, skip: false, kebal: 0}, n: {giliran: 0, serang: 0, kosong: 0, item: 0, kartu: 0, scan: 0}});
  function ambilKartu(S, s) { const X = S.sisi[s]; if (X.kartu.length >= RO.tanganMaks) return null; const T = RO_KARTU.flatMap((k) => k === 'skip' && X.kartu.includes('skip') ? [] : Array(RO.kartu[k].b).fill(k)), k = T[Math.floor(undi(S, `kartu-${s}`) * T.length)]; X.kartu.push(k); return k; }
  function ronde(S, ev) {
    S.ronde++; S.ke = 0; const P = Object.keys(RO.pasar); S.pasar = P[Math.floor(undi(S, 'pasar') * P.length)]; const stok = RO.pasar[S.pasar].stok; ev.push({e: 'ronde', n: S.ronde, pasar: S.pasar});
    for (const s of ['p', 'k']) { const X = S.sisi[s]; X.stok = {...stok}; X.mag = kocok(S, `mag-${s}`, RO_TIPE.flatMap((t) => Array(stok[t]).fill(t))).slice(0, RO.senjata[X.sj].isi); X.keluar = []; X.isiTahu = false; X.depan = null; X.scan = 1; X.jeda = 0; if (S.ronde > 1) { const k = ambilKartu(S, s); if (k) ev.push({e: 'kartuBaru', s, k: s === 'p' ? k : null}); } }
  }
  function baru({seed = seedBaru(), p = 'revolver', k = 'revolver', tingkat = 'trader', awalP = {}, awalK = {}, mulai = 'p'} = {}) {
    const S = {v: 1, seed: String(seed), acak: {}, ronde: 0, ke: 0, giliran: mulai, mulai, pasar: null, tingkat, usai: null, sisi: {p: sisiBaru(p, awalP), k: sisiBaru(k, awalK)}}; ['mag-p', 'mag-k', 'kartu-p', 'kartu-k', 'efek-p', 'efek-k', 'pasar', 'pikir'].forEach((a) => { S.acak[a] = sidik(`${S.seed}|${a}`); });
    for (const s of ['p', 'k']) if (!S.sisi[s].kartu.length) for (let i = 0; i < RO.tangan; i++) ambilKartu(S, s); const ev = []; ronde(S, ev); if (RO.tamengKedua) S.sisi[lain(mulai)].efek.tameng = true; S.sisi[mulai].n.giliran++; ev.push({e: 'giliran', s: mulai}); return {S, ev};
  }

  // PELUANG. Kalau isi magasin sudah di-scan: sisa jenis itu dibagi sisa peluru. Kalau belum: sisa jenis itu di stok pasar dibagi sisa stok, karena magasin diambil acak dari stok yang sama
  const sisaStok = (X) => { const r = {...X.stok}; X.keluar.forEach((t) => { r[t]--; }); return r; }, bagi = (h) => { const n = RO_TIPE.reduce((a, t) => a + (h[t] || 0), 0); return Object.fromEntries(RO_TIPE.map((t) => [t, n ? (h[t] || 0) / n : 0])); };
  const isiMag = (X) => { const h = Object.fromEntries(RO_TIPE.map((t) => [t, 0])); X.mag.forEach((t) => { h[t]++; }); return h; };
  // tahu: 'depan' (peluru berikutnya sudah dilihat), 'isi' (hasil scan), 'stok' (hanya kondisi pasar)
  function lihatPeluang(S, s, mata = s) { const X = S.sisi[s]; if (!X.mag.length) return {tahu: 'habis', n: 0, P: bagi({})}; if (mata === s && X.depan) return {tahu: 'depan', n: X.mag.length, P: bagi({[X.depan]: 1})}; if (mata === s && X.isiTahu) return {tahu: 'isi', n: X.mag.length, hitung: isiMag(X), P: bagi(isiMag(X))}; return {tahu: 'stok', n: X.mag.length, P: bagi(sisaStok(X))}; }

  // apa yang boleh dilihat satu pihak. Urutan magasin dan kartu lawan tidak pernah ada di sini
  function pandang(S, s) {
    const A = S.sisi[s], B = S.sisi[lain(s)], umum = (X) => ({hp: X.hp, hpMaks: X.hpMaks, sj: X.sj, sisa: X.mag.length, item: {...X.item}, nKartu: X.kartu.length, jeda: X.jeda, efek: {...X.efek}, n: {...X.n}});
    return {s, ronde: S.ronde, ke: S.ke, pasar: S.pasar, aku: {...umum(A), kartu: [...A.kartu], scan: A.scan, isiTahu: A.isiTahu, depan: A.depan, pulih: A.pulih, sisa2: A.jatah - A.dipakai, pel: lihatPeluang(S, s)}, dia: {...umum(B), pel: lihatPeluang(S, lain(s), s)}};
  }

  // aturan tiap aksi. Hasilnya null kalau boleh, atau alasannya kalau tidak
  function alasan(S, a) {
    if (S.usai) return 'usai'; const X = S.sisi[S.giliran], Y = S.sisi[lain(S.giliran)], f = X.efek;
    if (a.j === 'serang') return !X.mag.length ? 'habis' : X.jeda > 0 ? 'jeda' : null; if (a.j === 'lewat') return null;
    if (a.j === 'scan') return f.ganggu ? 'ganggu' : X.scan < 1 ? 'scanHabis' : !X.mag.length ? 'habis' : X.isiTahu ? 'sudahTahu' : !RO.senjata[X.sj].scanGratis && X.dipakai >= X.jatah ? 'jatah' : null;
    if (a.j === 'kunci') return !RO.senjata[X.sj].kunci ? 'bukanLaser' : f.kunci ? 'aktif' : !X.mag.length ? 'habis' : X.jeda < 1 ? 'belumJeda' : null;
    if (a.j === 'item') { if (!RO.item[a.id]) return 'salah'; if (f.ganggu) return 'ganggu'; if (X.item[a.id] < 1) return 'itemHabis'; if (X.dipakai >= X.jatah) return 'jatah'; if (a.id === 'da') return f.da ? 'aktif' : f.dd && !RO.bolehTumpuk ? 'tumpuk' : X.mag.length < 2 ? 'kurangDua' : null; if (a.id === 'dd') return f.dd ? 'aktif' : f.da && !RO.bolehTumpuk ? 'tumpuk' : !X.mag.length ? 'habis' : null; if (a.id === 'pulih') return X.hp >= X.hpMaks ? 'penuh' : X.pulih >= RO.pulihMaks ? 'pulihHabis' : null; return Y.efek.ganggu ? 'aktif' : null; }
    if (a.j === 'kartu') { const k = X.kartu[a.i]; if (!k) return 'salah'; if (f.ganggu) return 'ganggu'; if (X.dipakai >= X.jatah) return 'jatah'; if (k === 'skip') return Y.efek.skip ? 'aktif' : Y.efek.kebal > 0 ? 'kebal' : null; if (k === 'darurat') return X.hp > RO.kartu.darurat.batas ? 'belumDarurat' : X.pulih >= RO.pulihMaks ? 'pulihHabis' : null; if (k === 'intip') return !X.mag.length ? 'habis' : X.depan ? 'sudahTahu' : null; if (k === 'tameng') return f.tameng ? 'aktif' : null; if (k === 'papar') return f.papar ? 'aktif' : !X.mag.length ? 'habis' : null; return null; }
    return 'salah';
  }
  const semuaAksi = (S) => { const X = S.sisi[S.giliran]; return [{j: 'serang'}, {j: 'scan'}, {j: 'kunci'}, {j: 'lewat'}, ...RO_ITEM.map((id) => ({j: 'item', id})), ...X.kartu.map((_, i) => ({j: 'kartu', i}))].filter((a) => !alasan(S, a)); };

  // hitungan damage. Dipakai mesin, lawan komputer, dan penilai keputusan, jadi angkanya selalu sama
  const panas = (r) => 1 + Math.max(0, r - RO.panasMulai + 1) * RO.panas;
  function damage(tipe, A, B, {kali = null, kedua = false, ronde: r = 1} = {}) { const W = RO.senjata[A.sj], q = RO.peluru[tipe], m = kali ?? q.kali ?? (q.min + q.maks) / 2; if (!m) return 0; let d = W.kuat * m; if (W.habisi && B.hp <= W.habisi.batas) d += W.habisi.tambah; if (A.efek.kunci) d += W.kunci.tambah; if (W.terbaca && A.isiTahu) d += W.terbaca; if (A.efek.dd && !kedua) d *= RO.item.dd.kali; if (A.efek.papar) d *= RO.kartu.papar.kali; if (kedua) d *= W.kedua; if (B.efek.lemah) d *= 1 + RO.peluru.bear.lemah; if (B.efek.terbuka) d *= 1 + RO.kartu.papar.risiko; if (B.efek.tameng) d *= 1 - RO.kartu.tameng.tahan * (1 - (A.efek.kunci ? W.kunci.tembus : W.tembus)); if (B.efek.jaga) d *= 1 - RO.jaga; return Math.max(1, Math.round(Math.min(RO.sekaliMaks, d * panas(r)))); }

  function tembak(S, s, ev) {
    const X = S.sisi[s], Y = S.sisi[lain(s)], dua = X.efek.da && X.mag.length > 1; let total = 0; X.n.serang++; const awal = {tameng: Y.efek.tameng, lemah: Y.efek.lemah, terbuka: Y.efek.terbuka, jaga: Y.efek.jaga};
    for (let i = 0; i < (dua ? 2 : 1) && !S.usai; i++) {
      const t = X.mag.shift(), q = RO.peluru[t]; X.keluar.push(t); X.depan = null; const kali = q.min ? q.min + undi(S, `efek-${s}`) * (q.maks - q.min) : q.kali; ev.push({e: 'peluru', s, t, kedua: i > 0, ke: X.keluar.length - 1});
      if (!kali) { X.n.kosong++; X.efek.jaga = true; if (X.mag.length) { X.depan = X.mag[0]; ev.push({e: 'intip', s, t: s === 'p' ? X.depan : null, dari: 'kosong'}); } else ev.push({e: 'nihil', s}); continue; }
      const d = Math.min(RO.sekaliMaks - total, damage(t, X, Y, {kali, kedua: i > 0, ronde: S.ronde})); total += d; Y.hp = Math.max(0, Y.hp - d); ev.push({e: 'kena', s, ke: lain(s), d, t, hp: Y.hp, tahan: awal.tameng, jaga: awal.jaga, dd: X.efek.dd && !i, papar: X.efek.papar}); if (q.skor) ev.push({e: 'bonus', s, n: q.skor}); if (Y.hp <= 0) { S.usai = s; break; }
      if (q.lemah) { awal.lemahBaru = true; ev.push({e: 'lemah', ke: lain(s)}); }
      if (q.balik && undi(S, `efek-${s}`) < q.balik) { const z = Math.min(q.sakit, X.hp - 1); if (z > 0) { X.hp -= z; ev.push({e: 'balik', s, d: z, hp: X.hp}); } }
    }
    if (total) { if (awal.tameng) Y.efek.tameng = false; Y.efek.lemah = !!awal.lemahBaru; if (awal.terbuka) Y.efek.terbuka = false; } if (X.efek.papar && !S.usai) { X.efek.terbuka = true; ev.push({e: 'terbuka', s}); } X.efek.da = X.efek.dd = X.efek.papar = X.efek.kunci = false; const j = RO.senjata[X.sj].jeda; if (j) X.jeda = j + 1; if (S.usai) ev.push({e: 'usai', s: S.usai});
  }
  const pulihkan = (X, n) => { const d = Math.min(n, X.hpMaks - X.hp, RO.pulihMaks - X.pulih); X.hp += d; X.pulih += d; return d; };
  function tutupGiliran(S, ev) {
    const s = S.giliran, X = S.sisi[s]; X.efek.ganggu = false; X.dipakai = 0; X.jatah = RO.bantuan; if (X.jeda > 0) X.jeda--; if (X.efek.kebal > 0) X.efek.kebal--; let b = lain(s); const hitung = () => { if (b === S.mulai) S.ke++; };
    hitung(); if (S.ke >= RO.giliranRonde || (!S.sisi.p.mag.length && !S.sisi.k.mag.length)) { if (b === S.mulai) ronde(S, ev); }
    S.giliran = b; const Y = S.sisi[b]; Y.efek.jaga = false; if (Y.efek.skip) { Y.efek.skip = false; Y.efek.kebal = RO.kartu.skip.kebal + 1; ev.push({e: 'dilewati', s: b}); tutupGiliran(S, ev); return; } Y.n.giliran++; ev.push({e: 'giliran', s: b});
  }
  // satu aksi. Aksi yang tidak sah ditolak tanpa mengubah apa pun
  function jalan(S, a) {
    const z = alasan(S, a); if (z) return {sah: false, alasan: z, ev: []}; const s = S.giliran, X = S.sisi[s], Y = S.sisi[lain(s)], ev = []; let akhir = false;
    if (a.j === 'serang') { tembak(S, s, ev); akhir = true; }
    else if (a.j === 'lewat') { X.efek.jaga = true; ev.push({e: 'lewat', s, habis: !!a.habis}); akhir = true; }
    else if (a.j === 'scan') { X.scan--; X.isiTahu = true; X.n.scan++; ev.push({e: 'scan', s, h: s === 'p' ? isiMag(X) : null}); if (!RO.senjata[X.sj].scanGratis) X.dipakai++; }
    else if (a.j === 'kunci') { X.efek.kunci = X.efek.jaga = true; ev.push({e: 'kunci', s}); akhir = true; }
    else if (a.j === 'item') { X.item[a.id]--; X.dipakai++; X.n.item++; const v = {e: 'item', s, id: a.id}; if (a.id === 'pulih') { v.d = pulihkan(X, RO.item.pulih.hp); v.hp = X.hp; } else if (a.id === 'sabot') { Y.efek.ganggu = true; Y.isiTahu = false; Y.depan = null; } else X.efek[a.id] = true; ev.push(v); }
    else { const k = X.kartu.splice(a.i, 1)[0], v = {e: 'kartu', s, k}; X.dipakai++; X.n.kartu++; if (k === 'beku') X.jatah += RO.kartu.beku.tambah; else if (k === 'skip') Y.efek.skip = true; else if (k === 'darurat') { v.d = pulihkan(X, RO.kartu.darurat.hp); v.hp = X.hp; } else if (k === 'intip') { X.depan = X.mag[0]; } else X.efek[k] = true; ev.push(v); if (k === 'intip') ev.push({e: 'intip', s, t: s === 'p' ? X.depan : null, dari: 'kartu'}); }
    if (akhir && !S.usai) tutupGiliran(S, ev); return {sah: true, ev};
  }

  // PENILAI. Satu ukuran untuk semua: berapa untungnya sebuah rencana, dilihat dari yang diketahui saat itu saja
  const kenaP = (P) => 1 - P.kosong, harap = (P, A, B, r) => { let e = 0, bunuh = 0, diri = 0; for (const t of RO_TIPE) { const p = P[t]; if (!p) continue; const q = RO.peluru[t]; if (q.min) { for (let i = 0; i < 5; i++) { const d = damage(t, A, B, {kali: q.min + (q.maks - q.min) * (i + .5) / 5, ronde: r}); e += p / 5 * Math.min(d, B.hp); if (d >= B.hp) bunuh += p / 5; } } else { const d = damage(t, A, B, {ronde: r}); e += p * Math.min(d, B.hp); if (d >= B.hp && d) bunuh += p; } if (q.balik) diri += p * q.balik * Math.min(q.sakit, A.hp - 1); } return {e, bunuh, diri}; };
  function nilai(O, r, {hemat = 1, giat = .85} = {}) {
    const A = {...O.aku, efek: {...O.aku.efek}}, B = {...O.dia, efek: {...O.dia.efek}}, P = O.aku.pel.P, W = RO.senjata[A.sj]; let v = 0; const desak = B.hp <= 45 || A.hp <= 40 ? .45 : 1, H = RO.harga, sayang = (k) => H[k] * hemat * desak;
    const {item: it, kartu: ka, utama: u, scan: sc} = r; if (it) { v -= sayang(it); if (it === 'pulih') { const d = Math.min(RO.item.pulih.hp, A.hpMaks - A.hp, RO.pulihMaks - A.pulih); A.hp += d; v += d * .95; } else if (it !== 'sabot') A.efek[it] = true; } if (ka) { v -= sayang(ka); if (ka === 'darurat') { const d = Math.min(RO.kartu.darurat.hp, A.hpMaks - A.hp, RO.pulihMaks - A.pulih); A.hp += d; v += d * .95; } else if (ka === 'tameng' || ka === 'papar') A.efek[ka] = true; }
    let bunuh = 0; if (u === 'serang') { const h = harap(P, A, B, O.ronde); let e = h.e; bunuh = h.bunuh; if (A.efek.da) { const s = O.aku.pel, n = s.n; const e2 = harap(P, {...A, efek: {...A.efek, dd: false}}, B, O.ronde).e * W.kedua; e = Math.min(RO.sekaliMaks, e + (n > 1 ? e2 : 0)); if (e >= B.hp) bunuh = Math.max(bunuh, .6); } v += e + bunuh * 55 - h.diri * .8 + P.bear * 3 + P.kosong * H.kosong; if (A.efek.papar) A.efek.terbuka = true; }
    // giliran lawan sesudah ini
    const bisa = B.sisa > 0 && B.jeda < 1 && ka !== 'skip' && !B.efek.skip ? 1 : 0; if (u === 'lewat' || u === 'kunci') A.efek.jaga = true; const m = bisa ? harap(O.dia.pel.P, B, A, O.ronde) : {e: 0, bunuh: 0}, masuk = m.e * giat * (1 - bunuh); v -= masuk + m.bunuh * giat * (1 - bunuh) * 55; if (ka === 'skip') v += bisa ? 2 : -12; if (it === 'sabot') v += B.nKartu * 1.2 + Object.values(B.item).reduce((a, b) => a + b, 0) * 1.4;
    // nilai informasi: berguna kalau hasilnya masih belum pasti dan masih ada item untuk dipakai
    const ragu = O.aku.pel.tahu === 'depan' ? 0 : H.info * kenaP(P) * P.kosong * 4, modal = (A.item.dd ? 1 : 0) + (A.item.da ? .6 : 0) + (A.kartu.includes('papar') ? .5 : 0); if (sc) v += W.scanGratis ? 3 + ragu : ragu * (.3 + modal * .7) - H.scan * hemat; if (ka === 'intip') v += ragu * (.5 + modal * .6); if (u === 'kunci') v += H.kunci; if (ka === 'beku') v += Object.values(A.item).reduce((a, b) => a + b, 0) > 1 ? 1.5 : -4;
    if (O.aku.pel.tahu === 'depan' && O.aku.depan === 'kosong' && u === 'serang') v += B.efek.tameng ? 2 : 0; return v;
  }
  function rencana(O, boleh) { const I = [null, ...new Set(boleh.filter((a) => a.j === 'item').map((a) => a.id))], K = [null, ...new Set(boleh.filter((a) => a.j === 'kartu').map((a) => O.aku.kartu[a.i]))], U = boleh.filter((a) => ['serang', 'kunci', 'lewat'].includes(a.j)).map((a) => a.j), R = [], intai = boleh.some((a) => a.j === 'scan'); for (const item of I) for (const kartu of K) for (const utama of U) { if (item && kartu) continue; if ((item === 'dd' || item === 'da' || kartu === 'papar') && utama !== 'serang') continue; R.push({item, kartu, utama}); } if (intai) for (const utama of U) R.push({item: null, kartu: null, scan: true, utama}); return R; }
  // LAWAN KOMPUTER. Hanya menerima hasil pandang(), jadi tidak punya cara untuk mengintip urutan magasin atau kartu pemain
  function pikir(O, boleh, tingkat, acak) {
    const T = RO.tingkat[tingkat], bersih = boleh.filter((a) => T.scan || a.j !== 'scan'); if (acak() < T.asal) return bersih[Math.floor(acak() * bersih.length)]; const giat = T.baca ? Math.max(.45, Math.min(1, (O.dia.n.serang + 2.5) / (O.dia.n.giliran + 3))) : .85; const R = rencana(O, bersih).map((r) => ({r, v: nilai(O, r, {hemat: T.hemat, giat}) + (acak() + acak() - 1) * T.acau})).sort((a, b) => b.v - a.v)[0].r;
    if (R.kartu) return bersih.find((a) => a.j === 'kartu' && O.aku.kartu[a.i] === R.kartu); if (R.item) return bersih.find((a) => a.j === 'item' && a.id === R.item); if (R.scan) return bersih.find((a) => a.j === 'scan'); return bersih.find((a) => a.j === R.utama);
  }
  const giliranLawan = (S) => pikir(pandang(S, S.giliran), semuaAksi(S), S.tingkat, () => undi(S, 'pikir'));
  // mutu keputusan pemain: dibandingkan dengan pilihan terbaik dari informasi yang sama. Hasil tembakannya tidak dilihat
  function mutu(S, a) {
    const O = pandang(S, S.giliran), R = rencana(O, semuaAksi(S)).map((r) => ({r, v: nilai(O, r)})), polos = (r) => !r.item && !r.kartu && !r.scan, k = a.j === 'kartu' ? O.aku.kartu[a.i] : null, L = ['serang', 'kunci', 'lewat'].includes(a.j), maks = (F) => F.length ? Math.max(...F.map((x) => x.v)) : -99;
    const cocok = R.filter(({r}) => L ? r.utama === a.j && polos(r) : a.j === 'scan' ? r.scan : a.j === 'item' ? r.item === a.id : r.kartu === k), selisih = maks(L ? R.filter(({r}) => polos(r)) : R) - maks(cocok); return {ok: selisih <= (L ? 5 : 8), selisih, kena: kenaP(O.aku.pel.P), tahu: O.aku.pel.tahu};
  }
  return {baru, jalan, alasan, semuaAksi, pandang, peluang: lihatPeluang, damage, harap, nilai, pikir, giliranLawan, mutu, kenaP, sidik, undi, isiMag, lain, seedBaru, panas};
})();
