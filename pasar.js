// Bagian pasar, chart, risiko, mental, dan berita.
const isi = (x, k) => { const a = Array.isArray(x) ? x[0] : x; const v = a ? a[k] : null; return (typeof v === 'string' ? JSON.parse(v) : v) || []; };
const bagian = (id, sumber, title, description) => dash.calc(id, {inputs: [sumber], title, description, fn: sumber === 'analisis' ? (analisis) => isi(analisis, id) : (berita) => isi(berita, id)});
bagian('ringkas', 'analisis', 'Ringkasan analisis', 'Hasil akhir mesin GenFX pada pembaruan terakhir.');
bagian('syarat', 'analisis', 'Syarat setup', 'Delapan syarat dan hasilnya.');
bagian('timeframe', 'analisis', 'Arah per timeframe', 'Tren, struktur, dan indikator D1, H4, dan H1.');
bagian('kejadian', 'analisis', 'Pola terbaru', 'Pola yang terdeteksi di H4 dan H1.');
bagian('setup', 'analisis', 'Catatan setup', 'Setup yang lolos dan hasilnya.');
bagian('riwayat', 'analisis', 'Riwayat pembaruan', 'Hasil setiap pembaruan 4 jam.');
bagian('kalender', 'berita', 'Kalender ekonomi', 'Acara AS berdampak sedang dan tinggi minggu ini.');
bagian('judul', 'berita', 'Berita pasar', 'Ringkasan berita emas dan sumbernya.');
dash.calc('kabar', {inputs: ['berita'], title: 'Ringkasan kondisi', description: 'Ringkasan singkat dari berita di daftar sebelahnya.', fn: (berita) => isi(berita, 'ringkasan')});
bagian('makro', 'berita', 'Yield dan dolar', 'Data harian FRED.');
bagian('kurs', 'berita', 'Kurs USD/IDR', 'Kurs Frankfurter.');
dash.calc('statistik', {inputs: ['analisis'], title: 'Statistik uji maju', description: 'Hanya setup yang muncul setelah dashboard ini berjalan.', fn: (analisis) => {
  const s = isi(analisis, 'setup').filter((x) => x.mode === 'Uji maju' && x.status === 'Selesai');
  return [{selesai: s.length, untung: s.filter((x) => x.r > 0).length, total_r: Math.round(s.reduce((a, x) => a + x.r, 0) * 100) / 100}];
}});

// Risiko: hitungannya sama dengan Risk Engine di aplikasi GenFX.
const RISIKO = 0.0025, LOT_MIN = 0.01, SLIP = 0.10;
const ukur = (jarak, ons, modal, kurs) => {
  const perLot = (jarak + SLIP) * ons * kurs, anggaran = modal * RISIKO, min = perLot * LOT_MIN;
  const lot = Math.floor(anggaran / perLot / LOT_MIN + 1e-9) * LOT_MIN;
  return {jarak, anggaran: Math.round(anggaran), lot: Math.round(lot * 100) / 100, risiko: Math.round(min), persen: Math.round(min / modal * 10000) / 100,
    modal_dibutuhkan: Math.round(min / RISIKO), sl_terjauh: Math.max(0, Math.round((anggaran / (LOT_MIN * ons * kurs) - SLIP) * 100) / 100), keputusan: lot >= LOT_MIN ? 'Boleh' : 'NO TRADE'};
};
dash.calc('hitungan', {inputs: ['analisis', 'berita'], title: 'Hitungan risiko', description: 'Risiko dari modal, ukuran kontrak, jarak stop loss, dan kurs.', fn: (analisis, berita) => {
  const p = dash.params(), r = isi(analisis, 'ringkas')[0] || {}, k = (isi(berita, 'kurs')[0] || {}).nilai, jarak = Number(p.sl) || r.jarak_sl;
  if (!k || !jarak) return [];
  const u = ukur(jarak, Number(p.kontrak), Number(p.modal), k);
  return [{...u, risiko_minimum: u.risiko, persen_minimum: u.persen}];
}});
dash.calc('kelayakan', {inputs: ['berita'], title: 'Risiko per ukuran lot dan stop loss', description: 'Rugi di 0.01 lot untuk tiap ukuran kontrak dan jarak stop loss.', fn: (berita) => {
  const p = dash.params(), k = (isi(berita, 'kurs')[0] || {}).nilai;
  return k ? [[100, 'Standar'], [10, 'Mini'], [1, 'Mikro']].flatMap(([ons, ukuran]) => [5, 8, 12, 16, 24].map((j) => ({ukuran, ons, ...ukur(j, ons, Number(p.modal), k)}))) : [];
}});

// bantuan tampilan
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const wib = (x, jam = true) => { const d = new Date(new Date(x).getTime() + 7 * 36e5); const t = `${d.getUTCDate()} ${BLN[d.getUTCMonth()]}`; return jam ? `${t} ${String(d.getUTCHours()).padStart(2, '0')}.${String(d.getUTCMinutes()).padStart(2, '0')}` : t; };
const rp = (x) => 'Rp' + Math.round(x).toString().replace(/\B(?=(\d{3})+$)/g, '.');
const f2 = (x) => Number(x).toFixed(2);
const rows = (id) => { const g = dash.data(id); return g.status === 'ok' && Array.isArray(g.data) ? g.data : []; };
const satu = (id) => rows(id)[0];
const teks = (el, x) => { el.textContent = x === null || x === undefined || x === '' ? '—' : x; };
const el = (tag, isi_, cls) => { const e = document.createElement(tag); if (isi_ !== undefined && isi_ !== null) e.textContent = isi_; if (cls) e.className = cls; return e; };
const semua = (q, fn) => document.querySelectorAll(q).forEach(fn);

