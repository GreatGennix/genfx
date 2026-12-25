// Mesin GenFX Market: katalog, inventaris, dan pembelian. Di website semuanya diperiksa server; browser hanya meminta dan menampilkan.
const acakK = (n = 16) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map((x) => (x % 36).toString(36)).join(''); }, nomorB = () => crypto.randomUUID ? crypto.randomUUID() : [8, 4, 4, 4, 12].map((n) => Array.from({length: n}, () => Math.floor(Math.random() * 16).toString(16)).join('')).join('-');

// GenCoin: tiap masuk dan keluar diantre, lalu dicatat di server. Saldo server yang dipakai untuk membeli.
const KOIN = (() => {
  const web = DM.web, ant = () => { const d = DOM(); return d.ant || (d.ant = []); }, jml = () => ant().reduce((a, x) => a + x[1], 0); let jalan = null, t = 0;
  const catat = (n, ket) => { if (!web || !n) return; const A = ant(); if (A.length > 150) { const z = A[A.length - 1]; if (z[1] > 0 === n > 0) { z[1] += n; return; } } A.push([acakK(), n, String(ket).slice(0, 80)]); clearTimeout(t); t = setTimeout(() => kirim().catch(() => {}), 5000); };
  const terima = (koin) => { if (!Number.isFinite(koin)) return; const d = DOM(), v = Math.max(0, koin + jml()); if (d.saldo !== v) { d.saldo = v; simpanDompet(); } };
  async function sekali() { const d = DOM(), A = ant().slice(0, 150), r = await JARING.rpc('catat_koin', {e: A, awal: Math.max(0, Math.round(d.saldo - jml()))}), B = new Set(r.beres || []); d.ant = ant().filter((x) => !B.has(x[0])); d.ks = Date.now(); terima(r.koin); simpanDompet(); return d.ant.length && A.length ? sekali() : r.koin; }
  const kirim = () => !web ? Promise.resolve() : jalan || (jalan = sekali().finally(() => { jalan = null; })); return {catat, kirim, terima, sisa: () => ant().length};
})();

const MK = (() => {
  const web = DM.web; let kat = ingat.baca('gx-katalog', null) || [], mil = web ? new Map(ingat.baca('gx-milik', [])) : null, muatT = 0, putus = false, janji = null;
  const milik = () => web ? mil : new Map(Object.entries((GX.termuat && DOM().brg) || {})), siar = () => { if (GX.termuat) dash.segar(); }, cari = (id) => kat.find((b) => b.id === id);
  const lewat = (b) => !!b.x || (!!b.s && Date.parse(b.s) <= Date.now()), punya = (id, asli = false) => (!asli && jelajah()) || (GX.termuat && milik().has(id));
  const terima = (r) => { if (!r || typeof r !== 'object') return; putus = false; if (Array.isArray(r.barang) && r.barang.length) { kat = r.barang; ingat.tulis('gx-katalog', kat); } if (Array.isArray(r.milik)) { mil = new Map(r.milik); ingat.tulis('gx-milik', [...mil]); } if (Number.isFinite(r.d)) DM.setel(r.d); if (Number.isFinite(r.koin)) KOIN.terima(r.koin); siar(); };
  const cadang = async () => { if (kat.length) return; try { const r = await fetch('katalog.json'); if (r.ok) { const j = await r.json(); if (!kat.length) { kat = j.barang; siar(); } } } catch {} };
  const muat = (paksa = false) => { if (!paksa && Date.now() - muatT < 6e4) return janji || Promise.resolve(); muatT = Date.now(); return janji = (async () => { await cadang(); if (!web) { siar(); return; } try { await KOIN.kirim(); terima(await JARING.rpc('buka_market')); } catch (e) { putus = true; muatT = Date.now() - 4e4; siar(); console.warn('GenFX: market belum terjangkau.', e && e.message); } })(); };
  const uang = (b) => b.u === 'k' ? GX.termuat ? DOM().saldo : 0 : DM.kini().d, sanggup = (b) => uang(b) >= b.h;
  // satu ketukan tombol beli punya satu nomor. Kalau jaringan putus dan dicoba lagi, server tidak memotong dua kali
  async function beli(b, nomor) {
    const d = DOM(), tulis = () => { d.keluar += b.h; d.catatan.unshift([Date.now(), -b.h, `Market: ${b.n}`]); };
    if (web) { if (b.u === 'k') await KOIN.kirim(); const r = await JARING.rpc('beli_barang', {barang: b.id, kunci: nomor}); if (b.u === 'k') tulis(); terima(r); simpanDompet(); }
    else { if (milik().has(b.id)) throw Object.assign(new Error('punya'), {code: '22023'}); if (lewat(b)) throw Object.assign(new Error('tutup'), {code: '22023'}); if (!sanggup(b)) throw Object.assign(new Error('kurang'), {code: 'P0001'}); if (b.u === 'k') { d.saldo -= b.h; tulis(); } else { d.dm -= b.h; (d.dc = d.dc || []).unshift([Date.now(), Date.now(), -b.h, b.id]); d.dc = d.dc.slice(0, 20); } d.brg = {...(d.brg || {}), [b.id]: Date.now()}; simpanDompet(); }
    hitungU('market_beli'); if (typeof kirimPeringkat === 'function') kirimPeringkat();
  }
  const suka = () => new Set(PROFIL().suka || []), setSuka = (id) => { const S = suka(), y = !S.has(id); if (y) S.add(id); else S.delete(id); PROFIL().suka = [...S].slice(-60); simpanProfil(); return y; };
  return {web, muat, beli, cari, punya, milik, lewat, uang, sanggup, suka, setSuka, semua: () => kat, jual: () => kat.filter((b) => !lewat(b)), putus: () => putus, siap: () => kat.length > 0};
})();

