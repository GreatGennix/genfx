// Tanda giliran Market Roulette: YOUR TURN dan ENEMY TURN, tepat di atas angka HP pemain. Gambarnya asli dan tidak pernah digambar ulang.
// Yang bergerak hanya posisi, ukuran, tembus pandang, dan cahaya. Cahaya candle, bidak, bingkai, dan tulisannya memakai potongan dari gambar yang sama.
// Satu aturan penting: set() hanya berbuat sesuatu kalau pemilik gilirannya benar-benar berganti, jadi pembaruan keadaan berulang tidak memutar animasinya lagi.
const giliranDuel = ({K, bw, dunia, tx}) => {
  const W = tx('div', null, 'gln'), ket = tx('span', null, 'gln-kt'), gelap = tx('i', null, 'gln-gelap'), S = {}; let kini = null, jam = 0, N = 0; ket.setAttribute('role', 'status'); W.append(ket);
  const ringan = () => tenang || KUA.kini() === 'smooth', LEMBUT = 'cubic-bezier(.2, .8, .3, 1)';
  function buat(q) {
    if (S[q]) return S[q]; const i = (k) => tx('i', null, k), g = (n, k) => { const m = tx('img', null, k); m.src = `img/duel/gl-${q}${n}.webp`; m.alt = ''; m.decoding = 'async'; m.draggable = false; m.width = 340; m.height = 343; return m; }, sapu = (k) => { const s = tx('span', null, `gln-sp ${k}`); s.append(i('')); return s; };
    const E = {b: tx('div', null, `gln-l ${q}`), aura: i('gln-au'), gema: i('gln-sh'), garis: i('gln-gr'), w: tx('div', null, 'gln-w'), dasar: g('', 'gln-i'), candle: g('-candle', 'gln-c'), bidak: g('-bidak', 'gln-c'), cincin: i('gln-cn'), ck: tx('span', null, 'gln-ck'), sb: sapu('bk'), st: sapu('tl'), kilat: i('gln-fl'), P: Array.from({length: 9}, () => i('gln-pt')), A: []};
    E.ck.append(E.cincin); E.w.append(E.dasar, E.candle, E.bidak, E.ck, E.sb, E.st, E.kilat); E.b.append(E.aura, E.gema, E.w, E.garis, ...E.P); E.b.setAttribute('aria-hidden', 'true'); W.append(E.b); return S[q] = E;
  }
  const gerak = (E, e, k, duration, delay = 0, o = {}) => { const a = e.animate(k, {duration, delay, fill: 'both', easing: LEMBUT, ...o}); E.A.push(a); return a; };
  const bersihkan = (E) => { E.A.forEach((a) => a.cancel()); E.A = []; E.b.classList.remove('ada', 'tenang'); };
  // sinar yang menyapu bingkai atau tulisan: satu batang cahaya digeser di balik potongan gambarnya
  const sapuan = (E, s, lama, tunda) => { gerak(E, s, [{opacity: 0}, {opacity: 1, offset: .12}, {opacity: 1, offset: .85}, {opacity: 0}], lama, tunda, {easing: 'linear'}); gerak(E, s.firstChild, [{transform: 'translateX(-120%) skewX(-18deg)'}, {transform: 'translateX(330%) skewX(-18deg)'}], lama, tunda, {easing: 'cubic-bezier(.4, 0, .4, 1)'}); };
  const nyalaC = (E, tunda) => { gerak(E, E.candle, [{clipPath: 'inset(0 100% 0 0)'}, {clipPath: 'inset(0 0% 0 0)'}], 420, tunda, {easing: 'steps(9)'}); gerak(E, E.candle, [{opacity: 1}, {opacity: 1, offset: .5}, {opacity: 0}], 950, tunda, {easing: 'linear'}); };
  const redup = (kuat, lama) => { gelap.getAnimations().forEach((a) => a.cancel()); gelap.animate([{opacity: 0}, {opacity: kuat, offset: .3}, {opacity: kuat, offset: .55}, {opacity: 0}], {duration: lama, easing: 'linear'}); };

  function masukKu(E) {
    redup(.3, 820); gerak(E, E.aura, [{opacity: 0, scale: '.2'}, {opacity: .8, scale: '.62', offset: .1}, {opacity: .5, scale: '.5', offset: .16}, {opacity: 1, scale: '1.2', offset: .32}, {opacity: .66, scale: '1'}], 1600);
    if (!ringan()) E.P.forEach((p, i) => { const a = i / E.P.length * 6.283 + .4, r = 62 + (i % 3) * 13, x = Math.cos(a) * r, y = Math.sin(a) * r; gerak(E, p, [{transform: `translate(${x}px, ${y}px) scale(.4)`, opacity: 0}, {opacity: 1, offset: .4}, {transform: 'translate(0, 0) scale(1)', opacity: .2}], 300, i * 9, {easing: 'cubic-bezier(.5, 0, .9, .5)', fill: 'backwards'}); gerak(E, p, [{transform: `translate(${(i - 4) * 12}px, ${18 - (i % 3) * 11}px) scale(.5)`, opacity: 0}, {opacity: .95, offset: .3}, {transform: `translate(${(i - 4) * 14}px, ${-42 - (i % 4) * 10}px) scale(.9)`, opacity: 0}], 600, 1000 + (i % 4) * 45, {fill: 'none', easing: 'ease-out'}); });
    gerak(E, E.w, [{scale: '.75', opacity: 0, easing: 'cubic-bezier(.2, .7, .3, 1)'}, {opacity: 1, offset: .3}, {scale: '1.08', opacity: 1, offset: .6, easing: 'cubic-bezier(.4, 0, .3, 1)'}, {scale: '1', opacity: 1}], 300, 250, {easing: 'linear'});
    gerak(E, E.gema, [{scale: '.45', opacity: 0}, {scale: '.7', opacity: .95, offset: .15}, {scale: '1.75', opacity: 0}], 560, 390, {easing: 'cubic-bezier(.1, .7, .3, 1)'}); if (!ringan()) sapuan(E, E.sb, 430, 430);
    gerak(E, E.bidak, [{opacity: 0}, {opacity: .85, offset: .35}, {opacity: 0}], 900, 550); gerak(E, E.cincin, [{rotate: '-90deg', opacity: 0}, {opacity: 1, offset: .2}, {opacity: 1, offset: .75}, {rotate: '270deg', opacity: 0}], 620, 550, {easing: 'cubic-bezier(.45, .05, .35, 1)'}); nyalaC(E, 580); if (!ringan()) sapuan(E, E.st, 460, 740);
  }
  function masukMusuh(E) {
    redup(.38, 860); gerak(E, E.aura, [{opacity: 0, scale: '.3'}, {opacity: .75, scale: '.8', offset: .12}, {opacity: .4, scale: '.7', offset: .22}, {opacity: 1, scale: '1.22', offset: .36}, {opacity: .78, scale: '1'}], 1500);
    gerak(E, E.garis, [{rotate: '-120deg', opacity: 0}, {opacity: 1, offset: .25}, {opacity: 1, offset: .8}, {rotate: '240deg', opacity: 0}], 330, 0, {easing: 'linear'});
    gerak(E, E.w, [{scale: '1.15', translate: '0 -30px', opacity: 0, easing: 'cubic-bezier(.6, 0, .9, .5)'}, {opacity: 1, offset: .3}, {scale: '.95', translate: '0 3px', opacity: 1, offset: .55, easing: 'cubic-bezier(.3, .6, .4, 1)'}, {scale: '1', translate: '0 0', opacity: 1}], 300, 250, {easing: 'linear'});
    gerak(E, E.gema, [{scale: '.55', opacity: 0}, {scale: '.75', opacity: 1, offset: .12}, {scale: '1.85', opacity: 0}], 520, 405, {easing: 'cubic-bezier(.1, .7, .3, 1)'});
    if (!ringan()) E.A.push(dunia.animate([{translate: '0 0'}, {translate: '0 4px'}, {translate: '-3px -2px'}, {translate: '2px 1px'}, {translate: '0 0'}], {duration: 170, delay: 405, easing: 'linear'}));
    gerak(E, E.bidak, [{opacity: 0}, {opacity: 1, offset: .3}, {opacity: .35, offset: .6}, {opacity: .9, offset: .75}, {opacity: 0}], 950, 550); gerak(E, E.cincin, [{rotate: '90deg', opacity: 0}, {opacity: 1, offset: .2}, {opacity: 1, offset: .75}, {rotate: '-270deg', opacity: 0}], 560, 550, {easing: 'cubic-bezier(.45, .05, .35, 1)'}); nyalaC(E, 580); if (!ringan()) sapuan(E, E.st, 330, 700);
    gerak(E, E.kilat, [{opacity: 0}, {opacity: .42, offset: .3}, {opacity: 0}], 280, 1000, {easing: 'linear'}); if (!ringan()) { sapuan(E, E.sb, 380, 1020); E.P.forEach((p, i) => { const a = i / E.P.length * 6.283 + .2, r = 74 + (i % 3) * 14; gerak(E, p, [{transform: `translate(${Math.cos(a) * 34}px, ${Math.sin(a) * 30}px) scale(1)`, opacity: 0}, {opacity: .9, offset: .2}, {transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px) scale(.3)`, opacity: 0}], 480, 1000 + (i % 3) * 25, {fill: 'none', easing: 'cubic-bezier(.1, .7, .4, 1)'}); }); }
  }
  function pergi(q) { const E = S[q]; if (!E || !E.b.classList.contains('ada')) return; const n = N; if (tenang) { bersihkan(E); return; } const a = E.b.animate([{opacity: 1, scale: '1'}, {opacity: 0, scale: '.84'}], {duration: 300, easing: 'cubic-bezier(.5, 0, .8, .5)', fill: 'forwards'}); a.onfinish = () => { if (kini !== q || n === N) bersihkan(E); a.cancel(); }; E.keluar = a; }
  function set(q, nama = '') {
    if (q === kini) return false; const lama = kini; kini = q; N++; clearTimeout(jam); if (lama) pergi(lama); if (!q) { ket.textContent = ''; return true; }
    const E = buat(q); if (E.keluar) { E.keluar.onfinish = null; E.keluar.cancel(); E.keluar = null; } bersihkan(E); E.b.classList.add('ada'); ket.textContent = q === 'p' ? 'Giliranmu' : `Giliran ${nama}`;
    if (tenang) { E.b.classList.add('tenang'); SFX.main(q === 'p' ? 'glKu' : 'glMusuh'); return true; } (q === 'p' ? masukKu : masukMusuh)(E); jam = setTimeout(() => { SFX.main(q === 'p' ? 'glKu' : 'glMusuh'); PUAS.getar(q === 'p' ? 8 : [14, 30, 8]); }, 400); return true;
  }
  const bersih = () => { clearTimeout(jam); kini = null; N++; ket.textContent = ''; for (const E of Object.values(S)) { if (E.keluar) { E.keluar.onfinish = null; E.keluar.cancel(); E.keluar = null; } bersihkan(E); } gelap.getAnimations().forEach((a) => a.cancel()); };
  // dua gambarnya dimuat lebih dulu, saat perkenalan lawan, supaya giliran pertama langsung mulus
  const siap = () => ['p', 'k'].forEach((q) => { const E = buat(q); [E.dasar, E.candle, E.bidak].forEach((m) => m.decode && m.decode().catch(() => {})); });
  bw.prepend(W); K.insertBefore(gelap, K.querySelector('.du-hp.lw')); return {set, bersih, siap, kini: () => kini, el: W, S};
};
