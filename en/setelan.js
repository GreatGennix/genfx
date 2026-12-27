// Settings: satu halaman untuk suara, musik, tampilan, dan privasi. Saklarnya memakai mesin yang sudah ada, jadi pilihan lama pemain tetap berlaku.
document.addEventListener('click', (ev) => { const b = ev.target.closest('.stl .saklar-musik'); if (b) MUSIK.saklar(); });
document.addEventListener('input', (ev) => { const i = ev.target.closest && ev.target.closest('.stl .keras-musik'); if (i) { MUSIK.volume(i.value / 100); i.style.setProperty('--v', `${i.value}%`); } });
dash.draw('stl-daftar', (e) => { if (e.childElementCount) return; e.append(...LAGU.map(kartuLagu)); MUSIK.segar(); });
// daftar lagu baru digambar saat dibuka, dan nama lagu yang dipilih terlihat tanpa membukanya
dash.draw('stl-lagu', (e) => { const l = LAGU.find((x) => x.id === MUSIK.lagu); teks(e, l ? `${l.n}, original GenFX lofi` : 'Original GenFX lofi, no lyrics'); });
document.addEventListener('click', (ev) => { if (ev.target.closest('.stl [data-lagu], .stl .saklar-musik')) setTimeout(() => dash.draw('stl-lagu'), 60); });
// tema: contoh warna yang sama dengan di Inventory. Yang masih terkunci tetap bisa dicoba dari kartunya
dash.draw('stl-tema', (e) => {
  if (!GX.termuat) return; const k = JSON.stringify([temaKu(), TEMAS.map((t) => temaAda(t.id))]); if (e._k === k) return; e._k = k;
  e.replaceChildren(...TEMAS.map((t) => { const ada = temaAda(t.id), y = temaKu() === t.id, b = el('button', null, 'stl-o'), g = el('i'); b.type = 'button'; b.dataset.sfx = ''; g.style.background = `linear-gradient(150deg, ${t.w[0]}, ${t.w[1]} 58%, ${t.w[2]})`; g.style.setProperty('--w', t.w[3]); if (!ada) g.append(gembokT()); b.append(g, el('span', t.n)); b.setAttribute('aria-pressed', y); if (!ada) b.setAttribute('aria-label', `${t.n}, locked`); b.addEventListener('click', () => gantiTema(t.id, g)); return b; }));
});
// tombol gir di tepi layar HP: buka Settings, tekan lagi untuk kembali ke tempat semula
{ let asal = 'beranda'; semua('.stl-f', (b) => { b.addEventListener('click', () => { if (kiniTab === 'setelan') { buka_tab(asal); return; } asal = kiniTab || 'beranda'; buka_tab('setelan'); scrollTo(0, 0); }); const segar = () => { const y = kiniTab === 'setelan'; b.setAttribute('aria-pressed', y); b.setAttribute('aria-label', y ? 'Back from Settings' : 'Open Settings'); }; document.addEventListener('gx-bagian', segar); segar(); }); }
document.addEventListener('gx-bagian', (ev) => { if (ev.detail === 'setelan') { segarSfx(); VOKAL.segar(); MUSIK.segar(); } });