// memakai dan melepas barang. Satu jenis satu tempat, jadi yang baru menggantikan yang lama
const SLOT = {tp: 'tp', km: 'km', bk: 'bingkai', nk: 'nick', ct: 'ct', bn: 'banner', fx: 'konf'}, JENIS_B = {tp: 'GEN headwear', km: 'GEN eyewear', bk: 'Photo frame', nk: 'Title', ct: 'Companion', bn: 'Banner', sc: 'Show Off card scene', st: 'Show Off stickers', fx: 'Celebration effect', bl: 'Practice pack'};
const dipakaiB = (b) => b.j === 'sc' ? SO().sc === b.id : !!SLOT[b.j] && PROFIL()[SLOT[b.j]] === b.id && (['tp', 'km'].includes(b.j) ? (PROFIL().avatar || 'robot') === 'robot' : true);
function pakaiB(b) { const p = PROFIL(); if (b.j === 'bl') { bukaLatihB(b.id); return; } if (b.j === 'st' || b.j === 'sc') { if (b.j === 'sc') { SO().sc = b.id; simpanProfil(); } pamer(b.j === 'st' ? 'stiker' : 'latar'); return; } p[SLOT[b.j]] = b.id; if (b.j === 'tp' || b.j === 'km') p.avatar = 'robot'; if (b.j === 'bn') bnCoba = null; simpanProfil(); kirimPeringkat(); SFX.main('nyala'); if (b.j === 'fx') PUAS.konfeti(1); kabari(`${b.n} in use`, {tp: 'Your GEN is wearing it now', km: 'Your GEN is wearing it now', ct: 'It\'s waiting for you on Home', fx: 'Shows up every time you celebrate'}[b.j] || 'Shown on your player card', 'gen-kecil'); }
function lepasB(b) { const p = PROFIL(); if (b.j === 'sc') SO().sc = 'zamrud'; else if (SLOT[b.j]) delete p[SLOT[b.j]]; simpanProfil(); kirimPeringkat(); SFX.main('mati'); }

// yang tampil di kartu: milik sendiri diperiksa di sini, milik orang lain sudah diperiksa server saat dikirim
const pakaianKu = (k, asli = false) => { const v = PROFIL()[k]; return v && (k === 'tp' ? TOPI : k === 'km' ? KACA : TEMAN)[v] && MK.punya(v, asli) ? v : null; }, temanKu = (asli = false) => pakaianKu('ct', asli), namaTm = () => String(PROFIL().ctn || '').trim() || (temanKu() ? TEMAN[temanKu()].n : '');
const bkR = (r) => CINCIN[r.bk] ? r.bk : BINGKAI.some((x) => x[0] === r.bk && rankDari(r.x).no >= x[2]) ? r.bk : 'polos', temanR = (r) => TEMAN[r.ct] ? r.ct : null;

