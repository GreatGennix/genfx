// Suara dan gerak: efek klik dibuat langsung oleh browser, suara GEN memakai pembaca Claude.
const ingat = {baca: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } }, tulis: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }};
const SFX = (() => {
  let ctx = null, utama = null, derau = null, nyala = ingat.baca('gx-suara', true), terakhir = 0, langkah = 0, tLangkah = 0;
  const TG = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];
  const siap = () => { if (!nyala) return false; try { if (!ctx) { ctx = new AudioContext({latencyHint: 'interactive'}); utama = ctx.createGain(); utama.gain.value = .95; const k = ctx.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; k.attack.value = .002; k.release.value = .12; utama.connect(k).connect(ctx.destination); derau = ctx.createBuffer(1, ctx.sampleRate * .6, ctx.sampleRate); const d = derau.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ctx.state !== 'running' && ctx.resume) ctx.resume(); return true; } catch { return false; } };
  // bangunkan mesin suara di sentuhan pertama, supaya tombol pertama pun langsung berbunyi
  ['pointerdown', 'keydown'].forEach((t) => document.addEventListener(t, siap, {capture: true, passive: true}));
  const nada = (f, {ke = f, lama = .08, jenis = 'triangle', kuat = .16, tunda = 0} = {}) => { const t = ctx.currentTime + tunda, o = ctx.createOscillator(), g = ctx.createGain(); o.type = jenis; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, ke), t + lama); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(kuat, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + lama); o.connect(g).connect(utama); o.start(t); o.stop(t + lama + .02); };
  const desir = (f, {ke = f, lama = .16, kuat = .14, tunda = 0, q = 1.2, naik = 0} = {}) => { const t = ctx.currentTime + tunda, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = derau; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(ke, t + lama); if (naik) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(kuat, t + lama * naik); } else g.gain.setValueAtTime(kuat, t); g.gain.exponentialRampToValueAtTime(.0001, t + lama); s.connect(b).connect(g).connect(utama); s.start(t, Math.random() * .3); s.stop(t + lama + .02); };
  // bunyi kayu seperti kalimba: hangat, pendek, dan enak diulang
  const palu = (f, {kuat = .26, lama = .2, tunda = 0} = {}) => { nada(f, {lama, kuat, tunda, jenis: 'sine'}); nada(f * 3.98, {lama: lama * .28, kuat: kuat * .3, tunda, jenis: 'sine'}); desir(f * 4.5, {lama: .014, kuat: kuat * .5, tunda, q: .8}); };
  const dasar = (k = 1) => { desir(3400, {ke: 1500, lama: .016, kuat: .24 * k, q: .7}); nada(1900, {ke: 760, lama: .026, kuat: .13 * k, jenis: 'sine'}); };
  // ketukan beruntun naik di tangga nada, jadi menekan banyak tombol terdengar seperti melodi
  const maju = () => { const t = performance.now(); langkah = t - tLangkah > 1500 ? 2 : (langkah + 1) % TG.length; tLangkah = t; return TG[langkah]; };
  const B = {
    dasar: () => { dasar(1.7); nada(880, {ke: 660, lama: .05, kuat: .13, jenis: 'sine'}); }, klik: () => { dasar(.7); palu(maju(), {kuat: .22, lama: .15}); }, utama: () => { const f = maju(); dasar(.8); nada(190, {ke: 82, lama: .09, kuat: .3, jenis: 'sine'}); palu(f, {kuat: .27, lama: .18}); palu(f * 1.5, {kuat: .2, lama: .24, tunda: .055}); }, halus: () => { dasar(.6); palu(maju() * .75, {kuat: .21, lama: .13}); }, tautan: () => { dasar(.9); palu(TG[6], {kuat: .19, lama: .09}); },
    tab: () => { dasar(.7); palu(TG[3], {kuat: .22}); }, buka: () => { desir(500, {ke: 2600, lama: .15, kuat: .12, naik: .5}); palu(TG[2], {kuat: .2, lama: .13}); palu(TG[5], {kuat: .21, lama: .22, tunda: .07}); }, tutup: () => { dasar(.6); palu(TG[4], {kuat: .19, lama: .1}); palu(TG[1], {kuat: .2, lama: .17, tunda: .06}); desir(1900, {ke: 420, lama: .13, kuat: .08}); },
    nyala: () => { dasar(.7); palu(TG[2], {kuat: .2, lama: .1}); palu(TG[6], {kuat: .23, lama: .2, tunda: .06}); }, mati: () => { dasar(.7); palu(TG[4], {kuat: .2, lama: .1}); palu(TG[0] * .75, {kuat: .22, lama: .18, tunda: .06}); },
    kartu: () => { desir(2400, {ke: 700, lama: .09, kuat: .26, q: .8}); desir(3600, {ke: 1500, lama: .05, kuat: .16, tunda: .075}); palu(maju(), {kuat: .17, lama: .18, tunda: .06}); }, kirim: () => { desir(700, {ke: 5200, lama: .17, kuat: .16, naik: .4}); nada(440, {ke: 1480, lama: .14, kuat: .18, jenis: 'sine'}); palu(TG[7], {kuat: .16, tunda: .12}); }, terima: () => { palu(TG[3], {kuat: .19, lama: .16}); palu(TG[6], {kuat: .2, lama: .26, tunda: .09}); },
    benar: () => [0, 3, 5, 7].forEach((q, i) => palu(TG[q], {lama: .22, kuat: .25, tunda: i * .06})), salah: () => { nada(233, {ke: 185, lama: .16, kuat: .22, jenis: 'triangle'}); nada(175, {ke: 131, lama: .26, kuat: .24, jenis: 'triangle', tunda: .12}); }, koin: () => { nada(1318, {lama: .06, kuat: .13, jenis: 'square'}); nada(1760, {lama: .2, kuat: .12, jenis: 'square', tunda: .055}); nada(3520, {lama: .16, kuat: .06, jenis: 'sine', tunda: .055}); }, naik: () => [0, 2, 3, 5, 7, 8].forEach((q, i) => palu(TG[q], {lama: .28, kuat: .24, tunda: i * .075})),
    kunciPas: () => { nada(104, {ke: 42, lama: .38, kuat: .4, jenis: 'sine'}); desir(2600, {ke: 700, lama: .09, kuat: .2}); [784, 1175, 1568].forEach((f, i) => nada(f, {lama: .5, kuat: .09, jenis: 'sine', tunda: .05 + i * .05})); }, tp: () => { nada(131, {ke: 65, lama: .3, kuat: .32, jenis: 'sine'}); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => palu(f, {lama: .3, kuat: .2, tunda: i * .055})); desir(3000, {ke: 9000, lama: .5, kuat: .08, tunda: .1}); }, sl: () => { nada(330, {ke: 294, lama: .22, kuat: .16, jenis: 'sine'}); nada(262, {ke: 220, lama: .42, kuat: .18, jenis: 'sine', tunda: .16}); }, detak: () => { nada(74, {ke: 48, lama: .12, kuat: .4, jenis: 'sine'}); nada(68, {ke: 44, lama: .12, kuat: .28, jenis: 'sine', tunda: .17}); }, kunci: () => { nada(210, {ke: 150, lama: .07, kuat: .28, jenis: 'triangle'}); nada(180, {ke: 118, lama: .12, kuat: .28, jenis: 'triangle', tunda: .085}); desir(900, {ke: 400, lama: .06, kuat: .14}); }
  };
  // tiap tab utama punya bunyi perpindahannya sendiri, seirama dengan geraknya
  const P = {
    beranda: () => { desir(500, {ke: 6200, lama: .4, kuat: .2, naik: .55, q: .9}); [0, 3, 7].forEach((q, i) => palu(TG[q], {kuat: .17, lama: .34, tunda: .12 + i * .06})); }, agen: () => { nada(220, {ke: 880, lama: .4, kuat: .16, jenis: 'sine'}); nada(223, {ke: 1330, lama: .42, kuat: .1, jenis: 'triangle'}); palu(TG[5], {kuat: .18, lama: .34, tunda: .26}); palu(TG[7], {kuat: .14, lama: .36, tunda: .33}); }, belajar: () => { desir(1500, {ke: 5200, lama: .19, kuat: .26, naik: .6, q: .6}); desir(4200, {ke: 1200, lama: .13, kuat: .24, tunda: .2, q: .7}); palu(TG[2], {kuat: .17, lama: .24, tunda: .27}); },
    arcade: () => [0, 2, 4, 5, 7].forEach((q, i) => { nada(TG[q], {lama: .075, kuat: .17, jenis: 'square', tunda: i * .05}); desir(2600 + i * 500, {lama: .02, kuat: .2, tunda: i * .05}); }), pasar: () => [1, 3, 2, 5, 4, 7].forEach((q, i) => palu(TG[q] * .5, {kuat: .24, lama: .13, tunda: i * .048})), peringkat: () => { [1046, 1568, 2093, 2637, 3136].forEach((f, i) => nada(f, {lama: .5 - i * .04, kuat: .085, jenis: 'sine', tunda: i * .045})); desir(5200, {ke: 9500, lama: .4, kuat: .06, naik: .3}); }, dompet: () => { for (let i = 0; i < 6; i++) nada(2100 + (i % 2) * 260, {lama: .045, kuat: .1 + i * .016, jenis: 'triangle', tunda: i * .06}); nada(1318, {lama: .07, kuat: .12, jenis: 'square', tunda: .38}); nada(1976, {lama: .26, kuat: .11, jenis: 'square', tunda: .43}); }, akun: () => { desir(900, {ke: 4200, lama: .12, kuat: .28, naik: .4, q: .7}); nada(150, {ke: 74, lama: .1, kuat: .34, jenis: 'sine', tunda: .17}); palu(TG[4], {kuat: .2, lama: .28, tunda: .18}); palu(TG[6], {kuat: .17, lama: .3, tunda: .24}); }
  };
  const aman = (f) => { if (siap()) { try { f(); } catch {} } };
  return {
    main: (n) => { if (B[n]) aman(B[n]); }, tab: (i = 0) => aman(() => { dasar(.6); desir(900, {ke: 3000, lama: .12, kuat: .1, naik: .4}); palu(TG[(i + 1) % TG.length], {kuat: .25, lama: .22}); }), pindah: (k) => aman(P[k] || B.tab), pilih: (i) => aman(() => { dasar(.6); palu(TG[(i + 2) % TG.length], {kuat: .23, lama: .16}); }),
    geser: (v) => { const t = performance.now(); if (t - terakhir < 42 || !siap()) return; terakhir = t; nada(420 + v * 900, {lama: .035, kuat: .13, jenis: 'sine'}); desir(3000, {lama: .008, kuat: .08}); },
    nada: (f, lama = .08, jenis = 'square', kuat = .035) => { if (siap()) nada(f, {lama, jenis, kuat: kuat * 3.6}); }, nama: () => [...Object.keys(B), ...Object.keys(P).map((k) => `>${k}`)],
    aktif: () => nyala, setel: (v) => { nyala = v; ingat.tulis('gx-suara', v); if (v) SFX.main('nyala'); }
  };
})();
const bunyi = (f, lama, jenis, kuat) => SFX.nada(f, lama, jenis, kuat), nadaBenar = () => SFX.main('benar'), nadaSalah = () => SFX.main('salah');

