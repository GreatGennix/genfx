// Inti data: sumber dari database, nilai turunan, gambar yang ikut berubah, dan setelan risiko.
const dash = (() => {
  const sumber = {emas: {status: 'loading', data: []}, analisis: {status: 'loading', data: []}, berita: {status: 'loading', data: []}, mental: {status: 'loading', data: []}};
  const turunan = {}, gambar = {}, dengar = [], keadaan = new WeakMap(), bawaan = {modal: 1e6, musd: 100, uang: 'rp', kontrak: 1, sl: 0, lot: .01, persen: 1};
  let p = {...bawaan}, versi = 0;
  try { p = {...p, ...JSON.parse(localStorage.getItem('gx-setelan') || '{}')}; } catch {}
  const data = (id) => {
    if (sumber[id]) return sumber[id];
    const c = turunan[id]; if (!c) return {status: 'missing', data: null};
    if (c.versi !== versi) { c.versi = versi; const m = c.inputs.map(data), bad = m.find((x) => x.status !== 'ok'); try { c.hasil = bad ? {status: bad.status, data: null} : {status: 'ok', data: c.fn(...m.map((x) => x.data))}; } catch (e) { console.error(id, e); c.hasil = {status: 'error', data: null}; } }
    return c.hasil;
  };
  const tampak = (e) => e.isConnected && !e.closest('[hidden]');
  const amati = new ResizeObserver((xs) => xs.forEach(({target: e}) => { const k = keadaan.get(e); if (k && Math.abs(k.lebar - e.clientWidth) > 1) satu(e); }));
  function satu(e) {
    if (!tampak(e)) return; const g = gambar[e.dataset.draw]; if (!g) return;
    let k = keadaan.get(e); if (!k) { keadaan.set(e, k = {lebar: 0}); amati.observe(e); }
    k.lebar = e.clientWidth;
    try { if (typeof g === 'function') g(e); else { if (!k.siap) { e.replaceChildren(); k.buatan = g.mount(e); k.siap = true; } g.update(e, k.buatan); } } catch (x) { console.error(e.dataset.draw, x); }
  }
  const draw = (nama, fn) => { if (fn) { gambar[nama] = fn; return; } document.querySelectorAll(`[data-draw="${nama}"]`).forEach(satu); };
  const semuaGambar = (akar = document) => akar.querySelectorAll('[data-draw]').forEach(satu);
  let antre = false;
  const segar = () => { versi++; if (antre) return; antre = true; queueMicrotask(() => { antre = false; dengar.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); semuaGambar(); }); };
  return {
    data, draw, segar, gambarDi: semuaGambar,
    calc: (id, c) => { turunan[id] = c; }, onData: (f) => { dengar.push(f); },
    params: () => ({...p}), setParams: (x) => { p = {...p, ...x}; try { localStorage.setItem('gx-setelan', JSON.stringify(p)); } catch {} segar(); },
    isi: (id, status, d) => { sumber[id] = {status, data: terjemahData(id, d)}; segar(); }, setLink: (k) => { try { history.replaceState(history.state, '', `#${k}`); } catch { location.hash = k; } }
  };
})();

// Database: harga dan berita milik bersama, sisanya hanya milik yang membuka halaman ini.
const GX = {db: null, id: null, siap: null, arcade: {}, obrolan: [], belajar: {hafal: {}, kelas: {}, modul: {}}, dompet: null, profil: null, jurnal: null, stat: null, catatan: null, musim: null, termuat: false};
const DOK = ['arcade', 'obrolan', 'belajar', 'dompet', 'profil', 'jurnal', 'stat', 'catatan', 'musim'];
GX.terima = (n, v) => { if (!v) return; if (n === 'obrolan') GX.obrolan = [...(v.pesan || [])]; else if (n === 'belajar') GX.belajar = {hafal: {}, kelas: {}, modul: {}, ...JSON.parse(JSON.stringify(v))}; else GX[n] = JSON.parse(JSON.stringify(v)); };
GX.lokal = (n, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(`gx-dok-${n}`) || 'null'); localStorage.setItem(`gx-dok-${n}`, JSON.stringify(v)); } catch {} return null; };
GX.pakaiLokal = () => { DOK.forEach((n) => GX.terima(n, GX.lokal(n))); const m = GX.lokal('genfx'); dash.isi('mental', m ? 'ok' : 'missing', m ? [m] : []); GX.tamu = true; document.body.classList.add('tamu'); };
GX.dok = (nama) => GX.db.doc(`data/users/${GX.id}/${nama}`);
// satu tulisan per dokumen pada satu waktu; kalau ditolak (tamu), simpan di perangkat
const antreS = {}; GX.simpan = (nama, isi) => { const a = antreS[nama] || (antreS[nama] = {jalan: false, isi: null}); a.isi = isi; if (a.jalan) return; a.jalan = true;
  (async () => { await GX.siap; while (a.isi) { const x = JSON.parse(JSON.stringify(a.isi)); a.isi = null; if (GX.db && GX.id && !GX.tamu) { try { await GX.dok(nama).set(x); } catch (e) { if (e && e.code === 'invalid_argument') { GX.tamu = true; document.body.classList.add('tamu'); } GX.lokal(nama, x); } } else GX.lokal(nama, x); await new Promise((r) => setTimeout(r, 300)); } a.jalan = false; })(); };
GX.mulai = () => {
  GX.siap = (async () => {
    const pakai = (n) => window.claude && claude.use ? claude.use(n).catch(() => null) : Promise.resolve(null);
    const [db, user] = await Promise.all([pakai('db'), pakai('user')]);
    if (!db) { GX.pakaiLokal(); const c = await fetch('cadangan.json').then((r) => r.ok ? r.json() : null).catch(() => null); ['emas', 'analisis', 'berita'].forEach((k) => dash.isi(k, c && c[k] ? 'ok' : 'error', c && c[k] ? c[k] : [])); document.body.classList.add('potret'); GX.termuat = true; dash.segar(); return; }
    GX.db = db;
    ['emas', 'analisis', 'berita'].forEach((k) => db.doc(`pasar/${k}`).onSnapshot((s) => { if (s.exists) dash.isi(k, 'ok', s.data().isi); else if (!s.metadata?.fromCache) dash.isi(k, 'missing', []); }, () => dash.isi(k, 'error', [])));
    GX.id = user ? await user.id().catch(() => null) : null;
    if (!GX.id) { GX.pakaiLokal(); GX.termuat = true; dash.segar(); return; }
    GX.dok('genfx').onSnapshot((s) => dash.isi('mental', s.exists ? 'ok' : 'missing', s.exists ? [s.data()] : []), () => dash.isi('mental', 'error', []));
    const S = await Promise.all(DOK.map((n) => GX.dok(n).get().catch(() => null))); S.forEach((v, i) => GX.terima(DOK[i], v && v.exists ? v.data() : GX.lokal(DOK[i])));
    GX.termuat = true; dash.segar();
  })();
  return GX.siap;
};
