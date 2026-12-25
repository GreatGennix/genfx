// Penyambung GenFX di luar Claude: harga dari folder data, progres disimpan di perangkat, ranking dan pendapat lewat Supabase.
const JARING = (() => {
  const P = window.GENFX_PENGATURAN || {}, url = (() => { try { return new URL(String(P.SUPABASE_URL || '').trim()).origin; } catch { return ''; } })(), kunci = String(P.SUPABASE_KEY || '').trim();
  const peran = (k) => { try { return JSON.parse(atob(k.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role; } catch { return null; } };
  const rahasia = /^sb_secret_/.test(kunci) || peran(kunci) === 'service_role';
  if (rahasia) console.error('GenFX: pengaturan.js berisi kunci rahasia Supabase, jadi ranking tidak dinyalakan. Hapus dari file dan dari riwayat GitHub, ganti kuncinya di Supabase, lalu pakai Publishable key.');
  const A = {ada: /^https?:\/\/[^/]+$/.test(url) && kunci.length > 20 && !rahasia && !!window.supabase, rahasia, uid: null, putus: false};
  const baca = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, tulis = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const foto = (v, lama = false) => ({exists: v !== null && v !== undefined, data: () => v, metadata: {fromCache: lama}}), tidur = (ms) => new Promise((r) => setTimeout(r, ms));

  // dokumen pribadi: progres, jurnal, dan foto hanya ada di perangkat ini
  const dengarL = {};
  const lokal = (n) => ({
    get: async () => foto(baca(`gx-dok-${n}`)),
    set: async (v) => { tulis(`gx-dok-${n}`, v); (dengarL[n] || []).forEach((f) => f(foto(v))); },
    delete: async () => { localStorage.removeItem(`gx-dok-${n}`); (dengarL[n] || []).forEach((f) => f(foto(null))); },
    onSnapshot: (f) => { (dengarL[n] = dengarL[n] || []).push(f); queueMicrotask(() => f(foto(baca(`gx-dok-${n}`)))); }
  });

  // harga, analisis, dan berita: data/pasar.json diperbarui GitHub Actions. Salinan langsung dari repo dipakai kalau lebih baru.
  let pasar = null, pasarGagal = false, cekP = 0; const dengarP = {};
  const mentah = (() => { const m = /^([a-z0-9-]+)\.github\.io$/i.exec(location.hostname); return m ? `https://raw.githubusercontent.com/${m[1]}/${location.pathname.split('/')[1] && !/\./.test(location.pathname.split('/')[1]) ? location.pathname.split('/')[1] : location.hostname}/HEAD/data/pasar.json` : null; })();
  const siarP = (k) => (dengarP[k] || []).forEach(([f, g]) => { if (pasar && pasar[k]) f(foto({isi: pasar[k], pada: pasar.pada})); else if (pasarGagal) g && g(new Error('no data yet')); });
  async function muatPasar() {
    cekP = Date.now(); const satuP = async (u) => { const r = await fetch(`${u}?t=${Math.floor(Date.now() / 3e5)}`, {cache: 'no-cache'}); if (!r.ok) throw new Error(r.status); const d = await r.json(); if (d && d.emas && (!pasar || d.pada > pasar.pada)) { pasar = d; Object.keys(dengarP).forEach(siarP); } };
    await Promise.allSettled([satuP('data/pasar.json'), ...(mentah ? [satuP(mentah)] : [])]); if (!pasar) { pasarGagal = true; Object.keys(dengarP).forEach(siarP); }
  }
  muatPasar(); setInterval(() => { if (!document.hidden) muatPasar(); }, 6e5);

  // masuk tanpa nama dan tanpa email: Supabase memberi nomor acak yang disimpan di browser ini
  let sb = null, masukJ = null, gagalKe = 0;
  if (A.ada) { try { sb = window.supabase.createClient(url, kunci, {auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'genfx-sesi'}}); } catch (e) { console.error(e); A.ada = false; } }
  const kenali = (id) => { if (!id || A.uid === id) return; A.uid = id; try { localStorage.setItem('genfx-uid', id); } catch {} if (typeof GX !== 'undefined' && GX.id) { GX.id = id; dash.segar(); } };
  const masuk = () => masukJ || (masukJ = (async () => {
    for (;;) {
      try {
        const g = await sb.auth.getSession(); let s = g.data.session; if (!s && g.error && g.error.name === 'AuthRetryableFetchError') throw g.error; // jaringan putus, jangan buat akun baru
        if (!s) { const r = await sb.auth.signInAnonymously(); if (r.error) throw r.error; s = r.data.session; }
        gagalKe = 0; A.putus = false; kenali(s.user.id); return s.user.id;
      } catch (e) { gagalKe += 1; A.putus = true; if (typeof dash !== 'undefined') dash.draw('rank-hidup'); console.warn('GenFX: belum bisa masuk ke server ranking.', e && e.message); await tidur(e && e.status === 429 ? 6e5 : Math.min(12e4, 5000 * 2 ** gagalKe)); }
    }
  })());
  if (sb) { sb.auth.onAuthStateChange((x) => { if (x === 'SIGNED_OUT') { A.uid = null; masukJ = null; } }); masuk(); }

  // kirim skor: yang terakhir menang, paling sering tiap 4 detik
  let antre = null, jalan = false, kirimT = 0;
  const dorong = async () => {
    if (jalan || !antre) return; jalan = true;
    try {
      while (antre) {
        const j = kirimT + 4000 - Date.now(); if (j > 0) await tidur(j); if (!antre) break;
        await masuk(); const s = antre; antre = null; if (!s) break; kirimT = Date.now();
        const {error: e} = await sb.rpc('kirim_skor', {s}).then((r) => r, (x) => ({error: x}));
        if (!e) { A.putus = false; continue; }
        if (e.code === '22023') { console.warn('GenFX: skor ditolak server.', e.message); continue; }
        if (e.code === '23503' || e.code === 'PGRST301' || e.code === 'PGRST303') { await sb.auth.signOut({scope: 'local'}).catch(() => {}); masukJ = null; } // akunnya sudah dihapus dari server, minta yang baru
        else if (e.code !== '54000') { A.putus = true; dash.draw('rank-hidup'); await tidur(2e4); }
        if (!antre) antre = s;
      }
    } finally { jalan = false; }
  };
  const keluar = async () => { antre = null; await masuk(); const {error: e} = await sb.rpc('keluar_ranking'); if (e) throw e; baris.delete(A.uid); siarR(); };

  // ranking: isi awal diambil sekali, lalu setiap perubahan pemain masuk langsung
  const baris = new Map(), dengarR = []; let hidup = false, muatT = 0, siarT = 0, sudah = false;
  const siarR = () => { if (siarT) return; siarT = setTimeout(() => { siarT = 0; const s = {docs: [...baris].map(([id, d]) => ({id, data: () => d})), metadata: {fromCache: !hidup}}; dengarR.forEach(([f]) => f(s)); }, 250); };
  const pasang = (r) => baris.set(r.id, {...r.isi, t: Date.parse(r.diubah)});
  async function muatR() { muatT = Date.now(); const {data, error} = await sb.from('peringkat').select('id,isi,diubah').order('diubah', {ascending: false}).limit(1000); if (error) { if (!sudah) dengarR.forEach(([, g]) => g && g(error)); A.putus = true; dash.draw('rank-hidup'); return; } sudah = true; A.putus = false; baris.clear(); data.forEach(pasang); siarR(); }
  function mulaiR() {
    muatR(); sb.channel('ranking').on('postgres_changes', {event: '*', schema: 'public', table: 'peringkat'}, (x) => { if (x.eventType === 'DELETE') baris.delete(x.old.id); else if (x.new && x.new.isi) pasang(x.new); siarR(); })
      .subscribe((st) => { const h = st === 'SUBSCRIBED'; if (h !== hidup) { hidup = h; siarR(); } if (h && Date.now() - muatT > 3000) muatR(); });
    setInterval(() => { if (!document.hidden && Date.now() - muatT > (hidup ? 3e5 : 4e4)) muatR(); }, 2e4);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (Date.now() - cekP > 3e5) muatPasar(); if (sb && dengarR.length && Date.now() - muatT > 3e4) muatR(); });

  const kosongD = {get: async () => foto(null), set: async () => { throw new Error('not open yet'); }, delete: async () => {}, onSnapshot: (f) => queueMicrotask(() => f(foto(null)))};
  const db = {
    doc: (p) => { const b = p.split('/'); if (b[0] === 'data') return lokal(b.slice(3).join('/')); if (b[0] === 'pasar') return {...kosongD, onSnapshot: (f, g) => { (dengarP[b[1]] = dengarP[b[1]] || []).push([f, g]); if (pasar || pasarGagal) queueMicrotask(() => siarP(b[1])); }}; if (b[0] === 'peringkat' && sb) return {...kosongD, set: async (v) => { const {t, f, ...s} = v; antre = s; dorong(); }, delete: keluar}; return kosongD; },
    collection: (p) => ({onSnapshot: (f, g) => { if (p !== 'peringkat' || !sb) return; dengarR.push([f, g]); if (dengarR.length === 1) mulaiR(); else if (sudah) siarR(); }})
  };
  // bagian aplikasi yang lain memakai pintu yang sama seperti di dalam Claude; AI dan suara Claude memang tidak ada di sini
  window.claude = {use: async (n) => { if (n === 'db') return db; if (n === 'user') return {id: async () => { if (!A.ada) return null; let u = null; try { u = localStorage.getItem('genfx-uid'); } catch {} return A.uid || u || 'perangkat'; }, isOwner: async () => false}; throw new Error('not available'); }};

  A.ket = () => rahasia ? 'Ranking is off: the installed key is wrong' : !A.ada ? 'The shared ranking is not turned on yet' : A.putus ? 'The ranking server cannot be reached, trying again automatically' : 'Connecting';
  A.pendapat = async (d) => { if (!sb) throw new Error('not turned on yet'); await Promise.race([masuk(), tidur(12e3).then(() => { throw new Error('server cannot be reached'); })]); const {error: e} = await sb.rpc('kirim_pendapat', d); if (e) throw e; };
  // dompet diamond dan ajak teman: server yang menghitung, browser hanya menampilkan
  A.rpc = async (n, d = {}) => { if (!sb) throw new Error('not turned on yet'); await Promise.race([masuk(), tidur(12e3).then(() => { throw new Error('server cannot be reached'); })]); const {data, error: e} = await sb.rpc(n, d); if (e) throw e; return data; };
  // kabar langsung untuk satu baris tabel, dipakai duel online
  A.dengar = (tabel, saring, f) => { let h = false, k = null, mati = false; masuk().then(() => { if (mati) return; k = sb.channel(`${tabel}-${Math.random().toString(36).slice(2, 8)}`).on('postgres_changes', {event: '*', schema: 'public', table: tabel, filter: saring}, () => { if (!mati) f(); }).subscribe((st) => { h = st === 'SUBSCRIBED'; if (h && !mati) f(); }); }); return {hidup: () => h, henti: () => { mati = true; if (k) sb.removeChannel(k); }}; };
  return A;
})();
