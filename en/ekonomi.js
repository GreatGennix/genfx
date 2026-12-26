// GenCoin, daily login, misi, rank, dan lencana. Satu dompet per orang; ranking membaca ringkasannya saja.
const hariKe = (t = Date.now()) => Math.floor((t + 7 * 36e5) / 864e5), pekanKe = (h = hariKe()) => Math.floor((h + 3) / 7), tglHari = (h) => new Date(h * 864e5), bulanKe = (h = hariKe()) => { const d = tglHari(h); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
const SERI_BESAR = {14: 50, 30: 100, 60: 150, 100: 250}, ULANG_MAKS = 40;
const BIAYA = {xau: 10, teknikal: 5, skenario: 15, makro: 8, valas: 8, rencana: 5, jurnal: 5, tanya: 2, strategi: 0}, GRATIS_TANYA = 5;
const DOM = () => { if (!GX.dompet) GX.dompet = {saldo: 0, seri: 0, terpanjang: 0, terakhir: 0, klaim: [], catatan: [], masuk: 0, keluar: 0, capai: {}, log: {}, harian: null}; const d = GX.dompet, h = hariKe(); if (!d.harian || d.harian.h !== h) { if (d.harian) d.kmr = d.harian; d.harian = {h, tanya: 0, ulang: 0, misi: {}, ambil: []}; } d.capai = d.capai || {}; d.log = d.log || {}; return d; };
const PROFIL = () => GX.profil || (GX.profil = {});
const simpanDompet = () => { const d = DOM(), h = hariKe(); Object.keys(d.log).forEach((k) => { if (+k < h - 40) delete d.log[k]; }); d.catatan = d.catatan.slice(0, 80); d.klaim = d.klaim.slice(-70); GX.simpan('dompet', d); dash.segar(); if (typeof kirimPeringkat === 'function') kirimPeringkat(); };
const simpanProfil = () => { GX.simpan('profil', PROFIL()); dash.segar(); };

// catat kegiatan per hari: x = XP, b = poin belajar, m = menit fokus
const catatHari = (k, n) => { const d = DOM(), h = hariKe(), r = d.log[h] || (d.log[h] = {}); r[k] = (r[k] || 0) + n; if (k === 'x' && typeof tambahPoin === 'function') tambahPoin(n); };
const jumlahLog = (k, dari) => Object.entries(DOM().log).reduce((a, [h, r]) => a + (+h >= dari ? r[k] || 0 : 0), 0);
const awalPekan = () => { const h = hariKe(); return pekanKe(h) * 7 - 3; }, awalBulan = () => { const d = tglHari(hariKe()); return hariKe() - d.getUTCDate() + 1; };

// GenCoin masuk dan keluar
function beri(n, ket, {kunci = null, ulang = false, dari = null, senyap = false} = {}) {
  const d = DOM(); if (kunci && d.capai[kunci]) return 0; if (ulang) { n = Math.min(n, ULANG_MAKS - d.harian.ulang); if (n <= 0) return 0; d.harian.ulang += n; } if (kunci) d.capai[kunci] = hariKe();
  d.saldo += n; d.masuk += n; d.catatan.unshift([Date.now(), n, ket]); KOIN.catat(n, ket); simpanDompet(); if (!senyap) terbangKoin(n, dari); return n;
}
// sudah masuk di server, di sini hanya ditulis di riwayat
const catatMasuk = (n, ket) => { const d = DOM(); d.masuk += n; d.catatan.unshift([Date.now(), n, ket]); simpanDompet(); };
function bayar(n, ket) { const d = DOM(); if (d.saldo < n) return false; d.saldo -= n; d.keluar += n; d.catatan.unshift([Date.now(), -n, ket]); KOIN.catat(-n, ket); simpanDompet(); SFX.main('koin'); return true; }
const kembalikan = (n, ket) => { const d = DOM(); d.saldo += n; d.keluar -= n; d.catatan.unshift([Date.now(), n, `Returned: ${ket}`]); KOIN.catat(n, 'Dikembalikan'); simpanDompet(); };

// koin terbang dari tempat kejadian ke dompet
let titikAkhir = null; document.addEventListener('pointerdown', (ev) => { titikAkhir = [ev.clientX, ev.clientY]; }, true);
function terbangKoin(n, dari) {
  const t = [...document.querySelectorAll('[data-dompet]')].find((e) => e.offsetParent); SFX.main('koin'); if (!t) return; const b = t.getBoundingClientRect(), X = b.left + 22, Y = b.top + b.height / 2, a = dari ? dari.getBoundingClientRect() : null, [x0, y0] = a ? [a.left + a.width / 2, a.top + a.height / 2] : titikAkhir || [innerWidth / 2, innerHeight / 2];
  const wadah = [...document.querySelectorAll('dialog[open]')].pop() || lapisan, plus = el('b', `+${n}`, 'plus-koin'); plus.style.left = `${x0}px`; plus.style.top = `${y0 - 26}px`; wadah.append(plus); plus.animate([{transform: 'translate(-50%, 0) scale(.6)', opacity: 0}, {transform: 'translate(-50%, -14px) scale(1.15)', opacity: 1, offset: .2}, {transform: 'translate(-50%, -52px) scale(1)', opacity: 0}], {duration: tenang ? 600 : 1300, easing: 'ease-out'}).onfinish = () => plus.remove();
  if (tenang) return; const N = Math.min(14, 5 + Math.floor(n / 6)); for (let i = 0; i < N; i++) { const k = el('img', null, 'koin-t'); k.src = 'img/koin.webp'; k.alt = ''; const s = 20 + Math.random() * 12, r = 40 + Math.random() * 70, q = Math.random() * 6.28; k.style.width = `${s}px`; wadah.append(k); const mx = x0 + Math.cos(q) * r, my = y0 + Math.sin(q) * r - 30; k.animate([{transform: `translate(${x0 - s / 2}px, ${y0 - s / 2}px) scale(.3) rotateY(0)`, opacity: 0}, {transform: `translate(${mx}px, ${my}px) scale(1) rotateY(360deg)`, opacity: 1, offset: .32, easing: 'cubic-bezier(.5,0,.8,.4)'}, {transform: `translate(${X - s / 2}px, ${Y - s / 2}px) scale(.55) rotateY(1080deg)`, opacity: 1}], {duration: 850 + i * 55, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards', delay: i * 28}).onfinish = () => { k.remove(); if (i % 3 === 0) { SFX.nada(900 + i * 60, .06, 'sine', .025); t.animate([{transform: 'scale(1)'}, {transform: 'scale(1.09)'}, {transform: 'scale(1)'}], 180); } }; }
}

// daily login: satu hari terlewat ditutup pelindung, lebih dari itu serinya turun separuh, tidak pernah nol
const sudahKlaim = () => DOM().terakhir === hariKe();
const seriNanti = () => { const d = DOM(), h = hariKe(); if (d.terakhir === h) return {seri: d.seri}; if (!d.terakhir) return {seri: 1}; const beda = h - d.terakhir; if (beda === 1) return {seri: d.seri + 1}; if (beda === 2 && (d.beku !== pekanKe(h) || (punya('perisai2') && (d.bekuN || 1) < 2))) return {seri: d.seri + 1, beku: true}; const sisa = MS().ps, perlu = beda - 1 - (d.beku !== pekanKe(h) ? 1 : 0); if (perlu > 0 && perlu <= sisa) return {seri: d.seri + 1, beku: true, ps: perlu}; return {seri: Math.max(1, Math.floor(d.seri / 2)), turun: d.seri > 1}; };
// hadiahnya sendiri dibagikan lewat Daily Login (harian.js), di sini hanya serinya
function catatSeri() {
  if (!GX.termuat || sudahKlaim()) return; const d = DOM(), h = hariKe(), s = seriNanti(); d.seri = s.seri; if (s.beku) { d.bekuN = d.beku === pekanKe(h) ? (d.bekuN || 1) + 1 : 1; d.beku = pekanKe(h); } if (s.ps) { MS().ps -= s.ps; simpanMs(); } d.terpanjang = Math.max(d.terpanjang || 0, d.seri); d.terakhir = h; d.klaim.push(h); hitungU('hadiah_harian'); simpanDompet(); tambahXp(5, true); tambahPoin(10); statCatat('disiplin', .9, 'login'); setTimeout(cekKartu, 3200);
  if (SERI_BESAR[d.seri]) setTimeout(() => { if (beri(SERI_BESAR[d.seri], `${d.seri}-day streak`, {kunci: `seri${d.seri}`})) { hujanKoin(30); kabari(`${d.seri}-day streak`, `Bonus ${SERI_BESAR[d.seri]} GenCoin`, 'mahkota'); } }, 1100); if (s.beku) setTimeout(() => kabari('Streak Shield used', 'One missed day does not break your streak', 'bintang'), 900); cekLencana();
}

// misi: tiga tiap hari, tidak ada yang meminta membuka posisi
const MISI = {modul: ['Finish 1 lesson', 1, 'akademi'], kartu: ['Review 5 term cards', 5, 'hafalan'], game: ['Finish 1 game', 1, 'arcade'], mental: ['Fill in the mind check', 1, 'mental'], jurnal: ['Fill in today\'s trading journal', 1, 'catatan'], kelas: ['Try 1 indicator class', 1, 'indikator'], kabar: ['Read today\'s gold news', 1, 'berita']}, UPAH_MISI = 10;
const misiPilih = (h) => ['modul', ...Object.keys(MISI).filter((k) => k !== 'modul').sort((a, b) => benih(a + h) - benih(b + h)).slice(0, 2)];
const misiHari = () => { return misiPilih(hariKe()).map((k) => { const d = DOM().harian, n = Math.min(MISI[k][1], d.misi[k] || 0); return {k, nama: MISI[k][0], n, dari: MISI[k][1], ke: MISI[k][2], beres: n >= MISI[k][1], diambil: d.ambil.includes(k)}; }); };
const hitungU = (k) => document.dispatchEvent(new CustomEvent('gx-ukur', {detail: k}));
const majuMisi = (k, n = 1, jenis = null) => { document.dispatchEvent(new CustomEvent('gx-kegiatan', {detail: {k, n, jenis}})); const d = DOM().harian, a = d.misi[k] || 0; d.misi[k] = a + n; if (MISI[k] && a < MISI[k][1] && a + n >= MISI[k][1] && misiHari().some((m) => m.k === k)) setTimeout(() => kabari('Mission complete', `${MISI[k][0]}. Claim the reward on Home`, 'bintang'), 1500); simpanDompet(); };
const ambilMisi = (k, tombol) => { const m = misiHari().find((x) => x.k === k); if (!m || !m.beres || m.diambil) return; DOM().harian.ambil.push(k); hitungU('hadiah_misi'); statCatat('disiplin', 1, 'misi'); tambahPoin(15); beri(UPAH_MISI, `Mission: ${m.nama}`, {dari: tombol}); if (misiHari().every((x) => x.diambil)) { beri(10, 'Three missions complete', {dari: tombol}); hujanKoin(16); } };

// rank: 15 batu berbeda (permata.js). Naiknya dari XP belajar dan latihan, bukan dari untung
const BATU = [['Bronze', '#E0A06A', '#8A4B1F'], ['Silver', '#E4ECEA', '#7E8F8B'], ['Gold', '#FFD978', '#A8741A'], ['Emerald', '#5FF0B4', '#0B7A50'], ['Diamond', '#D6F1FF', '#4B8FC4']];
const AMBANG = [0, 60, 140, 240, 360, 500, 660, 850, 1080, 1350, 1700, 2100, 2600, 3300, 4200], ROMA = ['III', 'II', 'I'];
const rankDari = (xp) => { const i = AMBANG.findLastIndex((a) => xp >= a), t = Math.floor(i / 3), n = AMBANG[i + 1]; return {xp, no: i + 1, tier: t, nama: `${BATU[t][0]} ${ROMA[i % 3]}`, isi: n ? (xp - AMBANG[i]) / (n - AMBANG[i]) : 1, sisa: n ? n - xp : 0}; };
let idG = 0;
const AVATAR = ['robot', 'bull', 'bear', 'mahkota', 'roket', 'bintang'];
const avatar = (n, px = 40, gs = null) => { const q = typeof n === 'string' ? n : ''; if (q.startsWith('s-') && skinDari(q.slice(2))) { const w = el('span', null, 'ava a-hewan a-skin'), s = skinDari(q.slice(2)); w.style.width = w.style.height = `${px}px`; w.style.setProperty('--ra', RARITAS[s.r][1]); w.append(gambarSkin(s, Math.round(px * .86), false)); return w; } if (q.startsWith('m-') && MAV[q.slice(2)]) { const w = el('span', null, `ava a-musim m-${q.slice(2)}`), i = el('img'); w.style.width = w.style.height = `${px}px`; i.src = `img/musim/${q.slice(2)}.webp`; i.alt = ''; w.append(i); return w; } const hw = typeof n === 'string' && n.startsWith('h-') && HEWAN.find((h) => h.id === n.slice(2)); if (hw) { const w = el('span', null, 'ava a-hewan'); w.style.width = w.style.height = `${px}px`; w.append(gambarHewan(hw, Math.round(px * .86))); return w; } const s = el('span', null, `ava a-${AVATAR.includes(n) ? n : 'robot'}`), i = el('img'); s.style.width = s.style.height = `${px}px`; i.src = n === 'robot' || !AVATAR.includes(n) ? genMuka(gs) : `img/${n}.webp`; i.alt = ''; s.append(i); return s; };

// medali pencapaian ada di piala.js
const cekLencana = () => cekPiala();
