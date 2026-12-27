// Market Roulette, mesin duel. Tidak menyentuh layar: masukannya keadaan dan aksi, keluarannya daftar kejadian. Aturan yang sama ditulis juga di server/duel.sql untuk duel dua pemain.
const DU = {
  hp: 100, hijau: 20, emas: 35, merah: 45, maks: 60, kritis: 40, tahan: .5, sabar: 1.5, dobel: 2, lindung: 10, pulih: 25, hold: 10, diam: 3, panasMulai: 4, panas: .25,
  // hold: HP yang pulih saat memilih HOLD, yaitu melewati giliran. diam: paling banyak sekian giliran berturut-turut tanpa menembak, sesudah itu harus BUY
  // satu alat per magasin, dipakai kedua pihak, dan tiap alat punya isinya sendiri. isi: [hijau, emas, kosong, ungu, merah]. Selalu ada satu Purple Candle. Tertutup dan diacak; Market Scan membukanya sebentar lalu mengacaknya lagi
  senjata: {revolver: {n: 'Revolver', t: '6 candle, isinya campuran', isi: [[3, 0, 2, 1, 0], [2, 1, 2, 1, 0], [3, 1, 1, 1, 0], [4, 0, 1, 1, 0], [2, 0, 3, 1, 0]]}, shotgun: {n: 'Shotgun', t: '6 candle, 1 merah Critical', isi: [[2, 0, 2, 1, 1], [1, 1, 2, 1, 1], [1, 0, 3, 1, 1]]}, laser: {n: 'Laser', t: '4 candle, 2 kosong, 1 emas', isi: [[0, 1, 2, 1, 0]]}},
  // babak penentuan dari Flip Coin: enam candle tanpa ungu
  penentu: [2, 1, 2, 0, 1],
  // PURPLE CANDLE: tiga dari lima belas kartu ini dibagikan tertutup, dan yang menembaknya memilih satu.
  // no dan j: nomor dan golongan di kartu. u: 1 menguntungkan yang memilih, 0 untuk keduanya. a dan b: kalimatnya kalau yang memilih pemain, dan kalau lawan
  // lama: langsung, putaran (sampai giliran pemiliknya yang berikutnya selesai), sekali (sampai terpakai), candle (menempel di satu candle). peluang: kemungkinan kartu itu yang didapat. Yang tanpa peluang berbagi sisanya sama rata
  kartu: {
    barrel: {no: 1, n: 'Double Barrel', j: 'Action', u: 1, lama: 'sekali', a: 'Dua candle langsung ditembakkan. Giliranmu berikutnya lewat.', b: 'Dia menembakkan dua candle. Gilirannya berikutnya lewat.', tembak: 2}, boost: {no: 2, n: 'Damage Boost', j: 'Buff', u: 1, lama: 'putaran', a: 'Damage-mu +50% selama 1 putaran.', b: 'Damage-nya +50% selama 1 putaran.', kali: 1.5},
    bomb: {no: 3, n: 'Volatile Bomb', j: 'Attack', u: 1, lama: 'langsung', a: 'Lawan langsung kena 40 damage.', b: 'Kamu langsung kena 40 damage.', hp: 40}, shield: {no: 4, n: 'Head Shield', j: 'Defense', u: 1, lama: 'putaran', a: 'Kamu kebal dari semua damage selama 1 putaran.', b: 'Dia kebal dari semua damage selama 1 putaran.'},
    reduce: {no: 5, n: 'Damage Reduce', j: 'Debuff', u: 1, lama: 'putaran', a: 'Damage lawan berkurang 50% selama 1 putaran.', b: 'Damage-mu berkurang 50% selama 1 putaran.', kali: .5}, skip: {no: 6, n: 'Skip Turn', j: 'Control', u: 1, lama: 'sekali', a: 'Lawan kehilangan 1 giliran berikutnya.', b: 'Kamu kehilangan 1 giliran berikutnya.'},
    jam: {no: 7, n: 'Jammed Chamber', j: 'Disrupt', u: 1, lama: 'candle', a: 'Satu candle terkunci. Kosong kalau lawan yang menembak.', b: 'Satu candle terkunci. Kosong kalau kamu yang menembak.'}, shuffle: {no: 8, n: 'Shuffle Bullet', j: 'Control', u: 0, lama: 'langsung', a: 'Semua candle yang tersisa diacak ulang.', b: 'Semua candle yang tersisa diacak ulang.'},
    palsu: {no: 9, n: 'Market Manipulation', j: 'Chaos', u: 1, lama: 'putaran', a: 'Lawan melihat warna candle palsu selama 1 putaran.', b: 'Kamu melihat warna candle palsu selama 1 putaran.'}, flip: {no: 10, n: 'Trend Flip', j: 'Special', u: 0, lama: 'langsung', a: 'Dua candle yang tersisa berubah jadi emas.', b: 'Dua candle yang tersisa berubah jadi emas.', emas: 2},
    wild: {no: 11, n: 'Wild Strategy', j: 'Flex', u: 1, lama: 'langsung', a: 'Pilih sendiri satu dari tiga efek.', b: 'Dia memilih satu dari tiga efek.', L: ['boost', 'shield', 'skip']}, allin: {no: 12, n: 'All In Bonus', j: 'Jackpot', u: 1, lama: 'langsung', a: 'Kamu dapat 500 GenCoin.', b: 'Dia dapat jackpot. Tidak mengubah duel.', koin: 500, peluang: .02},
    swan: {no: 13, n: 'Black Swan', j: 'Secret', u: 0, lama: 'langsung', a: 'HP kalian berdua disamakan.', b: 'HP kalian berdua disamakan.', peluang: .05},
    koin: {no: 14, n: 'Flip Coin', j: 'Luck', u: 0, lama: 'langsung', a: 'Tebak sisi koin. Angka: kartu bebas. Bitcoin: babak penentuan.', b: 'Dia menebak sisi koin.', angka: 7}, hati: {no: 15, n: 'Health Up', j: 'Heal', u: 1, lama: 'langsung', a: 'HP-mu bertambah 35.', b: 'HP-nya bertambah 35.', hp: 35}
  },
  skill: {
    intip: {n: 'Market Scan', s: 'Buka semua candle, lalu diacak lagi', j: 1}, dobel: {n: 'Leverage', s: 'Serangan berikutnya dua kali lipat', j: 1},
    lindung: {n: 'Stop Loss', s: 'Pukulan berikutnya paling besar 10', j: 1}, pulih: {n: 'Recovery', s: 'HP bertambah 25', j: 1}
  },
  // sifat lawan: kemampuan khusus yang selalu aktif. buff: penyeimbang untuk pemain saat melawannya
  sifat: {
    fomo: {n: 'Overtrading', t: 'Tiap giliran keempat, dia menyerang dua kali.', tiap: 4, buff: 'dingin'}, naif: {n: 'Psycho Mode', t: 'Begitu HP-nya 50 ke bawah, serangannya 50% lebih sakit.', batas: 50, kali: 1.5, buff: 'cek'},
    grit: {n: 'Haus Profit', t: 'Sepertiga damage-nya jadi HP untuk dirinya.', hisap: .33, buff: 'untung'}, void: {n: 'Balas Dendam', t: 'Setelah kamu pukul, pukulan balasannya 30% lebih sakit.', kali: 1.3, buff: 'cut'}
  },
  buff: {
    dingin: {n: 'Kepala Dingin', t: 'HOLD-mu memulihkan 20 HP, bukan 10.', hold: 20}, cek: {n: 'Cek Ulang', t: 'Kamu punya satu Stop Loss tambahan.', lindung: 1},
    untung: {n: 'Take Profit', t: 'Tiap seranganmu yang kena memulihkan 6 HP.', hp: 6}, cut: {n: 'Cut Loss', t: 'SELL-mu menahan 80% serangan, bukan 50%.', tahan: .8}
  },
  // tiga tingkat: asal = seberapa sering bergerak tanpa berpikir, acau = seberapa meleset hitungannya, dalam = berapa langkah ke depan yang dihitung, ingat = berapa candle terdepan yang masih bisa diikuti lawan sesudah diacak, lihat = berapa detik candle terbuka untuk pemain, kocok = berapa detik satu pertukaran
  tingkat: {easy: {n: 'Easy', asal: .85, acau: 22, dalam: 1, skill: .12, ingat: 0, lihat: 2.8, kocok: .44}, medium: {n: 'Medium', asal: .42, acau: 12, dalam: 2, skill: .6, ingat: 0, lihat: 2.3, kocok: .32}, hard: {n: 'Hard', asal: .25, acau: 8, dalam: 3, skill: .8, ingat: 1, lihat: 1.8, kocok: .22}},
  skor: {menang: 500, hp: 4, tingkat: {easy: 1, medium: 1.25, hard: 1.5}, runtun: 25, kalah: 40}
};
const DU_SKILL = Object.keys(DU.skill), DU_TOKOH = Object.keys(DU.sifat), DU_KARTU = Object.keys(DU.kartu), DU_SENJATA = Object.keys(DU.senjata), DU_BEBAS = DU_KARTU.filter((k) => DU.kartu[k].peluang == null && k !== 'koin'), DU_SUIT = ['batu', 'gunting', 'kertas'];   // DU_BEBAS: kartu yang boleh dipilih sesudah koinnya jatuh di angka
const DUM = (() => {
  const lain = (s) => s === 'p' ? 'k' : 'p', JENIS = ['h', 'e', 'k', 'u', 'm'], NOL = () => [0, 0, 0, 0, 0];
  // acak yang bisa diulang dari seed yang sama. Tiap keperluan punya alirannya sendiri
  const sidik = (t) => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };
  const undi = (S, a) => { let t = S.acak[a] = ((S.acak[a] ?? sidik(`${S.seed}|${a}`)) + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const seedBaru = () => { try { return crypto.getRandomValues(new Uint32Array(2)).join('-'); } catch { return `${Date.now()}-${Math.random()}`; } };
  const sisi = (o = {}) => { const b = DU.buff[o.buff] || {}; return {hp: o.hp ?? DU.hp, sifat: o.sifat || null, buff: o.buff || null, skill: {intip: DU.skill.intip.j, dobel: 1, lindung: 1 + (b.lindung || 0), pulih: 1}, ef: {tahan: false, sabar: false, dobel: false, lindung: false, dendam: false, psycho: false, boost: false, kebal: false, lemah: false, sinyal: false}, tahu: null, isi: false, pakai: false, akhir: null, gil: 0, lagi: 0, lewat: 0, diam: 0}; }, holdHp = (X) => Math.min((DU.buff[X.buff] || {}).hold || DU.hold, DU.hp - X.hp);
  const hitung = (M) => M.reduce((a, t) => { a[JENIS.indexOf(t)]++; return a; }, NOL());
  const susun = (S, L) => { const M = JENIS.flatMap((t, i) => Array(L[i]).fill(t)); for (let i = M.length - 1; i > 0; i--) { const j = Math.floor(undi(S, 'mag') * (i + 1)); [M[i], M[j]] = [M[j], M[i]]; } return M; };
  function isi(S, ev) { S.n++; const W = DU_SENJATA.filter((w) => w !== S.senjata), w = W[Math.floor(undi(S, 'senjata') * W.length)], R = DU.senjata[w].isi; pasangMag(S, susun(S, R[Math.floor(undi(S, 'pasar') * R.length)]), ev, w); }
  // candle baru: Market Scan terisi lagi, alatnya berganti, dan kunci di candle lama ikut hilang. Efek satu putaran tetap berjalan
  function pasangMag(S, M, ev, w = S.senjata, duga = null) { S.mag = [...M]; S.jml = M.length; S.buka = []; S.senjata = w; S.duga = duga || dugaBaru(w); for (const s of ['p', 'k']) { const X = S.sisi[s]; X.tahu = null; X.isi = false; X.skill.intip = Math.max(X.skill.intip, DU.skill.intip.j); } if (S.jam) { S.jam = null; for (const e of S.efek) if (e.id === 'jam' && e.status === 'aktif') tutupE(S, e, 'hangus', ev); } ev.push({e: 'magasin', n: S.n, jml: S.jml, w: S.senjata}); segarSinyal(S); }
  // kocokan yang adil: dua pertukaran pembuka, lalu Fisher-Yates. Daftarnya dikirim ke layar, jadi yang dilihat pemain memang yang terjadi. Candle yang terkunci tetap terkunci di tempat barunya
  function acakMag(S) { const M = S.mag, n = M.length, L = [], D = M.map((_, i) => i), tukar = (i, j) => { if (i === j) return; L.push([i, j]); [M[i], M[j]] = [M[j], M[i]]; [D[i], D[j]] = [D[j], D[i]]; }; if (n > 1) { for (let c = 0; c < 2; c++) { const i = Math.floor(undi(S, 'kocok') * n); tukar(i, (i + 1 + Math.floor(undi(S, 'kocok') * (n - 1))) % n); } for (let i = n - 1; i > 0; i--) tukar(i, Math.floor(undi(S, 'kocok') * (i + 1))); } if (S.jam) S.jam.i = D.indexOf(S.jam.i); for (const X of [S.sisi.p, S.sisi.k]) { if (!X.tahu) continue; const T = []; for (let i = 0; i < n && D[i] < X.tahu.length; i++) T.push(M[i]); X.tahu = T.length ? T : null; } segarSinyal(S); return L; }

  // PENCATAT EFEK KARTU: pemilik, sasaran, giliran mulai, syarat berakhir, dan statusnya. Bendera di ef hanya bayangan dari catatan ini supaya rumus damage tetap satu
  const BENDERA = {boost: 'boost', shield: 'kebal', reduce: 'lemah', palsu: 'sinyal'};
  function pasangE(S, s, id, ke, ev) { if (id === 'palsu') for (const e of S.efek) if (e.id === 'palsu' && e.status === 'aktif') tutupE(S, e, e.pemilik === s ? 'diganti' : 'dibatalkan', ev); const lama = S.efek.find((e) => e.id === id && e.sasaran === ke && e.status === 'aktif'); if (lama) { lama.status = 'diganti'; lama.akhir = S.ke; } const e = {no: S.efek.length + 1, id, pemilik: s, sasaran: ke, mulai: S.ke, sampai: DU.kartu[id].lama, status: DU.kartu[id].lama === 'langsung' ? 'selesai' : 'aktif', akhir: DU.kartu[id].lama === 'langsung' ? S.ke : null}; S.efek.push(e); if (BENDERA[id]) S.sisi[ke].ef[BENDERA[id]] = true; return e; }
  function tutupE(S, e, status, ev) { e.status = status; e.akhir = S.ke; if (BENDERA[e.id]) S.sisi[e.sasaran].ef[BENDERA[e.id]] = false; if (e.id === 'palsu') { S.palsu = null; S.sisi[e.pemilik].tahu = null; } ev.push({e: 'efekUsai', s: e.pemilik, ke: e.sasaran, id: e.id, status}); }
  // efek satu putaran berakhir begitu giliran pemiliknya yang berikutnya selesai, juga kalau giliran itu dilewati. Urutannya menurut nomor
  function akhirGiliran(S, s, ev) { for (const e of S.efek) if (e.status === 'aktif' && e.sampai === 'putaran' && e.pemilik === s && e.mulai < S.ke) tutupE(S, e, 'selesai', ev); }
  // Market Manipulation: sasaran melihat warna acak yang tidak berhubungan dengan isi aslinya, pemiliknya melihat yang asli
  function segarSinyal(S) { S.palsu = null; for (const e of S.efek) if (e.id === 'palsu' && e.status === 'aktif') { S.palsu = S.mag.map(() => { const u = undi(S, 'sinyal'); return u < .4 ? 'h' : u < .54 ? 'e' : u < .6 ? 'm' : u < .92 ? 'k' : 'u'; }); S.sisi[e.sasaran].tahu = null; S.sisi[e.pemilik].tahu = S.mag.length ? [...S.mag] : null; } }

  function mulaiGiliran(S, s, ev) { const X = S.sisi[s]; S.ke++; X.ef.tahan = false; if (X.lewat > 0) { X.lewat = 0; for (const e of S.efek) if (e.status === 'aktif' && e.sampai === 'sekali' && e.sasaran === s) tutupE(S, e, 'dipakai', ev); ev.push({e: 'lewat', s}); akhirGiliran(S, s, ev); mulaiGiliran(S, lain(s), ev); return; } S.giliran = s; X.gil++; X.pakai = false; X.lagi = +(X.sifat === 'fomo' && X.gil % DU.sifat.fomo.tiap === 0); ev.push({e: 'giliran', s, lagi: X.lagi}); }
  function baru({seed = seedBaru(), p = {}, k = {}, tingkat = 'medium', mulai = 'p'} = {}) { const S = {v: 5, seed: String(seed), acak: {}, n: 0, ke: 0, mag: [], jml: 0, buka: [], duga: [], giliran: mulai, usai: null, pilih: null, otomatis: 0, efek: [], jam: null, palsu: null, suit: null, senjata: null, tingkat, sisi: {p: sisi(p), k: sisi(k)}}, ev = []; isi(S, ev); mulaiGiliran(S, mulai, ev); return {S, ev}; }

  const panas = (n) => 1 + Math.max(0, n - DU.panasMulai + 1) * DU.panas;
  // satu-satunya rumus damage. Dipakai mesin, lawan komputer, dan angka di tombol, jadi yang tertulis selalu sama dengan yang terjadi
  function damage(t, A, B, n = 1) { let d = {h: DU.hijau, e: DU.emas, m: DU.merah}[t]; if (!d) return 0; if (A.ef.sabar) d *= DU.sabar; if (A.ef.dobel) d *= DU.dobel; if (A.ef.psycho) d *= DU.sifat.naif.kali; if (A.ef.dendam) d *= DU.sifat.void.kali; if (A.ef.boost) d *= DU.kartu.boost.kali; if (A.ef.lemah) d *= DU.kartu.reduce.kali; return tertahan(Math.min(DU.maks, d * panas(n)), B); }
  // pertahanan: Head Shield menghapus semuanya, lalu Hold, lalu Stop Loss. Dipakai candle dan Volatile Bomb
  function tertahan(d, B) { if (B.ef.kebal) return 0; if (B.ef.tahan) d *= 1 - ((DU.buff[B.buff] || {}).tahan || DU.tahan); if (B.ef.lindung) d = Math.min(d, DU.lindung); return Math.max(1, Math.round(d)); }
  function alasan(S, a, s = S.giliran) { if (S.usai) return 'usai'; if (s !== S.giliran) return 'giliran'; const X = S.sisi[s]; if (S.pilih) { const q = S.pilih; return (q.koin ? a.j === 'koin' && ['angka', 'btc'].includes(a.id) : q.bebas ? a.j === 'bebas' && DU_BEBAS.includes(a.id) : q.suit ? a.j === 'suit' && DU_SUIT.includes(a.id) : q.ambil ? a.j === 'ambil' && Number.isInteger(a.i) && a.i >= 0 && a.i < S.jml : a.j === 'kartu' && [0, 1, 2].includes(a.i)) ? null : 'kartu'; } if (a.j === 'serang') return null; if (a.j === 'tahan' || a.j === 'hold') return X.akhir === a.j ? a.j === 'hold' ? 'beruntunH' : 'beruntun' : X.diam >= DU.diam ? 'harus' : null; if (a.j !== 'skill' || !DU.skill[a.id]) return 'salah'; if (X.pakai) return 'jatah'; if (X.skill[a.id] < 1) return 'habis'; if (a.id === 'pulih') return X.hp >= DU.hp ? 'penuh' : null; if (a.id === 'intip') return X.ef.sinyal ? 'sinyal' : X.tahu && X.tahu.length >= S.mag.length ? 'tahu' : null; return X.ef[a.id] ? 'aktif' : null; }
  function habis(S, q, ev) { if (S.sisi[q].hp > 0) return false; S.usai = lain(q); ev.push({e: 'usai', s: S.usai}); return true; }
  // yang terpicu sesudah HP seseorang berkurang: Balas Dendam dan Psycho Mode
  function terpicu(S, q, ev) { const Y = S.sisi[q]; if (Y.sifat === 'void' && !Y.ef.dendam) { Y.ef.dendam = true; ev.push({e: 'dendam', s: q}); } if (Y.sifat === 'naif' && !Y.ef.psycho && Y.hp <= DU.sifat.naif.batas) { Y.ef.psycho = true; ev.push({e: 'psycho', s: q}); } }
  // akibat satu candle. Dipisah supaya server dan penghitung langkah memakai urutan yang persis sama
  function kenai(S, s, t, ev) {
    const X = S.sisi[s], o = lain(s), Y = S.sisi[o]; if (t === 'u') return; if (t === 'k') { X.ef.sabar = X.ef.dobel = false; ev.push({e: 'kosong', s, w: S.senjata}); return; }
    const pol = damage(t, X, Y, S.n), d = Math.min(pol, Y.hp), kebal = Y.ef.kebal; Y.hp -= d; ev.push({e: 'kena', s, ke: o, t, w: S.senjata, d: pol, hp: Y.hp, tahan: Y.ef.tahan && !kebal, lindung: Y.ef.lindung && !kebal, kebal, dendam: X.ef.dendam}); X.ef.sabar = X.ef.dobel = X.ef.dendam = false; if (kebal) return; Y.ef.lindung = false;
    if (X.sifat === 'grit') { const h = Math.min(DU.hp - X.hp, Math.round(d * DU.sifat.grit.hisap)); if (h > 0) { X.hp += h; ev.push({e: 'hisap', s, d: h, hp: X.hp}); } } const u = (DU.buff[X.buff] || {}).hp; if (u && Y.hp > 0) { const h = Math.min(DU.hp - X.hp, u); if (h > 0) { X.hp += h; ev.push({e: 'untung', s, d: h, hp: X.hp}); } }
    if (!habis(S, o, ev)) terpicu(S, o, ev);
  }
  // satu candle keluar dari ruangnya. Candle yang terkunci keluar kosong kalau sasarannya sendiri yang menembak
  function tembakSatu(S, s, ev, oto) {
    const asli = S.mag.shift(); S.jml--; let macet = false; if (S.palsu) S.palsu.shift(); for (const Y of [S.sisi.p, S.sisi.k]) Y.tahu = Y.tahu && Y.tahu.length > 1 ? Y.tahu.slice(1) : null;
    if (S.jam) { if (S.jam.i === 0) { macet = S.jam.ke === s; S.jam = null; for (const e of S.efek) if (e.id === 'jam' && e.status === 'aktif') tutupE(S, e, macet ? 'dipakai' : 'hangus', ev); } else S.jam.i--; } const t = macet ? 'k' : asli; S.buka.push(macet ? '?' : t); S.duga = macet ? dugaHilang(S.duga) : dugaBuka(S.duga, t);
    const v = {e: 'tembak', s, t, w: S.senjata}; if (macet) v.macet = true; if (oto) v.oto = true; ev.push(v); if (t === 'u') { S.pilih = {s, L: tigaKartu(S)}; ev.push({e: 'ungu', s}); } else kenai(S, s, t, ev);
  }
  // Tiga kartu berbeda. Kartu berpeluang khusus diundi dulu: dibagi rata ke tiga tempat, jadi yang benar-benar didapat persis sebesar peluangnya. Sisanya sama rata
  function tigaKartu(S) { const B = DU_KARTU.filter((k) => DU.kartu[k].peluang == null), L = []; let u = undi(S, 'langka'); for (const k of DU_KARTU) { const q = (DU.kartu[k].peluang || 0) * 3; if (!q) continue; if (u >= 0 && u < q) { L.push(k); u = -1; } else if (u >= 0) u -= q; } for (let i = 0; L.length < 3; i++) { const j = i + Math.floor(undi(S, 'kartu') * (B.length - i)); [B[i], B[j]] = [B[j], B[i]]; L.push(B[i]); } if (u < 0) { const j = Math.floor(undi(S, 'langka') * 3); [L[0], L[j]] = [L[j], L[0]]; } return L; }
  // SATU KARTU, SATU AKIBAT. Semua yang mengubah HP lewat tertahan() dan habis(), sama seperti candle
  function terapkan(S, s, id, ev) {
    const o = lain(s), X = S.sisi[s], Y = S.sisi[o], K = DU.kartu[id], v = {e: 'efek', s, id}, beres = () => { v.hs = X.hp; v.hl = Y.hp; };
    pasangE(S, s, id, ['boost', 'shield', 'barrel', 'wild', 'allin', 'shuffle', 'flip', 'hati', 'koin'].includes(id) ? s : id === 'swan' ? 'semua' : o, ev); ev.push(v);
    if (id === 'skip') Y.lewat = 1; else if (id === 'barrel') { X.lewat = 1; S.otomatis = K.tembak; }
    else if (id === 'bomb') { v.kebal = Y.ef.kebal; v.tahan = Y.ef.tahan && !v.kebal; v.lindung = Y.ef.lindung && !v.kebal; v.d = tertahan(K.hp, Y); Y.hp -= Math.min(v.d, Y.hp); if (!v.kebal) Y.ef.lindung = false; beres(); if (v.d && !habis(S, o, ev)) terpicu(S, o, ev); return; }
    else if (id === 'swan') X.hp = Y.hp = Math.max(1, Math.round((X.hp + Y.hp) / 2));   // HP penuh keduanya sama, jadi rata-rata persennya sama dengan rata-rata HP-nya
    else if (id === 'jam') { S.jam = {i: Math.floor(undi(S, 'jam') * S.mag.length), ke: o}; v.i = S.jam.i; v.ke = o; }
    else if (id === 'shuffle') v.L = acakMag(S);
    else if (id === 'palsu') segarSinyal(S);
    else if (id === 'flip') { const C = S.mag.map((t, i) => t === 'h' || t === 'k' ? i : -1).filter((i) => i >= 0); v.n = Math.min(K.emas, C.length); for (let i = 0; i < v.n; i++) { const j = i + Math.floor(undi(S, 'flip') * (C.length - i)); [C[i], C[j]] = [C[j], C[i]]; S.mag[C[i]] = 'e'; } S.duga = dugaEmas(S.duga, v.n); X.tahu = Y.tahu = null; X.isi = Y.isi = false; segarSinyal(S); }
    else if (id === 'allin') v.koin = K.koin; else if (id === 'hati') { v.d = Math.min(K.hp, DU.hp - X.hp); X.hp += v.d; } else if (id === 'koin') S.pilih = {s, koin: true}; else if (id === 'wild') { S.pilih = {s, wild: true, L: [...K.L]}; }
    beres();
  }
  // FLIP COIN. Koinnya jujur, 50 banding 50. Tebakan yang tepat menyalakan akibat sisi itu, tebakan yang meleset tidak mengubah apa pun
  function lempar(S, s, tebak, ev) { const hasil = undi(S, 'koin') < .5 ? 'angka' : 'btc', angka = 1 + Math.floor(undi(S, 'koin') * DU.kartu.koin.angka); S.pilih = null; ev.push({e: 'koin', s, tebak, hasil, angka}); if (tebak !== hasil) { lanjut(S, s, ev); return; } if (hasil === 'angka') { S.pilih = {s, bebas: true}; return; } penentuan(S, s, ev); }
  // BABAK PENENTUAN: HP keduanya tinggal 1, semua efek dan pelindung lepas, enam candle baru, lalu suit. Pemenangnya mengambil satu candle dan langsung menembak. Kalau kosong, suit lagi
  function penentuan(S, s, ev) {
    for (const e of S.efek) if (e.status === 'aktif') tutupE(S, e, 'hangus', ev); S.jam = null; S.otomatis = 0; for (const X of [S.sisi.p, S.sisi.k]) { X.hp = 1; X.lewat = 0; X.lagi = 0; X.ef.tahan = X.ef.lindung = X.ef.sabar = X.ef.dobel = false; } ev.push({e: 'penentuan', s}); S.n++; pasangMag(S, susun(S, DU.penentu), ev, S.senjata, [[...DU.penentu, 1]]); for (const q of [s, lain(s)]) terpicu(S, q, ev); S.suit = {dari: s, p: null, k: null}; S.pilih = {s, suit: true}; S.giliran = s;
  }
  const MENANG = {batu: 'gunting', gunting: 'kertas', kertas: 'batu'};
  function suit(S, s, id, ev) { const q = S.suit; q[s] = id; if (!q[lain(s)]) { S.giliran = lain(s); S.pilih = {s: lain(s), suit: true}; ev.push({e: 'suitSiap', s}); return; } const m = q.p === q.k ? null : MENANG[q.p] === q.k ? 'p' : 'k'; ev.push({e: 'suit', p: q.p, k: q.k, m}); q.p = q.k = null; S.giliran = m || q.dari; S.pilih = m ? {s: m, ambil: true} : {s: q.dari, suit: true}; }
  function ambil(S, s, i, ev) { const [t] = S.mag.splice(i, 1); S.jml--; S.buka.push(t); S.duga = dugaBuka(S.duga, t); S.pilih = null; for (const Y of [S.sisi.p, S.sisi.k]) Y.tahu = null; ev.push({e: 'ambil', s, i}, {e: 'tembak', s, t, w: S.senjata, ambil: true}); kenai(S, s, t, ev); if (S.usai) return; S.giliran = S.suit.dari; S.pilih = {s: S.suit.dari, suit: true}; }
  // sisa giliran: tembakan Double Barrel yang belum keluar, magasin baru kalau habis, lalu tembakan tambahan atau giliran berpindah
  function lanjut(S, s, ev) {
    while (S.otomatis > 0 && !S.usai && !S.pilih && S.mag.length) { S.otomatis--; tembakSatu(S, s, ev, true); } if (S.usai || S.pilih) return; S.otomatis = 0; if (!S.mag.length) isi(S, ev);
    const X = S.sisi[s]; if (X.lagi > 0) { X.lagi--; X.pakai = false; ev.push({e: 'lagi', s}); } else { akhirGiliran(S, s, ev); mulaiGiliran(S, lain(s), ev); }
  }
  function jalan(S, a) {
    const z = alasan(S, a); if (z) return {sah: false, alasan: z, ev: []}; const s = S.giliran, X = S.sisi[s], ev = [];
    if (a.j === 'skill') { X.skill[a.id]--; X.pakai = true; const v = {e: 'skill', s, id: a.id}; ev.push(v); if (a.id === 'pulih') { v.d = Math.min(DU.pulih, DU.hp - X.hp); X.hp += v.d; v.hp = X.hp; } else if (a.id === 'intip') { X.isi = true; if (s === 'p') v.lihat = [...S.mag]; ev.push({e: 'acak', s, L: acakMag(S)}); const n = s === 'k' ? (DU.tingkat[S.tingkat] || DU.tingkat.medium).ingat : 0; if (n && !X.tahu) X.tahu = S.mag.slice(0, n); } else X.ef[a.id] = true; return {sah: true, ev}; }
    if (a.j === 'koin') { lempar(S, s, a.id, ev); return {sah: true, ev}; } if (a.j === 'suit') { suit(S, s, a.id, ev); return {sah: true, ev}; } if (a.j === 'ambil') { ambil(S, s, a.i, ev); return {sah: true, ev}; }
    if (a.j === 'bebas') { S.pilih = null; ev.push({e: 'kartu', s, id: a.id, bebas: true}); terapkan(S, s, a.id, ev); lanjut(S, s, ev); return {sah: true, ev}; }
    if (a.j === 'kartu') { const w = S.pilih.wild, L = S.pilih.L, id = L[a.i]; S.pilih = null; ev.push({e: 'kartu', s, i: a.i, L: [...L], id, ...(w ? {wild: true} : {})}); if (!S.mag.length) isi(S, ev); terapkan(S, s, id, ev); lanjut(S, s, ev); return {sah: true, ev}; }
    X.akhir = a.j; X.diam = a.j === 'serang' ? 0 : X.diam + 1;
    // HOLD: giliran dilewati tanpa menembak dan tanpa berlindung. Candle-nya tidak dibuka
    if (a.j === 'hold') { const d = holdHp(X); X.hp += d; X.lagi = 0; ev.push({e: 'hold', s, d, hp: X.hp}); akhirGiliran(S, s, ev); mulaiGiliran(S, lain(s), ev); return {sah: true, ev}; }
    if (a.j === 'tahan') { X.ef.tahan = X.ef.sabar = true; X.lagi = 0; ev.push({e: 'tahan', s}); akhirGiliran(S, s, ev); mulaiGiliran(S, lain(s), ev); return {sah: true, ev}; }
    tembakSatu(S, s, ev); lanjut(S, s, ev); return {sah: true, ev};
  }
  const semua = (S) => S.pilih ? S.pilih.koin ? ['angka', 'btc'].map((id) => ({j: 'koin', id})) : S.pilih.bebas ? DU_BEBAS.map((id) => ({j: 'bebas', id})) : S.pilih.suit ? DU_SUIT.map((id) => ({j: 'suit', id})) : S.pilih.ambil ? Array.from({length: S.jml}, (_, i) => ({j: 'ambil', i})) : [0, 1, 2].map((i) => ({j: 'kartu', i})) : [{j: 'serang'}, {j: 'tahan'}, {j: 'hold'}, ...DU_SKILL.map((id) => ({j: 'skill', id}))].filter((a) => !alasan(S, a));
  // isi yang paling mungkin, dihitung dari resep magasin dan candle yang sudah keluar. Hanya memakai yang memang dilihat kedua pihak
  // DUGAAN ISI: daftar kemungkinan [hijau, emas, kosong, ungu, merah, bobot]. Hanya diperbarui dari yang dilihat kedua pihak, termasuk candle yang keluar terkunci dan Trend Flip
  const rapat = (D) => { const M = new Map(); for (const [h, e, k, u, m, w] of D) { if (w <= 0) continue; const c = `${h},${e},${k},${u},${m}`; M.set(c, (M.get(c) || 0) + w); } let W = 0; for (const w of M.values()) W += w; return [...M].map(([c, w]) => [...c.split(',').map(Number), w / W]); };
  const dugaBaru = (w) => rapat(DU.senjata[w].isi.map((L) => [...L, 1])), isiD = (q) => q[0] + q[1] + q[2] + q[3] + q[4];
  function dugaBuka(D, t) { const i = JENIS.indexOf(t); return rapat(D.map((q) => { const n = isiD(q), r = [...q]; r[5] *= n ? q[i] / n : 0; r[i]--; return r; })); }
  const dugaHilang = (D) => rapat(D.flatMap((q) => { const n = isiD(q); return [0, 1, 2, 3, 4].map((i) => { const r = [...q]; r[5] *= n ? q[i] / n : 0; r[i]--; return r; }); }));
  const dugaEmas = (D, m) => { for (let z = 0; z < m; z++) D = rapat(D.flatMap((q) => { const n = q[0] + q[2]; return n ? [0, 2].map((i) => { const r = [...q]; r[5] *= q[i] / n; r[i]--; r[1]++; return r; }) : [q]; })); return D; };
  function taksir(S) { const r = NOL(); for (const q of S.duga) for (let i = 0; i < 5; i++) r[i] += q[i] * q[5]; return S.duga.length ? r : [S.jml / 2, 0, S.jml / 2, 0, 0]; }
  // yang boleh dilihat satu pihak: isi yang sudah dibuka Market Scan-nya sendiri atau taksirannya, dan candle terdepan yang memang ia ketahui
  function pandang(S, s) { const c = (X) => ({...X, skill: {...X.skill}, ef: {...X.ef}, tahu: null}), X = S.sisi[s], q = X.ef.sinyal ? S.palsu : X.tahu; return {n: S.n, sisa: X.isi || (!X.ef.sinyal && q && q.length === S.mag.length) ? hitung(S.mag) : taksir(S), A: c(X), B: c(S.sisi[lain(s)]), tahu: q && q.length ? [...q] : null, jam: S.jam ? {i: S.jam.i, A: S.jam.ke === s} : null, lawan: false}; }
  const jumlah = isiD, peluang = (O) => { if (O.jam && O.jam.A && O.jam.i === 0) return {h: 0, e: 0, k: 1, u: 0, m: 0}; if (O.tahu) { const t = O.tahu[0]; return {h: +(t === 'h'), e: +(t === 'e'), k: +(t === 'k'), u: +(t === 'u'), m: +(t === 'm')}; } const n = jumlah(O.sisa) || 1; return {h: O.sisa[0] / n, e: O.sisa[1] / n, k: O.sisa[2] / n, u: O.sisa[3] / n, m: O.sisa[4] / n}; }, kenaP = (O) => { const P = peluang(O); return P.h + P.e + P.m; };

  // PENGHITUNG LANGKAH. Hanya memakai pandang(), jadi lawan komputer tidak bisa mengintip
  const HARGA = {intip: 5, dobel: 9, lindung: 10, pulih: 16}, RATA = [1.4, .57, 2.05, 1, .33], UNGU = 7;
  const modal = (X) => X.hp + DU_SKILL.reduce((a, k) => a + X.skill[k] * HARGA[k], 0) + (X.ef.sabar ? 5 : 0) + (X.ef.dobel ? 9 : 0) + (X.ef.lindung ? 9 : 0) + (X.ef.dendam ? 5 : 0) + (X.ef.psycho ? 6 : 0) + (X.ef.boost ? 7 : 0) + (X.ef.kebal ? 12 : 0) - (X.ef.lemah ? 7 : 0) - X.lewat * 12;
  const salin = (X) => ({...X, skill: X.skill, ef: {...X.ef}});
  function tembakN(O, t, dalam) {
    const S = {n: O.n, usai: null, sisi: {p: salin(O.A), k: salin(O.B)}}, b = t === 'u' ? UNGU : 0, macet = O.jam && O.jam.A && O.jam.i === 0; kenai(S, 'p', t, []); if (S.usai) return 130 + S.sisi.p.hp * .2; const m = jumlah(O.sisa) - 1; let r = O.sisa.map((x, i) => Math.max(0, x - (!macet && JENIS[i] === t))), n = O.n, q = O.tahu && O.tahu.length > 1 ? O.tahu.slice(1) : null, jam = O.jam && O.jam.i > 0 ? {...O.jam, i: O.jam.i - 1} : null; const v = jumlah(r); if (m < .5 || !v) { n++; r = RATA; q = jam = null; } else r = r.map((x) => x * m / v);
    if (S.sisi.p.lagi > 0) { const A = S.sisi.p; A.lagi--; return b + nilaiO({n, sisa: r, A, B: S.sisi.k, tahu: q, jam, lawan: O.lawan}, dalam); } return b - ganti({n, sisa: r, A: S.sisi.p, B: S.sisi.k, tahu: q, jam, lawan: O.lawan}, dalam);
  }
  // giliran berpindah: efek satu putaran milik yang baru selesai jalan ikut berakhir, dan giliran yang dilewati dilompati
  const usaiE = (X) => { const Y = salin(X); Y.ef.boost = Y.ef.kebal = Y.ef.lemah = false; return Y; }, mulaiE = (X) => { const Y = salin(X); Y.ef.tahan = false; Y.gil++; Y.lagi = +(Y.sifat === 'fomo' && Y.gil % DU.sifat.fomo.tiap === 0); return Y; };
  function ganti(O, dalam, segar) { const A = segar ? O.A : usaiE(O.A), jam = O.jam ? {...O.jam, A: !O.jam.A} : null; if (O.B.lewat > 0) return -nilaiO({...O, A: mulaiE(A), B: {...usaiE(O.B), lewat: 0}}, dalam - 1); return nilaiO({n: O.n, sisa: O.sisa, A: mulaiE(O.B), B: A, tahu: O.tahu, jam, lawan: !O.lawan}, dalam - 1); }
  const vSerang = (O, d) => { const P = peluang(O); return (P.h ? P.h * tembakN(O, 'h', d) : 0) + (P.e ? P.e * tembakN(O, 'e', d) : 0) + (P.m ? P.m * tembakN(O, 'm', d) : 0) + (P.k ? P.k * tembakN(O, 'k', d) : 0) + (P.u ? P.u * tembakN(O, 'u', d) : 0); }, vTahan = (O, d) => { const A = salin(O.A); A.ef.tahan = A.ef.sabar = true; A.akhir = 'tahan'; A.diam++; A.lagi = 0; return -ganti({...O, A}, d); };
  // yang sudah kita intip belum tentu diketahui lawan, jadi lawan dianggap menyerang seperti biasa
  function nilaiO(O, d) { if (d <= 0) return modal(O.A) - modal(O.B); const a = {...O, A: {...O.A, akhir: 'serang', diam: 0}}, v = vSerang(a, d); return O.A.akhir === 'tahan' || O.A.diam >= DU.diam || (O.lawan && O.tahu) ? v : Math.max(v, vTahan(O, d)); }
  function nilaiAksi(O, a, d) { if (a.j === 'serang') return vSerang({...O, A: {...O.A, akhir: 'serang', diam: 0}}, d); if (a.j === 'tahan') return vTahan(O, d); const A = salin(O.A), n = jumlah(O.sisa); if (a.j === 'hold') { A.hp += holdHp(A); A.akhir = 'hold'; A.diam++; A.lagi = 0; return -ganti({...O, A}, d); } A.skill = {...A.skill, [a.id]: A.skill[a.id] - 1}; if (a.id === 'pulih') A.hp = Math.min(DU.hp, A.hp + DU.pulih); else if (a.id !== 'intip') A.ef[a.id] = true; return nilaiO({...O, A}, d) + (a.id === 'intip' ? O.tahu ? -3 : Math.min(8, n * 2 - 2) : 0); }
  // koin: Bitcoin hanya dipilih kalau sedang jauh tertinggal, karena babak penentuan 50 banding 50. Suit dan candle: benar-benar acak, pilihan pemain tidak pernah dibaca
  function pilihN(S, s, T, acak) {
    const q = S.pilih, X = S.sisi[s], Y = S.sisi[lain(s)], A = semua(S), sembarang = () => A[Math.floor(acak() * A.length)]; if (q.suit || q.ambil || acak() < T.asal) return sembarang(); if (q.koin) return {j: 'koin', id: X.hp <= 30 && Y.hp - X.hp >= 25 ? 'btc' : 'angka'};
    const N = {bomb: Y.ef.kebal ? 0 : Math.min(40, Y.hp) + (tertahan(DU.kartu.bomb.hp, Y) >= Y.hp ? 90 : 0), hati: Math.min(35, DU.hp - X.hp) * (X.hp <= 40 ? 1.5 : 1), shield: X.hp <= 40 ? 34 : 20, skip: 24, boost: 19, reduce: 17, barrel: kenaP(pandang(S, s)) * 44, flip: 16, palsu: 13, wild: 24, jam: 10, shuffle: 2}; return A.map((a) => ({a, v: (N[a.id] || 0) + (acak() - .5) * T.acau})).sort((x, y) => y.v - x.v)[0].a;
  }
  function pikir(S, s = S.giliran, acak = () => undi(S, 'pikir')) { const T = DU.tingkat[S.tingkat] || DU.tingkat.medium; if (S.pilih && !S.pilih.L) return pilihN(S, s, T, acak); if (S.pilih) { const L = S.pilih.L; if (!S.pilih.wild || acak() < T.asal) return {j: 'kartu', i: Math.floor(acak() * 3)}; const O = pandang(S, s), V = L.map((id, i) => { const Q = {...O, A: salin(O.A), B: salin(O.B)}; if (id === 'boost') Q.A.ef.boost = true; else if (id === 'shield') Q.A.ef.kebal = true; else Q.B.lewat = 1; return [i, -ganti(Q, T.dalam, true) + (acak() - .5) * T.acau]; }); return {j: 'kartu', i: V.sort((x, y) => y[1] - x[1])[0][0]}; } const B = semua(S).filter((a) => a.id !== 'intip' || !(S.sisi[s].tahu || S.sisi[s].isi)), L = B.filter((a) => (a.j !== 'skill' && a.j !== 'hold') || acak() < T.skill); if (acak() < T.asal) return L[Math.floor(acak() * L.length)]; const O = pandang(S, s); return L.map((a) => ({a, v: nilaiAksi(O, a, T.dalam) + (acak() + acak() - 1) * T.acau})).sort((x, y) => y.v - x.v)[0].a; }
  // mutu keputusan pemain: dibandingkan dengan langkah terbaik dari informasi yang sama. Hasil acaknya tidak dilihat
  function mutu(S, a) { const O = pandang(S, S.giliran), V = semua(S).map((x) => [x, nilaiAksi(O, x, 3)]), maks = Math.max(...V.map((x) => x[1])), v = V.find(([x]) => x.j === a.j && x.id === a.id); return {ok: !!v && maks - v[1] <= 6, selisih: v ? maks - v[1] : 99}; }
  const terbaik = (S) => { const O = pandang(S, S.giliran); return semua(S).map((a) => ({a, v: nilaiAksi(O, a, 3)})).sort((x, y) => y.v - x.v)[0].a; };
  return {baru, jalan, alasan, semua, pandang, taksir, peluang, kenaP, damage, pikir, mutu, terbaik, undi, sidik, lain, seedBaru, panas, pasangMag, mulaiGiliran, nilaiAksi, acakMag, terapkan, tigaKartu, tertahan, penentuan, dugaBaru};
})();
