// Arcade: ruang latihan. Tidak ada uang, yang dinilai kebiasaannya.
const gambarFile = (n) => { const i = new Image(); i.src = `img/${n}.webp`; return i; };
const acak = (a) => a[Math.floor(Math.random() * a.length)];
let LATIH = null; const muatLatih = async () => { if (!LATIH) { const r = await fetch('latihan.json'); LATIH = lengkapi((await r.json()).map(([t, o, h, l, c]) => ({t, o, h, l, c}))); } return LATIH; };
const lengkapi = (d) => { let a = d[0].c, b = d[0].c, atr = d[0].h - d[0].l; d.forEach((x, i) => { a += (x.c - a) * 2 / 21; b += (x.c - b) * 2 / 51; const p = i ? d[i - 1].c : x.o; atr += (Math.max(x.h, p) - Math.min(x.l, p) - atr) / 14; x.e20 = a; x.e50 = b; x.atr = atr; }); return d; };

let aktif = null; // {nama, henti}
const isiPanggung = () => $('#isi-game');
function mulaiGame(nama) {
  hentikanGame(); if (!GAME[nama]) return;
  semua('#lobi', (e) => { e.hidden = true; }); semua('#panggung', (e) => { e.hidden = false; e.dataset.game = nama; }); semua('#nama-game', (e) => { e.textContent = GAME[nama].nama; });
  document.body.classList.add('main'); hitungU(`main_${nama}`); tutupLaci(); papan([]); aktif = {nama, henti: () => {}}; ({arena: gameArena, breaker: gameBreaker, stack: gameStack, match: gameMatch, pong: gamePong, maze: gameMaze, riskroket: gameRiskRocket, escape: gameEscape, rush: gameRush, defend: gameDefend, tambang: gameTambang, rolet: gameRoulette, mesin: gameMesin, roket: gameRoket, level: gameLevel, tebak: gameTebak, kuis: gameKuis, detektif: gameDetektif})[nama](); $('#panggung').scrollIntoView({block: 'start', behavior: tenang ? 'auto' : 'smooth'});
}
function hentikanGame() { if (aktif) { aktif.henti(); aktif = null; } }
function keLobi() { hentikanGame(); document.body.classList.remove('main'); isiPanggung().replaceChildren(); semua('#panggung', (e) => { e.hidden = true; }); semua('#lobi', (e) => { e.hidden = false; dash.gambarDi(e); }); }
semua('[data-lobi]', (b) => b.addEventListener('click', keLobi));
semua('[data-main]', (b) => b.addEventListener('click', () => mulaiGame(b.dataset.main)));
document.addEventListener('gx-bagian', (ev) => { if (ev.detail !== 'arcade' && aktif) keLobi(); });
const papan = (xs) => semua('#papan', (p) => p.replaceChildren(...xs.map(([n, v]) => { const s = el('span', n); s.append(el('b', String(v))); return s; })));
const kait = (fn) => { const h = (ev) => { if (ev.target.closest && ev.target.closest('textarea, input')) return; fn(ev); }; document.addEventListener('keydown', h); const l = aktif.henti; aktif.henti = () => { l(); document.removeEventListener('keydown', h); }; };
const tunda = (fn, ms) => { const a = aktif, i = setTimeout(() => { if (aktif === a) fn(); }, ms); return i; };