// setiap tombol berbunyi: tidak ada yang bisu, dan jenisnya terdengar beda
const KLIKKU = 'button, a[href], label, summary, input, select, textarea, [role="button"], [role="slider"], .dial path, .candle, .navi, [data-sfx]';
const jenisKlik = (e) => {
  const p = e.dataset.sfx, n = (e.getAttribute('aria-label') || e.textContent || '').trim();
  if (e.matches('.tuas, .langit, .pixel canvas, input[type="range"]')) return ''; if (e.matches('button[data-induk], .subnav [data-tab], [data-tab-ke]')) return 'alih';
  if (p === '') return 'dasar'; if (e.matches('textarea, input:not([type="checkbox"], [type="radio"])')) return 'tautan'; if (e.matches('summary')) return e.parentElement.open ? 'tutup' : 'buka';
  if (/^(Tutup|Kembali|Batal|Selesai|Nanti|Ringkas|Keluar|Lewati)/.test(n) || e.matches('[data-lobi], .tutup')) return 'tutup'; if (p && p !== 'klik' && p !== 'tab') return p;
  if (e.matches('#kirim button, #chips button')) return 'kirim'; if (e.matches('[data-balik], [data-flip], .at-p, .lf-a, .kp-md')) return 'kartu'; if (e.matches('.sak, input[type="checkbox"]')) return 'sakelar'; if (e.hasAttribute('aria-pressed') || e.matches('.g-saring button, .seg button')) return 'pilih';
  if (e.matches('.pill:not(.alt), .cta, .kp-cam, .kp-at')) return 'utama'; if (e.matches('[aria-haspopup], .chip')) return 'buka'; if (e.matches('.tautan')) return 'tautan'; if (e.matches('.pill, .pilih button, [data-jawab], .aksi button')) return 'halus'; return 'klik';
};
document.addEventListener('click', (ev) => {
  const e = ev.target.closest(KLIKKU); if (!e || e.disabled) return; const j = jenisKlik(e); if (!j) return;
  if (j === 'alih') { const k = e.dataset.tab || e.dataset.tabKe || e.dataset.induk; if ((RUTE[k] || []).includes(kiniTab) || k === kiniTab) SFX.main('tab'); else SFX.main('dasar'); return; }
  if (j === 'sakelar') setTimeout(() => SFX.main((e.type === 'checkbox' ? !e.checked : e.getAttribute('aria-pressed') === 'false') ? 'mati' : 'nyala')); else if (j === 'pilih') SFX.pilih([...e.parentElement.children].filter((x) => x.tagName === e.tagName).indexOf(e)); else SFX.main(j);
}, true);
document.addEventListener('input', (ev) => { const i = ev.target; if (i.type === 'range') SFX.geser((i.value - i.min) / (i.max - i.min)); });

