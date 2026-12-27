// Tombol Back di HP: satu tekan menutup satu lapisan (kartu, panel, game, pelajaran, lalu halaman sebelumnya). Aplikasi baru ditutup setelah pemain setuju.
const KEMBALI = (() => {
  const DASAR = typeof JARING !== 'undefined' ? 1 : 0; // di website ada satu langkah penjaga sebelum keluar. Di dalam Claude, Back di Beranda tetap milik Claude
  let ke = 0, T = [], mundur = false, lepas = false, tPop = -9e9;
  const alamat = () => `#${kiniTab || 'beranda'}`, dorong = () => { try { history.pushState({gx: ke + 1}, '', alamat()); ke++; return true; } catch { return false; } };
  try { const s = history.state; if (s && Number.isInteger(s.gx)) ke = s.gx; else history.replaceState({gx: 0}, ''); } catch {}

  const dialog = () => [...document.querySelectorAll('dialog[open]')], naikr = () => document.querySelector('.naikr'), panggung = () => { const p = document.getElementById('panggung'); return !!p && !p.hidden; };
  const LAPIS = [ // dari yang paling atas
    [() => dialog().length, () => { const d = dialog().pop(); if (d.classList.contains('kl-d') && d.dataset.akhir) { d.close(); keluar(); } else d.close(); }],
    [() => +!panelM.hidden, () => tutupM()],
    [() => +!!naikr(), () => { const n = naikr(), B = [...n.querySelectorAll('.pill')], b = n.classList.contains('ua') ? B.pop() : B[0]; if (b) b.click(); else n.remove(); }],
    [() => { const w = document.querySelector('.sambut'); return w && w._mundur ? w._mundur(true) : 0; }, () => document.querySelector('.sambut')._mundur()],
    [() => +document.body.classList.contains('laci'), () => tutupLaci()],
    [() => +!!ruang, () => { const r = ruang; if (r.kembali) { r.kembali(); return; } if (r.e.querySelector('.tamat') || !r.sg.querySelector('.isi')) tutupRuang(); else tanya2('Berhenti di sini?', 'Jawabanmu belum selesai, jadi nanti mulai dari awal lagi.', 'Lanjut mengisi', 'Berhenti', tutupRuang); }],
    [() => +(typeof PETA !== 'undefined' && PETA.penuh()), () => PETA.tutup()],
    [() => +panggung(), () => { if (aktif && aktif.kembali) aktif.kembali(); else if (aktif && sedangMain()) tanyaGame(); else keLobi(); }],
    [() => T.length, () => { T.pop(); mundur = true; try { buka_tab(T[T.length - 1] || 'beranda', true, true); } finally { mundur = false; } }]
  ];
  const banyak = () => LAPIS.reduce((a, [n]) => a + n(), 0);

  // jumlah langkah di riwayat browser disamakan dengan jumlah lapisan yang terbuka
  function selaras() { if (lepas) return; const N = DASAR + banyak(); let i = 0; while (ke < N && i++ < 30) if (!dorong()) break; }
  addEventListener('popstate', (ev) => {
    const i = ev.state && Number.isInteger(ev.state.gx) ? ev.state.gx : null; if (i === null) { ke++; try { history.replaceState({gx: ke}, ''); } catch {} return; }
    tPop = performance.now(); const maju = i > ke; ke = i; try { history.replaceState(ev.state, '', alamat()); } catch {} if (lepas || maju) return;
    const N = DASAR + banyak(); if (i >= N) { if (i > 0) history.go(Math.max(0, N - 1) - i); return; } // langkah sisa dari lapisan yang sudah ditutup dengan tombolnya sendiri
    const l = LAPIS.find(([n]) => n() > 0); if (l) l[1](); else if (DASAR) tanyaKeluar(); selaras();
  });
  const susul = () => { if (lepas) lepas = false; setTimeout(selaras, 0); setTimeout(selaras, 480); };
  document.addEventListener('click', susul, true); document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') susul(); }, true); document.addEventListener('touchend', () => setTimeout(selaras, 0), {passive: true});

  // halaman yang pernah dibuka. Beranda selalu paling bawah, dan satu halaman hanya disimpan sekali supaya Back tidak pernah berputar-putar
  document.addEventListener('gx-bagian', (ev) => { if (mundur) return; const k = ev.detail; if (k === 'beranda') T = []; else T = [...T.filter((x) => x !== k), k].slice(-12); });

  // kartu tanya: pilihan yang aman selalu yang paling menonjol
  function tanya2(j, t, tetap, pergi, f, kls = '') { const w = dlgM(`kl-d ${kls}`, j), g = el('div', null, 'robot kl-g'), wj = document.querySelector('.colek .wajah'), A = el('div', null, 'aksi-s'); g.innerHTML = `<img src="${genBadan()}" alt="">`; if (wj) g.append(wj.cloneNode(true)); A.append(tb(tetap, () => w.close(), 'pill besar2'), tb(pergi, () => { w.close(); f(); }, 'pill besar2 alt')); w.append(g, el('h2', j), el('p', t), A); w.buka(); SFX.main('buka'); A.firstChild.focus({preventScroll: true}); if (!tenang) w.animate([{translate: '0 30px', scale: '.92', opacity: 0}, {translate: '0 -3px', scale: '1.01', opacity: 1, offset: .7}, {translate: '0 0', scale: '1'}], {duration: 280, easing: 'cubic-bezier(.2,.9,.3,1)'}); return w; }
  const tanyaKeluar = () => { const seri = GX.termuat && DOM().seri; tanya2('Keluar dari GenFX?', seri > 1 ? `Progresmu sudah tersimpan. Seri ${seri} harimu juga aman sampai besok.` : 'Progresmu sudah tersimpan. Kapan saja bisa lanjut lagi.', 'Tetap di sini', 'Keluar', keluar).dataset.akhir = 1; };
  const tanyaGame = (n = aktif && GAME[aktif.nama] ? GAME[aktif.nama].nama : 'game ini') => tanya2(`Keluar dari ${n}?`, 'Ronde ini belum selesai. Kalau keluar sekarang, skornya tidak tersimpan.', 'Lanjut main', 'Keluar', () => keLobi());
  function keluar() { lepas = true; const n = ke; setTimeout(() => { history.go(-(n + 1)); setTimeout(() => { if (!lepas || document.hidden) return; if (ke > 0) history.go(-ke); kabari('Tekan Back sekali lagi', 'Setelah itu GenFX tertutup', 'gen-kecil'); }, 420); }, 30); }

  return {abai: () => performance.now() - tPop < 500, tanyaGame, tanya: tanya2, selaras, lihat: () => ({ke, T: [...T], n: banyak(), lepas})};
})();