// waktu New York untuk jam buka pasar
const nyf = new Intl.DateTimeFormat('en-US', {timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit'});
const ny = (t) => Object.fromEntries(nyf.formatToParts(new Date(t)).map((p) => [p.type, p.value]));
const buka = (t) => { const p = ny(t), h = +p.hour; return !(h === 17 || p.weekday === 'Sat' || (p.weekday === 'Fri' && h >= 17) || (p.weekday === 'Sun' && h < 18)); };
const hariNy = (t) => { const p = ny(t); return `${p.year}-${p.month}-${p.day}`; };

function gerbang(now = Date.now()) {
  const r = satu('ringkas'), kal = rows('kalender'), h = satu('hitungan'), m = satu('mental') || {};
  const g = {};
  if (!r) return null;
  const umur = (now - new Date(r.candle)) / 36e5;
  g.data = umur <= 6 || (!buka(now) && umur < 75) ? [true, `Candle terakhir ${wib(r.candle)} WIB`] : [false, `Data sudah ${Math.round(umur)} jam, tunggu pembaruan berikutnya`];
  const libur = kal.find((e) => e.dampak === 'Libur' && hariNy(e.waktu) === hariNy(now));
  g.pasar = !buka(now) ? [false, 'Pasar emas sedang tutup'] : libur ? [false, 'Libur bank AS, likuiditas tipis'] : r.kondisi ? [false, r.kondisi] : [true, 'Buka, volatilitas normal'];
  const t = (e) => new Date(e.waktu).getTime(), besar = kal.filter((e) => e.dampak === 'Tinggi');
  const aktif = besar.find((e) => t(e) - 36e5 <= now && now <= t(e) + 18e5), nanti = besar.find((e) => t(e) > now);
  const adaKal = kal.length && Math.max(...kal.map(t)) > now - 5 * 864e5;
  g.berita = aktif ? [false, `${aktif.acara}, ${wib(aktif.waktu)} WIB`] : !adaKal ? [false, 'Kalender ekonomi belum diperbarui'] : [true, nanti ? `Berikutnya ${nanti.acara}, ${wib(nanti.waktu)} WIB` : 'Tidak ada berita besar yang tersisa minggu ini'];
  const hidup = now < new Date(r.berlaku).getTime();
  g.setup = r.aksi !== 'WAIT' && hidup ? [true, `${r.aksi}, risk/reward 1:${f2(r.rr)}`] : [false, r.aksi !== 'WAIT' ? `Setup ${r.aksi} sudah lewat waktunya` : r.jumlah_syarat ? `${r.lolos} dari ${r.jumlah_syarat} syarat ${r.bias} terpenuhi` : 'Arah pasar belum jelas'];
  g.risiko = !h ? [false, 'Dihitung setelah ada arah setup'] : h.lot >= 0.01 ? [true, `${h.lot} lot masih di dalam batas`] : [false, `Lot minimum berisiko ${rp(h.risiko_minimum)}, batasnya ${rp(h.anggaran)}`];
  const kunci = m.kunciSampai > now, lolos = !kunci && m.lolos && m.pada > now - 4 * 36e5;
  g.mental = kunci ? [false, `Terkunci: ${m.alasan}`] : lolos ? [true, 'Tenang dan siap'] : [false, 'Pemeriksaan belum diisi'];
  const tutup = Object.keys(g).filter((k) => !g[k][0]);
  let kata, nada, sebab;
  if (kunci) [kata, nada, sebab] = ['TERKUNCI', 'stop', `${m.alasan}. Tutup grafiknya dulu, pasar masih ada besok.`];
  else if (!tutup.length) [kata, nada, sebab] = [`SETUP ${r.aksi}`, 'go', 'Semua gerbang terbuka. Cek harga dan spread di broker, lalu baca lagi stop loss-nya.'];
  else if (tutup.length === 1 && tutup[0] === 'mental') [kata, nada, sebab] = ['CEK DIRI DULU', 'hold', 'Setup sudah siap, tetapi cek mental belum diisi.'];
  else { const keras = ['pasar', 'data', 'berita'].find((k) => tutup.includes(k)) || (g.setup[0] && 'risiko');
    [kata, nada, sebab] = keras ? ['NO TRADE', 'stop', g[keras][1]] : ['WAIT', 'hold', g.setup[1]]; }
  return {g, tutup, kata, nada, sebab, kunci, lolos, m};
}

const URUT = ['data', 'pasar', 'berita', 'setup', 'risiko', 'mental'];
dash.draw('kata', (e) => { const s = gerbang(); teks(e, s && s.kata); pasKata(e); });
dash.draw('sebab', (e) => { const s = gerbang(); teks(e, s && s.sebab + (/[.]$/.test(s.sebab) ? '' : '.')); });
URUT.forEach((k) => {
  dash.draw(`g-${k}`, (e) => { const s = gerbang(); teks(e, s && (s.g[k][0] ? 'Buka' : 'Tertahan')); });
  dash.draw(`t-${k}`, (e) => { const s = gerbang(), kurang = k === 'setup' && s && !s.g.setup[0] ? rows('syarat').filter((c) => !c.lolos).map((c) => c.syarat) : []; teks(e, s && (kurang.length ? `Belum lolos: ${kurang.join(', ')}` : s.g[k][1])); });
});
function sikap() {
  const s = gerbang(), r = satu('ringkas'); if (!s) return;
  const awal = URUT.find((k) => !s.g[k][0]);
  semua('[data-gate]', (e) => { const k = e.dataset.gate; e.classList.toggle('open', s.g[k][0]); e.classList.toggle('first', k === awal); e.classList.toggle('lit', URUT.slice(0, URUT.indexOf(k) + 1).every((j) => s.g[j][0])); });
  semua('.stage', (e) => ['go', 'stop'].forEach((t) => e.classList.toggle(t, s.nada === t)));
  if (!pilihan) pilihGerbang(awal || 'setup');
  const ada = rows('setup').length > 0, mentalSiap = ['ok', 'missing', 'error'].includes(dash.data('mental').status);
  const lihat = {siap: s.g.setup[0], belum: !s.g.setup[0], kunci: s.kunci, lolos: s.lolos, form: mentalSiap && !s.kunci && !s.lolos, ada, kosong: !ada};
  semua('[data-show]', (e) => { const ya = !!lihat[e.dataset.show]; if (e.hidden === ya) { e.hidden = !ya; if (ya) dash.gambarDi(e); } });
}
const ulang = () => { ['kata', 'sebab', 'lambang', 'tumpuk', 'kapan', 'berikut', 'acara', 'acara-lagi', 'sampai', ...URUT.flatMap((k) => [`g-${k}`, `t-${k}`])].forEach((n) => dash.draw(n)); sikap(); };
setInterval(ulang, 30000);

// angka dari satu baris
const angka = (nama, id, kolom, fmt = f2) => dash.draw(nama, (e) => { const r = satu(id), v = r ? r[kolom] : null; if (typeof v === 'number' && typeof hitungNaik === 'function') hitungNaik(e, v, fmt); else teks(e, v !== null && v !== undefined ? fmt(v) : null); });
dash.draw('kapan', (e) => { const r = satu('ringkas'); teks(e, r && `${wib(r.diperbarui)} WIB`); });
angka('harga', 'ringkas', 'harga'); angka('kurs', 'kurs', 'nilai', (x) => Math.round(x));
angka('p-e', 'ringkas', 'entry'); angka('p-sl', 'ringkas', 'stop_loss'); angka('p-tp', 'ringkas', 'take_profit');
angka('p-rr', 'ringkas', 'rr');
dash.draw('bias', (e) => { const r = satu('ringkas'); teks(e, r && (r.bias || 'belum ada')); });
['D1', 'H4', 'H1'].forEach((tf) => {
  const baris = () => rows('timeframe').find((x) => x.tf === tf);
  dash.draw(`tf-${tf}-arah`, (e) => { const r = baris(); teks(e, r && r.arah); if (r) e.dataset.tone = {Bullish: 'go', Bearish: 'stop'}[r.arah] || 'hold'; });
  dash.draw(`tf-${tf}-struktur`, (e) => { const r = baris(); teks(e, r && r.struktur); });
  ['adx', 'rsi'].forEach((k) => dash.draw(`tf-${tf}-${k}`, (e) => { const r = baris(); teks(e, r && r[k]); }));
  ['support', 'resistance'].forEach((k) => dash.draw(`tf-${tf}-${k}`, (e) => { const r = baris(); teks(e, r && r[k] !== null ? f2(r[k]) : null); }));
});

// daftar dan tabel
const baris = (...sel) => { const tr = el('tr'); sel.forEach((s) => { const [x, cls, nada] = Array.isArray(s) ? s : [s]; const td = el('td', x ?? '—', cls); if (nada) td.dataset.tone = nada; tr.append(td); }); return tr; };
dash.draw('kejadian', (e) => e.replaceChildren(...rows('kejadian').slice(0, 9).map((x) => baris(wib(x.waktu), x.tf, x.kejadian, [f2(x.harga), 'n']))));
dash.draw('kabar', (e) => { const k = rows('kabar')[0]; teks(e, k && k.teks); });
dash.draw('setup', (e) => e.replaceChildren(...rows('setup').slice(0, 30).map((x) => { const tr = baris(wib(x.waktu), [x.arah, '', x.arah === 'BUY' ? 'go' : 'stop'], x.setup, [f2(x.entry), 'n'], [f2(x.stop_loss), 'n'], [f2(x.take_profit), 'n'], x.hasil || 'Berjalan', [x.r === null ? '—' : f2(x.r), 'n', x.r > 0 ? 'go' : x.r < 0 ? 'stop' : ''], x.mode); tr.dataset.key = x.id; return tr; })));
dash.draw('riwayat', (e) => e.replaceChildren(...rows('riwayat').slice(0, 12).map((x) => { const tr = baris(wib(x.waktu), [x.aksi, '', x.aksi === 'WAIT' ? 'hold' : 'go'], x.arah, [f2(x.harga), 'n'], [x.lolos, 'n']); tr.dataset.key = x.waktu; return tr; })));
angka('s-jumlah', 'statistik', 'selesai', String); angka('s-menang', 'statistik', 'untung', String); angka('s-r', 'statistik', 'total_r', String);

// bentuk panel: lekuk sudutnya mengikuti ukuran isi yang duduk di sudut itu
const lekuk = (W, H, R, n) => {
  const q = (h) => Math.min(20, h / 2), A = (r, s, x, y) => `A${r} ${r} 0 0 ${s} ${x} ${y}`;
  let p = n.tl ? `M${n.tl[0] + q(n.tl[1])} 0` : `M${R} 0`;
  if (n.tr) { const [w, h] = n.tr, r = q(h); p += `H${W - w - r}${A(r, 1, W - w, r)}V${h - r}${A(r, 0, W - w + r, h)}H${W - R}${A(R, 1, W, h + R)}`; } else p += `H${W - R}${A(R, 1, W, R)}`;
  if (n.br) { const [w, h] = n.br, r = q(h); p += `V${H - h - R}${A(R, 1, W - R, H - h)}H${W - w + r}${A(r, 0, W - w, H - h + r)}V${H - r}${A(r, 1, W - w - r, H)}`; } else p += `V${H - R}${A(R, 1, W - R, H)}`;
  p += `H${R}${A(R, 1, 0, H - R)}`;
  if (n.tl) { const [w, h] = n.tl, r = q(h); p += `V${h + R}${A(R, 1, R, h)}H${w - r}${A(r, 0, w, h - r)}V${r}${A(r, 1, w + r, 0)}Z`; } else p += `V${R}${A(R, 1, R, 0)}Z`;
  return p;
};
const pasangPanel = (p) => {
  const W = p.offsetWidth, H = p.offsetHeight; if (!W || !H) return;
  const n = {}; p.querySelectorAll(':scope > .slot').forEach((s) => { if (s.offsetWidth) { const k = s.classList.contains('price') ? 12 : 11; n[s.dataset.slot] = [s.offsetWidth + k, s.offsetHeight + k]; } });
  Object.entries(n).forEach(([k, [w, h]]) => { p.style.setProperty(`--${k}w`, `${w}px`); p.style.setProperty(`--${k}h`, `${h}px`); });
  const bg = p.querySelector(':scope > .bg'); if (bg) { const R = Math.min(28, H / 5), t = 2.5, m = Object.fromEntries(Object.entries(n).map(([k, [w, h]]) => [k, [w, h]])); bg.style.setProperty('--clip', `path("${lekuk(W, H, R, n)}")`); bg.style.setProperty('--clip2', `path("${lekuk(W - 2 * t, H - 2 * t, R - t * .8, m)}")`); }
};
const amati = new ResizeObserver((xs) => new Set(xs.map((x) => x.target.closest('[data-panel]'))).forEach((p) => p && pasangPanel(p)));
const awasi = (akar) => akar.querySelectorAll('[data-panel]').forEach((p) => { amati.observe(p); p.querySelectorAll(':scope > .slot').forEach((s) => amati.observe(s)); });
awasi(document);

// pindah bagian
const RUTE = {beranda: ['beranda'], agen: ['agen'], belajar: ['akademi', 'indikator', 'hafalan', 'kamus', 'hewan'], arcade: ['arcade'], pasar: ['pasar', 'chart', 'risiko', 'mental', 'berita', 'catatan', 'jurnal'], peringkat: ['peringkat', 'musim', 'jalur'], dompet: ['dompet'], akun: ['profil', 'album']};
const TAB = Object.values(RUTE).flat(), indukDari = (k) => Object.keys(RUTE).find((r) => RUTE[r].includes(k)), subAkhir = {belajar: 'akademi', peringkat: 'peringkat', akun: 'profil'}; let kiniTab = null, titikNav = null;
const penanda = () => semua('.nav', (nv) => { const b = nv.querySelector('[aria-current="page"]'); nv.querySelectorAll('.ind').forEach((i) => { i.style.opacity = b && b.offsetWidth ? 1 : 0; if (!b) return; i.style.left = `${b.offsetLeft}px`; i.style.top = `${b.offsetTop}px`; i.style.width = `${b.offsetWidth}px`; i.style.height = `${b.offsetHeight}px`; }); });
const GULIR = {};
function buka_tab(k, tautan = true, pulih = false) {
  if (!TAB.includes(k)) k = subAkhir[k]; if (!k) return; const r = indukDari(k); if (kiniTab && kiniTab !== k) GULIR[kiniTab] = [scrollY, Date.now()]; subAkhir[r] = k; kiniTab = k;
  semua('.view', (v) => { v.hidden = v.id !== k; });
  semua('button[data-induk]', (b) => { if (b.dataset.induk === r) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); semua('.subnav [data-tab]', (b) => { b.hidden = !RUTE[r].includes(b.dataset.tab); if (b.dataset.tab === k) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); semua('.subnav', (n) => { n.hidden = RUTE[r].length < 2; const b = n.querySelector('[aria-current]'); if (b && n.scrollWidth > n.clientWidth) n.scrollLeft = b.offsetLeft - 40; });
  penanda(); if (tautan) { dash.setLink(k); const g = pulih && GULIR[k]; window.scrollTo({top: g && Date.now() - g[1] < 6e5 ? g[0] : 0}); }
  document.body.dataset.bagian = k; document.body.dataset.induk = r; semua(`#${k}`, (v) => dash.gambarDi(v)); document.dispatchEvent(new CustomEvent('gx-bagian', {detail: k}));
}
semua('.nav', (nv) => new ResizeObserver(penanda).observe(nv));
document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-tab-ke]'); if (b) buka_tab(b.dataset.tabKe); });
document.addEventListener('click', (ev) => { const b = ev.target.closest('button[data-induk], .subnav [data-tab]'); if (!b) return; const k = b.dataset.tab || subAkhir[b.dataset.induk] || b.dataset.induk; if (k === kiniTab) { window.scrollTo({top: 0, behavior: tenang ? 'auto' : 'smooth'}); LATAR.dorong(.45); return; } titikNav = [ev.clientX, ev.clientY]; buka_tab(k, true, true); });
const dariTautan = () => { const k = location.hash.slice(1); if (TAB.includes(k)) buka_tab(k, false); };
window.addEventListener('hashchange', dariTautan);
let sebelumCetak = null;
window.addEventListener('beforeprint', () => { if (sebelumCetak) return; sebelumCetak = TAB.find((k) => { const v = document.getElementById(k); return v && !v.hidden; }) || 'agen'; semua('.view', (v) => { v.hidden = false; }); });
window.addEventListener('afterprint', () => { if (sebelumCetak) buka_tab(sebelumCetak, false); sebelumCetak = null; });

// kartu: miring mengikuti kursor, dibalik dengan ketukan
const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
semua('.stage', (st) => {
  const kartu = st.querySelectorAll('.tilt');
  st.addEventListener('pointermove', (ev) => { if (tenang || ev.pointerType === 'touch') return; const b = st.getBoundingClientRect(), x = (ev.clientX - b.left) / b.width, y = (ev.clientY - b.top) / b.height; kartu.forEach((k) => { k.style.setProperty('--ry', `${(x - .5) * 34}deg`); k.style.setProperty('--rx', `${(.5 - y) * 26}deg`); k.style.setProperty('--mx', `${x * 100}%`); k.style.setProperty('--my', `${y * 100}%`); }); });
  st.addEventListener('pointerleave', () => kartu.forEach((k) => ['--rx', '--ry', '--mx', '--my'].forEach((v) => k.style.removeProperty(v))));
  st.querySelectorAll('[data-balik]').forEach((b) => b.addEventListener('click', () => { const ya = st.classList.toggle('balik'); b.setAttribute('aria-pressed', ya); }));
});
const NS = 'http://www.w3.org/2000/svg';
const LAMBANG = {jeda: 'M36 24v72M84 24v72', stop: 'M28 28l64 64M92 28l-64 64', naik: 'M60 100V24M26 56l34-34 34 34', turun: 'M60 20v76M26 64l34 34 34-34', kunci: 'M30 56h60v44H30zM42 56V42a18 18 0 0 1 36 0v14', tanya: 'M36 42a24 24 0 1 1 36 21c-8 5-12 9-12 18M60 98v3'};
dash.draw('lambang', (e) => {
  const s = gerbang(); e.replaceChildren(); if (!s) return;
  const k = s.kunci ? 'kunci' : s.kata === 'SETUP BUY' ? 'naik' : s.kata === 'SETUP SELL' ? 'turun' : s.kata === 'NO TRADE' ? 'stop' : s.kata === 'WAIT' ? 'jeda' : 'tanya';
  d3.select(e).append('svg').attr('viewBox', '0 0 120 120').append('path').attr('d', LAMBANG[k]).style('fill', 'none').style('stroke', s.nada === 'go' ? '#9CEFCA' : s.nada === 'hold' ? '#FFF0C4' : '#FFD2C6').style('stroke-width', 19).style('stroke-linecap', 'butt').style('stroke-linejoin', 'miter');
});
dash.draw('tumpuk', (e) => {
  const s = gerbang(), W = e.clientWidth, H = e.clientHeight; e.replaceChildren(); if (!s || !W) return;
  const svg = d3.select(e).append('svg').attr('viewBox', `0 0 ${W} ${H}`), uji = svg.append('text').style('font-size', '100px').text(s.kata), lebar = uji.node().getComputedTextLength() || 300; uji.remove();
  const L = W * .96, fs = Math.min(124, L / lebar * 100), jarak = fs * .8, n = Math.max(2, Math.floor((H - 40) / jarak));
  d3.range(n).forEach((i) => svg.append('text').attr('class', i ? null : 'first').attr('x', (W - L) / 2).attr('y', fs * .74 + i * jarak).style('font-size', `${fs}px`).attr('textLength', L).attr('lengthAdjust', 'spacingAndGlyphs').text(s.kata));
});
const pasKata = (e) => { const p = e.parentElement; if (!p || !p.clientWidth) return; e.style.transform = 'none'; e.style.fontSize = '100px'; const L = p.clientWidth * .96, fs = Math.min(124, L / (e.offsetWidth || 300) * 100); e.style.fontSize = `${fs}px`; e.style.transform = `scaleX(${L / (e.offsetWidth || L)})`; };
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ['tumpuk', 'kata'].forEach((n) => dash.draw(n)));

// gerbang yang bisa dipilih
let pilihan = null;
const pilihGerbang = (k) => { pilihan = k; semua('[data-pilih]', (b) => b.setAttribute('aria-pressed', b.dataset.pilih === k)); semua('[data-info]', (d) => { d.hidden = d.dataset.info !== k; if (!d.hidden) dash.gambarDi(d); }); };
semua('[data-pilih]', (b) => b.addEventListener('click', () => pilihGerbang(b.dataset.pilih)));
semua('[data-ke]', (b) => b.addEventListener('click', () => { const k = b.dataset.ke; if (TAB.includes(k)) buka_tab(k); else semua(`#${k}`, (x) => x.scrollIntoView({behavior: tenang ? 'auto' : 'smooth', block: 'center'})); }));

// arah per timeframe
semua('[data-tfb]', (b) => b.addEventListener('click', () => { semua('[data-tfb]', (x) => x.setAttribute('aria-pressed', x === b)); semua('.tf', (a) => { a.hidden = a.dataset.tf !== b.dataset.tfb; if (!a.hidden) dash.gambarDi(a); }); }));
const skala = (e, {min, max, nilai, zona = [], label = [], w = '#FFC63A'}) => {
  const W = e.clientWidth; e.replaceChildren(); if (!W) return;
  const x = d3.scaleLinear([min, max], [8, W - 8]), svg = d3.select(e).append('svg').attr('viewBox', `0 0 ${W} 40`).attr('height', 40).attr('aria-hidden', 'true');
  svg.append('rect').attr('width', W).attr('y', 6).attr('height', 14).attr('rx', 7).style('fill', '#060807');
  zona.forEach(([a, b, c]) => svg.append('rect').attr('x', x(a)).attr('width', Math.max(0, x(b) - x(a))).attr('y', 6).attr('height', 14).attr('rx', 7).style('fill', c));
  label.forEach(([v, t, j]) => svg.append('text').attr('x', x(v)).attr('y', 37).attr('text-anchor', j || 'middle').text(t));
  svg.append('rect').attr('x', x(nilai) - 7).attr('y', 0).attr('width', 14).attr('height', 26).attr('rx', 6).style('fill', w).style('stroke', '#111C18').style('stroke-width', 3);
};
['D1', 'H4', 'H1'].forEach((tf) => {
  const t = () => rows('timeframe').find((x) => x.tf === tf);
  dash.draw(`tf-${tf}-posisi`, (e) => { const r = t(), h = satu('ringkas'); if (!r || !h || r.support === null || r.resistance === null) { e.replaceChildren(); return; }
    const min = Math.min(r.support, h.harga), max = Math.max(r.resistance, h.harga), ks = h.harga > r.resistance ? 'Harga di atas resistance' : h.harga < r.support ? 'Harga di bawah support' : `Harga ${f2(h.harga)}`, mid = (min + max) / 2;
    skala(e, {min, max: max === min ? min + 1 : max, nilai: h.harga, zona: [[r.support, r.resistance, '#2A674D']], label: [[h.harga > mid ? max : h.harga < mid - (max - min) * .3 ? min : h.harga, ks, h.harga > mid ? 'end' : h.harga < mid - (max - min) * .3 ? 'start' : 'middle']]}); });
  dash.draw(`tf-${tf}-rsibar`, (e) => { const r = t(); if (r && r.rsi !== null) skala(e, {min: 0, max: 100, nilai: r.rsi, zona: [[30, 70, '#2A674D']], label: [[30, '30'], [70, '70'], [0, 'Jenuh jual', 'start'], [100, 'Jenuh beli', 'end']]}); });
  dash.draw(`tf-${tf}-adxbar`, (e) => { const r = t(); if (r && r.adx !== null) skala(e, {min: 0, max: 60, nilai: Math.min(60, r.adx), zona: [[20, 60, '#2A674D']], label: [[20, '20'], [0, 'Sideways', 'start'], [60, 'Tren kuat', 'end']]}); });
});

// delapan syarat: roda dan daftar saling terhubung
let syaratAktif = null;
const pilihSyarat = (i, akar) => { syaratAktif = syaratAktif === i ? null : i; tandaiSyarat(akar); };
const tandaiSyarat = (akar) => akar.querySelectorAll('.cond').forEach((c) => {
  c.querySelectorAll('.acc li').forEach((li, i) => { li.classList.toggle('on', i === syaratAktif); li.querySelector('button').setAttribute('aria-expanded', i === syaratAktif); });
  c.querySelectorAll('.dial path').forEach((p, i) => { const a = +p.dataset.sudut; p.style.transform = i === syaratAktif ? `translate(${Math.sin(a) * 9}px, ${-Math.cos(a) * 9}px)` : ''; });
});
dash.draw('dial', (e) => {
  const d = rows('syarat'), r = satu('ringkas'); e.replaceChildren(); if (!d.length || !r) return;
  const S = 218, svg = d3.select(e).append('svg').attr('width', S).attr('height', S).attr('viewBox', `${-S / 2} ${-S / 2} ${S} ${S}`).attr('role', 'img').attr('aria-label', `${r.lolos} dari ${d.length} syarat terpenuhi`);
  const pie = d3.arc().innerRadius(66).outerRadius(98).cornerRadius(7).padAngle(.055), sd = 2 * Math.PI / d.length;
  svg.selectAll('path').data(d).join('path').attr('d', (c, i) => pie({startAngle: i * sd, endAngle: (i + 1) * sd})).attr('data-sudut', (c, i) => (i + .5) * sd).style('fill', (c) => c.lolos ? '#24DB8C' : '#13221C').style('stroke', (c) => c.lolos ? 'none' : '#FFC63A').style('stroke-width', 1.6).style('filter', (c) => c.lolos ? 'drop-shadow(0 0 7px rgba(36,219,140,.55))' : null).on('click', (ev, c) => pilihSyarat(d.indexOf(c), document));
  svg.append('text').attr('text-anchor', 'middle').attr('dy', '.16em').style('font-size', '58px').style('font-weight', 820).style('font-stretch', '115%').style('fill', '#EDF6F2').text(r.lolos);
  svg.append('text').attr('text-anchor', 'middle').attr('y', 36).style('font-size', '15px').style('fill', '#9EB3AA').text(`dari ${d.length} lolos`);
  tandaiSyarat(document);
});
dash.draw('syarat', (e) => { e.replaceChildren(...rows('syarat').map((c, i) => { const li = el('li', null, c.lolos ? 'ok' : ''), b = el('button'), p = el('p'); b.type = 'button'; b.append(el('i'), document.createTextNode(c.syarat), el('span', c.lolos ? 'Lolos' : 'Belum')); b.addEventListener('click', () => pilihSyarat(i, document)); p.append(el('span', c.catatan)); li.append(b, p); return li; })); if (syaratAktif === null) { const i = rows('syarat').findIndex((c) => !c.lolos); syaratAktif = i < 0 ? null : i; } tandaiSyarat(document); });

// risiko
const MODAL = [1e5, 25e4, 5e5, 1e6, 2e6, 3e6, 5e6, 75e5, 1e7, 15e6, 2e7, 3e7, 5e7, 75e6, 1e8];
const rpS = (x) => x >= 1e6 ? `Rp${(x / 1e6).toFixed(1).replace(/\.0$/, '').replace('.', ',')} jt` : x >= 1e4 ? `Rp${Math.round(x / 1e3)} rb` : rp(x);
dash.draw('r-uang', (e) => teks(e, rp(dash.params().modal)));
angka('r-jarak', 'hitungan', 'jarak');
dash.draw('r-keputusan', (e) => { const r = satu('hitungan'); teks(e, r && r.keputusan); if (r) e.dataset.tone = r.keputusan === 'Boleh' ? 'go' : 'stop'; });
angka('r-lot', 'hitungan', 'lot', (x) => x ? String(x) : '0'); angka('r-persen', 'hitungan', 'persen_minimum', String); angka('r-modal', 'hitungan', 'modal_dibutuhkan', rp); angka('r-maks', 'hitungan', 'sl_terjauh');
dash.draw('duel', {mount: (e) => { const b = [['Batas risikomu', '#176342'], ['Rugi di 0.01 lot', '#A9321B']].map(([t, w]) => { const a = el('p', null, 't'), v = el('b', '—'), k = el('div', null, 'k'), i = el('i'); a.append(el('span', t), v); i.style.background = w; k.append(i); e.append(a, k); return {v, i}; }); return b; },
  update: (e, [a, b]) => { const r = satu('hitungan'); if (!r) { a.v.textContent = b.v.textContent = '—'; return; } const m = Math.max(r.anggaran, r.risiko_minimum); a.v.textContent = rp(r.anggaran); b.v.textContent = rp(r.risiko_minimum); a.i.style.width = `${r.anggaran / m * 100}%`; b.i.style.width = `${r.risiko_minimum / m * 100}%`; b.i.style.background = r.risiko_minimum > r.anggaran ? '#A9321B' : '#7A5200'; }, unmount: () => {}});
dash.draw('kisi', (e) => {
  const d = rows('kelayakan'), p = dash.params(); if (!d.length) { e.replaceChildren(); return; }
  const fokus = e.contains(document.activeElement) ? document.activeElement.dataset.sel : null;
  const t = el('table', null, 'heat'), js = [...new Set(d.map((x) => x.jarak))], h = el('tr'); h.append(el('th', 'Stop loss'), ...js.map((j) => el('th', `$${j}`))); t.append(h);
  [...new Set(d.map((x) => x.ukuran))].forEach((u) => { const tr = el('tr'); tr.append(el('th', u)); d.filter((x) => x.ukuran === u).forEach((x) => { const td = el('td'), ya = x.keputusan === 'Boleh', b = el('button', rpS(x.risiko), ya ? 'ok' : ''); b.type = 'button'; b.dataset.sel = `${x.ons}-${x.jarak}`; b.append(el('small', ya ? 'Boleh' : 'Terlalu besar')); if (+p.kontrak === x.ons && +p.sl === x.jarak) b.classList.add('now'); b.setAttribute('aria-label', `${u}, stop loss ${x.jarak} dolar, rugi ${rp(x.risiko)}, ${ya ? 'boleh' : 'terlalu besar'}`); b.addEventListener('click', () => dash.setParams({kontrak: x.ons, sl: x.jarak})); td.append(b); tr.append(td); }); t.append(tr); });
  e.replaceChildren(t); if (fokus) { const b = e.querySelector(`[data-sel="${fokus}"]`); if (b) b.focus(); }
});
let antre = 0, titip = {};
const setel = (x) => { Object.assign(titip, x); if (!antre) antre = requestAnimationFrame(() => { antre = 0; const y = titip; titip = {}; dash.setParams(y); }); };
semua('#gx-modal', (i) => i.addEventListener('input', () => setel({modal: MODAL[+i.value]})));
semua('#gx-sl', (i) => i.addEventListener('input', () => setel({sl: +i.value})));
semua('[data-kontrak]', (i) => i.addEventListener('change', () => dash.setParams({kontrak: +i.value})));
semua('[data-ikut]', (b) => b.addEventListener('click', () => dash.setParams({sl: 0})));
const selaras = () => {
  const p = dash.params(), r = satu('ringkas'), sl = +p.sl || (r && r.jarak_sl) || 12, isiRel = (i) => i.style.setProperty('--v', `${(i.value - i.min) / (i.max - i.min) * 100}%`);
  semua('#gx-modal', (i) => { const k = d3.minIndex(MODAL, (m) => Math.abs(m - p.modal)); if (+i.value !== k) i.value = k; isiRel(i); i.setAttribute('aria-valuetext', rp(p.modal)); });
  semua('#gx-sl', (i) => { if (Math.abs(+i.value - sl) > .26) i.value = sl; isiRel(i); });
  semua('[data-kontrak]', (i) => { i.checked = +i.value === +p.kontrak; });
  semua('[data-ikut]', (b) => { b.setAttribute('aria-pressed', !+p.sl); });
  pesanSim(); penanda();
};

// cek mental: satu kartu per pertanyaan
const TANYA = {tenang: ['ya', 120, 'Sedang tidak tenang'], balas: ['tidak', 240, 'Ingin membalas kerugian'], euforia: ['tidak', 120, 'Euforia setelah profit'], tidur: ['ya', 480, 'Kurang tidur'], lelah: ['tidak', 480, 'Sedang lelah'], distraksi: ['tidak', 30, 'Sedang terdistraksi'], siap: ['ya', 240, 'Belum siap menerima kerugian']};
const URUTQ = [...Object.keys(TANYA), 'akhir']; let jawab = {}, qi = 0;
const tampil = (q, ya) => semua(q, (e) => { e.hidden = !ya; if (ya) dash.gambarDi(e); });
function kartuQ(fokus) {
  semua('.q', (c) => { const i = URUTQ.indexOf(c.dataset.q), d = i - qi; c.classList.toggle('now', d === 0); c.classList.toggle('nxt', d === 1); c.classList.toggle('nxt2', d === 2); c.classList.toggle('kanan', d < 0 && jawab[c.dataset.q] === 'ya'); c.classList.toggle('kiri', d < 0 && jawab[c.dataset.q] !== 'ya');
    c.querySelectorAll('button').forEach((b) => { b.disabled = d !== 0; if (b.dataset.jawab) b.setAttribute('aria-pressed', jawab[c.dataset.q] === b.dataset.jawab); }); if (d === 0 && fokus) { const b = c.querySelector('button'); if (b) b.focus({preventScroll: true}); } });
  semua('.dots', (d) => d.querySelectorAll('i').forEach((x, i) => x.classList.toggle('on', i < qi))); semua('[data-mundur]', (b) => { b.disabled = qi === 0; }); dash.draw('langkah');
}
dash.draw('langkah', (e) => teks(e, String(Math.min(qi, 7))));
semua('[data-jawab]', (b) => b.addEventListener('click', () => { const c = b.closest('.q'); if (!c || URUTQ[qi] !== c.dataset.q) return; jawab[c.dataset.q] = b.dataset.jawab; qi += 1; kartuQ(true); }));
semua('[data-mundur]', (b) => b.addEventListener('click', () => { qi = Math.max(0, qi - 1); kartuQ(false); }));
kartuQ(false);
semua('#gx-cek', (form) => form.addEventListener('submit', async (ev) => {
  ev.preventDefault(); tampil('#gx-gagal', false);
  if (Object.keys(TANYA).some((k) => !jawab[k])) return;
  try {
    await GX.siap; const now = Date.now(), doc = GX.db && GX.id ? GX.dok('genfx') : {get: async () => { const v = GX.lokal('genfx'); return {exists: !!v, data: () => v}; }, set: async (v) => { GX.lokal('genfx', v); dash.isi('mental', 'ok', [v]); }}, lama = await doc.get();
    if (lama.exists && lama.data().kunciSampai > now) return; // masih terkunci, jawaban baru diabaikan
    const salah = Object.keys(TANYA).filter((k) => jawab[k] !== TANYA[k][0]).map((k) => TANYA[k]);
    statCatat('tenang', salah.length ? .6 : 1, 'mental');
    await doc.set({pada: now, lolos: !salah.length, kunciSampai: salah.length ? now + Math.max(...salah.map((x) => x[1])) * 6e4 : 0, alasan: salah.map((x) => x[2]).join(', ')});
    jawab = {}; qi = 0; kartuQ(false); majuMisi('mental');
  } catch { tampil('#gx-gagal', true); }
}));
dash.draw('alasan', (e) => { const m = satu('mental'); teks(e, m && m.alasan); });
dash.draw('sampai', (e) => { const m = satu('mental'); teks(e, m && m.pada ? `${wib(m.pada + 4 * 36e5)} WIB` : null); });
dash.draw('mundur', {mount: (e) => { let hidup = false; const jalan = () => { const m = satu('mental') || {}, s = Math.max(0, Math.round(((m.kunciSampai || 0) - Date.now()) / 1000)); e.textContent = [s / 3600, s / 60 % 60, s % 60].map((x) => String(Math.floor(x)).padStart(2, '0')).join(':'); if (!s && hidup) ulang(); hidup = s > 0; }; jalan(); return setInterval(jalan, 1000); }, update: () => {}, unmount: (e, id) => clearInterval(id)});

// berita
let saring = '';
semua('[data-saring]', (b) => b.addEventListener('click', () => { saring = b.dataset.saring; semua('[data-saring]', (x) => x.setAttribute('aria-pressed', x === b)); dash.draw('kalender'); }));
dash.draw('kalender', (e) => { const d = rows('kalender').filter((x) => !saring || x.dampak === saring);
  e.replaceChildren(...(d.length ? d.map((x) => { const li = el('li', null, new Date(x.waktu) < Date.now() ? 'lewat' : ''), k = el('div'); k.append(document.createTextNode(x.acara)); const ket = [x.perkiraan && `Perkiraan ${x.perkiraan}`, x.sebelumnya && `sebelumnya ${x.sebelumnya}`].filter(Boolean).join(', '); if (ket) k.append(el('small', ket)); li.append(el('span', wib(x.waktu)), el('span', x.dampak, `tag ${{Tinggi: 't', Sedang: 's'}[x.dampak] || ''}`), k); return li; }) : [el('li', 'Tidak ada acara dengan dampak ini.')])); });
const acaraNanti = () => rows('kalender').filter((x) => new Date(x.waktu) > Date.now()).sort((a, b) => new Date(a.waktu) - new Date(b.waktu))[0];
const lagi = (ms) => { const m = Math.round(ms / 6e4), h = Math.floor(m / 60); return h >= 24 ? `${Math.floor(h / 24)} hari ${h % 24} jam lagi` : h ? `${h} jam ${m % 60} menit lagi` : `${m} menit lagi`; };
dash.draw('acara', (e) => { const x = acaraNanti(); teks(e, x ? x.acara : rows('kalender').length ? 'Tidak ada lagi minggu ini' : null); });
dash.draw('acara-lagi', (e) => { const x = acaraNanti(); e.textContent = x ? `${wib(x.waktu)} WIB, ${lagi(new Date(x.waktu) - Date.now())}` : ''; });
dash.draw('judul', (e) => {
  e.replaceChildren(...rows('judul').map((x) => { const li = el('li', null, 'pn tile'), bg = el('i', null, 'bg'), kaki = el('footer', x.sumber); li.dataset.panel = ''; li.append(bg, el('p', x.teks));
    if (/^https?:\/\//.test(x.url || '')) { const s = el('div', null, 'slot'), a = el('a', null, 'round'); s.dataset.slot = 'br'; a.href = x.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.setAttribute('aria-label', `Baca di ${x.sumber}`); const g = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); g.setAttribute('viewBox', '0 0 24 24'); g.setAttribute('aria-hidden', 'true'); p.setAttribute('d', 'M7 17L17 7M9 7h8v8'); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '2.8'); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); g.append(p); a.append(g); s.append(a); li.append(s); }
    li.append(kaki); return li; })); awasi(e);
});

// berikutnya: tugas terjadwal jalan di menit 11, tiap 4 jam UTC, Senin sampai Jumat
const berikutnya = (now = Date.now()) => { const d = new Date(now); for (let i = 0; i < 30; i++) { const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), i * 4, 11), h = new Date(t).getUTCDay(); if (t > now && h > 0 && h < 6) return t; } return null; };
dash.draw('berikut', (e) => { const t = berikutnya(); teks(e, t && `${wib(t, false) === wib(Date.now(), false) ? wib(t).split(' ')[2] : wib(t)} WIB`); });

// grafik candle
const WARNA = {ema20: '#C8921F', ema50: '#3D8BE6', ema200: '#C46AA8'}, NAMA = {ema20: 'EMA 20', ema50: 'EMA 50', ema200: 'EMA 200'};
const C = {lihat: 60, geser: 0, jenis: 'candle', garis: {ema20: true, ema50: true, ema200: false, level: true}, sim: null, tarik: null, dom: null, arah: null};
if (innerWidth < 620) { C.lihat = 30; semua('[data-rentang]', (b) => b.setAttribute('aria-pressed', b.dataset.rentang === '30')); }
const jendela = (n) => { const l = Math.max(10, Math.min(n, C.lihat || n)); C.geser = Math.max(0, Math.min(n - l, C.geser)); const b = n - C.geser; return [Math.round(b - l), Math.round(b)]; };
const BACA = ['b-waktu', 'b-buka', 'b-tinggi', 'b-rendah', 'b-tutup', 'b-rsi'], SIM = ['sim-arah', 'sim-rr', 'sim-jarak', 'sim-risiko', 'sim-untung', 'sim-batas'];
const gambarChart = () => ['candle', 'lintas', ...BACA].forEach((n) => dash.draw(n));
const titik = () => { const d = rows('emas'); return d[C.arah ?? d.length - 1]; };
dash.draw('b-waktu', (e) => { const v = titik(); teks(e, v && `${wib(v.waktu)} WIB`); });
['buka', 'tinggi', 'rendah', 'tutup'].forEach((k) => dash.draw(`b-${k}`, (e) => { const v = titik(); teks(e, v && f2(v[k])); }));
dash.draw('b-rsi', (e) => { const v = titik(); teks(e, v && v.rsi !== null ? String(v.rsi) : null); });
const rencanaAwal = () => { const r = satu('ringkas'); if (!r) return null; return r.entry && r.stop_loss && r.take_profit ? {entry: r.entry, stop: r.stop_loss, target: r.take_profit} : {entry: r.harga, stop: r.harga - 10, target: r.harga + 20}; };
const hitungSim = () => { const s = C.sim, p = dash.params(), k = (satu('kurs') || {}).nilai; if (!s || !k) return null; const jarak = Math.abs(s.entry - s.stop), sah = jarak > 0 && (s.stop - s.entry) * (s.target - s.entry) < 0, u = ukur(jarak, +p.kontrak, +p.modal, k); return {sah, arah: s.stop > s.entry ? 'SELL' : 'BUY', jarak, rr: sah ? Math.abs(s.target - s.entry) / jarak : 0, risiko: u.risiko, untung: Math.abs(s.target - s.entry) * p.kontrak * k * LOT_MIN, batas: u.anggaran}; };
const simDraw = (n, fn) => dash.draw(n, (e) => { const h = hitungSim(); teks(e, h && (h.sah || n === 'sim-batas') ? fn(h, e) : null); });
simDraw('sim-arah', (h, e) => { e.dataset.tone = h.arah === 'BUY' ? 'go' : 'stop'; return h.arah; }); simDraw('sim-rr', (h) => f2(h.rr)); simDraw('sim-jarak', (h) => f2(h.jarak)); simDraw('sim-risiko', (h) => rp(h.risiko)); simDraw('sim-untung', (h) => rp(h.untung)); simDraw('sim-batas', (h) => rp(h.batas));
function pesanSim() { const h = hitungSim(), k = !h ? '' : !h.sah ? 'salah' : h.risiko > h.batas ? 'rugi' : h.rr < 1.5 ? 'rr' : 'baik'; semua('[data-sim-pesan]', (p) => { p.hidden = p.dataset.simPesan !== k; }); }
const simUlang = () => { SIM.forEach((n) => dash.draw(n)); pesanSim(); };
const GRIP = [['entry', 'Entry', '#FFC63A'], ['stop', 'Stop', '#FF5A45'], ['target', 'Target', '#24DB8C']];

dash.draw('candle', {
  mount: (e) => {
    const m = {svg: d3.select(e).append('svg').attr('role', 'img'), grip: {}, y: null, x: null, a: 0, n: 0, raf: 0};
    const cat = () => { if (!m.raf) m.raf = requestAnimationFrame(() => { m.raf = 0; dash.draw('candle'); if (C.sim) simUlang(); }); };
    GRIP.forEach(([k, nama, w]) => { const g = el('div', null, 'grip'); g.style.background = w; g.tabIndex = 0; g.setAttribute('role', 'slider'); g.setAttribute('aria-label', nama); g.hidden = true; e.append(g); m.grip[k] = g;
      const isi2 = (v) => { if (C.dom) v = Math.max(C.dom[0], Math.min(C.dom[1], v)); C.sim[k] = Math.round(v * 20) / 20; cat(); };
      g.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); g.focus({preventScroll: true}); g.setPointerCapture(ev.pointerId); C.tarik = k; C.dom = m.y.domain(); g.selisih = ev.clientY - e.getBoundingClientRect().top - m.y(C.sim[k]); });
      g.addEventListener('pointermove', (ev) => { if (C.tarik === k) isi2(m.y.invert(ev.clientY - e.getBoundingClientRect().top - g.selisih)); });
      const lepas = () => { if (C.tarik === k) { C.tarik = null; C.dom = null; cat(); } }; g.addEventListener('pointerup', lepas); g.addEventListener('pointercancel', lepas);
      g.addEventListener('keydown', (ev) => { const d = {ArrowUp: 1, ArrowDown: -1}[ev.key]; if (!d) return; ev.preventDefault(); isi2(C.sim[k] + d * (ev.shiftKey ? 5 : .5)); }); });
    let awal = null;
    e.addEventListener('pointerdown', (ev) => { if (ev.target.closest('.grip')) return; awal = {x: ev.clientX, g: C.geser}; e.setPointerCapture(ev.pointerId); });
    e.addEventListener('pointermove', (ev) => { if (!m.x || C.tarik) return; const px = ev.clientX - e.getBoundingClientRect().left;
      if (awal && Math.abs(ev.clientX - awal.x) > 5) { e.classList.add('pan'); C.arah = null; C.geser = awal.g + (ev.clientX - awal.x) / m.x.step(); C.geser = Math.max(0, Math.min(m.n - Math.min(m.n, C.lihat || m.n), C.geser)); cat(); dash.draw('lintas'); BACA.forEach((n) => dash.draw(n)); return; }
      const i = Math.floor(px / m.x.step()), baru = i >= 0 && i < m.x.domain().length ? m.a + i : null; if (baru !== C.arah) { C.arah = baru; cat(); BACA.forEach((n) => dash.draw(n)); } });
    const usai = () => { awal = null; e.classList.remove('pan'); }; e.addEventListener('pointerup', usai); e.addEventListener('pointercancel', usai);
    e.addEventListener('pointerleave', () => { if (C.arah !== null && !awal) { C.arah = null; cat(); BACA.forEach((n) => dash.draw(n)); } });
    return m;
  },
  update: (e, m) => {
    const g = dash.data('emas'), r = satu('ringkas'), svg = m.svg; if (g.status !== 'loading') e.classList.remove('dash-skeleton');
    const W = e.clientWidth, H = W < 560 ? 360 : 450, kanan = C.sim ? 112 : 70, bawah = 30, atas = 12; svg.selectAll('*').remove(); if (!W) return;
    svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
    if (g.status !== 'ok' || !g.data.length) { if (g.status === 'error') svg.append('text').attr('x', 0).attr('y', 30).text('Chart belum bisa dimuat.'); return; }
    const semuaD = g.data, [a, b] = jendela(semuaD.length), d = semuaD.slice(a, b), P = W - kanan; m.a = a; m.n = semuaD.length;
    const s = C.sim, lv = []; if (!s && C.garis.level && r) { if (r.aksi !== 'WAIT') lv.push([r.stop_loss, 'Stop loss', '#FF5A45'], [r.entry, 'Entry', '#FFC63A'], [r.take_profit, 'Take profit', '#24DB8C']); else lv.push([r.support_h4, 'Support', '#9EB3AA'], [r.resistance_h4, 'Resistance', '#9EB3AA']); }
    const lvl = lv.filter((x) => x[0]), nilai = [...d.flatMap((v) => [v.rendah, v.tinggi]), ...lvl.map((x) => x[0]), ...(s ? [s.entry, s.stop, s.target] : [])];
    const lo = d3.min(nilai), hi = d3.max(nilai), pad = (hi - lo) * .07; const y = d3.scaleLinear(C.dom || [lo - pad, hi + pad], [H - bawah, atas]); m.y = y;
    const x = d3.scaleBand(d3.range(d.length), [0, P]).padding(.3), cx = (i) => x(i) + x.bandwidth() / 2; m.x = x;
    svg.attr('aria-label', `Chart emas H4, harga tutup terakhir ${f2(semuaD.at(-1).tutup)} dolar`);
    svg.append('clipPath').attr('id', 'gx-clip').append('rect').attr('width', P).attr('height', H - bawah + 4);
    svg.selectAll('g.y').data(y.ticks(6)).join('g').attr('transform', (t) => `translate(0,${y(t)})`).call((q) => { q.append('line').attr('x2', P).style('stroke', '#13221C'); q.filter((t) => !s || GRIP.every(([k]) => Math.abs(y(t) - y(s[k])) > 26)).append('text').attr('x', P + 10).attr('dy', '.32em').text((t) => t); });
    const n = W < 560 ? 4 : 8, hariBaru = d.map((v, i) => i).filter((i) => i && wib(d[i].waktu, false) !== wib(d[i - 1].waktu, false) && cx(i) > 22 && cx(i) < P - 22), tiap = Math.ceil(hariBaru.length / n); hariBaru.filter((v, i) => i % tiap === 0).forEach((i) => svg.append('text').attr('x', cx(i)).attr('y', H - 6).attr('text-anchor', 'middle').text(wib(d[i].waktu, false)));
    const isiC = svg.append('g').attr('clip-path', 'url(#gx-clip)');
    if (s) { const yE = y(s.entry); [[s.target, '#24DB8C'], [s.stop, '#FF5A45']].forEach(([v, w]) => isiC.append('rect').attr('width', P).attr('y', Math.min(yE, y(v))).attr('height', Math.abs(yE - y(v))).style('fill', w).style('opacity', .13)); }
    if (C.jenis === 'candle') { const c = isiC.append('g').selectAll('g').data(d).join('g').style('color', (v) => v.tutup >= v.buka ? '#24DB8C' : '#F0685A'); const rr = Math.min(3, x.bandwidth() / 4);
      c.append('line').attr('x1', (v, i) => cx(i)).attr('x2', (v, i) => cx(i)).attr('y1', (v) => y(v.tinggi)).attr('y2', (v) => y(v.rendah)).style('stroke', 'currentColor').style('stroke-width', 1.4);
      c.append('rect').attr('x', (v, i) => x(i)).attr('width', x.bandwidth()).attr('rx', rr).attr('y', (v) => y(Math.max(v.buka, v.tutup))).attr('height', (v) => Math.max(1.5, Math.abs(y(v.buka) - y(v.tutup)))).style('stroke', 'currentColor').style('stroke-width', 1.4).style('fill', (v) => v.tutup >= v.buka ? '#060807' : 'currentColor');
    } else { const gr = svg.append('linearGradient').attr('id', 'gx-isi').attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', 1); gr.append('stop').attr('offset', 0).attr('stop-color', '#24DB8C').attr('stop-opacity', .38); gr.append('stop').attr('offset', 1).attr('stop-color', '#24DB8C').attr('stop-opacity', 0);
      isiC.append('path').attr('d', d3.area().x((v, i) => cx(i)).y0(H - bawah).y1((v) => y(v.tutup))(d)).style('fill', 'url(#gx-isi)'); isiC.append('path').attr('d', d3.line().x((v, i) => cx(i)).y((v) => y(v.tutup))(d)).style('fill', 'none').style('stroke', '#24DB8C').style('stroke-width', 2.4); }
    Object.keys(WARNA).filter((k) => C.garis[k]).forEach((k) => isiC.append('path').attr('d', d3.line().defined((v) => v[k] !== null).x((v, i) => cx(i)).y((v) => y(v[k]))(d)).style('fill', 'none').style('stroke', WARNA[k]).style('stroke-width', 2.2).style('stroke-dasharray', k === 'ema200' ? '7 5' : null));
    lvl.forEach(([v, nama, w]) => { svg.append('line').attr('x2', P).attr('y1', y(v)).attr('y2', y(v)).style('stroke', w).style('stroke-dasharray', '3 6').style('stroke-width', 1.4); svg.append('text').attr('x', 6).attr('y', y(v) + (nama === 'Support' ? 16 : -6)).text(`${nama} ${f2(v)}`).style('fill', '#EDF6F2').style('paint-order', 'stroke').style('stroke', '#060807').style('stroke-width', 5); });
    const akhir = semuaD.at(-1), tag = (yy, t, w, tw) => { const q = svg.append('g').attr('transform', `translate(${P + 4},${yy})`); q.append('rect').attr('y', -12).attr('width', kanan - 4).attr('height', 24).attr('rx', 9).style('fill', w); q.append('text').attr('x', (kanan - 4) / 2).attr('dy', '.34em').attr('text-anchor', 'middle').style('fill', tw).style('font-weight', 700).text(t); };
    const ya = y(akhir.tutup); if (!s && ya > atas && ya < H - bawah) tag(ya, f2(akhir.tutup), '#EBF0EE', '#09110E');
    if (C.arah !== null && semuaD[C.arah] && C.arah >= a && C.arah < b) { const i = C.arah - a, v = semuaD[C.arah]; svg.append('line').attr('x1', cx(i)).attr('x2', cx(i)).attr('y1', atas).attr('y2', H - bawah).style('stroke', '#EBF0EE').style('stroke-dasharray', '2 4'); svg.append('circle').attr('cx', cx(i)).attr('cy', y(v.tutup)).attr('r', 5.5).style('fill', '#FFC63A').style('stroke', '#060807').style('stroke-width', 2.5); if (!s) tag(y(v.tutup), f2(v.tutup), '#FFC63A', '#241900'); }
    // label yang berdekatan digeser supaya tidak bertumpuk, garisnya tetap di harga yang benar
    const letak = {}; if (s) { const u = GRIP.map(([k]) => [k, y(s[k])]).sort((p, q) => p[1] - q[1]); for (let z = 0; z < 6; z++) for (let i = 1; i < 3; i++) { const kurang = 38 - (u[i][1] - u[i - 1][1]); if (kurang > 0) { u[i][1] += kurang / 2; u[i - 1][1] -= kurang / 2; } } u.forEach(([k, v]) => { letak[k] = v; }); }
    GRIP.forEach(([k, nama, w]) => { const h = m.grip[k]; h.hidden = !s; if (!s) return; const yy = y(s[k]); svg.append('path').attr('d', `M0 ${yy}H${P - 2}L${W - 103} ${letak[k]}`).style('fill', 'none').style('stroke', w).style('stroke-width', 2.2); h.style.top = `${letak[k]}px`; h.textContent = `${nama} ${f2(s[k])}`; h.setAttribute('aria-valuenow', s[k]); h.setAttribute('aria-valuemin', Math.round(y.domain()[0])); h.setAttribute('aria-valuemax', Math.round(y.domain()[1])); });
    if (s && C.tarik) m.grip[C.tarik].style.zIndex = 3; else GRIP.forEach(([k]) => { m.grip[k].style.zIndex = k === 'entry' ? 1 : 2; });
  },
  unmount: (e, m) => cancelAnimationFrame(m.raf)
});
dash.draw('lintas', {
  mount: (e) => {
    const m = {svg: d3.select(e).append('svg').attr('aria-hidden', 'true'), x: null, n: 0}; let t = null;
    const di = (ev) => m.x.invert(ev.clientX - e.getBoundingClientRect().left);
    const tandai = () => { semua('[data-rentang]', (b) => b.setAttribute('aria-pressed', false)); };
    e.addEventListener('pointerdown', (ev) => { if (!m.x) return; const [a, b] = jendela(m.n), v = di(ev), px = (z) => Math.abs(m.x(z) - m.x(v)); e.setPointerCapture(ev.pointerId);
      t = px(a) < 16 ? {k: 'a', a, b} : px(b) < 16 ? {k: 'b', a, b} : {k: 'm', v: v >= a && v <= b ? v : (a + b) / 2, a, b}; if (t.k === 'm' && !(v >= a && v <= b)) geser(ev); });
    const geser = (ev) => { const v = di(ev); let {a, b} = t; if (t.k === 'a') { a = Math.max(0, Math.min(b - 10, v)); tandai(); } else if (t.k === 'b') { b = Math.min(m.n, Math.max(a + 10, v)); tandai(); } else { const l = b - a; a = Math.max(0, Math.min(m.n - l, a + v - t.v)); b = a + l; } C.lihat = b - a; C.geser = m.n - b; C.arah = null; gambarChart(); };
    e.addEventListener('pointermove', (ev) => { if (t) geser(ev); }); const usai = () => { t = null; }; e.addEventListener('pointerup', usai); e.addEventListener('pointercancel', usai); return m;
  },
  update: (e, m) => {
    const d = rows('emas'), W = e.clientWidth, H = 64, P = W - 70; m.svg.selectAll('*').remove(); if (!d.length || !W) return; m.n = d.length;
    m.svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H); const x = d3.scaleLinear([0, d.length], [0, P]), y = d3.scaleLinear(d3.extent(d, (v) => v.tutup), [H - 8, 8]), [a, b] = jendela(d.length); m.x = x;
    m.svg.append('rect').attr('width', P).attr('height', H).attr('rx', 14).style('fill', '#111C18').style('opacity', .5);
    m.svg.append('path').attr('d', d3.area().x((v, i) => x(i + .5)).y0(H - 4).y1((v) => y(v.tutup))(d)).style('fill', '#2A674D').style('opacity', .75);
    m.svg.append('rect').attr('x', x(a)).attr('width', x(b) - x(a)).attr('height', H - 2).attr('y', 1).attr('rx', 13).style('fill', '#EBF0EE').style('fill-opacity', .14).style('stroke', '#EBF0EE').style('stroke-width', 2);
    [a, b].forEach((v) => m.svg.append('rect').attr('x', Math.max(0, Math.min(P - 8, x(v) - 4))).attr('y', H / 2 - 13).attr('width', 8).attr('height', 26).attr('rx', 4).style('fill', '#EBF0EE').style('cursor', 'ew-resize'));
  }, unmount: () => {}
});
semua('[data-rentang]', (b) => b.addEventListener('click', () => { C.lihat = +b.dataset.rentang; C.geser = 0; C.arah = null; semua('[data-rentang]', (x) => x.setAttribute('aria-pressed', x === b)); gambarChart(); }));
semua('[data-jenis]', (b) => b.addEventListener('click', () => { C.jenis = b.dataset.jenis; semua('[data-jenis]', (x) => x.setAttribute('aria-pressed', x === b)); gambarChart(); }));
semua('[data-garis]', (b) => b.addEventListener('click', () => { const k = b.dataset.garis; C.garis[k] = !C.garis[k]; b.setAttribute('aria-pressed', C.garis[k]); gambarChart(); }));
const setSim = (s) => { C.sim = s; semua('.cw', (c) => c.classList.toggle('sim', !!s)); tampil('#simulasi', !!s); semua('[data-sim]', (b) => b.setAttribute('aria-pressed', !!s)); gambarChart(); simUlang(); };
semua('[data-sim]', (b) => b.addEventListener('click', () => { if (!C.sim) { C.lihat = 18; C.geser = 0; semua('[data-rentang]', (x) => x.setAttribute('aria-pressed', x.dataset.rentang === '18')); } setSim(C.sim ? null : rencanaAwal()); }));
semua('[data-sim-ulang]', (b) => b.addEventListener('click', () => setSim(rencanaAwal())));
semua('[data-sim-pakai]', (b) => b.addEventListener('click', () => { const h = hitungSim(); if (!h || !h.jarak) return; dash.setParams({sl: Math.round(h.jarak * 100) / 100}); buka_tab('risiko'); }));