// akhir permainan: simpan XP, nilai, dan rekor
function catatHasil(n, {skor, nilai, xp, rinci = []}) {
  const a = GX.arcade, lama = (a.terbaik || {})[n] ?? null, rekor = lama === null || skor > lama;
  const kS = {roket: 'tenang', pong: 'tenang', breaker: 'chart', match: 'chart', maze: 'sabar', stack: 'disiplin', riskroket: 'risiko', escape: 'risiko', rush: 'tenang', defend: 'risiko', tambang: 'tenang', rolet: 'risiko'}[n]; if (kS) { statCatat(kS, nilai, n); statCatat(kS, nilai, n); } if (n === 'kuis') { const b = +(rinci[0] || [])[1] || 0, x = +(rinci[1] || [])[1] || 0; if (b + x > 3) [0, 1, 2, 3].forEach(() => statCatat('tahu', b / (b + x), 'kuis')); } const tk0 = tingkat().no, koin = hadiahGame(n, skor, nilai); catatHari('x', xp); GX.arcade = {...a, xp: (a.xp || 0) + xp, terbaik: {...a.terbaik, [n]: rekor ? skor : lama}, main: {...a.main, [n]: ((a.main || {})[n] || 0) + 1}, nilai: {...a.nilai, [n]: nilai}, terakhir: Date.now()};
  GX.simpan('arcade', GX.arcade); if (tingkat().no > tk0) naikRank(tingkat().no); else if (nilai >= .6) setTimeout(() => hujanKoin(rekor ? 24 : 12), 420); return {rekor, lama, koin};
}
function selesai({skor, nilai, xp, judul, pesan, rinci = []}) {
  const n = aktif.nama, {rekor, lama, koin} = catatHasil(n, {skor, nilai, xp, rinci}); hentikanGame(); dash.segar(); suasana(nilai >= .6 ? 'senang' : 'santai');
  const k = el('div', null, 'hasil'), p = el('img'); p.src = `img/${rekor && nilai >= .6 ? 'mahkota' : nilai >= .5 ? 'bintang' : 'koin'}.webp`; p.alt = '';
  const dl = el('dl', null, 'led'); rinci.concat([['Score', skor], ['Your record', rekor ? skor : lama], ['XP earned', `+${xp}`], ['GenCoin earned', koin ? `+${koin}` : 'Not yet, go for the next medal']]).forEach(([x, y]) => { const d = el('div'); d.append(el('dt', x), el('dd', String(y))); dl.append(d); });
  const b = el('div', null, 'btns'), u = el('button', 'Play again', 'pill'), t = el('button', 'Discuss with GEN', 'pill alt'), l = el('button', 'Other games', 'pill alt'); [u, t, l].forEach((x) => { x.type = 'button'; }); u.addEventListener('click', () => mulaiGame(n)); l.addEventListener('click', keLobi);
  t.addEventListener('click', () => { buka_tab('agen'); tanya(`I just played ${GAME[n].nama}. ${rinci.map(([x, y]) => `${x}: ${y}`).join(', ')}, score ${skor}. What should I improve?`); });
  b.append(u, t, l); const w = el('div'); { const mg = mentorGame(n, nilai); w.append(el('h3', judul), el('p', pesan), ...(mg ? [barisMentor(mg)] : []), dl, b); } k.append(p, w); isiPanggung().replaceChildren(k); papan([]); (nilai >= .5 ? nadaBenar : nadaSalah)(); u.focus({preventScroll: true});
}

