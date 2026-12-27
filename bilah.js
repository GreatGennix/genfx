// Bilah kiri di website: menu tegak yang bisa diciutkan. Satu bagian terbuka dalam satu waktu. Di HP menu bawah tetap dipakai, jadi bilah ini disembunyikan.
const BILAH = (() => {
  const B = document.querySelector('.bilah'), K = document.querySelector('.gx-in'); if (!B) return null;
  const N = B.querySelector('.bil-n'), C = B.querySelector('.bil-c'), tip = el('div', null, 'bil-t'), lebar = matchMedia('(min-width: 1200px)'), D = document.body; tip.setAttribute('aria-hidden', 'true'); tip.hidden = true; D.append(tip);
  let mau = ingat.baca('gx-bilah', 1) !== 0, apung = false, lepas = null; // mau: pilihan pemain di layar lebar. apung: terbuka sebentar di atas isi, untuk layar sedang. lepas: isi satu bagian yang muncul di samping ikon
  const kecil = () => !(lebar.matches ? mau : apung), kel = [...B.querySelectorAll('.bil-k')], tombol = (k) => k.querySelector('.bil-b');
  const setK = (k, y) => { k.classList.toggle('buka', y); tombol(k).setAttribute('aria-expanded', y); };
  const satu = (k) => kel.forEach((x) => setK(x, x === k)), tutupL = (fokus = false) => { if (!lepas) return; const k = lepas; lepas = null; k.classList.remove('lepas'); setK(k, false); if (fokus) tombol(k).focus({preventScroll: true}); }, tutupT = () => { tip.hidden = true; };
  const kini = () => kel.find((k) => k.dataset.kel === D.dataset.induk && kiniTab !== 'setelan') || null;

  function terap() { const c = kecil(); D.dataset.bilah = c ? 'kecil' : apung && !lebar.matches ? 'apung' : 'buka'; C.setAttribute('aria-expanded', !c); C.setAttribute('aria-label', c ? 'Lebarkan menu' : 'Ciutkan menu'); tutupT(); tutupL(); satu(c ? null : kini()); }
  // lebar menu berubah sekali, lalu isinya meluncur dari tempat lama. Tidak ada tata letak yang dihitung berulang di tengah gerakan
  function ubah() {
    const a = K.getBoundingClientRect().left; if (lebar.matches) { mau = !mau; ingat.tulis('gx-bilah', mau ? 1 : 0); } else apung = !apung; terap();
    const d = a - K.getBoundingClientRect().left; if (!tenang && Math.abs(d) > 1) K.animate([{transform: `translateX(${d}px)`}, {transform: 'none'}], {duration: 240, easing: 'cubic-bezier(.25,.8,.3,1)'});
  }
  function samping(k) { const b = tombol(k), s = k.querySelector('.bil-s'); if (lepas === k) { tutupL(); return; } tutupL(); tutupT(); lepas = k; k.classList.add('lepas'); setK(k, true); const r = b.getBoundingClientRect(); s.style.setProperty('--y', `${Math.max(10, Math.min(r.top - 6, innerHeight - s.offsetHeight - 10))}px`); if (!tenang) s.animate([{opacity: 0, transform: 'translateX(-8px)'}, {opacity: 1, transform: 'none'}], {duration: 160, easing: 'ease-out'}); }

  C.addEventListener('click', ubah);
  kel.forEach((k) => tombol(k).addEventListener('click', () => { if (kecil()) samping(k); else satu(k.classList.contains('buka') ? null : k); }));
  // sesudah memilih tujuan, lapisan yang menutupi isi langsung hilang
  B.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b || !(b.dataset.tabKe || b.dataset.induk || b.dataset.jalan)) return; tutupL(); if (apung) { apung = false; terap(); } if (b.dataset.tabKe === 'arcade' && kiniTab === 'arcade' && !$('#panggung').hidden) { if (aktif && aktif.kembali) aktif.kembali(); else if (aktif && sedangMain()) KEMBALI.tanyaGame(); else keLobi(); } });
  document.addEventListener('pointerdown', (ev) => { if (B.contains(ev.target)) { if (lepas && !lepas.contains(ev.target)) tutupL(); return; } tutupL(); if (apung) { apung = false; terap(); } });
  document.addEventListener('keydown', (ev) => { if (ev.key !== 'Escape' || (!lepas && !apung)) return; ev.stopImmediatePropagation(); if (lepas) tutupL(true); else { apung = false; terap(); C.focus({preventScroll: true}); } }, true);
  N.addEventListener('scroll', () => { tutupL(); tutupT(); }, {passive: true}); addEventListener('resize', () => { tutupL(); tutupT(); }); lebar.addEventListener('change', () => { apung = false; terap(); });
  // nama menu muncul di samping ikon saat ditunjuk atau dipilih dengan keyboard
  const lihatT = (b) => { if (!kecil() || lepas || !b) return; const r = b.getBoundingClientRect(); tip.textContent = b === C ? 'Lebarkan menu' : b.querySelector(':scope > span:last-of-type').textContent; tip.hidden = false; tip.style.top = `${r.top + r.height / 2}px`; tip.style.left = `${r.right + 12}px`; };
  B.addEventListener('pointerover', (ev) => { if (ev.pointerType !== 'touch') { const b = ev.target.closest('.bil-b, .bil-c'); if (b) lihatT(b); else tutupT(); } }); B.addEventListener('pointerleave', tutupT); B.addEventListener('focusin', (ev) => { if (ev.target.matches('.bil-b, .bil-c') && ev.target.matches(':focus-visible')) lihatT(ev.target); }); B.addEventListener('focusout', tutupT);

  const G = document.getElementById('panggung'), gameKini = () => kiniTab === 'arcade' && G && !G.hidden ? G.dataset.game : ''; // game yang sedang terbuka ikut ditandai di menu
  const tandai = () => { const k = kini(), q = gameKini(), t = q && B.querySelector(`[data-jalan="${q}"]`); B.querySelectorAll('[data-bil], [data-jalan]').forEach((b) => { if (t ? b === t : b.dataset.bil === kiniTab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); kel.forEach((x) => x.classList.toggle('kini', x === k)); if (!kecil()) { if (!k) satu(null); else if (!k.classList.contains('buka')) satu(k); } dash.draw('bil-jejak'); };
  document.addEventListener('gx-bagian', tandai);
  // lapisan layar penuh menonaktifkan isi halaman. Menu ini ikut nonaktif, supaya keyboard tidak tersesat ke belakangnya
  const ikut = () => { B.inert = K.inert; }; new MutationObserver(ikut).observe(K, {attributes: true, attributeFilter: ['inert']}); ikut();
  if (G) new MutationObserver(tandai).observe(G, {attributes: true, attributeFilter: ['hidden', 'data-game']});
  terap(); if (kiniTab) tandai(); return {ubah, kecil, gameKini};
})();
dash.draw('bil-aku', (e) => { const k = `${efekKu('gs')}|${PROFIL().avatar || 'robot'}|${(PROFIL().foto || '').length}|${PROFIL().tp}|${PROFIL().km}|${MK.milik().size}`; if (e._k === k) return; e._k = k; e.replaceChildren(avatarKu(30)); });
// tempat kita sekarang, ditulis kecil di atas isi
dash.draw('bil-jejak', (e) => { const b = document.querySelector('.bilah .bil-s [aria-current]'), g = b && b.closest('.bil-k'), q = BILAH && BILAH.gameKini(), k = g ? `${g.querySelector('.bil-b > span:last-of-type').textContent}|${q && GAME[q] ? GAME[q].nama : b.textContent}` : ''; if (e._k === k) return; e._k = k; const [x, y] = k.split('|'); e.replaceChildren(...(k ? [el('span', x), el('b', y)] : [])); });

// buka game dari mana saja: bilah kiri dan Beranda
document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-jalan]'); if (b) jalankan({game: b.dataset.jalan}); });
// peluncur kecil di Beranda: game lain baru muncul saat diminta
dash.draw('pgm-lain', (e) => { if (e.childElementCount) return; const L = [...document.querySelectorAll('.rak > .gm')]; e.append(...L.map((g) => { const li = el('li'), b = el('button'), k = g.querySelector('[data-main]').dataset.main; b.type = 'button'; b.dataset.jalan = k; b.dataset.sfx = 'utama'; b.append(el('b', g.querySelector('h3').textContent), el('small', g.querySelector('.rekor span').textContent)); li.append(b); return li; })); semua('.pgm-l > span', (s) => { s.textContent = `${L.length} game lain`; }); });
semua('.pgm-l', (b) => b.addEventListener('click', () => { const x = document.getElementById('pgm-lain'), y = !x.classList.contains('buka'); x.classList.toggle('buka', y); b.setAttribute('aria-expanded', y); }));
