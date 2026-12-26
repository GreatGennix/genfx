// Kualitas: semua fitur tetap jalan di HP mana pun. Yang berubah hanya beratnya gambar: jumlah butiran, ketajaman kanvas, latar, dan bayangan.
const KUA = (() => {
  const L = {
    smooth: {n: 'Smooth', a: 'Paling ringan, untuk HP spek rendah', butir: .28, tajam: 1, piksel: 6e5, latar: 0, bentuk: 0, debu: 0},
    medium: {n: 'Medium', a: 'Ringan, geraknya tetap hidup', butir: .6, tajam: 1.4, piksel: 1e6, latar: 66, bentuk: .5, debu: .5},
    high: {n: 'High', a: 'Tampilan lengkap', butir: 1, tajam: 2, piksel: 15e5, latar: 33, bentuk: 1, debu: 1},
    ultra: {n: 'Ultra High', a: 'Paling tajam dan paling ramai, untuk HP kencang', butir: 1.6, tajam: 3, piksel: 34e5, latar: 16, bentuk: 1.4, debu: 1.7}
  }, U = Object.keys(L), tebak = () => { const m = navigator.deviceMemory || 4, c = navigator.hardwareConcurrency || 4; return m <= 2 ? 'smooth' : m <= 3 || c <= 2 ? 'medium' : 'high'; };
  let pilih = ingat.baca('gx-kualitas', 'auto'), kini = L[pilih] ? pilih : (Date.now() - ingat.baca('gx-kualitas-t', 0) < 2 * 864e5 && ingat.baca('gx-kualitas-auto', null)) || tebak(); if (!L[pilih]) pilih = 'auto'; if (!L[kini]) kini = 'high';
  const pakai = () => { document.body.dataset.kua = kini; document.dispatchEvent(new Event('gx-kualitas')); }, setel = (k) => { pilih = k; ingat.tulis('gx-kualitas', k); if (L[k]) kini = k; else { kini = tebak(); ingat.tulis('gx-kualitas-auto', kini); } pakai(); }; document.body.dataset.kua = kini;
  // pilihan Otomatis mengukur laju gambar, lalu menurunkan kualitas sendiri kalau HP-nya kewalahan.
  // Laju 30 per detik yang rata berarti HP sedang hemat daya, bukan kewalahan. Hasil ukuran lama berlaku dua hari, lalu dicek ulang
  let t0 = 0, putaran = 0, n = 0, lama = 0, rata = 0, berat = 0, ditawar = false; const ukur = (t) => { const d = t - t0; t0 = t; if (d < 400) { lama += d; if (d > 30 && d < 37) rata++; if (++n === 90) { berat = lama / n > 27 && rata < 80 ? berat + 1 : 0; n = lama = rata = 0; if (berat >= 3) { berat = 0; const i = U.indexOf(kini); if (i > 0 && pilih === 'auto') { kini = U[i - 1]; ingat.tulis('gx-kualitas-auto', kini); ingat.tulis('gx-kualitas-t', Date.now()); pakai(); kabari(`Kualitas diatur ke ${L[kini].n}`, 'Supaya HP-mu tetap lancar. Bisa diganti di Settings', 'gen-kecil'); } else if (i > 0 && !ditawar) { ditawar = true; kabari('HP-mu agak berat?', `Coba kualitas ${L[U[i - 1]].n} di Settings`, 'gen-kecil'); } } } } if (!document.hidden && kini !== 'smooth') putaran = requestAnimationFrame(ukur); };
  const jaga = () => { cancelAnimationFrame(putaran); t0 = performance.now(); n = lama = rata = 0; putaran = requestAnimationFrame(ukur); }; setTimeout(jaga, 6000); document.addEventListener('visibilitychange', () => { if (!document.hidden) jaga(); });
  document.addEventListener('gx-kualitas', () => { if (kini !== 'smooth') jaga(); });
  // Smooth: gerak hias yang panjang langsung diselesaikan, supaya layar benar-benar diam saat tidak disentuh. Medium: hanya gerak lambat di latar yang dihentikan
  const diamkan = () => { if (!/smooth|medium/.test(kini) || !document.getAnimations || typeof CSSAnimation !== 'function') return; document.getAnimations().forEach((a) => { if (!(a instanceof CSSAnimation) || (kini === 'medium' && a.effect.target && a.effect.target.closest('.plk'))) return; const w = a.effect.getComputedTiming(); try { if (kini === 'smooth' ? +w.duration > 1100 : w.iterations === Infinity && +w.duration > 2500) kini === 'smooth' ? a.finish() : a.cancel(); } catch {} }); }; setInterval(diamkan, 1500); ['gx-kualitas', 'gx-bagian'].forEach((n) => document.addEventListener(n, () => setTimeout(diamkan, 500)));
  return {L, U, v: () => L[kini], kini: () => kini, pilih: () => pilih, setel, tebak, n: (x) => Math.max(1, Math.round(x * L[kini].butir))};
})();
