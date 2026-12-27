// Market Roulette, keterangan efek. Tiap pihak punya satu tombol kecil di samping namanya: ikon, tulisan Buff atau Debuff, dan tanda info. Diketuk, terbuka panel kecil yang menjelaskan efeknya satu per satu.
// Isinya hanya hal yang memang sudah terlihat di layar kedua pemain. Isi candle, hasil Market Scan, dan sisa skill lawan tidak pernah ditulis di sini.
const EFD = (() => {
  const SEKALI = 'Satu tembakan', DUEL = 'Permanen, sepanjang duel', hit = (d, S, k) => Math.round(Math.min(DU.maks, d * k * DUM.panas(S.n))), kali = (k, S) => `Candle hijau ${hit(DU.hijau, S, 1)} jadi ${hit(DU.hijau, S, k)} damage, emas ${hit(DU.emas, S, 1)} jadi ${hit(DU.emas, S, k)}.`;
  // sampai kapan efek satu putaran berlaku: berakhir begitu giliran pemiliknya yang berikutnya selesai
  const putaran = (S, id, q) => { const e = (S.efek || []).find((x) => x.id === id && x.sasaran === q && x.status === 'aktif'); return e && e.pemilik === S.giliran && e.mulai < S.ke ? 'Sementara, habis sesudah giliran ini' : 'Sementara, sisa 1 putaran'; };
  // kemampuan bawaan tokoh. Selalu ada, dan ikonnya menyala saat sedang bekerja
  const SIFAT = {
    fomo: (X, S, q) => { const ke = X.gil % DU.sifat.fomo.tiap, kini = S.giliran === q && ke === 0 && X.gil > 0, n = DU.sifat.fomo.tiap - ke; return {a: 'Tiap giliran keempat, menyerang dua kali.', p: kini ? 'Serangan dobelnya sekarang.' : n === 1 ? 'Serangan dobelnya di giliran berikutnya.' : `Serangan dobelnya ${n} giliran lagi.`, on: kini}; },
    naif: (X) => ({a: 'Damage naik 50% begitu HP 50 ke bawah.', p: X.ef.psycho ? 'Sedang aktif sampai duel selesai.' : 'Belum aktif. HP-nya masih di atas 50.', on: X.ef.psycho}),
    grit: () => ({a: 'Sepertiga damage yang masuk ke lawan jadi HP.', p: 'Tidak dapat HP kalau tembakannya kosong atau tertahan habis.', on: false}),
    void: (X) => ({a: 'Sesudah kena pukul, pukulan balasannya naik 30%.', p: X.ef.dendam ? 'Sudah terisi. Pukulan berikutnya lebih sakit.' : 'Belum terisi. Menunggu kena pukul.', on: X.ef.dendam})
  };
  const BEKAL = {
    dingin: ['skill', () => 'HOLD memulihkan 20 HP, bukan 10.', () => 'Lebih mudah bertahan lama.'], cek: ['skill', () => 'Punya satu Stop Loss tambahan.', () => 'Sudah ditambahkan ke Skill.'],
    untung: ['skill', () => 'Tiap tembakan yang kena memulihkan 6 HP.', () => 'Makin sering kena, makin tahan lama.'], cut: ['skill', () => 'SELL menahan 80% damage, bukan 50%.', () => 'Berlindung jadi jauh lebih kuat.']
  };
  // satu baris untuk tiap efek: k kunci, i ikon, n nama, b buff atau debuff, a artinya, p pengaruhnya, s sampai kapan
  function daftar(S, q) {
    const X = S.sisi[q], f = X.ef, L = [], tb = (k, i, n, b, a, p, s, w) => L.push({k, i, n, b, a, p, s, w}); if (!X) return L;
    if (X.lewat > 0) tb('lewat', 'jeda', 'Skip Turn', false, 'Giliran berikutnya hilang.', 'Lawannya jalan dua kali berturut-turut.', 'Sementara, satu giliran', 'l');
    if (S.jam && S.jam.ke === q) tb('jam', 'kunci', 'Jammed Chamber', false, `Candle ke-${S.jam.i + 1} terkunci.`, 'Kosong kalau pemilik debuff ini yang menembaknya.', 'Sementara, sampai candle itu keluar', 'l');
    if (f.lemah) tb('lemah', 'lemah', 'Damage Reduce', false, 'Damage turun 50%.', kali(DU.kartu.reduce.kali, S), putaran(S, 'reduce', q), 'l');
    if (f.sinyal) tb('sinyal', 'sinyal', 'Market Manipulation', false, 'Warna candle yang terlihat palsu.', 'Warnanya tidak bisa dipercaya dulu.', putaran(S, 'palsu', q), 'l');
    if (f.kebal) tb('kebal', 'kebal', 'Head Shield', true, 'Kebal dari semua damage.', 'Pukulan apa pun jadi nol.', putaran(S, 'shield', q), 'k');
    if (f.lindung) tb('lindung', 'lindung', 'Stop Loss', true, `Pukulan berikutnya paling besar ${DU.lindung}.`, 'Aman dari satu pukulan besar.', 'Sementara, sampai kena satu pukulan', 'k');
    if (f.tahan) { const t = X.buff === 'cut' ? 80 : 50; tb('tahan', 'tahan', 'SELL', true, `Damage yang masuk berkurang ${t}%.`, 'Sedang berlindung.', 'Sementara, sampai gilirannya tiba lagi', 'k'); }
    if (f.dobel) tb('dobel', 'dobel', 'Leverage', true, 'Tembakan berikutnya dua kali lipat.', `${kali(DU.dobel, S)} Hangus kalau candle-nya kosong.`, `Sementara. ${SEKALI}`, 'e');
    if (f.sabar) tb('sabar', 'sabar', 'Tembakan lebih kuat', true, 'Sesudah SELL, tembakan berikutnya naik 50%.', `${kali(DU.sabar, S)} Hangus kalau candle-nya kosong.`, `Sementara. ${SEKALI}`, 'e');
    if (f.boost) tb('boost', 'boost', 'Damage Boost', true, 'Damage naik 50%.', kali(DU.kartu.boost.kali, S), putaran(S, 'boost', q), 'e');
    if (X.sifat && SIFAT[X.sifat]) { const z = SIFAT[X.sifat](X, S, q); L.push({k: `s-${X.sifat}`, i: X.sifat, n: DU.sifat[X.sifat].n, b: true, a: z.a, p: z.p, s: DUEL, w: 's', on: !!z.on, tetap: true}); }
    if (X.buff && BEKAL[X.buff]) { const [i, a, p] = BEKAL[X.buff]; L.push({k: `b-${X.buff}`, i, n: DU.buff[X.buff].n, b: true, a: a(), p: p(), s: DUEL, w: 's', on: false, tetap: true}); }
    return L;
  }
  const tulisan = (L) => { const d = L.filter((x) => !x.b).length; return L.length === 1 ? L[0].b ? 'Buff' : 'Debuff' : d === 0 ? `${L.length} Buff` : d === L.length ? `${L.length} Debuff` : `${L.length} efek`; };

  function buat({K, tx, ik, gw, aku}) {
    const kls = aku ? 'ku' : 'lw', b = tx('button', null, `du-st ${kls}`), ic = tx('span', null, 'st-i'), t = tx('small'), nf = tx('i', 'i', 'st-n'), p = tx('div', null, `du-ep ${kls}`); let L = [], pil = null, kunci = null, kIsi = '', nama = '', lama = [];
    b.type = 'button'; b.dataset.sfx = ''; b.hidden = true; nf.setAttribute('aria-hidden', 'true'); b.append(ic, t, nf); p.hidden = true; p.id = `du-ep-${kls}`; p.setAttribute('role', 'group'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', p.id); K.append(p);
    const buka = () => !p.hidden, tutup = (fokus) => { if (p.hidden) return false; p.hidden = true; b.setAttribute('aria-expanded', 'false'); if (fokus) b.focus({preventScroll: true}); return true; };
    function isi() {
      const x = L.find((q) => q.k === pil) || L[0]; if (!x) { tutup(); return; } pil = x.k; const kI = [nama, x.k, x.a, x.p, x.s, ...L.map((q) => q.k + (q.on ? 1 : 0))].join('|'); if (kI === kIsi) return; kIsi = kI;
      const tt = tx('button', null, 'ep-x'), nv = L.length > 1 ? tx('div', null, 'ep-n') : null; tt.type = 'button'; tt.innerHTML = DUI.tutup; tt.setAttribute('aria-label', 'Tutup'); tt.addEventListener('click', () => tutup(true)); if (nv) { nv.setAttribute('role', 'group'); nv.setAttribute('aria-label', 'Efek yang aktif'); for (const q of L) { const c = tx('button', null, `ep-i${q.b ? '' : ' de'}`); c.type = 'button'; c.dataset.sfx = 'halus'; c.setAttribute('aria-label', q.n); c.setAttribute('aria-pressed', String(q.k === x.k)); c.append(ik(q.i)); c.addEventListener('click', () => { pil = q.k; isi(); const z = p.querySelector('.ep-i[aria-pressed="true"]'); if (z) z.focus({preventScroll: true}); }); nv.append(c); } }
      const br = (a, z) => gw('ep-b', tx('small', a), tx('span', z)); p.setAttribute('aria-label', `Efek ${nama}`);
      p.replaceChildren(...[gw('ep-h', tx('b', nama), tt), nv, gw('ep-j', L.length > 1 ? null : ik(x.i, x.b ? '' : 'de'), tx('b', x.n), tx('em', x.b ? 'Buff' : 'Debuff', x.b ? '' : 'de')), tx('p', x.a), br('Pengaruh', x.p), br('Berlaku', x.s)].filter(Boolean));
    }
    b.addEventListener('click', (ev) => { const c = ev.target.closest && ev.target.closest('[data-k]'), k = c ? c.dataset.k : null; if (buka() && (!k || k === pil)) { tutup(); SFX.main('halus'); return; } const baru = !buka(); pil = k || (baru ? null : pil); if (b._buka) b._buka(); kIsi = ''; p.hidden = false; b.setAttribute('aria-expanded', 'true'); isi(); SFX.main('kartu'); if (baru && !tenang) p.animate([{opacity: 0, scale: '.94', translate: aku ? '0 8px' : '0 -8px'}, {opacity: 1, scale: '1', translate: '0 0'}], {duration: 170, easing: 'cubic-bezier(.2,.9,.3,1)'}); });
    // S sudah pasti ada. pasang() dipanggil tiap layar disegarkan, jadi yang tidak berubah tidak disentuh
    function pasang(S, q, n) {
      L = daftar(S, q); nama = n; const k = L.map((x) => x.k + (x.on ? '!' : '')).join(); if (k !== kunci) {
        const baru = L.filter((x) => !x.tetap || x.on).map((x) => x.k), segar = kunci !== null ? baru.filter((x) => !lama.includes(x)) : []; kunci = k; lama = baru; const muat = L.slice(0, L.length > 3 ? 2 : 3); b.hidden = !L.length; b.classList.toggle('de', !!L.length && !L[0].b); t.textContent = tulisan(L);
        ic.replaceChildren(...muat.map((x) => { const e = ik(x.i, `st-${x.w}${x.b ? '' : ' de'}${x.tetap && !x.on ? ' redup' : ''}`); e.dataset.k = x.k; if (segar.includes(x.k) && !tenang) e.animate([{scale: '0'}, {scale: '1.5', offset: .6}, {scale: '1'}], {duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)'}); return e; }));
        b.setAttribute('aria-label', `Efek ${n}: ${L.map((x) => `${x.n}, ${x.b ? 'Buff' : 'Debuff'}`).join('. ')}. Ketuk untuk penjelasan`); if (segar.length && !tenang) b.animate([{boxShadow: '0 0 0 0 rgba(255,217,90,.75)'}, {boxShadow: '0 0 0 9px rgba(255,217,90,0)'}], {duration: 620, easing: 'ease-out'});
      } if (buka()) isi();
    }
    return {b, p, pasang, tutup, buka, ulang() { kunci = null; lama = []; L = []; pil = null; kIsi = ''; b.hidden = true; tutup(); }, L: () => L};
  }
  return {daftar, buat, tulisan};
})();