// gerak ringan
const lapisan = document.createElement('div'); lapisan.className = 'percikan'; lapisan.setAttribute('aria-hidden', 'true'); document.body.append(lapisan);
const WPERCIK = ['#24DB8C', '#4AE29B', '#FFC63A', '#FFFFFF'];
function percik(x, y, n = 6, jauh = 46) {
  if (tenang || (!x && !y) || lapisan.childElementCount > 90) return;
  for (let i = 0; i < n; i++) { const p = document.createElement('i'), a = Math.random() * 6.283, r = jauh * (.4 + Math.random() * .8), s = 4 + Math.random() * 5; p.style.cssText = `left:${x}px;top:${y}px;width:${s}px;height:${s}px;background:${WPERCIK[Math.floor(Math.random() * 4)]}`; lapisan.append(p); p.animate([{transform: 'translate(-50%,-50%) rotate(0)', opacity: 1}, {transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r + 14}px) rotate(${Math.random() * 260}deg) scale(.2)`, opacity: 0}], {duration: 380 + Math.random() * 260, easing: 'cubic-bezier(.15,.7,.3,1)'}).onfinish = () => p.remove(); }
}
function hujanKoin(n = 22) {
  if (tenang) return; for (let i = 0; i < n; i++) { const p = document.createElement('img'); p.src = `img/${['koin', 'koin2', 'bintang'][i % 3]}.webp`; p.alt = ''; p.className = 'jatuh'; p.style.left = `${Math.random() * 100}%`; p.style.width = `${26 + Math.random() * 34}px`; lapisan.append(p); p.animate([{transform: 'translateY(-80px) rotate(0)'}, {transform: `translateY(${innerHeight + 90}px) rotate(${Math.random() * 700 - 350}deg)`}], {duration: 1500 + Math.random() * 1300, delay: Math.random() * 500, easing: 'cubic-bezier(.4,.1,.8,.8)', fill: 'backwards'}).onfinish = () => p.remove(); }
}
// jawaban atas ketukan muncul langsung; kabar hadiah antre supaya tidak bertumpuk
function kabari(judul, isi, gambar) { if (/terkunci|Belum punya/.test(judul)) setTimeout(() => SFX.main('kunci'), 60); if (gambar === 'gen-kecil') kabariKini(judul, isi, gambar); else ANTRI(() => kabariKini(judul, isi, gambar), 2300); }
function kabariKini(judul, isi, gambar) {
  const k = document.createElement('div'); k.className = 'kabari'; if (gambar) { const g = document.createElement('img'); g.src = `img/${gambar}.webp`; g.alt = ''; k.append(g); } const t = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = judul; s.textContent = isi || ''; t.append(b, s); k.append(t); lapisan.append(k);
  const a = tenang ? [{opacity: 1}, {opacity: 1}] : [{transform: 'translate(-50%, -90px)', opacity: 0}, {transform: 'translate(-50%, 0)', opacity: 1, offset: .12}, {transform: 'translate(-50%, 0)', opacity: 1, offset: .86}, {transform: 'translate(-50%, -60px)', opacity: 0}]; k.animate(a, {duration: 2600, easing: 'ease-out'}).onfinish = () => k.remove();
}
const angkaLama = new WeakMap();
function hitungNaik(e, ke, fmt) { const dari = angkaLama.get(e); angkaLama.set(e, ke); if (tenang || dari === ke || document.hidden) { e.textContent = fmt(ke); return; } const a = dari === undefined ? ke * .985 : dari, t0 = performance.now(); const f = (t) => { if (angkaLama.get(e) !== ke) return; const p = Math.max(0, Math.min(1, (t - t0) / 750)), q = 1 - (1 - p) ** 3; e.textContent = fmt(a + (ke - a) * q); if (p < 1) requestAnimationFrame(f); else e.textContent = fmt(ke); }; e.textContent = fmt(a); requestAnimationFrame(f); }
// bara lime yang naik pelan di latar
(() => { const c = document.createElement('canvas'); c.className = 'bara'; c.setAttribute('aria-hidden', 'true'); document.body.prepend(c); if (tenang) return; const x = c.getContext('2d'); let W = 0, H = 0, P = [], lalu = 0; const ukur = () => { W = c.width = innerWidth; H = c.height = innerHeight; P = Array.from({length: W < 640 ? 14 : 30}, () => ({x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.4, v: 8 + Math.random() * 22, f: Math.random() * 6})); }; addEventListener('resize', ukur); ukur();
  const f = (t) => { requestAnimationFrame(f); if (document.hidden || t - lalu < 40) return; const d = Math.min(.1, (t - lalu) / 1000); lalu = t; x.clearRect(0, 0, W, H); P.forEach((p) => { p.y -= p.v * d; if (p.y < -6) { p.y = H + 6; p.x = Math.random() * W; } x.globalAlpha = .25 + .3 * Math.sin(t / 900 + p.f) ** 2; x.fillStyle = '#24DB8C'; x.fillRect(p.x + Math.sin(t / 1400 + p.f) * 12, p.y, p.r, p.r * 1.8); }); }; requestAnimationFrame(f); })();

// suara GEN
const lisan = (t) => t.replace(/\[\[[\s\S]*?(\]\]|$)/g, '').replace(/\*\*/g, '').replace(/Rp\s?(\d[\d.]*)(,\d+)?(?:\s?(jt|rb|juta|ribu)\b)?/g, (_, a, b = '', c) => `${a.replace(/\.$/, '')}${b} ${c ? (c[0] === 'j' ? 'juta ' : 'ribu ') : ''}rupiah${/\.$/.test(a) ? '.' : ''}`).replace(/\$\s?(\d[\d,]*)(?:\.(\d+))?/g, (_, a, b) => `${a.replace(/,/g, '')}${b ? `,${b}` : ''} dolar`).replace(/\b1:(\d)/g, '1 banding $1').replace(/(\d)\.(\d{1,2})(?!\d)/g, '$1,$2').replace(/(\d)\s?%/g, '$1 persen').replace(/\bXAU\/?USD\b/g, 'emas terhadap dolar').replace(/\b([HDM])(\d+)\b/g, '$1 $2').replace(/\s+/g, ' ').trim();
const VOKAL = {
  t: null, cara: null, nyala: ingat.baca('gx-vokal', true), bahasa: undefined, bicara: false, antre: 0, dengar: [],
  async mulai() {
    this.t = window.claude && claude.use ? await claude.use('tts').catch(() => null) : null;
    if (this.t) {
      this.cara = 'claude'; const b = this.t.languages ? await this.t.languages().catch(() => []) : []; if (b.includes('id')) this.bahasa = 'id';
      this.t.onState(({state, reason}) => { this.setel(state === 'speaking'); document.body.classList.toggle('bersuara', state !== 'idle'); if (reason === 'not_granted') { ingat.tulis('gx-vokal-tolak', true); this.cara = null; } this.segar(); });
    } else if (window.speechSynthesis && !ingat.baca('gx-vokal-tolak', false)) { const c = () => { this.v = speechSynthesis.getVoices().find((v) => /^id/i.test(v.lang)); if (this.v) this.cara = 'peramban'; this.segar(); }; c(); speechSynthesis.addEventListener?.('voiceschanged', c); }
    this.segar();
  },
  setel(b) { if (this.bicara === b) return; this.bicara = b; document.body.classList.toggle('bicara', b); if (this.cara !== 'claude') document.body.classList.toggle('bersuara', b); if (typeof suasana === 'function' && !sibuk) b ? suasana('bicara') : suasanaDasar(); this.dengar.forEach((f) => f(b)); },
  segar() { document.querySelectorAll('[data-vokal]').forEach((b) => { b.hidden = !this.cara; b.setAttribute('aria-pressed', this.nyala); const s = b.querySelector('span'); if (s) s.textContent = this.nyala ? 'Suara GEN nyala' : 'Suara GEN mati'; }); document.body.classList.toggle('ada-vokal', !!this.cara); },
  // baca sekarang; hasilnya true kalau selesai dibacakan
  async ucap(teks, sambung = false) {
    const x = (Array.isArray(teks) ? teks : [teks]).map(lisan).filter(Boolean).map((s) => s.slice(0, 1900)); if (!x.length || !this.cara) return false;
    if (this.cara === 'claude') { try { const o = {rate: 1.06, ...(this.bahasa ? {language: this.bahasa} : {})}, L = x.map((s) => ({text: s})); await (sambung && this.t.active() ? this.t.add(L, o) : this.t.speak(L, o)); return true; } catch (e) { if (e && e.code === 'not_granted') { ingat.tulis('gx-vokal-tolak', true); this.cara = null; this.segar(); } if (e && e.code === 'unavailable') { this.cara = null; this.segar(); } return false; } }
    if (!sambung) speechSynthesis.cancel(); const no = ++this.antre; return new Promise((ok) => x.forEach((s, i) => { const u = new SpeechSynthesisUtterance(s); u.voice = this.v; u.lang = this.v.lang; u.rate = 1.04; u.onstart = () => this.setel(true); u.onend = () => { if (i === x.length - 1) { if (no === this.antre) this.setel(false); ok(true); } }; u.onerror = () => { this.setel(false); ok(false); }; speechSynthesis.speak(u); }));
  },
  henti() { if (this.cara === 'claude') this.t.stop().catch(() => {}); else if (this.cara === 'peramban') { this.antre++; speechSynthesis.cancel(); this.setel(false); } }
};
document.addEventListener('click', (ev) => { if (ev.target.closest('[data-vokal]')) { VOKAL.nyala = !VOKAL.nyala; ingat.tulis('gx-vokal', VOKAL.nyala); if (!VOKAL.nyala) VOKAL.henti(); else VOKAL.ucap('Oke, aku bacakan jawabanku mulai sekarang.'); VOKAL.segar(); } });
const segarSfx = () => document.querySelectorAll('[data-sunyi]').forEach((b) => { b.dataset.sfx = ''; b.setAttribute('aria-pressed', SFX.aktif()); b.setAttribute('aria-label', SFX.aktif() ? 'Matikan efek suara' : 'Nyalakan efek suara'); }); segarSfx(); document.addEventListener('click', (ev) => { if (ev.target.closest('[data-sunyi]')) { SFX.setel(!SFX.aktif()); segarSfx(); if (SFX.aktif()) SFX.main('nyala'); } });
const tombolDengar = (ambil) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dengar'; b.dataset.sfx = 'klik'; b.setAttribute('aria-label', 'Dengarkan'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor"/><path d="M15 9a4 4 0 0 1 0 6M17.5 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"/></svg>'; b.addEventListener('click', () => { if (b.classList.contains('main')) { VOKAL.henti(); return; } document.querySelectorAll('.dengar.main').forEach((x) => x.classList.remove('main')); b.classList.add('main'); VOKAL.ucap(ambil()).finally(() => b.classList.remove('main')); }); return b; };
document.querySelectorAll('[data-henti]').forEach((b) => b.addEventListener('click', () => VOKAL.henti()));
// animasi pindah bagian ada di rasa.js
