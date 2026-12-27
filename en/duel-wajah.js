// Market Roulette, gambar empat lawan. Satu tokoh satu gambar, dan gambarnya tidak pernah berganti. Perasaannya ditunjukkan motion graphic di sekeliling gambar.
// Semuanya lapisan sendiri di belakang kanvas permainan dan digerakkan CSS, jadi goyangannya tetap mulus walau kanvasnya sedang sibuk.
const WJ = (() => {
  // p: puncak kepala, l: setengah lebar kepala, dalam bagian dari ukuran gambar. ay: lama satu ayunan dalam detik, k: besar ayunannya
  const B = {
    fomo: {p: [.47, .15], l: .27, ay: 3.2, k: 1.15}, naif: {p: [.52, .12], l: .27, ay: 4, k: 1},
    grit: {p: [.55, .03], l: .29, ay: 6, k: .8}, void: {p: [.5, .17], l: .3, ay: 7, k: .7}
  };
  // kejadian ke rasa: [rasa, berapa detik, berapa detik gambarnya menyala]
  const R = {
    CHARACTER_ENTERS: ['', 0, 0], CHARACTER_ATTACKED: ['', 0, 1.5], PLAYER_HIT: ['senang', 2, 0], PLAYER_MISSED: ['senang', 1.8, 0], CHARACTER_MISSED: ['panik', 1.5, 0], CHARACTER_DAMAGED: ['kaget', 1.1, 1.1], CHARACTER_CRITICAL_DAMAGE: ['marah', 2.4, 2],
    CHARACTER_ENRAGED: ['marah', 2.2, 1.2], CHARACTER_RECOVERS: ['senang', 1.7, 0], CARD_GOOD: ['senang', 1.8, 0], CARD_BAD: ['marah', 1.9, 0], CARD_CHAOS: ['kaget', 1.4, 0], CARD_APPEARS: ['kaget', 1.1, 0], CHARACTER_LOSES: ['sedih', 0, 0], CHARACTER_WINS: ['senang', 0, 0]
  }, RASA = ['ngomong', 'marah', 'sedih', 'kaget', 'senang', 'panik'];
  // motion graphic. Digambar sendiri, satuannya em: 10em sama dengan setengah lebar kepala
  const s = (vb, isi, k = '') => `<svg viewBox="${vb}" aria-hidden="true"${k ? ` class="${k}"` : ''}>${isi}</svg>`, ulang = (n, f) => Array.from({length: n}, (_, i) => f(i)).join('');
  const GR = {
    ngomong: ['wk1', 'wk2'].map((q) => `<span class="wj-gl ${q}">${s('0 0 40 60', '<g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M6 22q5 8 0 16"/><path d="M16 14q11 16 0 32"/><path d="M26 6q17 24 0 48"/></g>')}</span>`).join(''),
    marah: `${s('0 0 48 48', '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M19 5q1 13-14 14M29 5q-1 13 14 14M19 43q1-13-14-14M29 43q-1-13 14-14" stroke="#fff" stroke-width="11"/><path d="M19 5q1 13-14 14M29 5q-1 13 14 14M19 43q1-13-14-14M29 43q-1-13 14-14" stroke="#F0213C" stroke-width="6"/></g>', 'wj-ur')}${['wk1', 'wk2'].map((q) => `<span class="wj-ua ${q}">${ulang(3, () => '<i></i>')}</span>`).join('')}`,
    sedih: `${s('0 0 120 64', '<path d="M30 60a22 22 0 0 1-3-43.800A31 31 0 0 1 84 14a23.500 23.500 0 0 1 7 46z" fill="#6E8BA8"/><path d="M27 34a14 14 0 0 1 13-11M52 18a20 20 0 0 1 18-7" fill="none" stroke="#C9DDF0" stroke-width="5" stroke-linecap="round"/>', 'wj-aw')}<span class="wj-hj">${ulang(7, () => '<i></i>')}</span>`,
    kaget: `<span class="wj-sr">${ulang(7, () => '<i></i>')}</span>${s('0 0 24 60', '<path d="M12 7v26M12 50v.1" stroke="#1B1200" stroke-width="16" stroke-linecap="round"/><path d="M12 7v26M12 50v.1" stroke="#FFD93B" stroke-width="9.500" stroke-linecap="round"/>', 'wj-ts')}`,
    senang: `<span class="wj-kl">${ulang(6, () => s('0 0 40 40', '<path d="M20 1c1.800 12 7 17.200 19 19-12 1.800-17.200 7-19 19-1.800-12-7-17.200-19-19 12-1.800 17.200-7 19-19z" fill="currentColor"/>'))}</span>`,
    panik: ['wk1', 'wk2'].map((q) => `<span class="wj-kr ${q}">${ulang(3, () => s('0 0 24 34', '<path d="M12 2c5 9 9 13.500 9 20a9 9 0 0 1-18 0c0-6.500 4-11 9-20z" fill="#6FD0FF" stroke="#0A3550" stroke-width="2.400"/><path d="M8 21a4.500 4.500 0 0 0 3.500 5" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/>'))}</span>`).join('')
  };
  const WARNA = {gelap: '#020C0A', kilat: '#FFFFFF', marah: '#FF1F3A', sedih: '#2C6DB8', psycho: '#8A2BFF'};

  function buat(id) {
    const D = B[id], el = document.createElement('div'), T = {}, q = (k, i = '') => { const e = document.createElement('div'); e.className = k; e.innerHTML = i; return e; }; el.className = 'wj'; el.setAttribute('aria-hidden', 'true');
    // urutannya: cahaya, lalu gambar di dalam empat bungkus gerak (kejadian, rasa, omong, ayun), lalu motion graphic
    const ch = q('wj-c', '<i class="c0"></i><i class="cm"></i><i class="cs"></i><i class="cp"></i>'), gk = q('wj-g'), ra = q('wj-r'), om = q('wj-b'), ay = q('wj-s'), mg = q('wj-e', RASA.map((r) => `<div class="em em-${r}">${GR[r]}</div>`).join('')); om.append(ay); ra.append(om); gk.append(ra); el.append(ch, gk, mg); el.style.setProperty('--w', DT[id].w); el.style.setProperty('--ay', `${D.ay}s`); el.style.setProperty('--k', D.k);
    let ks = '', hp = 1, lw = 1, tetap = false, psy = false, tR = 0, tN = 0, henti = false, ukr = null, lapis = {};
    const kini = () => gbDG(id), kosong = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(h)); return [c, c.getContext('2d')]; };
    // sisi kiri dan kanan dihaluskan kalau layarnya lebih lebar dari gambarnya, jadi potongan gambarnya tidak terlihat
    const pudar = (g, w, h) => { g.globalCompositeOperation = 'destination-in'; const l = g.createLinearGradient(0, 0, w, 0); [[0, 0], [.05, .14], [.1, .5], [.15, .86], [.2, 1]].forEach(([v, o]) => { l.addColorStop(v, `rgba(0,0,0,${o})`); l.addColorStop(1 - v, `rgba(0,0,0,${o})`); }); g.fillStyle = l; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; };
    // kaki gambarnya memudar sedikit, jadi tidak ada garis potong saat mejanya belum terlihat
    const kaki = (g, w, h) => { const l = g.createLinearGradient(0, h * .92, 0, h); l.addColorStop(0, 'rgba(0,0,0,1)'); l.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = l; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; };
    // siluet satu warna dari gambar yang sama: untuk meredupkan, kilat saat kena, dan sapuan warna. Dibuat saat pertama dipakai
    function siluet(n) { if (lapis[n]) return lapis[n]; const a = lapis.dasar; if (!a) return null; const [c, g] = kosong(a.width / 2, a.height / 2); g.drawImage(a, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = WARNA[n]; g.fillRect(0, 0, c.width, c.height); c.className = `wj-w w-${n}`; ay.append(c); lapis[n] = c; return c; }
    function susun({w, h, samar}) { const i = kini(), z = Math.min(2, devicePixelRatio || 1), lb = Math.min(i.width, Math.round(w * z)), [c, g] = kosong(lb, lb * h / w); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); if (samar) pudar(g, c.width, c.height); kaki(g, c.width, c.height); c.className = 'wj-i'; for (const x of Object.values(lapis)) { x.remove(); x.width = 0; } lapis = {dasar: c}; ay.append(c); siluet('gelap'); siluet('kilat'); if (psy) siluet('psycho'); }
    const main = (e, K, o) => { if (!tenang) e.animate(K, o); };
    const rasa = (n, lama = 1.6, kekal = false) => { clearTimeout(tR); if (n && el.dataset.rasa === n) { delete el.dataset.rasa; void mg.offsetWidth; } if (n) { el.dataset.rasa = n; if (WARNA[n]) siluet(n); if (!kekal) tR = setTimeout(() => { delete el.dataset.rasa; }, lama * 1000); } else delete el.dataset.rasa; };
    const terang = (d) => { clearTimeout(tN); T.sorot = true; segar(); tN = setTimeout(() => { T.sorot = false; segar(); }, d * 1000); }, segar = () => el.classList.toggle('nyala', !!(T.omong || T.sorot));
    // gerak mulut diganti anggukan kecil. Berhentinya menunggu satu anggukan selesai, jadi tidak pernah tersentak
    om.addEventListener('animationiteration', () => { if (henti) { henti = false; om.classList.remove('wj-go'); } });
    const O = {
      id, el, get mode() { return psy; }, get rasa() { return el.dataset.rasa || ''; }, get nyala() { return el.classList.contains('nyala'); }, muat: () => muatDG(id), siap: () => !!kini(), ukuran: () => { const i = kini(); return i ? [i.width, i.height] : null; },
      // cx, yb: tengah dan kaki gambar di layar. Hanya dikerjakan kalau ukurannya berubah
      letak({cx, yb, w, h, samar}) { const k = [cx, yb, w, h].map(Math.round).join() + samar; if (k === ks || !kini()) return; ks = k; el.style.left = `${cx - w / 2}px`; el.style.top = `${yb - h}px`; el.style.width = `${w}px`; el.style.height = `${h}px`; mg.style.left = `${D.p[0] * 100}%`; mg.style.top = `${D.p[1] * 100}%`; mg.style.fontSize = `${D.l * w / 10}px`; const u = `${Math.round(w)}|${samar}`; if (u !== ukr) { ukr = u; susun({w, h, samar}); } },
      omong(y) { if (!!T.omong === y) return; T.omong = y; el.classList.toggle('ngomong', y); if (y) { henti = false; om.classList.add('wj-go'); } else henti = true; segar(); },
      kejadian(n, o = {}) {
        if (o.hp != null) hp = o.hp; if (o.lawan != null) lw = o.lawan; if (n === 'CHARACTER_HP') return; if (n.startsWith('TURN')) { if (!tetap && !el.dataset.rasa && hp <= .25) rasa('panik', 2.4); return; }
        const r = R[n]; if (!r || (tetap && n !== 'CHARACTER_ENTERS')) return; const akhir = n === 'CHARACTER_LOSES' || n === 'CHARACTER_WINS'; if (akhir) tetap = true;
        let [m, lama, nyala] = r; if (n === 'CHARACTER_DAMAGED' && (o.d || 0) >= .28) m = 'marah', lama = 1.9, nyala = 1.6; if (m) rasa(m, lama, akhir); if (nyala) terang(nyala); if (n === 'CHARACTER_ATTACKED' && !o.lepas) O.maju(); if (n === 'CHARACTER_DAMAGED') O.kena(m === 'marah' ? 1 : .55); if (n === 'CHARACTER_CRITICAL_DAMAGE') O.kena(1.3); if (n === 'CHARACTER_LOSES') { O.kena(1.3); O.jatuh(); }
      },
      setRasa: rasa, terang, ulang() { tetap = false; rasa(''); },
      psycho(y) { if (psy === y) return; psy = y; el.classList.toggle('psy', y); if (y) { siluet('psycho'); if (!tetap) { rasa('marah', 2.6); terang(2.4); } } },
      masuk() { main(gk, [{transform: 'translateX(38%)', opacity: 0}, {transform: 'translateX(4%)', opacity: 1, offset: .55}, {transform: 'none', opacity: 1}], {duration: 620, easing: 'cubic-bezier(.15,.85,.3,1)'}); },
      maju() { main(gk, [{transform: 'none'}, {transform: 'translateY(1.500%) scale(1.07)', offset: .36, easing: 'cubic-bezier(.4,0,.6,1)'}, {transform: 'none'}], {duration: 520, easing: 'cubic-bezier(.2,.8,.3,1)'}); },
      kena(v = 1) { const a = 2.4 * v; main(gk, [0, 1, -.8, .55, -.3, .12, 0].map((x) => ({transform: x ? `translate(${x * a}%, ${Math.abs(x) * a * .22}%) rotate(${x * v * .9}deg)` : 'none'})), {duration: 430, easing: 'linear'}); const k = siluet('kilat'); if (k) main(k, [{opacity: Math.min(.85, .62 * v + .1)}, {opacity: 0}], {duration: 300, easing: 'ease-out'}); },
      jatuh() { gk.animate([{transform: 'none', opacity: 1}, {transform: 'translateY(6%)', opacity: 1, offset: .42}, {transform: 'translateY(40%)', opacity: 0}], {duration: tenang ? 500 : 1900, fill: 'forwards', easing: 'cubic-bezier(.5,0,.8,.6)'}); },
      hapus() { clearTimeout(tR); clearTimeout(tN); el.remove(); for (const x of Object.values(lapis)) x.width = 0; lapis = {}; }
    };
    return O;
  }
  return {buat, B, R, RASA};
})();
