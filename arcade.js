// Arcade: empat latihan. Tidak ada uang, yang dinilai kebiasaannya.
const gambarFile = (n) => { const i = new Image(); i.src = `img/${n}.webp`; return i; };
const acak = (a) => a[Math.floor(Math.random() * a.length)];
let LATIH = null; const muatLatih = async () => { if (!LATIH) { const r = await fetch('latihan.json'); LATIH = lengkapi((await r.json()).map(([t, o, h, l, c]) => ({t, o, h, l, c}))); } return LATIH; };
const lengkapi = (d) => { let a = d[0].c, b = d[0].c, atr = d[0].h - d[0].l; d.forEach((x, i) => { a += (x.c - a) * 2 / 21; b += (x.c - b) * 2 / 51; const p = i ? d[i - 1].c : x.o; atr += (Math.max(x.h, p) - Math.min(x.l, p) - atr) / 14; x.e20 = a; x.e50 = b; x.atr = atr; }); return d; };

let aktif = null; // {nama, henti}
const isiPanggung = () => $('#isi-game');
function mulaiGame(nama) {
  hentikanGame(); if (!GAME[nama]) return;
  semua('#lobi', (e) => { e.hidden = true; }); semua('#panggung', (e) => { e.hidden = false; e.dataset.game = nama; }); semua('#nama-game', (e) => { e.textContent = GAME[nama].nama; });
  document.body.classList.add('main'); tutupLaci(); papan([]); aktif = {nama, henti: () => {}}; ({arena: gameArena, kartu: gameKartu, mesin: gameMesin, roket: gameRoket, level: gameLevel, tebak: gameTebak, arah: gameArah, kuis: gameKuis, detektif: gameDetektif})[nama](); $('#panggung').scrollIntoView({block: 'start', behavior: tenang ? 'auto' : 'smooth'});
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
function selesai({skor, nilai, xp, judul, pesan, rinci = []}) {
  const n = aktif.nama, a = GX.arcade, lama = (a.terbaik || {})[n] ?? null, rekor = lama === null || skor > lama;
  if (n === 'roket') { statCatat('tenang', nilai, 'roket'); statCatat('tenang', nilai, 'roket'); } if (n === 'kuis') { const b = +(rinci[0] || [])[1] || 0, x = +(rinci[1] || [])[1] || 0; if (b + x > 3) [0, 1, 2, 3].forEach(() => statCatat('tahu', b / (b + x), 'kuis')); } const tk0 = tingkat().no, koin = hadiahGame(n, skor, nilai); catatHari('x', xp); GX.arcade = {...a, xp: (a.xp || 0) + xp, terbaik: {...a.terbaik, [n]: rekor ? skor : lama}, main: {...a.main, [n]: ((a.main || {})[n] || 0) + 1}, nilai: {...a.nilai, [n]: nilai}, terakhir: Date.now()};
  GX.simpan('arcade', GX.arcade); if (tingkat().no > tk0) naikRank(tingkat().no); else if (nilai >= .6) setTimeout(() => hujanKoin(rekor ? 24 : 12), 420); hentikanGame(); dash.segar(); suasana(nilai >= .6 ? 'senang' : 'santai');
  const k = el('div', null, 'hasil'), p = el('img'); p.src = `img/${rekor && nilai >= .6 ? 'mahkota' : nilai >= .5 ? 'bintang' : 'koin'}.webp`; p.alt = '';
  const dl = el('dl', null, 'led'); rinci.concat([['Skor', skor], ['Rekormu', rekor ? skor : lama], ['XP didapat', `+${xp}`], ['GenCoin didapat', koin ? `+${koin}` : 'Belum, kejar medali berikutnya']]).forEach(([x, y]) => { const d = el('div'); d.append(el('dt', x), el('dd', String(y))); dl.append(d); });
  const b = el('div', null, 'btns'), u = el('button', 'Main lagi', 'pill'), t = el('button', 'Bahas dengan GEN', 'pill alt'), l = el('button', 'Game lain', 'pill alt'); [u, t, l].forEach((x) => { x.type = 'button'; }); u.addEventListener('click', () => mulaiGame(n)); l.addEventListener('click', keLobi);
  t.addEventListener('click', () => { buka_tab('agen'); tanya(`Aku baru main ${GAME[n].nama}. ${rinci.map(([x, y]) => `${x}: ${y}`).join(', ')}, skor ${skor}. Apa yang harus aku perbaiki?`); });
  b.append(u, t, l); const w = el('div'); w.append(el('h3', judul), el('p', pesan), dl, b); k.append(p, w); isiPanggung().replaceChildren(k); papan([]); (nilai >= .5 ? nadaBenar : nadaSalah)(); u.focus({preventScroll: true});
}

// chart kecil untuk dua game
function chartKecil(wadah, d, {n, garis = [], ema = true, H = 340, pad = 0, tanda = null}) {
  const W = wadah.clientWidth, P = W - 58, svg = d3.create('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('width', '100%').attr('role', 'img').attr('aria-label', 'Chart latihan');
  const all = [...d.flatMap((v) => [v.l, v.h]), ...garis.map((g) => g[0])], lo = d3.min(all), hi = d3.max(all), m = (hi - lo) * (.08 + pad), y = d3.scaleLinear([lo - m, hi + m], [H - 10, 10]), x = d3.scaleBand(d3.range(n), [0, P]).padding(.28);
  svg.selectAll('g.y').data(y.ticks(5)).join('g').attr('transform', (t) => `translate(0,${y(t)})`).call((q) => { q.append('line').attr('x2', P).style('stroke', '#13221C'); q.append('text').attr('x', P + 8).attr('dy', '.32em').text((t) => t); });
  const g = svg.append('g').selectAll('g').data(d).join('g').style('color', (v) => v.c >= v.o ? '#24DB8C' : '#F0685A');
  g.append('line').attr('x1', (v, i) => x(i) + x.bandwidth() / 2).attr('x2', (v, i) => x(i) + x.bandwidth() / 2).attr('y1', (v) => y(v.h)).attr('y2', (v) => y(v.l)).style('stroke', 'currentColor').style('stroke-width', 1.5);
  g.append('rect').attr('x', (v, i) => x(i)).attr('width', x.bandwidth()).attr('y', (v) => y(Math.max(v.o, v.c))).attr('height', (v) => Math.max(1.5, Math.abs(y(v.o) - y(v.c)))).attr('rx', 2).style('stroke', 'currentColor').style('stroke-width', 1.3).style('fill', (v) => v.c >= v.o ? '#060807' : 'currentColor');
  if (ema) [['e20', '#C8921F'], ['e50', '#3D8BE6']].forEach(([k, w]) => svg.append('path').attr('d', d3.line().x((v, i) => x(i) + x.bandwidth() / 2).y((v) => y(v[k]))(d)).style('fill', 'none').style('stroke', w).style('stroke-width', 2.2));
  garis.forEach(([v, nama, w]) => { svg.append('line').attr('x2', P).attr('y1', y(v)).attr('y2', y(v)).style('stroke', w).style('stroke-width', 2).style('stroke-dasharray', '5 5'); svg.append('text').attr('x', 6).attr('y', y(v) - 6).text(nama).style('fill', '#EDF6F2').style('paint-order', 'stroke').style('stroke', '#060807').style('stroke-width', 5); });
  if (tanda !== null) svg.append('line').attr('x1', x(tanda) - 3).attr('x2', x(tanda) - 3).attr('y1', 6).attr('y2', H - 6).style('stroke', '#EBF0EE').style('stroke-dasharray', '2 5');
  wadah.querySelectorAll('svg').forEach((s) => s.remove()); wadah.prepend(svg.node()); return {x, y, P, H, W};
}

// 1. Kartu Misteri: chart sungguhan, sisanya tertutup kartu
async function gameKartu() {
  const d = await muatLatih(); if (!aktif || aktif.nama !== 'kartu') return;
  const RONDE = 8, LIHAT = 34, DEPAN = 12; let no = 0, proses = 0, R = 0, menang = 0, entry = 0, i0 = 0, bisa = false; const terpakai = [];
  const akar = isiPanggung(), c = el('div', null, 'arena'), k = el('div', null, 'kartu-tutup'), ket = el('p', null, 'ket'), t = el('div', null, 'pilih');
  k.append(el('span', '?')); c.append(k); [['BUY', 'buy'], ['TUNGGU', 'tunggu'], ['SELL', 'sell']].forEach(([x, w]) => { const b = el('button', x, w); b.type = 'button'; b.addEventListener('click', () => pilih(x)); t.append(b); }); const lanjut = el('button', 'Ronde berikutnya', 'pill'); lanjut.type = 'button'; lanjut.hidden = true; lanjut.addEventListener('click', ronde);
  akar.replaceChildren(ket, c, t, lanjut);
  const hud = () => papan([['Ronde', `${no}/${RONDE}`], ['Proses', proses], ['Hasil', `${R >= 0 ? '+' : ''}${R.toFixed(1)}R`]]);
  function ronde() {
    if (no >= RONDE) return selesai({skor: Math.round(proses * 10) / 10, nilai: proses / RONDE, xp: Math.round(proses * 8), judul: proses >= 6 ? 'Prosesmu rapi' : 'Prosesnya masih bolong', pesan: 'Hasil 8 ronde gampang kebetulan. Yang dinilai di sini: kamu searah tren, dan menunggu saat trennya tidak jelas.', rinci: [['Keputusan yang rapi', `${proses} dari ${RONDE}`], ['Total hasil', `${R >= 0 ? '+' : ''}${R.toFixed(1)}R`], ['Entry yang untung', `${menang} dari ${entry}`]]});
    no++; do { i0 = 60 + Math.floor(Math.random() * (d.length - 60 - DEPAN - 1)); } while (terpakai.some((x) => Math.abs(x - i0) < 10)); terpakai.push(i0); bisa = true; lanjut.hidden = true; t.hidden = false; k.className = 'kartu-tutup'; k.style.display = '';
    ket.textContent = 'Candle emas sungguhan, tanggalnya disembunyikan. Apa langkahmu?'; const s = chartKecil(c, d.slice(i0 - LIHAT, i0), {n: LIHAT + DEPAN, pad: .12}); k.style.left = `${s.x(LIHAT) / s.W * 100}%`; k.style.right = `${(s.W - s.P) / s.W * 100}%`; hud();
  }
  function pilih(x) {
    if (!bisa) return; bisa = false; bunyi(420); t.hidden = true; k.classList.add('buka');
    const a = d[i0 - 1], beda = (a.e20 - a.e50) / a.atr, tren = beda > .35 ? 'naik' : beda < -.35 ? 'turun' : 'datar', arah = x === 'BUY' ? 1 : x === 'SELL' ? -1 : 0; let hasil = 0;
    const sl = a.c - arah * a.atr, tp = a.c + arah * 1.5 * a.atr;
    if (arah) { hasil = null; for (let j = i0; j < i0 + DEPAN; j++) { const v = d[j]; if (arah > 0 ? v.l <= sl : v.h >= sl) { hasil = -1; break; } if (arah > 0 ? v.h >= tp : v.l <= tp) { hasil = 1.5; break; } } if (hasil === null) hasil = Math.max(-1, Math.min(1.5, arah * (d[i0 + DEPAN - 1].c - a.c) / a.atr)); entry++; if (hasil > 0) menang++; R += hasil; }
    const nilai = tren === 'datar' ? (arah ? 0 : 1) : !arah ? .5 : (arah > 0) === (tren === 'naik') ? 1 : 0; proses += nilai;
    const garis = arah ? [[sl, 'Stop', '#FF5A45'], [tp, 'Target', '#24DB8C']] : []; let j = 0;
    const jalan = () => { j++; chartKecil(c, d.slice(i0 - LIHAT, i0 + j), {n: LIHAT + DEPAN, garis, pad: .12, tanda: LIHAT}); bunyi(260 + j * 18, .04, 'sine'); if (j < DEPAN) tunda(jalan, tenang ? 0 : 95); else {
      const T = {naik: 'EMA 20 di atas EMA 50, trennya naik', turun: 'EMA 20 di bawah EMA 50, trennya turun', datar: 'EMA 20 dan EMA 50 berdempetan, trennya datar'}[tren], P = nilai === 1 ? (arah ? `${x} searah tren.` : 'Menunggu itu keputusan yang tepat.') : nilai ? 'Menunggu tidak salah, tapi arahnya sebenarnya terbaca.' : tren === 'datar' ? 'Entry tanpa arah itu menebak.' : `${x} melawan tren.`;
      ket.textContent = `${T}. ${P}${arah ? ` Hasilnya ${hasil >= 0 ? '+' : ''}${hasil.toFixed(1)}R.` : ''}`; puji(nilai >= .5, {tema: 'chart', kecil: true, game: 'kartu'}); if (tren === 'datar') statCatat('sabar', arah ? 0 : 1, 'kartu'); lanjut.textContent = no >= RONDE ? 'Lihat hasil' : 'Ronde berikutnya'; lanjut.hidden = false; lanjut.focus({preventScroll: true}); hud(); } };
    tunda(jalan, tenang ? 0 : 380);
  }
  kait((ev) => { const x = {b: 'BUY', s: 'SELL', t: 'TUNGGU'}[ev.key.toLowerCase()]; if (x && bisa) pilih(x); });
  ronde();
}

// 3. Roket Disiplin
const botolSvg = (isi1, isi2, kaca) => `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="250" viewBox="0 0 180 250"><defs><linearGradient id="a" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${kaca}"/><stop offset="1" stop-color="#1B2BB0"/></linearGradient><linearGradient id="b" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${isi1}"/><stop offset="1" stop-color="${isi2}"/></linearGradient></defs><path d="M66 34h48v44l38 34 8 24v80l-14 22H34l-14-22v-80l8-24 38-34z" fill="#1A2494" stroke="url(#a)" stroke-width="9" stroke-linejoin="round"/><path d="M34 150c22-22 40 14 62-2 18-13 34-10 50 4v60l-10 14H44l-10-14z" fill="url(#b)"/><path d="M60 26h60v22H60z" fill="#2C3BD8" stroke="${kaca}" stroke-width="6"/><path d="M68 6h44l-4 20H72z" fill="#3A1B57"/><path d="M44 120l26-24 6 6-22 24v62l-10 14z" fill="#FFFFFF" opacity=".9"/><circle cx="104" cy="120" r="6" fill="${isi1}"/><circle cx="122" cy="134" r="4" fill="${isi1}"/><path d="M78 178l12-20 12 20zM84 188l-14 24h40l-14-24z" fill="#0B0820"/><path d="M87 164h6v9h-6z" fill="${isi1}"/></svg>`;
const dariSvg = (s) => { const i = new Image(); i.src = `data:image/svg+xml,${encodeURIComponent(s)}`; return i; };
function gameRoket() {
  const LAMA = 60, akar = isiPanggung(), cv = el('canvas', null, 'langit'), ket = el('p', 'Tahan untuk naik, lepas untuk turun. Kumpulkan koin, hindari botol racunnya.', 'ket'), mulaiB = el('button', 'Terbang', 'pill besar'), kotak = el('div', null, 'arena roket'); cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Roket Disiplin'); mulaiB.type = 'button'; kotak.append(cv, mulaiB); akar.replaceChildren(ket, kotak);
  const G = {roket: gambarFile('roket'), koin: gambarFile('koin'), bintang: gambarFile('bintang'), bear: gambarFile('bear')}, B = [['FOMO', dariSvg(botolSvg('#2BDC94', '#2A996E', '#22D8FF'))], ['REVENGE', dariSvg(botolSvg('#FF6A5A', '#E01B1B', '#FF9BD0'))], ['OVERLOT', dariSvg(botolSvg('#C07BFF', '#7A22F0', '#8FB6FF'))]];
  const x2 = cv.getContext('2d'); let W = 0, H = 0, raf = 0, jalan = false, tahan = false, y = 0, vy = 0, waktu = 0, terakhir = 0, nyawa = 3, koin = 0, perisai = 0, kebal = 0, muncul = 0, hindar = 0, benda = [], partikel = [], goyang = 0; const kena = {};
  const bintang = d3.range(70).map(() => [Math.random(), Math.random(), Math.random() * 1.6 + .4]), harga = rows('emas').slice(-60).map((v) => v.tutup), hs = harga.length ? d3.extent(harga) : [0, 1];
  const ukuran = () => { W = kotak.clientWidth; H = Math.round(Math.max(330, Math.min(500, W * .52))); const r = Math.min(2, devicePixelRatio || 1); cv.width = W * r; cv.height = H * r; cv.style.height = `${H}px`; x2.setTransform(r, 0, 0, r, 0, 0); if (!jalan) { y = H / 2; gambar(0); } };
  const S = () => Math.max(.72, Math.min(1.1, W / 900));
  const tempel = (i, cx, cy, h, rot = 0) => { if (!i.complete || !i.naturalWidth) return; const w = h * i.naturalWidth / i.naturalHeight; x2.save(); x2.translate(cx, cy); x2.rotate(rot); x2.drawImage(i, -w / 2, -h / 2, w, h); x2.restore(); };
  function gambar() {
    const s = S(); x2.save(); x2.fillStyle = '#040505'; x2.fillRect(0, 0, W, H); if (goyang > 0) x2.translate((Math.random() - .5) * goyang * 14, (Math.random() - .5) * goyang * 14);
    [[.12, .5, .1], [.36, .74, .16], [.7, 1.12, .09]].forEach(([a, b, o]) => { x2.fillStyle = `rgba(36,219,140,${o})`; x2.beginPath(); x2.moveTo(W * (a + .12), 0); x2.lineTo(W * (a + .2), 0); x2.lineTo(W * b, H); x2.lineTo(W * (b - .24), H); x2.fill(); });
    bintang.forEach(([a, b, r]) => { x2.fillStyle = 'rgba(255,255,255,.75)'; const px = ((a * W - waktu * 26 * r) % W + W) % W; x2.fillRect(px, b * H, r, r); });
    if (harga.length) { const lw = W / 26, off = (waktu * 60) % lw; for (let i = 0; i < 28; i++) { const k = Math.floor(waktu * 60 / lw) + i, v = harga[k % harga.length], u = harga[(k + 1) % harga.length], f = (z) => H - 16 - (z - hs[0]) / (hs[1] - hs[0] || 1) * H * .3, naik = u >= v; x2.fillStyle = naik ? 'rgba(36,219,140,.3)' : 'rgba(255,74,61,.3)'; x2.fillRect(i * lw - off, Math.min(f(v), f(u)), lw * .6, Math.max(5, Math.abs(f(v) - f(u)))); } }
    benda.forEach((b) => { if (b.j === 'koin') tempel(G.koin, b.x, b.y, 46 * s, Math.sin(waktu * 4 + b.x) * .2); else if (b.j === 'bintang') { x2.shadowColor = '#FFC63A'; x2.shadowBlur = 24; tempel(G.bintang, b.x, b.y, 54 * s, waktu); x2.shadowBlur = 0; } else { tempel(B[b.t][1], b.x, b.y, 104 * s, Math.sin(waktu * 2 + b.f) * .14); x2.font = `800 ${Math.round(15 * s)}px "GX Archivo", sans-serif`; x2.textAlign = 'center'; const w = x2.measureText(B[b.t][0]).width + 14; x2.fillStyle = '#EBF0EE'; x2.fillRect(b.x - w / 2, b.y + 56 * s, w, 22 * s); x2.fillStyle = '#09110E'; x2.fillText(B[b.t][0], b.x, b.y + 72 * s); } });
    partikel.forEach((p) => { x2.globalAlpha = Math.max(0, p.u); x2.fillStyle = p.w; x2.fillRect(p.x, p.y, p.r, p.r); }); x2.globalAlpha = 1;
    const rx = W * .2, api = (jalan ? 1 : .7) * (tahan ? 1.5 : 1) * (1 + Math.random() * .3) * s, a = Math.max(-.5, Math.min(.5, vy / 700)); if (kebal <= 0 || Math.floor(waktu * 12) % 2) { x2.save(); x2.translate(rx, y); x2.rotate(a); const g = x2.createLinearGradient(-46 * s, 0, -46 * s - 60 * api, 0); g.addColorStop(0, '#FFF3B0'); g.addColorStop(.35, '#FFC63A'); g.addColorStop(1, 'rgba(255,90,20,0)'); x2.fillStyle = g; x2.beginPath(); x2.moveTo(-44 * s, -11 * s); x2.lineTo(-46 * s - 60 * api, 0); x2.lineTo(-44 * s, 11 * s); x2.fill(); x2.restore(); tempel(G.roket, rx, y, 72 * s, a); }
    if (perisai) { x2.strokeStyle = '#FFC63A'; x2.lineWidth = 3; x2.beginPath(); x2.arc(rx, y, 58 * s, 0, 7); x2.stroke(); }
    x2.restore();
  }
  const cipta = () => { const s = S(), m = 60 * s, yy = m + Math.random() * (H - 2 * m), r = Math.random(); if (r < .5) { const n = 3 + Math.floor(Math.random() * 3), am = (Math.random() - .5) * 70; d3.range(n).forEach((i) => benda.push({j: 'koin', x: W + 60 + i * 56 * s, y: Math.max(m, Math.min(H - m, yy + Math.sin(i / n * 3) * am))})); } else if (r < .57 && !perisai) benda.push({j: 'bintang', x: W + 60, y: yy}); else { benda.push({j: 'botol', t: Math.floor(Math.random() * 3), x: W + 80, y: yy, f: Math.random() * 6}); if (waktu > 25 && Math.random() < .5) benda.push({j: 'botol', t: Math.floor(Math.random() * 3), x: W + 80 + 240 * s, y: (yy + H / 2) % (H - 2 * m) + m, f: 1}); } };
  const semburat = (x, yy, w, n = 14) => d3.range(n).forEach(() => partikel.push({x, y: yy, vx: (Math.random() - .5) * 320, vy: (Math.random() - .5) * 320, u: 1, w, r: 3 + Math.random() * 4}));
  const hud = () => papan([['Waktu', `${Math.max(0, Math.ceil(LAMA - waktu))} dtk`], ['Koin', koin], ['Sisa batas', `${nyawa}/3`]]);
  function putar(t) {
    if (!jalan) return; const dt = Math.min(.034, (t - terakhir) / 1000 || 0); terakhir = t; waktu += dt; const s = S(), v = (250 + waktu * 3.6) * s;
    vy += (tahan ? -1250 : 980) * dt * s; vy = Math.max(-430, Math.min(460, vy)); y += vy * dt; if (y < 34) { y = 34; vy = 0; } if (y > H - 34) { y = H - 34; vy = 0; }
    muncul -= dt; if (muncul <= 0) { cipta(); muncul = Math.max(.62, 1.15 - waktu * .008); } kebal -= dt; goyang = Math.max(0, goyang - dt * 3);
    benda = benda.filter((b) => { b.x -= v * dt; const d = Math.hypot(b.x - W * .2, b.y - y), R = (b.j === 'botol' ? 62 : 58) * s; if (d < R) { if (b.j === 'koin') { koin++; bunyi(880 + koin % 5 * 60, .06, 'sine', .05); semburat(b.x, b.y, '#FFC63A', 6); return false; } if (b.j === 'bintang') { perisai = 1; nadaBenar(); return false; } if (kebal <= 0) { semburat(b.x, b.y, '#24DB8C', 22); if (perisai) { perisai = 0; bunyi(300, .15); } else { nyawa--; kena[B[b.t][0]] = (kena[B[b.t][0]] || 0) + 1; goyang = tenang ? 0 : 1; nadaSalah(); } kebal = 1.3; return false; } } if (b.x < -80) { if (b.j === 'botol') hindar++; return false; } return true; });
    partikel = partikel.filter((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.u -= dt * 1.7; return p.u > 0; }); gambar(); hud(); if (nyawa <= 0 || waktu >= LAMA) return akhir(); raf = requestAnimationFrame(putar);
  }
  function akhir() { jalan = false; const habis = nyawa <= 0, skor = koin * 10 + Math.round(waktu) * 2 + hindar * 5, sering = Object.entries(kena).sort((a, b) => b[1] - a[1])[0]; selesai({skor, nilai: Math.min(1, waktu / LAMA * .6 + nyawa / 3 * .4), xp: Math.min(90, Math.round(skor / 9)), judul: habis ? 'Batas rugi harian habis' : 'Sesi selesai, modal aman', pesan: habis ? `${sering ? `Paling sering kena ${sering[0]}. ` : ''}Di trading sungguhan, di titik ini kamu berhenti dan tutup chart.` : 'Kamu sampai akhir sesi tanpa menghabiskan batas rugi. Itu tujuannya.', rinci: [['Bertahan', `${Math.round(waktu)} detik`], ['Koin', koin], ['Racun yang dihindari', hindar]]}); }
  const mulaiT = () => { if (jalan) return; mulaiB.hidden = true; jalan = true; y = H / 2; vy = -120; terakhir = performance.now(); muncul = .5; cv.focus({preventScroll: true}); raf = requestAnimationFrame(putar); bunyi(220, .3, 'sawtooth'); };
  mulaiB.addEventListener('click', mulaiT); cv.addEventListener('pointerdown', (ev) => { ev.preventDefault(); if (!jalan) mulaiT(); tahan = true; cv.setPointerCapture(ev.pointerId); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((k) => cv.addEventListener(k, () => { tahan = false; })); cv.addEventListener('contextmenu', (ev) => ev.preventDefault());
  kait((ev) => { if (ev.code === 'Space' || ev.key === 'ArrowUp') { if (ev.target.closest('button') && ev.target !== mulaiB) return; ev.preventDefault(); if (!jalan) mulaiT(); tahan = true; } }); const lepas = (ev) => { if (ev.code === 'Space' || ev.key === 'ArrowUp') tahan = false; }; document.addEventListener('keyup', lepas);
  const ro = new ResizeObserver(() => { if (Math.abs(kotak.clientWidth - W) > 1) ukuran(); }); ro.observe(kotak); [...Object.values(G), ...B.map((b) => b[1])].forEach((i) => { i.onload = () => { if (!jalan) gambar(); }; }); ukuran(); hud();
  const l = aktif.henti; aktif.henti = () => { l(); jalan = false; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('keyup', lepas); };
}

// 4. Berburu Level: tancapkan pin di level yang paling sering memantul
const PIN = ['...#####...', '..#rrrrr#..', '.#rwwrrrr#.', '#rwwrrrrrr#', '#rwr###rrr#', '#rr##b##rr#', '#rr#BBBBBB#rr#', '#rr##b##rr#', '#rrr###rrr#', '.#rrrrrrr#.', '.#rrrrrrr#.', '..#rrrrr#..', '..#rrrrr#..', '...#rrr#...', '...#rrr#...', '....#r#....', '....#r#....', '.....#.....'];
const AWAN = ['.....####.......', '...########..##.', '..##########.###', '.###############', '################'];
async function gameLevel() {
  const d = await muatLatih(); if (!aktif || aktif.nama !== 'level') return;
  const RONDE = 6, N = 46, akar = isiPanggung(), ket = el('p', null, 'ket'), kotak = el('div', null, 'arena pixel'), cv = el('canvas'), lanjut = el('button', 'Level berikutnya', 'pill'); lanjut.type = 'button'; lanjut.hidden = true; cv.tabIndex = 0; cv.setAttribute('role', 'slider'); cv.setAttribute('aria-label', 'Tinggi pin'); kotak.append(cv); akar.replaceChildren(ket, kotak, lanjut); const x2 = cv.getContext('2d');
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
  const hud = () => papan([['Ronde', `${no}/${RONDE}`], ['Skor', total], ['Tepat', tepat]]);
  function ronde() { if (no >= RONDE) return selesai({skor: total, nilai: total / RONDE / 100, xp: Math.round(total / 8), judul: tepat >= 4 ? 'Matamu jeli' : 'Levelnya masih meleset', pesan: 'Level yang kuat bukan harga paling ujung, tapi area yang disentuh lalu ditolak berkali-kali.', rinci: [['Pin yang tepat', `${tepat} dari ${RONDE}`], ['Rata-rata', `${Math.round(total / RONDE)} dari 100`]]}); s = cari(); if (!s) return keLobi(); no++; kunci = false; pin = d3.mean(s.w, (v) => v.c); lanjut.hidden = true; ket.textContent = `Geser pin ke ${s.jenis} yang paling sering memantul, lalu ketuk untuk menancapkan.`; hud(); ukur2(); cv.focus({preventScroll: true}); }
  function tancap() { if (kunci) return; kunci = true; const j = Math.abs(pin - s.level) / s.atr, n = Math.round(Math.max(0, Math.min(100, 100 - (j - .2) * 62))); total += n; if (n >= 75) tepat++; puji(n >= 50, {tema: 'chart', kecil: true, game: 'level'}); ket.textContent = `${n} poin. ${s.jenis === 'support' ? 'Support' : 'Resistance'} terkuatnya di garis putus-putus terang, disentuh ${s.sentuh.length} kali. Pinmu ${j < .2 ? 'pas di sana' : `meleset ${j.toFixed(1)} kali tinggi candle rata-rata`}.`; lanjut.textContent = no >= RONDE ? 'Lihat hasil' : 'Level berikutnya'; lanjut.hidden = false; hud(); jatuh = tenang ? 0 : 26; const f = () => { jatuh = Math.max(0, jatuh - 4); gambar(); if (jatuh) raf = requestAnimationFrame(f); }; f(); lanjut.focus({preventScroll: true}); }
  const pindah = (ev) => { if (kunci || !s) return; const b = cv.getBoundingClientRect(), y = skY(), v = y.invert((ev.clientY - b.top) / b.height * cv.height); pin = Math.max(y.domain()[0], Math.min(y.domain()[1], v)); gambar(); }; let sentuh = false;
  cv.addEventListener('pointerdown', (ev) => { sentuh = true; cv.setPointerCapture(ev.pointerId); pindah(ev); }); cv.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse' || sentuh) pindah(ev); }); cv.addEventListener('pointerup', () => { if (sentuh) { sentuh = false; tancap(); } }); cv.addEventListener('pointercancel', () => { sentuh = false; });
  cv.addEventListener('keydown', (ev) => { const a = {ArrowUp: 1, ArrowDown: -1}[ev.key]; if (a && !kunci) { ev.preventDefault(); const y = skY(); pin = Math.max(y.domain()[0], Math.min(y.domain()[1], pin + a * s.atr * .12)); gambar(); } if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tancap(); } });
  lanjut.addEventListener('click', ronde); const ro = new ResizeObserver(() => { if (Math.abs(kotak.clientWidth - W) > 1) ukur2(); }); ro.observe(kotak); const l = aktif.henti; aktif.henti = () => { l(); cancelAnimationFrame(raf); ro.disconnect(); }; ronde();
}

// lobi: seni pixel dan rekor
semua('canvas[data-pixel]', (cv) => { const x = cv.getContext('2d'), w = cv.width = 120, h = cv.height = 78; const S2 = (p, X, Y, c, k = 1) => p.forEach((b, j) => [...b].forEach((q, i) => { if (c[q]) { x.fillStyle = c[q]; x.fillRect(X + i * k, Y + j * k, k, k); } })); ['#0B5BE8', '#0F78F2', '#1592FA', '#1BA9FF', '#3BBBFF'].forEach((c, i) => { x.fillStyle = c; x.fillRect(0, i * 12, w, 12); }); S2(AWAN, 6, 8, {'#': '#EAF6FF'}); S2(AWAN, 92, 16, {'#': '#EAF6FF'}); S2(AWAN, 84, 34, {'#': '#BFE4FF'});
  x.fillStyle = '#060B14'; for (let i = 0; i < w; i++) { const t = Math.round(56 - Math.sin(i / w * Math.PI) * 7); x.fillRect(i, t, 1, h - t); } const jl = (x1, y1, a, b, c) => { const n = Math.max(Math.abs(a - x1), Math.abs(b - y1)); x.fillStyle = c; for (let i = 0; i <= n; i++) x.fillRect(Math.round(x1 + (a - x1) * i / n), Math.round(y1 + (b - y1) * i / n), 2, 2); }; jl(0, 72, 60, 60, '#23D783'); jl(60, 60, 119, 70, '#23D783'); jl(20, 77, 46, 54, '#1F6BFF'); jl(74, 54, 104, 77, '#1F6BFF'); jl(60, 60, 58, 77, '#5A6A8C'); jl(4, 60, 34, 77, '#3A4660'); jl(88, 56, 119, 60, '#3A4660'); x.fillStyle = '#23D783'; x.fillRect(48, 59, 26, 4); x.fillStyle = '#060B14'; x.fillRect(52, 60, 18, 2); S2(PIN, 50, 26, {'#': '#060B2B', r: '#FF1F2D', w: '#FFFFFF', b: '#1BA9FF'}, 2); });
Object.keys(GAME).forEach((k) => dash.draw(`rekor-${k}`, (e) => { const v = (GX.arcade.terbaik || {})[k]; e.textContent = v === undefined ? 'Belum dimainkan' : `Rekor ${v} ${GAME[k].satuan}`; }));

// mulai
GX.mulai().then(() => { modeDraw(); mulaiPeringkat(); mulaiTopup(); pakaiTema(); benihStat(); setTimeout(cekKartu, 4000); kirimPeringkat(); cekLencana(); sambut(); if (GX.obrolan.length) { disapa = true; pesanEl().replaceChildren(); GX.obrolan.slice(-14).forEach((x) => gelembung(x.d, x.l || x.t)); } });
(window.claude && claude.use ? claude.use('sample').catch(() => null) : Promise.resolve(null)).then((s) => { sampel = s || false; modeDraw(); dash.draw('layanan'); });
VOKAL.mulai(); document.addEventListener('visibilitychange', () => { if (document.hidden) VOKAL.henti(); });
{ const k = location.hash.slice(1); buka_tab(TAB.includes(k) ? k : 'beranda', false); }
dash.segar(); kartuQ(false);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { penanda(); dash.gambarDi(document); });