// 4. Berburu Level: tancapkan pin di level yang paling sering memantul
const PIN = ['...#####...', '..#rrrrr#..', '.#rwwrrrr#.', '#rwwrrrrrr#', '#rwr###rrr#', '#rr##b##rr#', '#rr#BBBBBB#rr#', '#rr##b##rr#', '#rrr###rrr#', '.#rrrrrrr#.', '.#rrrrrrr#.', '..#rrrrr#..', '..#rrrrr#..', '...#rrr#...', '...#rrr#...', '....#r#....', '....#r#....', '.....#.....'];
const AWAN = ['.....####.......', '...########..##.', '..##########.###', '.###############', '################'];
async function gameLevel() {
  const d = await muatLatih(); if (!aktif || aktif.nama !== 'level') return;
  const RONDE = 6, N = 46, akar = isiPanggung(), ket = el('p', null, 'ket'), kotak = el('div', null, 'arena pixel'), cv = el('canvas'), lanjut = el('button', 'Next level', 'pill'); lanjut.type = 'button'; lanjut.hidden = true; cv.tabIndex = 0; cv.setAttribute('role', 'slider'); cv.setAttribute('aria-label', 'Pin height'); kotak.append(cv); akar.replaceChildren(ket, kotak, lanjut); const x2 = cv.getContext('2d');
  let no = 0, total = 0, tepat = 0, s = null, pin = null, kunci = false, raf = 0, W = 0, H = 0, u = 4, jatuh = 0; const dipakai = [];
  const cari = () => { for (let k = 0; k < 4000; k++) { const i = 20 + Math.floor(Math.random() * (d.length - N - 20)); if (dipakai.some((z) => Math.abs(z - i) < 14)) continue; const jenis = Math.random() < .5 ? 'support' : 'resistance', w = d.slice(i, i + N), atr = d3.mean(w, (v) => v.h - v.l), t = []; for (let j = 2; j < N - 2; j++) { const f = jenis === 'support' ? w[j].l : -w[j].h; if ([1, 2].every((q) => f <= (jenis === 'support' ? w[j - q].l : -w[j - q].h) && f <= (jenis === 'support' ? w[j + q].l : -w[j + q].h))) t.push({j, v: Math.abs(f)}); } const kel = t.map((a) => t.filter((b) => Math.abs(a.v - b.v) < atr * .4)).sort((a, b) => b.length - a.length); if (kel[0] && kel[0].length >= 3 && (!kel.find((q) => q.length === kel[0].length && Math.abs(d3.mean(q, (z) => z.v) - d3.mean(kel[0], (z) => z.v)) > atr))) { const level = d3.mean(kel[0], (z) => z.v), tembus = w.filter((v) => jenis === 'support' ? v.c < level - atr * .3 : v.c > level + atr * .3).length; if (tembus > (k < 2500 ? 3 : 7)) continue; dipakai.push(i); return {w, jenis, atr, level, sentuh: kel[0]}; } } return null; };
  const ukur2 = () => { W = kotak.clientWidth; H = Math.round(Math.max(340, Math.min(480, W * .56))); u = W < 560 ? 3 : 4; cv.width = Math.floor(W / u); cv.height = Math.floor(H / u); cv.style.height = `${H}px`; gambar(); };
  const skY = () => { const lo = d3.min(s.w, (v) => v.l), hi = d3.max(s.w, (v) => v.h), m = (hi - lo) * .1; return d3.scaleLinear([lo - m, hi + m], [cv.height - 26, 12]); };
  const sprite = (p, x, y, w, k = 1) => p.forEach((b, j) => [...b].forEach((c, i) => { if (w[c]) { x2.fillStyle = w[c]; x2.fillRect(Math.round(x + i * k), Math.round(y + j * k), k, k); } }));
  function gambar() {
    if (!s) return; const w = cv.width, h = cv.height, y = skY(), lb = (w - 6) / N; const biru = ['#0B5BE8', '#0F78F2', '#1592FA', '#1BA9FF', '#3BBBFF']; biru.forEach((c, i) => { x2.fillStyle = c; x2.fillRect(0, Math.floor(i * h / 5), w, Math.ceil(h / 5)); });
    [[.04, .1, 2], [.76, .05, 2], [.5, .2, 1], [.88, .42, 1]].forEach(([a, b, k]) => sprite(AWAN, a * w, b * h, {'#': '#EAF6FF'}, k)); x2.fillStyle = '#060B14'; x2.fillRect(0, h - 16, w, 16); x2.fillStyle = '#23D783'; x2.fillRect(0, h - 16, w, 2); for (let i = 0; i < w; i += 23) { x2.fillStyle = i % 2 ? '#1F6BFF' : '#3A4660'; x2.fillRect(i, h - 11, 14, 2); x2.fillRect(i + 9, h - 6, 18, 2); }
    s.w.forEach((v, i) => { const X = Math.round(3 + i * lb), b = Math.max(2, Math.round(lb) - 1), naik = v.c >= v.o; x2.fillStyle = '#04102B'; x2.fillRect(X + Math.floor(b / 2), Math.round(y(v.h)), 1, Math.max(1, Math.round(y(v.l) - y(v.h)))); const a = Math.round(y(Math.max(v.o, v.c))), t = Math.max(1, Math.round(Math.abs(y(v.o) - y(v.c)))); x2.fillStyle = '#04102B'; x2.fillRect(X - 1, a - 1, b + 2, t + 2); x2.fillStyle = naik ? '#22D480' : '#FF2432'; x2.fillRect(X, a, b, t); });
    if (kunci) { const Y = Math.round(y(s.level)); x2.fillStyle = '#22D480'; for (let i = 0; i < w; i += 6) x2.fillRect(i, Y - 1, 4, 2); s.sentuh.forEach((q) => { const X = Math.round(3 + q.j * lb + lb / 2), Z = Math.round(y(q.v)); x2.strokeStyle = '#FFFFFF'; x2.lineWidth = 1; x2.strokeRect(X - 4.5, Z - 4.5, 9, 9); }); }
    if (pin !== null) { const Y = y(pin); x2.fillStyle = '#FFFFFF'; for (let i = 0; i < w; i += 5) x2.fillRect(i, Math.round(Y), 2, 1); const px = Math.round(w * .5) - 11; x2.fillStyle = '#04102B'; x2.fillRect(px + 3, Math.round(Y) - 1, 16, 3); sprite(PIN, px, Y - 36 - jatuh, {'#': '#060B2B', r: '#FF1F2D', w: '#FFFFFF', b: '#1BA9FF'}, 2); }
  }
  const hud = () => papan([['Round', `${no}/${RONDE}`], ['Score', total], ['Exact', tepat]]);
  function ronde() { if (no >= RONDE) return selesai({skor: total, nilai: total / RONDE / 100, xp: Math.round(total / 8), judul: tepat >= 4 ? 'Sharp eyes' : 'Your level was still off', pesan: 'A strong level is not the most extreme price, but an area that is touched and rejected many times.', rinci: [['Pins on target', `${tepat} of ${RONDE}`], ['Average', `${Math.round(total / RONDE)} of 100`]]}); s = cari(); if (!s) return keLobi(); no++; kunci = false; pin = d3.mean(s.w, (v) => v.c); lanjut.hidden = true; ket.textContent = `Slide the pin to the ${s.jenis} that bounces most often, then tap to place it.`; hud(); ukur2(); cv.focus({preventScroll: true}); }
  function tancap() { if (kunci) return; kunci = true; const j = Math.abs(pin - s.level) / s.atr, n = Math.round(Math.max(0, Math.min(100, 100 - (j - .2) * 62))); total += n; if (n >= 75) tepat++; puji(n >= 50, {tema: 'chart', kecil: true, game: 'level'}); ket.textContent = `${n} points. The strongest ${s.jenis === 'support' ? 'Support' : 'Resistance'} is at the bright dashed line, touched ${s.sentuh.length} times. Your pin was ${j < .2 ? 'right there' : `off by ${j.toFixed(1)} times the average candle height`}.`; lanjut.textContent = no >= RONDE ? 'See result' : 'Next level'; lanjut.hidden = false; hud(); jatuh = tenang ? 0 : 26; const f = () => { jatuh = Math.max(0, jatuh - 4); gambar(); if (jatuh) raf = requestAnimationFrame(f); }; f(); lanjut.focus({preventScroll: true}); }
  const pindah = (ev) => { if (kunci || !s) return; const b = cv.getBoundingClientRect(), y = skY(), v = y.invert((ev.clientY - b.top) / b.height * cv.height); pin = Math.max(y.domain()[0], Math.min(y.domain()[1], v)); gambar(); }; let sentuh = false;
  cv.addEventListener('pointerdown', (ev) => { sentuh = true; cv.setPointerCapture(ev.pointerId); pindah(ev); }); cv.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse' || sentuh) pindah(ev); }); cv.addEventListener('pointerup', () => { if (sentuh) { sentuh = false; tancap(); } }); cv.addEventListener('pointercancel', () => { sentuh = false; });
  cv.addEventListener('keydown', (ev) => { const a = {ArrowUp: 1, ArrowDown: -1}[ev.key]; if (a && !kunci) { ev.preventDefault(); const y = skY(); pin = Math.max(y.domain()[0], Math.min(y.domain()[1], pin + a * s.atr * .12)); gambar(); } if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tancap(); } });
  lanjut.addEventListener('click', ronde); const ro = new ResizeObserver(() => { if (Math.abs(kotak.clientWidth - W) > 1) ukur2(); }); ro.observe(kotak); const l = aktif.henti; aktif.henti = () => { l(); cancelAnimationFrame(raf); ro.disconnect(); }; ronde();
}

