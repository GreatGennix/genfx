// Hitungan pemakaian tanpa identitas: hanya jumlah, misalnya "game selesai: 3". Bisa dimatikan di Settings, dan mati sendiri kalau browser meminta tidak dilacak.
const UKUR = (() => {
  const boleh = () => ingat.baca('gx-ukur-boleh', !(navigator.globalPrivacyControl || navigator.doNotTrack === '1')), K = ingat.baca('gx-ukur', {}) || {}, sekali = (k) => { const S = ingat.baca('gx-ukur-sekali', {}) || {}; if (S[k]) return false; S[k] = 1; ingat.tulis('gx-ukur-sekali', S); return true; };
  const n = (k, j = 1) => { if (!boleh() || !/^[a-z][a-z0-9_]{1,39}$/.test(k)) return; K[k] = Math.min(400, (K[k] || 0) + j); ingat.tulis('gx-ukur', K); };
  let sibukU = false, gagalU = 0; async function kirim() {
    if (sibukU || !boleh() || !JARING.ada || !Object.keys(K).length || gagalU > 4) return; const j = ingat.baca('gx-ukur-jatah', {h: 0, n: 0}), h = hariKe(); if (j.h !== h) Object.assign(j, {h, n: 0}); if (j.n >= 50) return; const d = Object.fromEntries(Object.entries(K).slice(0, 35)); sibukU = true;
    try { await JARING.rpc('catat_ukuran', {d}); gagalU = 0; j.n++; ingat.tulis('gx-ukur-jatah', j); Object.entries(d).forEach(([k, v]) => { K[k] -= v; if (K[k] <= 0) delete K[k]; }); ingat.tulis('gx-ukur', K); } catch { gagalU++; } sibukU = false;
  }
  let siapU = false, sesi1 = false, sentuh = Date.now();
  dash.onData(() => {
    if (siapU || !GX.termuat) return; siapU = true; const h = hariKe(); let a = ingat.baca('gx-ukur-awal', null); if (a === null) { a = PROFIL().onboard ? 0 : h; ingat.tulis('gx-ukur-awal', a); if (a) { n('baru'); sesi1 = true; } } n('buka'); [1, 7, 30].forEach((d) => { if (a && h - a === d && sekali(`balik_${d}`)) n(`balik_${d}`); }); setTimeout(kirim, 9000);
  });
  document.addEventListener('gx-ukur', (ev) => n(String(ev.detail)));
  document.addEventListener('gx-kegiatan', (ev) => { const {k, jenis} = ev.detail; if (k === 'modul') { n('pelajaran'); if (ingat.baca('gx-ukur-awal', 0) && sekali('pelajaran1')) n('pelajaran1'); } if (k === 'game' && jenis) n(`tamat_${jenis}`); if (sesi1 && (k === 'modul' || k === 'game') && sekali('sesi1')) { sesi1 = false; n('sesi1_selesai'); } });
  document.addEventListener('gx-bagian', (ev) => { if (ev.detail === 'peringkat') n('ranking_buka'); });
  ['pointerdown', 'keydown'].forEach((e) => document.addEventListener(e, () => { sentuh = Date.now(); }, {capture: true, passive: true}));
  setInterval(() => { if (!document.hidden && Date.now() - sentuh < 12e4) n('menit'); }, 6e4); setInterval(kirim, 18e4); document.addEventListener('visibilitychange', () => { if (document.hidden) kirim(); });
  dash.draw('set-ukur', (e) => { if (!JARING.ada) return; const y = boleh(); if (e._k === y) return; e._k = y; const U = el('ul', null, 'setelan'), li = el('li'), s = el('span', 'Hitungan anonim'), b = el('button', null, 'sak'); s.append(el('small', 'Jumlah pelajaran, game, dan menit, tanpa nama. Dipakai untuk memperbaiki GenFX.')); b.type = 'button'; b.setAttribute('aria-pressed', y); b.setAttribute('aria-label', 'Kirim hitungan anonim'); b.append(el('i')); b.addEventListener('click', () => { ingat.tulis('gx-ukur-boleh', !y); if (y) { Object.keys(K).forEach((k) => delete K[k]); ingat.tulis('gx-ukur', K); } dash.draw('set-ukur'); }); li.append(s, b); U.append(li); e.replaceChildren(U); });
  return {n, kirim, boleh, isi: () => ({...K})};
})();