// grafik makro
Object.entries({DGS10: '%', DTWEXBGS: ''}).forEach(([kode, unit]) => {
  const data = () => rows('makro').filter((x) => x.seri === kode).map((x) => ({t: new Date(x.hari), v: +x.nilai}));
  const tgl = (t) => `${t.getUTCDate()} ${BLN[t.getUTCMonth()]}`;
  dash.draw(`m-${kode}`, (e) => { const d = data(), a = d.at(-1), b = d.at(-6); teks(e, a && `${f2(a.v)}${unit}, ${a.v >= b?.v ? 'naik' : 'turun'} ${f2(Math.abs(a.v - (b?.v ?? a.v)))} dalam 5 hari data, per ${tgl(a.t)}`); });
  dash.draw(`c-${kode}`, (e) => {
    const d = data(); e.replaceChildren(); if (d.length < 2) { e.append(el('p', 'Data belum tersedia.', 'mut')); return; }
    const W = e.clientWidth, H = 180, kanan = 56, x = d3.scaleUtc(d3.extent(d, (v) => v.t), [4, W - kanan]), y = d3.scaleLinear(d3.extent(d, (v) => v.v), [H - 30, 12]).nice(4);
    const svg = d3.select(e).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', `Nilai terakhir ${f2(d.at(-1).v)}${unit}`);
    const gr = svg.append('linearGradient').attr('id', `gx-${kode}`).attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', 1); gr.append('stop').attr('offset', 0).attr('stop-color', '#FFC63A').attr('stop-opacity', .34); gr.append('stop').attr('offset', 1).attr('stop-color', '#FFC63A').attr('stop-opacity', 0);
    svg.selectAll('g').data(y.ticks(3)).join('g').attr('transform', (t) => `translate(0,${y(t)})`).call((s) => { s.append('line').attr('x2', W - kanan).style('stroke', '#13221C'); s.append('text').attr('x', W - kanan + 9).attr('dy', '.32em').text((t) => t + unit); });
    [0, Math.floor(d.length / 2), d.length - 1].forEach((i, k) => svg.append('text').attr('x', x(d[i].t)).attr('y', H - 6).attr('text-anchor', ['start', 'middle', 'end'][k]).text(tgl(d[i].t)));
    svg.append('path').attr('d', d3.area((v) => x(v.t), H - 30, (v) => y(v.v))(d)).style('fill', `url(#gx-${kode})`);
    svg.append('path').attr('d', d3.line((v) => x(v.t), (v) => y(v.v))(d)).style('fill', 'none').style('stroke', '#FFC63A').style('stroke-width', 2.4);
    const dot = svg.append('circle').attr('r', 6).style('fill', '#FFC63A').style('stroke', '#060807').style('stroke-width', 2.5).attr('cx', x(d.at(-1).t)).attr('cy', y(d.at(-1).v)), tip = el('div', '', 'tip'); tip.style.visibility = 'hidden'; e.append(tip);
    svg.append('rect').attr('width', W - kanan).attr('height', H).style('fill', 'transparent').on('pointermove', (ev) => { const v = d[d3.bisector((q) => q.t).center(d, x.invert(d3.pointer(ev)[0]))]; dot.attr('cx', x(v.t)).attr('cy', y(v.v)); tip.textContent = `${tgl(v.t)}: ${f2(v.v)}${unit}`; tip.style.visibility = 'visible'; tip.style.top = `${Math.max(0, y(v.v) - 48)}px`; tip.style.left = `${Math.max(0, Math.min(x(v.t) - tip.offsetWidth / 2, W - tip.offsetWidth))}px`; }).on('pointerleave', () => { dot.attr('cx', x(d.at(-1).t)).attr('cy', y(d.at(-1).v)); tip.style.visibility = 'hidden'; });
  });
});
dash.onData(sikap); dash.onData(selaras);