// lobi: seni pixel dan rekor
semua('canvas[data-pixel]', (cv) => { const x = cv.getContext('2d'), w = cv.width = 120, h = cv.height = 78; const S2 = (p, X, Y, c, k = 1) => p.forEach((b, j) => [...b].forEach((q, i) => { if (c[q]) { x.fillStyle = c[q]; x.fillRect(X + i * k, Y + j * k, k, k); } })); ['#0B5BE8', '#0F78F2', '#1592FA', '#1BA9FF', '#3BBBFF'].forEach((c, i) => { x.fillStyle = c; x.fillRect(0, i * 12, w, 12); }); S2(AWAN, 6, 8, {'#': '#EAF6FF'}); S2(AWAN, 92, 16, {'#': '#EAF6FF'}); S2(AWAN, 84, 34, {'#': '#BFE4FF'});
  x.fillStyle = '#060B14'; for (let i = 0; i < w; i++) { const t = Math.round(56 - Math.sin(i / w * Math.PI) * 7); x.fillRect(i, t, 1, h - t); } const jl = (x1, y1, a, b, c) => { const n = Math.max(Math.abs(a - x1), Math.abs(b - y1)); x.fillStyle = c; for (let i = 0; i <= n; i++) x.fillRect(Math.round(x1 + (a - x1) * i / n), Math.round(y1 + (b - y1) * i / n), 2, 2); }; jl(0, 72, 60, 60, '#23D783'); jl(60, 60, 119, 70, '#23D783'); jl(20, 77, 46, 54, '#1F6BFF'); jl(74, 54, 104, 77, '#1F6BFF'); jl(60, 60, 58, 77, '#5A6A8C'); jl(4, 60, 34, 77, '#3A4660'); jl(88, 56, 119, 60, '#3A4660'); x.fillStyle = '#23D783'; x.fillRect(48, 59, 26, 4); x.fillStyle = '#060B14'; x.fillRect(52, 60, 18, 2); S2(PIN, 50, 26, {'#': '#060B2B', r: '#FF1F2D', w: '#FFFFFF', b: '#1BA9FF'}, 2); });
Object.keys(GAME).forEach((k) => dash.draw(`rekor-${k}`, (e) => { const v = (GX.arcade.terbaik || {})[k]; e.textContent = v === undefined ? 'Not played yet' : `Record ${v} ${GAME[k].satuan}`; }));

// mulai
GX.mulai().then(() => { modeDraw(); mulaiPeringkat(); mulaiTopup(); DM.muat(true); pakaiTema(); benihStat(); setTimeout(cekKartu, 4000); kirimPeringkat(); cekLencana(); sambut(); if (GX.obrolan.length) { disapa = true; pesanEl().replaceChildren(); GX.obrolan.slice(-14).forEach((x) => gelembung(x.d, x.l || x.t)); } });
(window.claude && claude.use ? claude.use('sample').catch(() => null) : Promise.resolve(null)).then((s) => { sampel = s || false; modeDraw(); dash.draw('layanan'); });
VOKAL.mulai(); document.addEventListener('visibilitychange', () => { if (document.hidden) VOKAL.henti(); });
{ const k = location.hash.slice(1); buka_tab(TAB.includes(k) ? k : 'beranda', false); }
dash.segar(); kartuQ(false);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { penanda(); dash.gambarDi(document); });
