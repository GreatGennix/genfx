// Peta Pelajaran: satu dunia yang menyambung, bisa digeser dan diperbesar. Gambar tajam dimuat hanya untuk bagian yang sedang dilihat.
const PETA = (() => {
  const W = 1536, H = 1024, D = 'img/dunia/', N = MODUL.length, NS = 'http://www.w3.org/2000/svg';
  const G = {tambah: 'M12 5v14M5 12h14', kurang: 'M5 12h14', aku: 'M12 21s-6.500-5.600-6.500-10.800a6.500 6.500 0 0 1 13 0C18.500 15.400 12 21 12 21z M12 12.400a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400z', penuh: 'M4 9V4.500h4.500M20 9V4.500h-4.500M4 15v4.500h4.500M20 15v4.500h-4.500', tutup: 'M6 6l12 12M18 6L6 18'};
  const ik = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const pasangT = (b, isi, label, f, sfx = 'klik') => { b.type = 'button'; b.innerHTML = isi; if (label) { b.setAttribute('aria-label', label); b.title = label; } b.dataset.sfx = sfx; b.addEventListener('click', f); return b; };
  const emblem = (i) => `${D}${REALM[i].f}/emblem.webp`, duniaDari = (i) => REALM.findIndex((d) => i >= d.dari && i < d.sampai), nomor = (id) => MODUL.findIndex((m) => m.id === id);
  const ringan = () => innerWidth < 760 || /smooth|medium/.test(KUA.kini());

  // keadaan pelajaran dan dunia, dihitung dari progres yang sudah ada
  const stM = (m, kini) => beresM(m.id) ? 'beres' : kini && m.id === kini.id ? 'kini' : bukaM(m) ? 'bisa' : 'mati';
  const stD = (i) => { const M = MODUL.slice(REALM[i].dari, REALM[i].sampai), n = M.filter((m) => beresM(m.id)).length, kini = modulKini(); return {n, N: M.length, st: n === M.length ? 'beres' : kini && duniaDari(nomor(kini.id)) === i ? 'kini' : M.some(bukaM) ? 'bisa' : 'mati'}; };
  const PENDEK = {beres: 'Selesai', kini: 'Sekarang', bisa: 'Terbuka', mati: 'Terkunci'}, KATA_M = {beres: 'Sudah selesai', kini: 'Pelajaranmu sekarang', bisa: 'Terbuka', mati: 'Masih terkunci'}, KATA_D = {beres: 'Selesai', kini: 'Kamu di sini', bisa: 'Terbuka', mati: 'Terkunci'};

  // jalan: titik-titik dihaluskan menjadi satu garis, lalu tiap pelajaran duduk tepat di atasnya
  const JL = (() => {
    const P = JALUR7, Q = [], M = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], n = 14, tutup = b[2] === 'x'; if (Number.isInteger(b[2])) M[b[2]] = Q.length; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; Q.push([0, 1].map((j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)).concat(tutup)); } }
    const z = P[P.length - 1]; M[z[2]] = Q.length; Q.push([z[0], z[1], false]); return {Q, M};
  })();
  const garis = (a, b) => { let s = '', buka = true; for (let i = a; i <= b; i++) { const q = JL.Q[i]; if (q[2]) { buka = true; continue; } s += `${buka ? 'M' : 'L'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`; buka = false; } return s; };
  const tempat = (i) => JL.Q[JL.M[i]];

  let dn = null, E = null, vw = 0, vh = 0, s = 1, cx = W / 2, cy = H / 2, raf = 0, terbangId = 0, kunciL = '', dl = -1, pilih = null, tuju = -1, muatT = 0, diamT = 0, siapGambar = false, pernah = false, tampilan = 'peta', cegah = 0;
  const sMin = () => Math.max(vw / W, vh / H), sMaks = () => Math.max(2.3, sMin() * 1.6);
  const batas = () => { s = Math.min(sMaks(), Math.max(sMin(), s)); const a = vw / 2 / s, b = vh / 2 / s; cx = Math.min(W - a, Math.max(a, cx)); cy = Math.min(H - b, Math.max(b, cy)); };

  // satu kali gambar: geser dan perbesar dunianya, lalu pindahkan semua penanda
  function gambar() {
    raf = 0; if (!dn || !vw) return; batas(); const x = vw / 2 - cx * s, y = vh / 2 - cy * s; E.dunia.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${s.toFixed(4)})`;
    for (const t of E.titik) t.e.style.transform = `translate3d(${(x + t.x * s).toFixed(1)}px,${(y + t.y * s).toFixed(1)}px,0)`;
    const jauh = s < .84; if (jauh !== E.p.classList.contains('jauh')) E.p.classList.toggle('jauh', jauh);
    if (!E.dunia.classList.contains('gerak')) E.dunia.classList.add('gerak'); clearTimeout(diamT); diamT = setTimeout(() => { E.dunia.classList.remove('gerak'); muat(); }, 150); if (!muatT) muatT = setTimeout(() => { muatT = 0; muat(); }, 220);
    const d = tuju >= 0 ? tuju : dekat(); if (d !== dl) { dl = d; kepala(); }
    E.z[0].disabled = s >= sMaks() - .001; E.z[1].disabled = s <= sMin() + .001;
  }
  const minta = () => { if (!raf) raf = requestAnimationFrame(gambar); };
  const dekat = () => { let b = 0, j = 1e9; REALM.forEach((d, i) => { const dx = (cx - d.k[0]) / d.k[2], dy = (cy - d.k[1]) / d.k[3], q = dx * dx + dy * dy; if (q < j) { j = q; b = i; } }); return b; };

  // gambar bertahap: dasar ringan dulu, lalu ubin tajam hanya di layar
  function muat() {
    if (!dn || !siapGambar || !vw || document.hidden) return; const hp = ringan(), k = hp ? 's' : 'u', rapat = s * Math.min(devicePixelRatio || 1, hp ? 2 : 3); if (rapat < (hp ? .62 : .95)) return;
    const u = W / 6, a = vw / 2 / s, b = vh / 2 / s, c0 = Math.max(0, Math.floor((cx - a - 40) / u)), c1 = Math.min(5, Math.floor((cx + a + 40) / u)), r0 = Math.max(0, Math.floor((cy - b - 40) / u)), r1 = Math.min(3, Math.floor((cy + b + 40) / u));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const id = `${k}-${r}-${c}`; if (E.ubin[id]) continue; const g = E.ubin[id] = el('img'); g.alt = ''; g.decoding = 'async'; g.draggable = false; g.className = 'p7-ub'; g.style.left = `${c * u}px`; g.style.top = `${r * u}px`; g.onload = () => g.classList.add('ada'); g.onerror = () => { g.remove(); delete E.ubin[id]; }; g.src = `${D}peta/${id}.webp`; E.tajam.append(g); }
  }

  // perjalanan kamera yang halus. Jarak jauh naik dulu, lalu turun lagi
  function terbang(x, y, z, lama) {
    cancelAnimationFrame(terbangId); terbangId = 0; const zz = Math.min(sMaks(), Math.max(sMin(), z)), a = vw / 2 / zz, b = vh / 2 / zz; x = Math.min(W - a, Math.max(a, x)); y = Math.min(H - b, Math.max(b, y));
    if (tenang || lama === 0 || KUA.kini() === 'smooth' && lama === undefined) { cx = x; cy = y; s = zz; minta(); return Promise.resolve(); }
    const f = d3.interpolateZoom.rho ? d3.interpolateZoom.rho(1.1)([cx, cy, vw / s], [x, y, vw / zz]) : d3.interpolateZoom([cx, cy, vw / s], [x, y, vw / zz]), T = lama || Math.min(1700, Math.max(420, f.duration * .75)), t0 = performance.now(), hl = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    return new Promise((ok) => { const j = (t) => { const p = Math.min(1, (t - t0) / T), q = f(hl(p)); cx = q[0]; cy = q[1]; s = vw / q[2]; gambar(); if (p < 1) terbangId = requestAnimationFrame(j); else { terbangId = 0; ok(); } }; terbangId = requestAnimationFrame(j); });
  }
  const henti = () => { if (terbangId) { cancelAnimationFrame(terbangId); terbangId = 0; } };
  const geserKartu = () => { const h = E.k.offsetHeight; if (E.k.offsetWidth < vw * .7) return 0; const atas = pilih ? 0 : 62, sisa = Math.max(120, vh - h - 9 - atas); return vh / 2 - (atas + Math.min(sisa * .66, sisa - 34)); }; // di HP kartu menutup bagian bawah, jadi titiknya digeser naik
  const keDunia = (i, lama) => { tuju = i; const [x, y, w, h] = REALM[i].k, z = Math.max(Math.min(vw / w, vh / h), vw < 600 ? 1.14 : .95); if (vw < 600) { const kini = modulKini(), j = kini ? nomor(kini.id) : N - 1, q = tempat(j >= REALM[i].dari && j < REALM[i].sampai ? j : REALM[i].dari + 1); return terbang(q[0], q[1] + geserKartu() / z, z, lama); } return terbang(x, y, z, lama); };
  const keTitik = (i, z = Math.max(s, vw < 600 ? 1.14 : 1.35), lama) => { tuju = i === N ? 6 : duniaDari(i); const [x, y] = i === N ? GERBANG7 : tempat(i); return terbang(x, y + geserKartu() / z, z, lama); };

  // kepala: nama dunia yang sedang dilihat
  function kepala() {
    if (dl < 0) return; const d = REALM[dl], q = stD(dl); E.p.dataset.d = dl + 1; const a = el('span'); a.append(el('small', `Dunia ${dl + 1} dari 7`), el('b', d.n), el('em', d.s)); const g = el('i', null, `p7-st ${q.st}`); g.textContent = q.st === 'mati' ? 'Terkunci' : `${q.n}/${q.N}`; E.nama.replaceChildren(a, g); E.nama.setAttribute('aria-label', `Dunia ${dl + 1} dari 7, ${d.n}. Lihat isinya`); E.lam.forEach((b, i) => b.classList.toggle('dekat', i === dl));
    [...E.r.children].forEach((b, i) => { if (i === dl) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  }

  // kartu di bawah: pelajaran berikutnya, pelajaran yang diketuk, atau dunia yang diketuk
  const mulaiM = (m, dari) => { bukaModul(m.id, dari); };
  function kartu(isi, gerak = true) {
    pilih = isi || null; const k = E.k, kini = modulKini(), X = () => { const x = pasangT(el('button', null, 'p7-x'), ik(G.tutup), 'Tutup', () => kartu(null)); return x; }; k.className = `p7-k ${isi ? isi.j : 'siap'}`; E.p.classList.toggle('adakartu', !!isi); k.replaceChildren(); E.titik.forEach((t) => t.e.classList.toggle('dipilih', !!isi && isi.j === 'plj' && t.i === isi.i || !!isi && isi.j === 'dun' && t.d === isi.i));
    const tombol = (t, f, kls = '') => { const b = el('button', t, `pill ${kls}`); b.type = 'button'; b.dataset.sfx = 'utama'; b.addEventListener('click', () => f(b)); return b; };
    if (!isi) {
      if (!kini) { k.append(el('div', null, 'p7-kt')); k.firstChild.append(el('small', 'Tujuh dunia selesai'), el('b', 'Gerbang Emas')); k.append(tombol('Masuk', gerbang)); } else { const i = nomor(kini.id), t = el('div', null, 'p7-kt'); t.append(el('small', modulBeres() ? 'Lanjutkan perjalanan' : 'Mulai perjalanan'), el('b', `${i + 1}. ${kini.j}`)); k.append(t, tombol(modulBeres() ? 'Lanjut' : 'Mulai', (b) => mulaiM(kini, b))); }
    } else if (isi.j === 'plj') {
      const m = MODUL[isi.i], st = stM(m, kini), d = duniaDari(isi.i), t = el('div', null, 'p7-kt'), g = el('img', null, 'p7-ke'), A = el('div', null, 'p7-ka'); g.src = emblem(d); g.alt = ''; t.append(el('small', `Pelajaran ${isi.i + 1} dari ${N}`), el('b', m.j), el('span', LEVEL[m.lv].n)); k.append(g, t, X());
      const q = el('p', null, 'p7-kh'); q.append(el('i', PENDEK[st], `p7-st ${st}`), el('span', st === 'mati' && kini ? `Selesaikan dulu: ${kini.j}` : st === 'beres' ? 'Mengulang memberi 5 XP' : 'Hadiah XP dan GenCoin')); k.append(q);
      if (st === 'mati' && kini) { A.append(tombol('Ke pelajaranku', () => { const j = nomor(kini.id); kartu({j: 'plj', i: j}); keTitik(j); })); } else A.append(tombol(st === 'beres' ? 'Ulangi' : st === 'kini' && modulBeres() ? 'Lanjut' : 'Mulai', (b) => mulaiM(m, b))); k.append(A);
    } else if (isi.j === 'dun') {
      const i = isi.i, d = REALM[i], q = stD(i), a = el('div', null, 'p7-kg'), g = el('img'), e = el('img', null, 'p7-ke'), t = el('div', null, 'p7-kt'), L = el('ol', null, 'p7-kl'), M = MODUL.slice(d.dari, d.sampai), A = el('div', null, 'p7-ka'); g.alt = ''; g.decoding = 'async'; g.src = `${D}${d.f}/latar-hp.webp`; e.src = emblem(i); e.alt = ''; a.append(g, el('i', q.st === 'mati' ? KATA_D.mati : `${q.n}/${q.N} selesai`, `p7-st ${q.st}`), X()); t.append(el('small', `Dunia ${i + 1}, ${d.s}`), el('b', d.n)); k.append(a, e, t, el('p', d.t, 'p7-kp'));
      M.forEach((m) => { const st = stM(m, kini), li = el('li'), b = el('button', null, st); b.type = 'button'; b.dataset.sfx = 'klik'; const c = el('i'); c.innerHTML = IKON[st === 'beres' ? 'cek' : st === 'mati' ? 'kunci' : 'main']; b.append(c, el('span', m.j)); b.setAttribute('aria-label', `${m.j}, ${KATA_M[st]}`); b.addEventListener('click', () => { const n = nomor(m.id); kartu({j: 'plj', i: n}); keTitik(n); }); li.append(b); L.append(li); }); k.append(L);
      if (q.st === 'mati') { A.append(el('p', `Terbuka setelah ${REALM[i - 1].n} selesai`, 'p7-kp'), tombol('Ke pelajaranku', () => { if (!kini) return; const j = nomor(kini.id); kartu({j: 'plj', i: j}); keTitik(j); })); } else { const m = M.find((x) => stM(x, kini) === 'kini') || M.find((x) => stM(x, kini) === 'bisa'); if (m) A.append(tombol(`Mulai: ${m.j}`, (b) => mulaiM(m, b))); } if (A.childElementCount) k.append(A);
    } else if (isi.j === 'grb') {
      const t = el('div', null, 'p7-kt'), g = el('img', null, 'p7-ke'), A = el('div', null, 'p7-ka'); g.src = emblem(6); g.alt = ''; t.append(el('small', 'Ujung perjalanan'), el('b', 'Gerbang Emas'), el('span', 'Masuk ke Arena Emas dengan bekal lengkap')); k.append(g, t, X());
      if (kini) { k.append(el('p', `Terbuka setelah semua ${N} pelajaran selesai. Sekarang baru ${modulBeres()}.`, 'p7-kp')); A.append(tombol('Ke pelajaranku', () => { const j = nomor(kini.id); kartu({j: 'plj', i: j}); keTitik(j); })); } else A.append(tombol('Masuk Arena Emas', gerbang)); k.append(A);
    }
    if (gerak && !tenang) k.animate([{opacity: 0, translate: '0 14px'}, {opacity: 1, translate: '0 0'}], {duration: 220, easing: 'cubic-bezier(.2,.8,.3,1)'});
  }
  const gerbang = () => { tutup(); jalankan({game: 'arena'}); };

  // isi keadaan ke penanda, jalan, kabut, dan daftar
  function keadaan() {
    const kini = modulKini(), ki = kini ? nomor(kini.id) : N, kc = [modulBeres(), ki, awalM(), jelajah()].join('|'); if (kc === kunciL) return false; const lama = kunciL; kunciL = kc;
    MODUL.forEach((m, i) => { const st = stM(m, kini), b = E.plj[i]; b.className = `p7-t plj ${st}`; b.dataset.sfx = st === 'mati' ? 'kunci' : 'klik'; b.firstChild.innerHTML = st === 'beres' ? IKON.cek : st === 'mati' ? IKON.kunci : `<b>${i + 1}</b>`; b.setAttribute('aria-label', `Pelajaran ${i + 1}, ${m.j}, ${KATA_M[st]}`); });
    REALM.forEach((d, i) => { const q = stD(i), b = E.lam[i], r = E.r.children[i]; b.className = `p7-t lam ${q.st}${i === dl ? ' dekat' : ''}`; b.setAttribute('aria-label', `${d.n}, ${KATA_D[q.st]}`); b.querySelector('small').textContent = q.st === 'mati' ? 'Terkunci' : `${q.n}/${q.N}`; r.className = q.st; r.setAttribute('aria-label', `Dunia ${i + 1}, ${d.n}, ${KATA_D[q.st]}`); r.title = d.n; r.querySelector('i').innerHTML = q.st === 'beres' ? IKON.cek : q.st === 'mati' ? IKON.kunci : ''; if (E.kb[i]) E.kb[i].classList.toggle('buka', q.st !== 'mati'); });
    E.gb.className = `p7-t grb ${kini ? 'mati' : 'beres'}`; E.gb.firstChild.innerHTML = kini ? IKON.kunci : IKON.main; E.gb.setAttribute('aria-label', kini ? 'Gerbang Emas, masih terkunci' : 'Gerbang Emas, terbuka');
    E.jl.setAttribute('d', garis(0, JL.M[Math.min(N, ki)])); E.jg.setAttribute('d', E.jl.getAttribute('d')); const p = ki === N ? GERBANG7 : tempat(ki); E.gen.x = p[0]; E.gen.y = p[1]; E.gen.e.querySelector('b').textContent = kini ? 'Kamu di sini' : 'Kamu sudah sampai'; daftar(kini); dl = -1; minta(); return lama || true;
  }

  // tampilan daftar: tujuh dunia dengan pelajarannya, untuk yang lebih suka membaca
  function daftar(kini) {
    E.l.replaceChildren(...REALM.map((d, i) => { const q = stD(i), w = el('section', null, `p7-d ${q.st}`), g = el('div', null, 'p7-dg'), im = el('img'), a = el('div', null, 'p7-da'), t = el('div'), L = el('ol'); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.src = `${D}${d.f}/bangunan.webp`; g.append(im, el('i', q.st === 'mati' ? KATA_D.mati : `${q.n}/${q.N}`, `p7-st ${q.st}`)); const e = el('img'); e.src = emblem(i); e.alt = ''; e.loading = 'lazy'; t.append(el('small', `Dunia ${i + 1}, ${d.s}`), el('h3', d.n)); a.append(e, t);
      MODUL.slice(d.dari, d.sampai).forEach((m) => { const st = stM(m, kini), li = el('li'), b = el('button', null, st), c = el('i'); b.type = 'button'; b.dataset.sfx = st === 'mati' ? 'kunci' : 'utama'; c.innerHTML = IKON[st === 'beres' ? 'cek' : st === 'mati' ? 'kunci' : 'main']; b.append(c, el('span', m.j)); b.setAttribute('aria-label', `${m.j}, ${KATA_M[st]}`); b.addEventListener('click', () => { if (st === 'mati') { kabari('Masih terkunci', 'Selesaikan pelajaran sebelumnya dulu', 'gen-kecil'); return; } mulaiM(m, b); }); li.append(b); L.append(li); }); w.append(g, a, L); return w; }));
  }

  function bangun() {
    dn = el('div', null, 'p7'); E = {ubin: {}, titik: [], plj: [], lam: [], kb: []}; const a = el('div', null, 'p7-h'), p = el('div', null, 'p7-p jauh'); E.nama = pasangT(el('button', null, 'p7-n'), '', '', () => { if (dl >= 0) { kartu({j: 'dun', i: dl}); keDunia(dl); } }); E.p = p; E.r = el('div', null, 'p7-r'); E.r.setAttribute('role', 'group'); E.r.setAttribute('aria-label', 'Tujuh dunia');
    const sg = el('div', null, 'seg-t p7-sg'); sg.setAttribute('role', 'group'); sg.setAttribute('aria-label', 'Tampilan'); E.sg = [['peta', 'Peta'], ['daftar', 'Daftar']].map(([k, t]) => { const b = el('button', t); b.type = 'button'; b.dataset.sfx = 'pilih'; b.setAttribute('aria-pressed', k === tampilan); b.addEventListener('click', () => gantiT(k)); sg.append(b); return b; }); a.append(E.r, sg);
    REALM.forEach((d, i) => { const b = pasangT(el('button'), `<img src="${emblem(i)}" alt="" width="46" height="46"><i></i>`, d.n, () => { if (tampilan === 'daftar') { const x = E.l.children[i]; x && x.scrollIntoView({block: 'start', behavior: tenang ? 'auto' : 'smooth'}); return; } if (pilih) kartu(null); keDunia(i); }); E.r.append(b); });
    // dunia
    const du = E.dunia = el('div', null, 'p7-b'), ds = el('img', null, 'p7-ds'); ds.alt = ''; ds.draggable = false; ds.decoding = 'async'; ds.width = W; ds.height = H; E.tajam = el('div', null, 'p7-tj'); const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('viewBox', `0 0 ${W} ${H}`); sv.setAttribute('width', W); sv.setAttribute('height', H); sv.setAttribute('aria-hidden', 'true'); sv.setAttribute('class', 'p7-j'); const jp = (c) => { const x = document.createElementNS(NS, 'path'); x.setAttribute('class', c); sv.append(x); return x; }; jp('jd').setAttribute('d', garis(0, JL.Q.length - 1)); E.jg = jp('jg'); E.jl = jp('jl');
    const bd = el('div', null, 'p7-bw'), kb = el('div', null, 'p7-kw'); REALM.forEach((d, i) => { if (!d.kb) return; const g = el('img', null, 'p7-kb'); g.alt = ''; g.loading = 'lazy'; g.decoding = 'async'; g.draggable = false; const [x, y, w, h] = d.kb; g.style.cssText = `left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px`; g.src = `${D}${d.f}/kabut.webp`; E.kb[i] = g; kb.append(g); }); du.append(ds, E.tajam, bd, sv, kb);
    // penanda
    const lp = el('div', null, 'p7-m'), titik = (e, x, y, o = {}) => { E.titik.push({e, x, y, ...o}); lp.append(e); return e; };
    MODUL.forEach((m, i) => { const b = pasangT(el('button', null, 'p7-t plj'), '<span></span>', '', () => { if (cegah) return; if (E.p.classList.contains('jauh')) { keDunia(duniaDari(i)); return; } kartu({j: 'plj', i}); keTitik(i); }); b.append(el('em', m.j)); E.plj.push(b); const q = tempat(i); titik(b, q[0], q[1], {i}); });
    REALM.forEach((d, i) => { const b = pasangT(el('button', null, 'p7-t lam'), `<span><img src="${emblem(i)}" alt="" draggable="false"></span>`, '', () => { if (cegah) return; keDunia(i); kartu({j: 'dun', i}); }); const t = el('em'); t.append(el('b', d.n), el('small', '')); b.append(t); E.lam.push(b); titik(b, d.e[0], d.e[1], {d: i}); });
    E.gb = titik(pasangT(el('button', null, 'p7-t grb'), '<span></span>', '', () => { if (cegah) return; kartu({j: 'grb'}); keTitik(N, Math.max(s, .9)); }), GERBANG7[0], GERBANG7[1]); E.gb.append(el('em', 'Gerbang Emas'));
    const gn = el('div', null, 'p7-t p7-g'); gn.setAttribute('aria-hidden', 'true'); gn.innerHTML = `<span><b></b><i class="robot"><img src="${genBadan()}" alt="" draggable="false"></i></span>`; const wj = document.querySelector('.colek .wajah'); if (wj) gn.querySelector('.robot').append(wj.cloneNode(true)); lp.append(gn); E.gen = {e: gn, x: 0, y: 0}; E.titik.push(E.gen);
    const z = el('div', null, 'p7-z'); E.z = [pasangT(el('button'), ik(G.tambah), 'Perbesar', () => terbang(cx, cy, s * 1.55, 320)), pasangT(el('button'), ik(G.kurang), 'Perkecil', () => terbang(cx, cy, s / 1.55, 320)), pasangT(el('button'), ik(G.aku), 'Ke posisiku', () => { const k = modulKini(); kartu(null); keTitik(k ? nomor(k.id) : N); }), pasangT(el('button', null, 'p7-f'), ik(G.penuh), 'Layar penuh', () => penuh() ? tutup() : buka(), 'buka')]; z.append(...E.z);
    E.k = el('div', null, 'p7-k siap'); E.k.setAttribute('role', 'region'); E.k.setAttribute('aria-label', 'Info pelajaran'); E.ud = el('div', null, 'p7-u'); E.pt = el('p', 'Tahan Ctrl sambil menggulir untuk memperbesar', 'p7-pt'); E.pt.setAttribute('aria-hidden', 'true');
    p.tabIndex = 0; p.setAttribute('role', 'group'); p.setAttribute('aria-label', 'Peta tujuh dunia. Geser untuk menjelajah, tombol plus dan minus untuk memperbesar. Semua pelajaran juga ada di tampilan Daftar.'); p.append(du, E.ud, lp, E.nama, z, E.pt, E.k); E.l = el('div', null, 'p7-l'); E.l.hidden = true; E.x = pasangT(el('button', null, 'p7-tp'), ik(G.tutup), 'Tutup layar penuh', () => tutup(), 'tutup'); dn.append(a, p, E.l, E.x); jari(p);
    ds.onload = () => { siapGambar = true; ds.classList.add('ada'); muat(); hias(bd); }; ds.src = `${D}peta/dasar-${ringan() ? 768 : 1280}.webp`;
  }
  // benda pendukung dimuat paling akhir, saat peta sudah bisa dipakai
  function hias(w) { if (KUA.kini() === 'smooth') return; const f = () => HIASAN7.forEach(([x, y, l], i) => { const g = el('img', null, `p7-bd b${i + 1}`); g.alt = ''; g.draggable = false; g.decoding = 'async'; g.style.cssText = `left:${x - l / 2}px;top:${y - l / 2}px;width:${l}px;height:${l}px`; g.onload = () => g.classList.add('ada'); g.src = `${D}${REALM[i].f}/benda.webp`; w.append(g); }); (window.requestIdleCallback || ((q) => setTimeout(q, 900)))(f, {timeout: 2500}); }

  // geser, cubit, roda, dan tombol panah
  function jari(p) {
    const J = new Map(); let mula = null, vx = 0, vy = 0, tt = 0, jauhG = 0, lepasId = 0; const tp = (ev) => { const b = p.getBoundingClientRect(); return [ev.clientX - b.left, ev.clientY - b.top]; };
    const perbesar = (z, x, y) => { tuju = -1; const a = cx + (x - vw / 2) / s, b = cy + (y - vh / 2) / s; s = Math.min(sMaks(), Math.max(sMin(), z)); cx = a - (x - vw / 2) / s; cy = b - (y - vh / 2) / s; minta(); };
    p.addEventListener('pointerdown', (ev) => { if (ev.button || ev.target.closest('.p7-k, .p7-z, .p7-n')) return; henti(); cancelAnimationFrame(lepasId); J.set(ev.pointerId, tp(ev)); jauhG = 0; vx = vy = 0; tt = performance.now(); if (J.size === 2) { const [a, b] = [...J.values()]; mula = {d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, s}; } });
    p.addEventListener('pointermove', (ev) => { const l = J.get(ev.pointerId); if (!l) return; const n = tp(ev), dx = n[0] - l[0], dy = n[1] - l[1]; jauhG += Math.hypot(dx, dy); if (J.size === 1) { if (jauhG < 6) return; tuju = -1; if (!p.hasPointerCapture(ev.pointerId)) { p.setPointerCapture(ev.pointerId); p.classList.add('tarik'); } J.set(ev.pointerId, n); const t = performance.now(), dt = Math.max(1, t - tt); tt = t; vx = vx * .6 + dx / dt * .4; vy = vy * .6 + dy / dt * .4; cx -= dx / s; cy -= dy / s; minta(); } else if (J.size === 2 && mula) { const [a0, b0] = [...J.values()], m0 = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2]; J.set(ev.pointerId, n); const [a, b] = [...J.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; cx -= (m[0] - m0[0]) / s; cy -= (m[1] - m0[1]) / s; perbesar(mula.s * Math.hypot(a[0] - b[0], a[1] - b[1]) / mula.d, m[0], m[1]); } });
    const selesai = (ev) => { if (!J.delete(ev.pointerId)) return; mula = null; p.classList.remove('tarik'); if (jauhG >= 6) { cegah = 1; setTimeout(() => { cegah = 0; }, 60); } if (!J.size && !tenang && performance.now() - tt < 60 && Math.hypot(vx, vy) > .12) { let t0 = performance.now(); const f = (t) => { const dt = Math.min(40, t - t0); t0 = t; cx -= vx * dt / s; cy -= vy * dt / s; const g = Math.pow(.0032, dt / 1000); vx *= g; vy *= g; gambar(); if (Math.hypot(vx, vy) > .02) lepasId = requestAnimationFrame(f); }; lepasId = requestAnimationFrame(f); } };
    p.addEventListener('pointerup', selesai); p.addEventListener('pointercancel', selesai); p.addEventListener('lostpointercapture', (ev) => { if (ev.target === p) selesai(ev); }); p.addEventListener('dragstart', (ev) => ev.preventDefault());
    let ptT = 0; p.addEventListener('wheel', (ev) => { if (ev.target.closest('.p7-k') && !ev.ctrlKey) return; if (!ev.ctrlKey && !ev.metaKey && !penuh()) { p.classList.add('p7-ajak'); clearTimeout(ptT); ptT = setTimeout(() => p.classList.remove('p7-ajak'), 1100); return; } ev.preventDefault(); henti(); const [x, y] = tp(ev); perbesar(s * Math.exp(-Math.max(-60, Math.min(60, ev.deltaY * (ev.deltaMode ? 20 : 1))) * (ev.ctrlKey ? .009 : .0032)), x, y); }, {passive: false});
    p.addEventListener('dblclick', (ev) => { if (ev.target.closest('.p7-k, .p7-z, .p7-t, .p7-n')) return; const [x, y] = tp(ev), a = cx + (x - vw / 2) / s, b = cy + (y - vh / 2) / s; terbang(a, b, s * 1.7, 340); });
    p.addEventListener('keydown', (ev) => { const L = 90 / s, k = ev.key; if (k === 'Escape' && pilih) { ev.stopPropagation(); kartu(null); return; } if (k === 'Escape' && penuh()) { ev.stopPropagation(); tutup(); return; } if (ev.target !== p) return; const g = {ArrowLeft: [-L, 0], ArrowRight: [L, 0], ArrowUp: [0, -L], ArrowDown: [0, L]}[k]; if (g) { ev.preventDefault(); tuju = -1; terbang(cx + g[0], cy + g[1], s, 160); } else if (k === '+' || k === '=') terbang(cx, cy, s * 1.4, 220); else if (k === '-') terbang(cx, cy, s / 1.4, 220); });
    p.addEventListener('focusin', (ev) => { p.scrollLeft = p.scrollTop = 0; const t = ev.target.matches('.p7-t:focus-visible') && E.titik.find((x) => x.e === ev.target); if (t && !p.classList.contains('tarik')) { const x = vw / 2 + (t.x - cx) * s, y = vh / 2 + (t.y - cy) * s; if (x < 50 || y < 60 || x > vw - 50 || y > vh - 90) terbang(t.x, t.y, s, 260); } });
  }

  // layar penuh: peta dipindah ke lapisan sendiri, lalu dikembalikan
  let rumahnya = null; const penuh = () => !!dn && dn.classList.contains('penuh');
  function buka() { if (!dn || penuh()) return; rumahnya = dn.parentElement; const q = [cx, cy, s]; rumahnya.style.minHeight = `${dn.offsetHeight}px`; dn.classList.add('penuh'); document.body.append(dn); document.body.classList.add('p7-kunci'); if (tampilan !== 'peta') gantiT('peta'); ukur(); [cx, cy, s] = q; minta(); E.p.focus({preventScroll: true}); tandaiF(); if (!tenang) dn.animate([{opacity: .2}, {opacity: 1}], {duration: 200}); }
  function tutup() { if (!penuh()) return; dn.classList.remove('penuh'); document.body.classList.remove('p7-kunci'); if (rumahnya) { rumahnya.append(dn); rumahnya.style.minHeight = ''; } ukur(); minta(); tandaiF(); E.z[3].focus({preventScroll: true}); }
  const tandaiF = () => { const f = E.z[3], b = penuh(); f.innerHTML = ik(b ? G.tutup : G.penuh); const t = b ? 'Tutup layar penuh' : 'Layar penuh'; f.setAttribute('aria-label', t); f.title = t; };
  function gantiT(k) { tampilan = k; E.sg.forEach((b, i) => b.setAttribute('aria-pressed', (i ? 'daftar' : 'peta') === k)); E.p.hidden = k !== 'peta'; E.l.hidden = k === 'peta'; dn.classList.toggle('baca', k !== 'peta'); if (k === 'peta') { ukur(); minta(); } }
  function ukur() { if (!E || E.p.hidden) return false; const a = E.p.clientWidth, b = E.p.clientHeight; if (!a || !b || a === vw && b === vh) return false; const lama = vw; vw = a; vh = b; if (lama) batas(); return true; }

  // masuk pertama kali: terbang ke posisi pemain. Pulang dari pelajaran: jalannya menyala, lalu kabut dunia baru terangkat
  async function perjalanan(sebelum, sesudah) {
    const d0 = duniaDari(Math.min(N - 1, sebelum)), d1 = sesudah >= N ? -1 : duniaDari(sesudah), a = JL.M[sebelum], b = JL.M[Math.min(N, sesudah)], buka1 = d1 > d0 && !tenang; if (buka1 && E.kb[d1]) E.kb[d1].classList.remove('buka'); const pj = (i) => { const d = garis(0, i); E.jl.setAttribute('d', d); E.jg.setAttribute('d', d); }; if (tenang || KUA.kini() === 'smooth') { keTitik(Math.min(N, sesudah)); return; }
    pj(a); E.gen.x = JL.Q[a][0]; E.gen.y = JL.Q[a][1]; await keTitik(sebelum, undefined, 420); const t0 = performance.now(), T = Math.min(2600, 620 + (b - a) * 9); if (buka1) { SFX.main('buka'); if (E.kb[d1]) E.kb[d1].classList.add('buka'); }
    await new Promise((ok) => { const f = (t) => { const p = Math.min(1, (t - t0) / T), h = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2, i = Math.round(a + (b - a) * h), q = JL.Q[i]; pj(i); E.gen.x = q[0]; E.gen.y = q[1]; cx += (q[0] - cx) * .14; cy += (q[1] + geserKartu() / s - cy) * .14; gambar(); if (p < 1 && dn.isConnected) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
    if (buka1) { await keDunia(d1); kartu({j: 'dun', i: d1}); kabari('Dunia baru terbuka', REALM[d1].n, 'bintang'); PUAS.getar(12); } else if (sesudah >= N) { await keTitik(N, 1.1); kartu({j: 'grb'}); }
  }
  let posisi = -1, tunda = 0;
  // selama pelajaran terbuka, petanya menunggu
  dash.draw('dunia', (e) => {
    if (!GX.termuat) return; if (dn && ruang) { if (!tunda) tunda = setInterval(() => { if (ruang) return; clearInterval(tunda); tunda = 0; dash.draw('dunia'); }, 260); return; } if (!dn) bangun(); if (!penuh() && dn.parentElement !== e) e.replaceChildren(dn); const beda = ukur(), ubah = keadaan(), kini = modulKini(), ki = kini ? nomor(kini.id) : N;
    if (!vw) return; if (!pernah) { pernah = true; posisi = ki; kartu(null, false); const z = Math.max(sMin(), .1); s = z; const q = ki === N ? GERBANG7 : tempat(ki); cx = W / 2; cy = q[1]; tuju = ki === N ? 6 : duniaDari(ki); minta(); setTimeout(() => { if (!terbangId && !E.p.classList.contains('tarik') && E.p.isConnected && s < sMin() * 1.02 && !pilih) ki === N ? keTitik(N, 1.1) : keDunia(duniaDari(ki)); }, tenang ? 0 : 700); return; }
    if (ubah) { const maju = posisi >= 0 && ki > posisi && beresM(MODUL[Math.min(N - 1, posisi)].id), dari = posisi; posisi = ki; kartu(null, false); if (maju) { if (E.p.hidden) keTitik(Math.min(N, ki), undefined, 0); else perjalanan(dari, ki); } } if (beda) minta();
  });
  new ResizeObserver(() => { if (dn && ukur()) minta(); }).observe(document.documentElement); addEventListener('resize', () => { if (dn && ukur()) minta(); });
  document.addEventListener('gx-bagian', (ev) => { if (ev.detail !== 'akademi') tutup(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden && dn) muat(); });
  return {penuh, tutup, buka, keDunia: (i) => dn && keDunia(i), keTitik: (i) => dn && keTitik(i), kartu: (x) => dn && kartu(x), kini: () => ({cx, cy, s, vw, vh, dl, tampilan, pilih, posisi}), stD};
})();