// gambar satu barang, dipakai di etalase, rincian, dan koleksi
function gambarB(b, px = 110, hidup = false) {
  if (b.j === 'tp') return genB(b.id, pakaianKu('km'), px, 'bersih'); if (b.j === 'km') return genB(pakaianKu('tp'), b.id, px, 'bersih');
  if (b.j === 'bk') { const w = berbingkai(avatarKu(Math.round(px * .72)), b.id); w.classList.add('gb-bk'); return w; } if (b.j === 'ct') return gambarT(b.id, px, hidup); if (b.j === 'nk') { const s = el('span', NICKX[b.id], 'gb-nk'); return s; }
  if (b.j === 'bn') { const w = bannerEl(b.id, hidup ? 10 : 3); w.classList.add('gb-bn'); w.style.width = `${Math.round(px * 1.5)}px`; w.style.height = `${Math.round(px * .86)}px`; return w; }
  if (b.j === 'st') { const w = el('span', null, 'gb-st'); w.style.width = `${px * 1.12}px`; PAKET_ST[b.id].forEach((s) => w.append(gambarSt(s, px * .53))); return w; }
  if (b.j === 'sc') { const c = el('canvas', null, 'gb-sc'); c.width = 216; c.height = 270; c.style.height = `${px * 1.06}px`; const x = c.getContext('2d'); LATAR_SO[b.id].f(x, 216, 270, PERMATA[noKu() - 1][1]); const g = new Image(); g.onload = () => x.drawImage(g, 58, 72, 100, 100); g.src = `img/batu/${noKu()}k.webp`; return c; }
  if (b.j === 'fx') { const s = el('span', null, 'gb-fx'); s.style.width = s.style.height = `${px}px`; const K = KONFX[b.id], r = acakB(b.id.length * 97 + b.h); let g = ''; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + r() * .3, q = 26 + r() * 62, X = 100 + Math.cos(a) * q, Y = 100 + Math.sin(a) * q, z = 5 + r() * 7, w = K.w[i % K.w.length]; g += K.api ? `<path d="M${(100 + Math.cos(a) * 16).toFixed(0)} ${(100 + Math.sin(a) * 16).toFixed(0)}L${X.toFixed(0)} ${Y.toFixed(0)}" stroke="${w}" stroke-width="5" stroke-linecap="round"/>` : K.b[0] === 'berlian' ? `<path transform="translate(${X.toFixed(0)} ${Y.toFixed(0)}) rotate(${(r() * 80 - 40).toFixed(0)}) scale(${(z / 9).toFixed(2)})" d="M-7-8H7l7 8L0 13-14 0z" fill="${w}"/>` : `<circle cx="${X.toFixed(0)}" cy="${Y.toFixed(0)}" r="${z.toFixed(0)}" fill="${w}"/><circle cx="${(X - z * .25).toFixed(0)}" cy="${(Y - z * .25).toFixed(0)}" r="${(z * .4).toFixed(1)}" fill="#fff" opacity=".6"/>`; } s.innerHTML = svgB('0 0 200 200', g); return s; }
  const s = el('span', null, 'gb-bl'), I = {'x-l-tren': '<path d="M20 78l24-20 18 12 24-30 20 10 26-32M112 18h20v20" stroke="#2BD491"/>', 'x-l-candle': '<path d="M42 12v76M78 22v66M114 8v74" stroke="#CFE6DA"/><path d="M32 30h20v38H32zM104 22h20v42h-20z" fill="#2BD491" stroke="none"/><path d="M68 40h20v32H68z" fill="#F0565A" stroke="none"/>', 'x-l-level': '<path d="M14 22h128M14 76h128" stroke="#FFD65A" stroke-dasharray="3 10"/><path d="M18 60l20-34 22 46 24-46 22 46 28-40" stroke="#2BD491"/>', 'x-l-risiko': '<path d="M18 14h118v30H18z" fill="#2BD491" stroke="none" opacity=".55"/><path d="M18 50h118v18H18z" fill="#F0565A" stroke="none" opacity=".6"/><path d="M14 47h128" stroke="#fff"/><path d="M40 47l20 14 24-34 30-6" stroke="#FFD65A"/>'}[b.id]; s.style.width = `${px * 1.2}px`; s.innerHTML = `<svg viewBox="0 0 156 96" aria-hidden="true"><g fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${I}</g></svg>`; return s;
}
const ketB = (b) => BHS.kini === 'en' ? b.e : b.t, hargaB = (b, px = 20) => { if (b.u === 'd') return hargaDm(b.h, px); const s = el('span', null, 'rd-h'), i = el('img'); i.src = 'img/koin.webp'; i.alt = 'GenCoin'; i.style.width = `${px + 2}px`; s.append(i, el('b', dmN(b.h))); return s; };
