"""Uji interaksi penting GenFX di layar HP. Server sungguhan tidak disentuh: semua permintaan keluar diblokir.
Jalankan: pip install playwright && playwright install chromium && python uji/interaksi.py"""
import functools, http.server, os, subprocess, sys, threading, time
from playwright.sync_api import sync_playwright

AKAR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


class Diam(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Diam, directory=AKAR))
threading.Thread(target=srv.serve_forever, daemon=True).start()
ALAMAT = f'http://127.0.0.1:{srv.server_port}/index.html'
hasil = []


def cek(nama, ok, ket=''):
    hasil.append(bool(ok))
    print('OK   ' if ok else 'GAGAL', nama, '' if ok else ket)


with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox'])

    def buka(baru=False, xp=300, bahasa='id'):
        c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, locale='id-ID', timezone_id='Asia/Jakarta')
        c.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://127.0.0.1') else r.abort())
        p = c.new_page()
        p.galat = []
        p.on('pageerror', lambda e: p.galat.append(str(e)[:200]))
        p.goto(ALAMAT + ('?lang=en' if bahasa == 'en' else ''))
        p.wait_for_function("typeof GX !== 'undefined' && GX.termuat", timeout=20000)
        p.wait_for_timeout(500)
        if not baru:
            p.evaluate("""(x) => { Object.assign(PROFIL(), {onboard: Date.now(), mulai: 0}); document.querySelector('.sambut')?.remove(); document.querySelector('.gx-in').inert = false;
                GX.arcade.xp = x; GX.arcade.main = {kuis: 1}; GX.simpan('arcade', GX.arcade); simpanProfil(); }""", xp)
        return p

    J, W = (lambda p, s: p.evaluate(s)), (lambda p, ms: p.wait_for_timeout(ms))
    kembali = lambda p: (p.evaluate('history.back()'), p.wait_for_timeout(750))
    judul = lambda p: J(p, "(document.querySelector('dialog[open] h2') || {}).textContent || ''")

    # 1. tombol Back
    p = buka()
    p.click('.bawah [data-induk="pasar"]'); W(p, 700); p.click('.subnav [data-tab="risiko"]'); W(p, 600); p.click('.bawah [data-induk="belajar"]'); W(p, 700)
    jejak = []
    for _ in range(3):
        kembali(p); jejak.append(J(p, 'kiniTab'))
    cek('Back kembali ke halaman sebelumnya', jejak == ['risiko', 'pasar', 'beranda'], jejak)
    kembali(p); cek('Back di Beranda bertanya dulu', 'Keluar' in judul(p), judul(p))
    p.click('dialog[open] .pill:not(.alt)'); W(p, 500); cek('memilih tetap di sini tidak menutup aplikasi', J(p, 'kiniTab') == 'beranda')
    J(p, "jalankan({game: 'stack'})"); W(p, 900); p.click('.gk-s .pill.emas'); W(p, 2600); kembali(p)
    cek('Back saat bermain menjeda game', J(p, "!!document.querySelector('.gk-jd')")); kembali(p); W(p, 1800)
    cek('Back sekali lagi melanjutkan game', J(p, "!document.querySelector('.gk-jd') && !!document.querySelector('.gk-l')"))
    J(p, 'keLobi()'); J(p, "jalankan({game: 'kuis'})"); W(p, 1200); kembali(p); cek('Back di kuis bertanya sebelum skor hilang', 'Kuis' in judul(p), judul(p))
    cek('tidak ada galat', not p.galat, p.galat); p.context.close()

    # 2. sambutan pemain baru: cerita, satu latihan, dua pertanyaan, telur menetas
    p = buka(baru=True); W(p, 700); cek('sambutan tidak memakai istilah trading', J(p, "!/stop loss|lot|pip|spread|leverage|chart|candle|entry|margin|trend/i.test(JSON.stringify([TANYA_H, SITUASI.map((x) => [x[0], x[1].map((y) => y[0])])]))"))
    p.click('.sbt-o .besar2'); W(p, 600); p.click('.sbt-o .besar2'); W(p, 2100); cek('uang ditukar sendiri, lalu dijelaskan', 'forex' in J(p, "document.querySelector('.sbt-t h2').textContent"), J(p, "document.querySelector('.sbt-t').textContent"))
    p.click('.sbt-o .besar2'); W(p, 700); p.click('.sbt-2 button >> nth=1'); W(p, 300); cek('jawaban salah boleh dicoba lagi, tanpa hadiah', J(p, "DOM().saldo === 0 && document.querySelector('.sbt').dataset.l === 'latihan'")); p.click('.sbt-2 button >> nth=0'); W(p, 1300); cek('latihan pertama +20', J(p, 'DOM().saldo') == 20, J(p, 'DOM().saldo'))
    p.click('.sbt-o .besar2'); W(p, 600); p.click('.sbt-b >> nth=1'); W(p, 900); kembali(p); cek('Back mundur satu layar', J(p, "document.querySelector('.sbt').dataset.l") == 'h1'); p.click('.sbt-b >> nth=1'); W(p, 900); p.click('.sbt-b >> nth=1'); W(p, 7600)
    cek('hewan dan fotonya langsung terpasang', J(p, "PROFIL().hewan.id === 'kurakura' && PROFIL().avatar === 'h-kurakura' && bolehAv('h-kurakura', true) && !bolehAv('h-elang', true)"), J(p, 'JSON.stringify(PROFIL().hewan)')); cek('server mati: hadiah hari pertama tetap menunggu, tidak ditandai sudah', J(p, 'DOM().saldo') == 20 and not J(p, 'LG.sudah()') and 'Menunggumu' in J(p, "document.querySelector('.sbt-r').textContent"))
    p.click('.sbt-o .besar2'); W(p, 1500); cek('langsung ke pelajaran pertama', J(p, '!!ruang')); J(p, 'tutupRuang()'); W(p, 600); cek('tidak ada galat di sambutan', not p.galat, p.galat); p.context.close()
    p = buka(baru=True); W(p, 700); cek('kedelapan hewan bisa keluar dari dua pertanyaan', J(p, "new Set(PETA_H.flat()).size") == 8 and J(p, "PETA_H.every((r, a) => r.every((_, b) => { const h = hewanS(a, b); return h.dua && h.dua !== h.id; }))")); cek('kedelapan hewan bisa keluar dari delapan pertanyaan', J(p, "HEWAN.every((h) => { const S = {}; SITUASI.forEach(([, P]) => { const [, v] = [...P].sort((a, b) => (b[1][h.id] || 0) - (a[1][h.id] || 0))[0]; Object.entries(v).forEach(([k, q]) => { S[k] = (S[k] || 0) + q; }); }); return Object.entries(S).sort((a, b) => b[1] - a[1])[0][0] === h.id; })"))
    p.click('.sbt-a .tautan'); W(p, 1500); cek('melewati sambutan sampai di Beranda', J(p, "!document.querySelector('.sbt') && kiniTab === 'beranda' && !!PROFIL().onboard && !PROFIL().hewan"))

    # 2b. Beranda: satu layar, satu tombol utama, tiga pintu
    W(p, 700); cek('Beranda hanya punya satu tombol utama dan tiga pintu', J(p, "[...document.querySelectorAll('#beranda .pill')].filter((x) => x.offsetParent).length === 1 && document.querySelectorAll('.rmh-b').length === 3")); cek('semuanya terlihat tanpa menggulir', J(p, "[...document.querySelectorAll('#beranda button')].every((x) => x.getBoundingClientRect().bottom <= document.querySelector('.bawah').getBoundingClientRect().top)"), J(p, "[...document.querySelectorAll('#beranda button')].map((x) => Math.round(x.getBoundingClientRect().bottom)).join()"))
    for k, isi in (('hadiah', '.lbr-b[data-lbr]'), ('misi', '.lbr .misi li'), ('main', '.lbr-b')):
        p.click(f'[data-rmh={k}]'); W(p, 600); cek(f'lembar {k} terisi', J(p, f"document.querySelectorAll('{isi}').length") >= 3); kembali(p); cek(f'Back menutup lembar {k}', J(p, "!document.querySelector('.lbr') && kiniTab === 'beranda'"))
    p.click('[data-rmh=hadiah]'); W(p, 500); p.click('[data-lbr=pass]'); W(p, 1300); cek('pintu Bull Run Pass membuka halamannya', J(p, "kiniTab === 'musim' && !document.querySelector('dialog[open]')")); cek('kartu pendapat pindah ke Profil', J(p, "!!document.querySelector('#profil [data-draw=pd-kartu]') && !document.querySelector('#beranda [data-draw=pd-kartu]')")); cek('tidak ada galat di Beranda', not p.galat, p.galat); p.context.close()

    # 3. Market Roulette: tiga tombol, sembilan arena, lawan bergantian, duel tersimpan, dan duel teman
    p = buka(); J(p, "jalankan({game: 'rolet'})"); W(p, 1800)
    cek('sembilan arena dan satu Acak', J(p, "document.querySelectorAll('.du-al .du-ft').length") == 10); cek('gambar arena termuat', J(p, "[...document.querySelectorAll('.du-al img')].slice(0, 5).every((i) => i.complete && i.naturalWidth > 100)"))
    J(p, "document.querySelectorAll('.du-al .du-ft')[4].click()"); W(p, 1100); cek('album bergeser ke arena yang dipilih', J(p, "document.querySelectorAll('.du-al .du-ft')[4].classList.contains('ini')"))
    p.click('.du-mn .pill.emas'); p.wait_for_selector('.du-vs .pill', timeout=12000); W(p, 900); L1 = J(p, "document.querySelector('.du-vs h2').textContent"); cek('perkenalan lawan dan buff-mu', J(p, "document.querySelectorAll('.gk-l .du-vs .du-i').length") == 2)
    p.click('.du-vs .pill'); W(p, 1700); cek('pemain baru melihat empat baris cara main', J(p, "document.querySelectorAll('.du-kt .du-cr').length") == 4); p.click('.du-kt .pill'); W(p, 400)
    KARTUKU = "document.querySelectorAll('.du-ku:not(.dia) .du-kk:not(:disabled)').length === 3"
    def giliran(p):   # menunggu giliran pemain. Kalau Purple Candle keluar, kartu pertama dipilih
        for _ in range(8):
            p.wait_for_function(f"({AKTIF}) || {KARTUKU} || !!document.querySelector('.du-hs')", timeout=40000)
            if not J(p, KARTUKU): return
            W(p, 500); J(p, "document.querySelector('.du-kk').click()"); W(p, 900)
    AKTIF = "!!document.querySelector('.du-aku') && !document.querySelector('.dt-sr').classList.contains('mati')"; p.wait_for_function(AKTIF, timeout=30000)
    TB = J(p, "[...document.querySelectorAll('.gk-l .du-tm button')].filter((b) => b.offsetParent).map((b) => [b.querySelector('b').textContent, b.querySelector('small').textContent].join(' '))"); cek('SELL di kiri, HOLD di tengah, BUY di kanan', TB == ['SELL Defend', 'HOLD Skip', 'BUY Shoot'], TB)
    cek('Skill tersembunyi di tombol kecil kiri atas', J(p, "(() => { const b = document.querySelector('.du-kc').getBoundingClientRect(); return document.querySelector('.du-sk').hidden && b.left < 80 && b.top < 200 && b.width <= 56; })()"))
    J(p, "document.querySelector('.du-kc').click()"); W(p, 500); cek('empat skill muncul saat ditekan', J(p, "document.querySelectorAll('.du-sk button').length") == 4); kembali(p); cek('Back menutup tab skill, bukan duel', J(p, "document.querySelector('.du-sk').hidden && !document.querySelector('.gk-jd')"))
    ISI = "(() => { const M = [...document.querySelectorAll('.du-mg > *')].map((c) => c.innerHTML); return [M.length, new Set(M).size]; })()"
    m0 = J(p, ISI); cek('candle tertutup dan semuanya terlihat sama', m0[0] >= 3 and m0[1] == 1 and 'tertutup' in J(p, "document.querySelector('.du-mg').getAttribute('aria-label')"), m0)
    J(p, "document.querySelector('.du-kc').click()"); W(p, 500); J(p, "document.querySelectorAll('.du-sk button')[0].click()"); p.wait_for_function("document.querySelector('.du-mg').classList.contains('buka')", timeout=8000); W(p, 700); m1 = J(p, ISI)
    p.wait_for_function("!document.querySelector('.du-mg').classList.contains('buka')", timeout=9000); W(p, 200); kocok = J(p, "document.querySelector('.du-mg').classList.contains('kocok') || document.querySelector('.du-nt').textContent.includes('diacak')") or bool(p.wait_for_function("document.querySelector('.du-nt').textContent.includes('diacak')", timeout=6000)); p.wait_for_function(AKTIF, timeout=20000); m2 = J(p, ISI); cek('Market Scan membuka candle sebentar, menutupnya, lalu mengacaknya', m1[1] >= 2 and m2[1] == 1 and kocok, [m1, m2, kocok]);
    J(p, "document.querySelector('.dt-hd').click()"); p.wait_for_function("document.querySelector('.du-nt').textContent.includes('Skip')", timeout=8000); cek('HOLD melewati giliran tanpa membuka candle', J(p, "!document.querySelector('.du-mg .tahu') && !document.querySelector('.du-mg').classList.contains('buka')")); giliran(p); cek('HOLD terkunci satu giliran sesudah dipakai', J(p, "document.querySelector('.dt-hd').classList.contains('mati')"))
    J(p, "document.querySelector('.dt-sr').click()"); W(p, 3200); cek('hasil serangan muncul di notifikasi', J(p, "document.querySelector('.du-br').textContent.length + document.querySelector('.du-nt').textContent.length") > 5); giliran(p)
    J(p, 'keLobi()'); W(p, 500); J(p, "jalankan({game: 'rolet'})"); W(p, 1600); cek('duel tersimpan ditandai di tombol Battle History', J(p, "!!document.querySelector('.nv-m .nv-t')")); p.click('.nv-s'); W(p, 500); cek('Start tidak menghapus duel yang belum selesai tanpa bertanya', 'belum selesai' in J(p, "document.querySelector('.du-kt h2').textContent") and J(p, "!!ingat.baca('gx-duel-sela', null)")); kembali(p); p.click('.nv-m'); W(p, 600); cek('Battle History berisi duel yang belum selesai', 'Lanjutkan' in J(p, "document.querySelector('.mn-l .pill').textContent")); p.click('.mn-l .pill'); W(p, 900); cek('lanjut di giliran pemain', J(p, AKTIF)); J(p, 'keLobi()')
    L = [L1]
    for _ in range(9):
        J(p, "ingat.tulis('gx-duel-sela', null); jalankan({game: 'rolet'})"); W(p, 900); p.click('.du-mn .pill.emas'); p.wait_for_selector('.du-vs h2', timeout=12000); W(p, 250); L.append(J(p, "document.querySelector('.du-vs h2').textContent")); J(p, 'keLobi()'); W(p, 200)
    cek('lawan yang sama tidak datang dua kali berturut-turut', all(x != y for x, y in zip(L, L[1:])), L); cek('keempat lawan bergantian', len(set(L)) == 4, L)
    J(p, "jalankan({game: 'rolet'})"); W(p, 1200); J(p, "document.querySelector('.nv-f').click()"); W(p, 600); cek('memilih satu dari empat tokoh', J(p, "document.querySelectorAll('.du-pr button').length") == 4); p.fill('.du-in', 'Uji') if J(p, "document.querySelectorAll('.du-in').length") > 1 else None
    p.click('.du-kt .pill.emas'); p.wait_for_function("!document.querySelector('.du-kt .pill.emas').disabled", timeout=25000); cek('server mati: room gagal dengan tenang, tombolnya kembali', J(p, "!document.querySelector('.du-kt .pill.emas').disabled && !document.querySelector('.du-ko')")); kembali(p); cek('Back kembali ke menu', J(p, "!!document.querySelector('.du-mn')")); cek('tidak ada galat', not p.galat, p.galat); p.context.close()

    p = buka(); J(p, "GX.arcade.rolet = {m: 4, k: 3, jauh: 3, tokoh: {}, harian: {t: tglWIB(), s: 812}}")
    for nama, urut in (('Survival', 0), ('Daily Challenge', 1)):
        J(p, "ingat.tulis('gx-duel-sela', null); jalankan({game: 'rolet'})"); W(p, 1200); p.click('.nv-o'); W(p, 600); M = J(p, "[...document.querySelectorAll('.du-kt button')].map((x) => x.textContent)")
        if not urut: cek('Quest Mode berisi dua mode dan tombol kembali, juga untuk pemain lama', len(M) == 3, M)
        p.click(f'.du-kt .du-md >> nth={urut}'); p.wait_for_selector('.du-vs .pill', timeout=12000); W(p, 700); p.click('.du-vs .pill'); p.wait_for_function(AKTIF, timeout=40000); cek(f'{nama} bisa dimainkan', J(p, AKTIF)); J(p, 'keLobi()'); W(p, 300)
    cek('tidak ada galat di Quest Mode', not p.galat, p.galat); p.context.close()

    # Purple Candle: isi magasin dipasang tetap, supaya kartu yang keluar bisa diuji satu per satu lewat layar
    KARTU = {'bomb': "+document.querySelector('.du-hp.lw em').textContent <= 60", 'shield': "!!document.querySelector('.du-hp.ku [data-k=kebal]')", 'boost': "!!document.querySelector('.du-hp.ku [data-k=boost]')", 'reduce': "!!document.querySelector('.du-hp.lw [data-k=lemah]')", 'palsu': "!!document.querySelector('.du-hp.lw [data-k=sinyal]') && document.querySelectorAll('.du-mg .tahu').length > 2", 'jam': "document.querySelectorAll('.du-mg .du-gb').length === 1", 'barrel': "document.querySelectorAll('.du-mg > *').length === 3", 'skip': "document.querySelector('.du-nt').textContent.includes('akan lewat')", 'shuffle': "document.querySelector('.du-nt').textContent.includes('diacak')", 'flip': "document.querySelector('.du-nt').textContent.includes('2 candle berubah jadi emas')", 'hati': "+document.querySelector('.du-hp.ku em').textContent === 100", 'koin': "document.querySelectorAll('.j-koin .pn-b:not(:disabled)').length === 2", 'wild': "document.querySelectorAll('.du-ku.muka .du-kk:not(:disabled)').length === 3", 'swan': "document.querySelector('.du-hp.lw em').textContent === document.querySelector('.du-hp.ku em').textContent", 'allin': "DOM().catatan[0][2] === 'All In Bonus' && DOM().catatan[0][1] === 500"}
    for kartu, syarat in KARTU.items():
        p = buka(); p.evaluate("([k]) => { const b = DUM.baru, j = DUM.jalan; GX.arcade.rolet = {m: 4, k: 3, tokoh: {}}; ingat.tulis('gx-duel-antre', ['grit']); DUM.baru = (o) => { const h = b(o); h.S.mag = ['u', 'k', 'h', 'k', 'h', 'k']; h.S.jml = 6; h.S.senjata = 'revolver'; h.ev.forEach((e) => { if (e.e === 'magasin') { e.jml = 6; e.w = 'revolver'; } }); h.S.giliran = 'p'; h.S.sisi.p.hp = 70; return h; }; DUM.jalan = (S, a) => { if (a.j === 'kartu' && !S.pilih.wild) S.pilih.L[a.i] = k; return j(S, a); }; DUM.pikir = () => ({j: 'tahan'}); }", [kartu]); J(p, "jalankan({game: 'rolet'})"); W(p, 1000)
        p.click('.du-mn .pill.emas'); p.wait_for_selector('.du-vs .pill', timeout=12000); W(p, 500); p.click('.du-vs .pill'); p.wait_for_function(AKTIF, timeout=40000); J(p, "document.querySelector('.dt-sr').click()"); p.wait_for_function("document.querySelectorAll('.du-ku .du-kk:not(:disabled)').length === 3", timeout=15000); W(p, 500)
        tutup = J(p, "[...document.querySelectorAll('.du-kk img')].every((i) => i.src.includes('u-tutup'))"); J(p, "document.querySelectorAll('.du-kk')[1].click()"); p.wait_for_selector('.du-kb', timeout=8000)
        try: p.wait_for_function(syarat, timeout=12000); ok = True
        except Exception: ok = False
        cek(f'kartu {kartu}: tertutup dulu, lalu akibatnya terlihat', tutup and ok, [tutup, ok]); cek(f'kartu {kartu}: tidak ada galat', not p.galat, p.galat); p.context.close()
    # Game Guide: lima halaman, lima belas kartu dengan peluangnya, dan empat lawan
    p = buka(); J(p, "jalankan({game: 'rolet'})"); W(p, 1000); p.click('.nv-b'); W(p, 500); cek('Game Guide berisi lima halaman', J(p, "[...document.querySelectorAll('.dbk-n button')].map((b) => b.dataset.k).join()") == 'mulai,candle,kartu,strategi,menang')
    p.click('.dbk-n [data-k=candle]'); W(p, 400); cek('Open, High, Low, Close dijelaskan, dengan gambarnya', J(p, "[...document.querySelectorAll('.dbk-t b')].map((b) => b.textContent).join()") == 'Open,High,Low,Close' and J(p, "!!document.querySelector('.dbk-ohlc svg')")); cek('tiga alat dan lima candle dijelaskan', J(p, "document.querySelectorAll('.dbk-sj').length === 3 && document.querySelectorAll('.dbk-cd').length === 5"))
    p.click('.dbk-n [data-k=kartu]'); W(p, 400); cek('panduan memuat 15 kartu, yang rahasia tetap tertutup', J(p, "document.querySelectorAll('.du-dk button').length === 15 && document.querySelectorAll('.du-dk img[src*=tutup]').length === 1 && !document.querySelector('.dbk-i').textContent.includes('Black Swan')")); p.click('.du-dk button >> nth=12'); cek('peluang kartu rahasia 5% ditulis', 'Peluang 5% ' in J(p, "document.querySelector('.du-dt').textContent")); p.click('.du-dk button >> nth=11'); cek('peluang All In Bonus 2% ditulis', 'Peluang 2% ' in J(p, "document.querySelector('.du-dt').textContent")); cek('Buff dan Debuff dijelaskan', J(p, "document.querySelectorAll('.dbk-e').length") == 8)
    p.click('.dbk-n [data-k=strategi]'); W(p, 300); N = []
    for i in range(4):
        p.click(f'.dbk-l button >> nth={i}'); W(p, 150); N.append(J(p, "[document.querySelector('.dbk-g h3').textContent, document.querySelectorAll('.dbk-f').length, document.querySelector('.dbk-o > p').textContent.length > 60].join()"))
    cek('empat lawan punya kisah, kekuatan, kelemahan, tujuan, cara menang, dan bekal', len(set(N)) == 4 and all(',5,true' in x for x in N), N); kembali(p); cek('Back kembali ke menu duel', J(p, "!!document.querySelector('.du-mn')")); cek('tidak ada galat di buku panduan', not p.galat, p.galat); p.context.close()

    # 3b. layar depan: urutan baru, tingkat sebagai pop up, buku di samping Start, dan panah lokasi
    p = buka(); J(p, "JARING.ada = true; jalankan({game: 'rolet'})"); W(p, 1500); URUT = J(p, "['.nv-j h2', '.nv-j p', '.du-aw', '.nv-s', '.nv-f', '.nv-o', '.knl-b', '.nv-m'].map((q) => document.querySelector(q).getBoundingClientRect().top)"); cek('urutannya judul, keterangan, lokasi, Start, teman, Quest Mode, Introduction Character, Battle History', URUT == sorted(URUT) and len(set(URUT)) == 8, URUT)
    cek('nama tombolnya sudah berganti', J(p, "[...document.querySelectorAll('.du-nv .nv-l')].map((x) => x.textContent).join()") == 'Play With Your Friend,Quest Mode,Introduction Character,Battle History'); cek('ikon Difficulty di pojok kanan atas, pilihannya masih tersembunyi', J(p, "(() => { const r = document.querySelector('.nv-k').getBoundingClientRect(); return innerWidth - r.right <= 24 && r.top < 40 && document.querySelector('.nv-d').hidden; })()"))
    cek('buku persis di kanan Start, memakai gambar kiriman, dan punya keterangan', J(p, "(() => { const a = document.querySelector('.nv-s').getBoundingClientRect(), b = document.querySelector('.nv-b'), r = b.getBoundingClientRect(), i = b.querySelector('img'); return r.left - a.right >= 0 && r.left - a.right < 18 && i.src.includes('nv-buku') && i.naturalWidth > 100 && b.dataset.tip === 'Game Guide'; })()"))
    INI = "[...document.querySelectorAll('.du-ft')].findIndex((x) => x.classList.contains('ini'))"; cek('panah kiri mati di lokasi pertama', J(p, "document.querySelector('.du-pn-ki').disabled && !document.querySelector('.du-pn-ka').disabled")); p.click('.du-pn-ka'); W(p, 900); a1 = J(p, INI); [p.click('.du-pn-ka') for _ in range(3)]; W(p, 1100); a2 = J(p, INI); p.click('.du-pn-ki'); W(p, 900); a3 = J(p, INI); cek('panah maju dan mundur satu lokasi, juga saat ditekan cepat', [a1, a2, a3] == [1, 4, 3], [a1, a2, a3]); cek('pilihan lokasi tersimpan', J(p, "ingat.baca('gx-duel-pilih', {}).ar === DA[2][0]"))
    [p.click('.du-pn-ka') for _ in range(6)]; W(p, 1300); cek('panah kanan mati di lokasi terakhir', J(p, INI) == 9 and J(p, "document.querySelector('.du-pn-ka').disabled")); p.click('.nv-k'); W(p, 450); cek('ketuk ikonnya, bilah pilihan muncul di dalam layar', J(p, "(() => { const r = document.querySelector('.nv-d').getBoundingClientRect(); return !document.querySelector('.nv-d').hidden && r.left >= 0 && r.right <= innerWidth; })()")); kembali(p); W(p, 300); cek('Back menutup bilahnya dulu, bukan gamenya', J(p, "document.querySelector('.nv-d').hidden && !!document.querySelector('.du-mn')")); p.click('.nv-k'); W(p, 400); p.click('.nv-d button >> nth=2'); W(p, 600); cek('memilih tingkat menutup bilahnya dan tersimpan', J(p, "document.querySelector('.nv-d').hidden && document.querySelector('.nv-k').textContent === 'Hard' && ingat.baca('gx-duel-pilih', {}).tk === 'hard'"))
    J(p, "GX.arcade.rolet = {m: 2, k: 1, run: 1, runBaik: 2, best: 900, tokoh: {}, log: [{t: Date.now(), o: 'ai', m: true, l: 'naif', n: 900, q: 80, r: 2}]}"); p.click('.nv-m'); W(p, 500); cek('Battle History memuat catatan dan duel terakhir', J(p, "document.querySelectorAll('.mn-r').length === 1 && document.querySelector('.du-ag').textContent.includes('2 : 1')")); kembali(p); cek('Back menutup Battle History', J(p, "!!document.querySelector('.du-mn')")); cek('tidak ada galat di layar persiapan', not p.galat, p.galat); p.context.close()

    # 3c. tanda giliran: muncul sekali tiap giliran berganti, menetap selama giliran itu, dan tidak pernah menghalangi tombol
    LENCANA = "[...document.querySelectorAll('.gln-l')].filter((x) => x.classList.contains('ada') && x.getAnimations().every((a) => !(a.effect.getComputedTiming().endTime === 300))).map((x) => x.classList.contains('p') ? 'p' : 'k').join()"
    p = buka(); J(p, "GX.arcade.rolet = {m: 4, k: 3, tokoh: {}}; ingat.tulis('gx-duel-antre', ['grit']); window.__m = []; window.__t = []; const j0 = DUM.jalan; DUM.jalan = (S, a) => { const h = j0(S, a); (h.ev || []).forEach((e) => { if (e.e === 'giliran') __t.push(e.s); }); return h; }; new MutationObserver((L) => new Set(L.filter((m) => m.target.classList.contains('gln-l') && m.target.classList.contains('ada') && !(m.oldValue || '').includes('ada')).map((m) => m.target)).forEach((c) => __m.push(c.classList.contains('p') ? 'p' : 'k'))).observe(document.body, {subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true}); jalankan({game: 'rolet'})"); W(p, 900); p.click('.nv-s'); p.wait_for_selector('.du-vs .pill', timeout=12000); W(p, 600)
    cek('gambar giliran dimuat sebelum duel mulai', J(p, "[...document.querySelectorAll('.gln-w img')].length === 6 && [...document.querySelectorAll('.gln-w img')].every((i) => i.complete && i.naturalWidth === 340)")); p.click('.du-vs .pill'); p.wait_for_function(AKTIF, timeout=40000); W(p, 1900)
    cek('YOUR TURN menyala selama giliran pemain', J(p, LENCANA) == 'p' and J(p, "getComputedStyle(document.querySelector('.gln-l.p .gln-w')).opacity") == '1'); W(p, 2500); cek('masih menyala walau pemain lama berpikir', J(p, LENCANA) == 'p')
    cek('letaknya tepat di atas angka HP, di dalam layar', J(p, "(() => { const a = document.querySelector('.gln-l.p').getBoundingClientRect(), b = document.querySelector('.du-hp.ku em').getBoundingClientRect(); return a.bottom <= b.top + 6 && b.top - a.bottom < 26 && Math.abs(a.right - b.right) < 14 && a.right <= innerWidth + 4; })()")); cek('tidak menerima sentuhan', J(p, "(() => { const r = document.querySelector('.gln-l.p').getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !e || !e.closest('.gln'); })()"))
    cek('candle tidak tertutup lencana', J(p, "(() => { const a = document.querySelector('.gln-l.p').getBoundingClientRect(), L = document.querySelectorAll('.du-mg > *'), b = L[L.length - 1].getBoundingClientRect(); return b.right <= a.left + 14; })()")); n0 = J(p, '__m.length'); [J(p, "document.querySelector('.du-kc').click()") or W(p, 120) for _ in range(6)]; W(p, 300); cek('layar yang diperbarui berulang tidak memutar animasinya lagi', J(p, '__m.length') == n0)
    kEn = False
    for i in range(7):
        if J(p, "!document.querySelector('.du-aku')"): break
        J(p, "(() => { const b = ['.dt-sr', '.dt-hd', '.dt-th'].map((q) => document.querySelector(q)).filter((x) => !x.classList.contains('mati')); b[%d %% b.length].click(); })()" % i)
        for _ in range(140):
            W(p, 100)
            if J(p, LENCANA) == 'k': kEn = True
            if J(p, "document.querySelectorAll('.du-kk:not(:disabled), .pn-b:not(:disabled)').length"): J(p, "document.querySelector('.du-kk:not(:disabled), .pn-b:not(:disabled)').click()")
            if J(p, "!!document.querySelector('.du-aku') || !!document.querySelector('.du-hs')"): break
        W(p, 500)
    t = ['p'] + J(p, '__t'); harus = [x for i, x in enumerate(t) if not i or t[i - 1] != x]; m = J(p, '__m'); cek('ENEMY TURN menyala selama giliran lawan', kEn); cek('tiap pergantian memutar tepat satu animasi', m == harus[:len(m)] and len(harus) - len(m) <= 1 and len(m) >= 4, [m, harus]); cek('tidak ada galat di tanda giliran', not p.galat, p.galat); p.context.close()

    # 3c. status Buff dan Debuff: bisa diketuk di kedua pihak, tidak membocorkan apa pun, dan tidak menutupi tombol
    p = buka(); p.evaluate("""() => { const b = DUM.baru, j = DUM.jalan; GX.arcade.rolet = {m: 4, k: 3, tokoh: {}}; ingat.tulis('gx-duel-antre', ['grit']); DUM.baru = (o) => { const h = b(o); h.S.mag = ['u', 'k', 'h', 'k', 'h', 'k']; h.S.jml = 6; h.S.senjata = 'revolver'; h.ev.forEach((e) => { if (e.e === 'magasin') { e.jml = 6; e.w = 'revolver'; } }); h.S.giliran = 'p'; return h; }; DUM.jalan = (S, a) => { if (a.j === 'kartu' && !S.pilih.wild) S.pilih.L[a.i] = 'boost'; return j(S, a); }; DUM.pikir = () => ({j: 'tahan'}); }"""); J(p, "jalankan({game: 'rolet'})"); W(p, 1000); p.click('.nv-s'); p.wait_for_selector('.du-vs .pill', timeout=12000); W(p, 500); p.click('.du-vs .pill'); p.wait_for_function(AKTIF, timeout=40000)
    p.click('.du-st.lw'); W(p, 300); t = J(p, "document.querySelector('.du-ep.lw').textContent"); cek('status lawan terbuka dan menjelaskan kemampuannya', all(x in t for x in ('Haus Profit', 'Buff', 'Pengaruh', 'Permanen')), t); cek('panel lawan tidak menutupi tombol dan candle', J(p, "document.querySelector('.du-ep.lw').getBoundingClientRect().bottom < document.querySelector('.du-mg').getBoundingClientRect().top")); p.click('.du-ep.lw .ep-x'); cek('panel bisa ditutup dengan X', J(p, "document.querySelector('.du-ep.lw').hidden"))
    p.click('.du-st.ku'); W(p, 300); cek('status pemain terbuka di atas candle', J(p, "!document.querySelector('.du-ep.ku').hidden && document.querySelector('.du-ep.ku').getBoundingClientRect().bottom <= document.querySelector('.du-mg').getBoundingClientRect().top + 6")); kembali(p); cek('Back menutup panel, bukan duel', J(p, "document.querySelector('.du-ep.ku').hidden && !document.querySelector('.gk-jd')")); p.click('.du-st.ku'); W(p, 200); J(p, "document.querySelector('.gk-l canvas').dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}))"); cek('ketukan di luar menutup panel', J(p, "document.querySelector('.du-ep.ku').hidden"))
    J(p, "window.BOCOR = 0; window.TT = setInterval(() => { if (document.querySelector('.du-hp.ku [data-k=boost]') && !window.LIHAT) BOCOR++; if (document.querySelector('.du-kb')) window.LIHAT = 1; }, 16); document.querySelector('.dt-sr').click()"); p.wait_for_function("document.querySelectorAll('.du-ku .du-kk:not(:disabled)').length === 3", timeout=15000); W(p, 400); J(p, "document.querySelectorAll('.du-kk')[1].click()"); p.wait_for_function("!!document.querySelector('.du-hp.ku [data-k=boost]')", timeout=12000); cek('ikon efek baru muncul sesudah kartunya terbuka', J(p, "BOCOR === 0 && window.LIHAT === 1")); W(p, 900); p.click('.du-hp.ku [data-k=boost]'); W(p, 300); t = J(p, "document.querySelector('.du-ep.ku').textContent"); cek('Damage Boost dijelaskan: arti, angka, dan sisa putaran', all(x in t for x in ('Damage Boost', 'Damage naik 50%', '20 jadi 30', '1 putaran')), t)
    cek('status tidak berubah walau isi candle dan hasil scan berubah', J(p, "(() => { const S = DUM.baru({seed: 'x', p: {buff: 'cek'}, k: {sifat: 'naif'}}).S, a = JSON.stringify([EFD.daftar(S, 'p'), EFD.daftar(S, 'k')]); S.mag.reverse(); S.sisi.k.tahu = [...S.mag]; S.sisi.k.skill.intip = 0; S.sisi.k.skill.dobel = 0; return a === JSON.stringify([EFD.daftar(S, 'p'), EFD.daftar(S, 'k')]); })()")); cek('semua efek punya nama, jenis, arti, pengaruh, dan masa berlaku', J(p, "(() => { const S = DUM.baru({seed: 'y', p: {buff: 'cut'}, k: {sifat: 'void'}}).S; let n = 0; for (const q of ['p', 'k']) { Object.keys(S.sisi[q].ef).forEach((k) => { S.sisi[q].ef[k] = true; }); S.sisi[q].lewat = 1; S.jam = {i: 1, ke: q}; const L = EFD.daftar(S, q); if (L.length !== 11 || !L.every((x) => x.n && x.a && x.p && x.s && typeof x.b === 'boolean') || L.filter((x) => !x.b).length !== 4) return false; n++; } return n === 2; })()"))

    # 3d. jeda: Kualitas gambar di atas, Keluar di kiri, Lanjut di kanan
    p.wait_for_function(AKTIF, timeout=40000); J(p, "document.querySelector('.gk-a .gk-b').click()"); W(p, 500); cek('Kualitas gambar di atas, Keluar di kiri, Lanjut di kanan', J(p, "(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), k = r('.gk-jd .bh-k'), a = r('.jd-a .kl'), b = r('.jd-a .lj'); return k.bottom <= a.top && Math.abs(a.top - b.top) < 2 && a.right + 10 < b.left && b.width > a.width; })()")); cek('Lanjut jadi pilihan utama', J(p, "document.activeElement.classList.contains('lj') && !document.querySelector('.jd-a .lj').classList.contains('alt') && document.querySelector('.jd-a .kl').classList.contains('alt')")); p.click('.gk-jd .bh-k button >> nth=1'); cek('kualitas bisa diganti saat jeda', J(p, "KUA.pilih() === document.querySelectorAll('.gk-jd .bh-k button')[1].dataset.k")); p.click('.jd-a .lj'); W(p, 2600); cek('Lanjut kembali ke duel yang sama', J(p, "!document.querySelector('.gk-jd') && !!document.querySelector('.du-hp.ku [data-k]')")); J(p, "document.querySelector('.gk-a .gk-b').click()"); W(p, 400); p.click('.jd-a .kl'); W(p, 700); cek('Keluar menutup game, dan duelnya tersimpan', J(p, "!document.querySelector('.gk-l') && !!ingat.baca('gx-duel-sela', null)")); cek('tidak ada galat di status dan jeda', not p.galat, p.galat); p.context.close()

    # Flip Coin, tiga alat, dan Critical Hit. Isi magasin dan sisi koinnya dipasang tetap
    ATUR = """([mag, alat, sisi]) => { const b = DUM.baru, j = DUM.jalan; GX.arcade.rolet = {m: 4, k: 3, tokoh: {}}; ingat.tulis('gx-duel-antre', ['grit']); DUM.baru = (o) => { const h = b(o); h.S.mag = [...mag]; h.S.jml = mag.length; h.S.senjata = alat; h.ev.forEach((e) => { if (e.e === 'magasin') { e.jml = mag.length; e.w = alat; } }); h.S.giliran = 'p'; return h; };
        DUM.jalan = (S, a) => { if (a.j === 'kartu' && !S.pilih.wild) S.pilih.L[a.i] = 'koin'; if (a.j !== 'koin' || !sisi) return j(S, a); for (let z = 0; ; z++) { const T = JSON.parse(JSON.stringify(S)); T.acak = {...T.acak, koin: z}; const r = j(T, a); if (r.ev[0].hasil === sisi) { S.acak = {...S.acak, koin: z}; return j(S, a); } } }; DUM.pikir = (S) => S.pilih ? S.pilih.suit ? {j: 'suit', id: 'gunting'} : S.pilih.ambil ? {j: 'ambil', i: 0} : S.pilih.koin ? {j: 'koin', id: 'angka'} : S.pilih.bebas ? {j: 'bebas', id: 'hati'} : {j: 'kartu', i: 0} : {j: 'tahan'}; }"""
    def duel1(mag, alat, sisi=None):
        p = buka(); p.evaluate(ATUR, [mag, alat, sisi]); J(p, "jalankan({game: 'rolet'})"); W(p, 1000); p.click('.du-mn .pill.emas'); p.wait_for_selector('.du-vs .pill', timeout=12000); W(p, 500); p.click('.du-vs .pill'); p.wait_for_selector('.du-rl', timeout=15000); t0 = time.time(); p.wait_for_function("!document.querySelector('.du-rl')", timeout=15000); p.isi = time.time() - t0; p.wait_for_function(AKTIF, timeout=40000); return p
    p = duel1(['m', 'h', 'k', 'k', 'h', 'u'], 'shotgun'); cek('isi ulang sekitar 1,5 detik', 1.2 <= p.isi <= 2.6, p.isi); J(p, "document.querySelector('.dt-sr').click()"); p.wait_for_function("document.querySelector('.du-br.ada')", timeout=9000)
    cek('candle merah: Critical Hit, 45 damage', J(p, "document.querySelector('.du-br b').textContent === 'Critical Hit' && document.querySelector('.du-br small').textContent.includes('45') && document.querySelector('.du-br').classList.contains('kr') && +document.querySelector('.du-hp.lw em').textContent === 55")); cek('tidak ada galat saat Critical Hit', not p.galat, p.galat); p.context.close()
    p = duel1(['e', 'k', 'k', 'u'], 'laser'); cek('laser hanya empat candle', J(p, "document.querySelectorAll('.du-mg > *').length") == 4); p.context.close()
    p = duel1(['u', 'h', 'k', 'k', 'h', 'h'], 'revolver', 'angka'); J(p, "document.querySelector('.dt-sr').click()"); p.wait_for_function("document.querySelectorAll('.du-ku .du-kk:not(:disabled)').length === 3", timeout=15000); W(p, 500); J(p, "document.querySelectorAll('.du-kk')[0].click()"); p.wait_for_function("document.querySelectorAll('.j-koin .pn-b:not(:disabled)').length === 2", timeout=15000); W(p, 400); J(p, "document.querySelector('.pn-b.b-angka').click()"); p.wait_for_function("document.querySelectorAll('.j-bebas .pn-b:not(:disabled)').length > 0", timeout=15000)
    cek('Angka benar: bebas memilih, tanpa All In dan Black Swan', J(p, "document.querySelectorAll('.j-bebas .pn-b').length === 12 && !document.querySelector('.j-bebas .b-allin, .j-bebas .b-swan')")); J(p, "document.querySelector('.j-bebas .b-bomb').click()"); W(p, 300); J(p, "document.querySelector('.j-bebas .pill').click()"); p.wait_for_function("+document.querySelector('.du-hp.lw em').textContent <= 60", timeout=12000); cek('kartu bebasnya langsung jalan', True); cek('tidak ada galat di Flip Coin, Angka', not p.galat, p.galat); p.context.close()
    p = duel1(['u', 'h', 'k', 'k', 'h', 'h'], 'revolver', 'btc'); J(p, "document.querySelector('.dt-sr').click()"); p.wait_for_function("document.querySelectorAll('.du-ku .du-kk:not(:disabled)').length === 3", timeout=15000); W(p, 500); J(p, "document.querySelectorAll('.du-kk')[0].click()"); p.wait_for_function("document.querySelectorAll('.j-koin .pn-b:not(:disabled)').length === 2", timeout=15000); W(p, 400); J(p, "document.querySelector('.pn-b.b-btc').click()"); p.wait_for_function("document.querySelectorAll('.j-suit .pn-b:not(:disabled)').length === 3", timeout=20000)
    cek('Bitcoin benar: HP keduanya 1, lalu suit', J(p, "[...document.querySelectorAll('.du-hp em')].every((x) => x.textContent === '1') && document.querySelectorAll('.du-mg > *').length === 6")); menang = False
    for _ in range(6):
        J(p, "document.querySelector('.pn-b.b-batu').click()"); p.wait_for_function("document.querySelectorAll('.j-ambil .pn-b:not(:disabled)').length > 0", timeout=15000); W(p, 300); J(p, "document.querySelector('.j-ambil .pn-b').click()"); p.wait_for_function("!!document.querySelector('.du-hs') || document.querySelectorAll('.j-suit .pn-b:not(:disabled)').length === 3", timeout=20000)
        if J(p, "!!document.querySelector('.du-hs')"): menang = True; break
    cek('pemenang suit menembak sampai ada yang tumbang', menang and J(p, "document.querySelector('.du-hs').classList.contains('menang')")); cek('tidak ada galat di babak penentuan', not p.galat, p.galat); p.context.close()

    # karakter: satu gambar yang tidak pernah berganti, motion graphic mengikuti kejadian, redup saat diam dan menyala saat bicara
    p = buka(); J(p, "jalankan({game: 'rolet'})"); W(p, 1500)
    for n in ('fomo', 'naif', 'grit', 'void'):
        K = p.evaluate("async (n) => { const A = WJ.buat(n), w = document.createElement('div'), t = (ms) => new Promise((y) => setTimeout(y, ms)); w.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:520px;z-index:99'; w.append(A.el); document.body.append(w); await A.muat(); A.letak({cx: 200, yb: 520, w: 390, h: 510, samar: false}); const sama = () => { const c = A.el.querySelectorAll('.wj-i'); return c.length === 1 && c[0].width > 300; }, L = [[A.rasa, A.nyala, sama()]]; for (const [e, o] of [['CHARACTER_ATTACKED', {}], ['PLAYER_HIT', {}], ['CHARACTER_DAMAGED', {d: .15, hp: .8}], ['CHARACTER_CRITICAL_DAMAGE', {d: .45, hp: .4}], ['CHARACTER_LOSES', {}], ['PLAYER_HIT', {}]]) { A.kejadian(e, o); await t(30); L.push([A.rasa, A.nyala, sama()]); } const C = WJ.buat(n); w.append(C.el); C.omong(true); const o1 = C.nyala && C.el.classList.contains('ngomong'); C.omong(false); const o2 = !C.nyala; C.hapus(); A.hapus(); w.remove(); return {L, o: [o1, o2]}; }", n)
        cek(f'{n}: gambarnya satu dan tidak pernah berganti', all(x[2] for x in K['L']), K); cek(f'{n}: rasa mengikuti kejadian, dan tetap sedih saat kalah', [x[0] for x in K['L']] == ['', '', 'senang', 'kaget', 'marah', 'sedih', 'sedih'], K); cek(f'{n}: redup saat diam, menyala saat menembak, kena, dan bicara', not K['L'][0][1] and K['L'][1][1] and K['L'][3][1] and K['o'] == [True, True], K)

    # Introduction: dua ikon, video baru terlihat sesudah diketuk, bisa digeser, dan berhenti saat ditutup
    p.click('.du-mn .knl-b'); W(p, 700); cek('Introduction: dua ikon berdampingan, videonya belum terlihat', J(p, "document.querySelectorAll('.knl-k svg').length === 2 && document.querySelector('.knl-p').hidden && document.querySelector('.k-naif').getBoundingClientRect().right < document.querySelector('.k-fomo').getBoundingClientRect().left"))
    TK = "[document.querySelector('.knl-t h3').textContent, [...document.querySelectorAll('.knl-v')].map((k) => k.hidden ? '' : k.querySelector('video').getAttribute('src')).join('')].join()"; p.click('.k-naif'); W(p, 900); cek('ikon diketuk, videonya membesar', J(p, "document.querySelector('.knl-v:not([hidden])').offsetWidth > document.querySelector('.k-naif').offsetWidth * 1.5") and J(p, TK) == 'Innocent,vid/kenal-naif.mp4', J(p, TK)); cek('ada kisah singkatnya', J(p, "document.querySelector('.knl-t p').textContent.length") > 60)
    def geser(dx):
        r = p.locator('.knl-r').bounding_box(); x, y = r['x'] + r['width'] / 2, r['y'] + r['height'] / 2; p.mouse.move(x, y); p.mouse.down(); p.mouse.move(x + dx / 2, y); p.mouse.move(x + dx, y); p.mouse.up(); W(p, 700)
    geser(150); a = J(p, TK); geser(-150); b2 = J(p, TK); cek('geser ke kanan Annoying, geser ke kiri Innocent', a == 'Annoying,vid/kenal-fomo.mp4' and b2 == 'Innocent,vid/kenal-naif.mp4', [a, b2]); p.keyboard.press('ArrowRight'); W(p, 600); cek('panah papan ketik juga bisa', J(p, TK).startswith('Annoying'))
    kembali(p); cek('Back menutup video dan menghentikannya', J(p, "document.querySelector('.knl-p').hidden && [...document.querySelectorAll('.knl-v video')].every((v) => v.paused)")); kembali(p); cek('Back lagi kembali ke menu duel', J(p, "!!document.querySelector('.du-mn') && !document.querySelector('.knl')")); cek('tidak ada galat di karakter dan Introduction', not p.galat, p.galat); p.context.close()

    # 4. hadiah: sekali ambil, dan yang lupa diambil masuk sendiri
    p = buka(); J(p, "for (let i = 0; i < 30; i++) ['modul', 'kartu', 'kelas', 'game', 'mental', 'jurnal'].forEach((k) => majuMisi(k, 1, 'g' + i % 5)); bukaLembar('misi', null, 'minggu')"); W(p, 700)
    s0 = J(p, 'DOM().saldo'); p.evaluate("document.querySelector('[data-hd=minggu] .pill.emas').click()"); W(p, 500); s1 = J(p, 'DOM().saldo'); p.evaluate("document.querySelector('[data-hd=minggu] li button').click()"); W(p, 300)
    cek('tantangan dibayar tepat sekali', s1 - s0 == 30 and J(p, 'DOM().saldo') == s1, [s0, s1])
    cek('hadiah minggu lalu masuk sendiri', p.evaluate("(() => { const M = MGU(); M.w -= 1; M.ambil = []; const a = DOM().saldo; MGU(); return DOM().saldo > a && MGU().w === pekanKe(); })()"))
    cek('misi tidak bisa dibayar dua kali', p.evaluate("(() => { const m = misiHari().find((x) => x.beres && !x.diambil); if (!m) return false; ambilMisi(m.k); const a = DOM().saldo; ambilMisi(m.k); return DOM().saldo === a; })()")); p.context.close()

    # 5. mentor memakai bukti, bukan hanya hewannya
    p = buka(); J(p, "PROFIL().hewan = {id: 'cheetah', dua: 'owl', t: 1}; simpanProfil()"); cek('tanpa catatan, mentor tidak menilai', J(p, 'mentor().dasar') == 'profil')
    J(p, "(() => { const t = Math.round(Date.now() / 1000); for (let i = 0; i < 8; i++) ST().e.tenang.push([t, i < 6 ? 0 : 1, 'arena']); })()"); t = J(p, 'mentor().t'); cek('dengan catatan, angkanya disebut', '6' in t and '8' in t, t); p.context.close()

    # 6. privasi profil dan setelan
    p = buka(); J(p, "PROFIL().ikut = true; delete PROFIL().pub; simpanProfil()"); cek('peserta lama: bagian baru tertutup', J(p, "!('gb' in ringkasPublik()) && !('rh' in ringkasPublik())"))
    J(p, 'setPub({game: true})'); cek('hanya yang diizinkan yang ikut', J(p, "('gb' in ringkasPublik()) && !('rh' in ringkasPublik())"))
    J(p, "buka_tab('setelan')"); W(p, 1000); a = J(p, "document.querySelector('.setelan [data-sunyi]').getAttribute('aria-pressed')"); J(p, "document.querySelector('.setelan [data-sunyi]').closest('li').querySelector('small').click()"); W(p, 200)
    cek('toggle bisa diketuk lewat barisnya', a != J(p, "document.querySelector('.setelan [data-sunyi]').getAttribute('aria-pressed')")); p.context.close()

    # 7. semua game terbuka dan tertutup, dalam dua bahasa
    for bhs in ('id', 'en'):
        p = buka(bahasa=bhs); rusak = []
        for g in J(p, 'Object.keys(GAME)'):
            J(p, f"keLobi(); buka_tab('arcade'); mulaiGame('{g}')"); W(p, 350)
            if not J(p, "!!document.querySelector('.gk-l, .rk-l') || document.querySelector('#isi-game').childElementCount > 0"): rusak.append(g)
            J(p, 'keLobi()')
        cek(f'18 game terbuka dan tertutup ({bhs})', not rusak and not p.galat, [rusak, p.galat]); p.context.close()

    # 8. Show Off dan GenFX Market
    p = buka(); W(p, 600); J(p, "buka_tab('profil')"); W(p, 700); J(p, "pamer()"); W(p, 1800)
    ada = "(() => { const c = document.querySelector('dialog[open] canvas'); if (!c) return [0, 0]; const r = c.getBoundingClientRect(), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; const s = new Set(); for (let i = 0; i < d.length; i += 4 * 997) { if (d[i + 3] > 200) n++; s.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); } return [Math.round(r.height), s.size]; })()"
    k = J(p, "[...document.querySelectorAll('dialog[open] .so-c')].map((x) => x.textContent).join()"); cek('pilihan yang belum ada isinya tidak ditawarkan', 'Companion' not in k and 'Posisi' not in k and 'Nama' in k, k)
    v = J(p, ada); cek('kartu Show Off terlihat dan berisi gambar', v[0] > 200 and v[1] > 30, v)
    J(p, "document.querySelectorAll('.so-t button')[2].click()"); W(p, 300); u0 = J(p, "(() => { const c = document.querySelector('dialog[open] canvas'); return c.height / c.width; })()"); J(p, "document.querySelectorAll('dialog[open] .so-c')[2].click()"); W(p, 900)
    u1 = J(p, "(() => { const c = document.querySelector('dialog[open] canvas'); return c.height / c.width; })()"); cek('ukuran kartu bisa diganti', u0 != u1, [u0, u1])
    kembali(p); cek('Back menutup Show Off, bukan aplikasinya', J(p, "!document.querySelector('dialog[open]') && kiniTab === 'profil'"))
    J(p, "buka_tab('market')"); W(p, 1500); cek('Market terbuka tanpa server', J(p, "document.querySelectorAll('main .view:not([hidden]) button').length") > 20 and J(p, 'MK.siap()'))
    s0 = J(p, 'DOM().saldo'); n = J(p, "(async () => { try { await MK.beli(MK.cari('x-c-bull'), crypto.randomUUID()); return 'terbeli'; } catch (e) { return 'ditolak'; } })()"); W(p, 300)
    cek('tanpa server, pembelian ditolak dan saldo utuh', n == 'ditolak' and J(p, 'DOM().saldo') == s0 and not J(p, "MK.punya('x-c-bull', true)"), [n, s0, J(p, 'DOM().saldo')])
    cek('penjaga toko hanya menawarkan yang terjangkau dan belum dimiliki', J(p, "(() => { DOM().saldo = 500; const S = saranB(9); return S.length > 0 && S.every((b) => MK.sanggup(b) && !MK.punya(b.id, true) && !MK.lewat(b)); })()"))
    J(p, "DOM().saldo = 0"); cek('saldo nol: tidak ada saran palsu', J(p, 'saranB(9).length') == 0)
    cek('tidak ada galat di Market', not p.galat, p.galat); p.context.close()

    # 8b. penjaga toko: tiga pertanyaan, bisa diganti, dan jawabannya berubah
    p = buka(); W(p, 600)
    J(p, "buka_tab('market')"); W(p, 1200); p.click('.mk-hk'); W(p, 700); TK = "[...document.querySelectorAll('.kpr-t')].map((x) => x.textContent)"; T1 = J(p, TK); cek('hanya tiga pertanyaan', len(T1) == 3, T1)
    muat = J(p, "(() => { const d = document.querySelector('.kpr-d'); return d.scrollHeight <= d.clientHeight + 1; })()"); cek('seluruh isi obrolan muat di satu layar', muat); Q = "document.querySelector('.kpr-q').textContent"
    q0 = J(p, Q); p.click('.kpr-b'); W(p, 500); T2 = J(p, TK); q1 = J(p, Q); cek('Pertanyaan lain mengganti ketiganya dan ucapan penjaga', len(T2) == 3 and not set(T1) & set(T2) and q0 != q1, [T1, T2]); p.click('.kpr-t >> nth=2'); W(p, 500); cek('pertanyaan dijawab', J(p, Q) not in (q0, q1))
    U = []
    for _ in range(8):
        p.click('.kpr-b'); W(p, 120); U.append(J(p, Q))
    cek('ucapannya tidak berulang', len(set(U)) == 8, U); kembali(p); cek('Back menutup obrolan', J(p, "!document.querySelector('.kpr-d') && kiniTab === 'market'")); cek('tidak ada galat di obrolan', not p.galat, p.galat); p.context.close()

    # 9. bingkai, outfit GEN, Trading Room, tiket harian, hadiah batu
    p = buka(xp=4300); W(p, 600); J(p, "buka_tab('profil')"); W(p, 900)
    pas = J(p, """(() => { const buruk = []; ['perak', 'emas', 'zamrud', 'berlian', 'x-naga', 'x-rubi', 'x-lilin'].forEach((id) => [48, 74, 120].forEach((px) => {
        const e = berbingkai(avatarKu(px), id); if (!e.classList.contains('bkm') || !e.querySelector('.bkx')) return; e.style.position = 'fixed'; e.style.left = '120px'; e.style.top = '200px'; document.body.append(e);
        const a = e.querySelector('.ava').getBoundingClientRect(), r = e.querySelector('.bkx').getBoundingClientRect(), geser = Math.hypot(a.x + a.width / 2 - r.x - r.width / 2, a.y + a.height / 2 - r.y - r.height / 2);
        if (geser > 1.5 || a.width > r.width * .8 || a.width < r.width * .6) buruk.push([id, px, Math.round(a.width), Math.round(r.width), +geser.toFixed(1)]); e.remove(); })); return buruk; })()""")
    cek('foto selalu di dalam bingkai bergerak', pas == [], pas)
    J(p, "MK.punya = (id) => ['x-mahkota', 'x-wk-takhta', 'x-wn-diamond'].includes(id); Object.assign(PROFIL(), {tp: 'x-mahkota'}); simpanProfil(); dash.segar()"); W(p, 1200)
    cek('outfit dipakai GEN di tombol tengah', J(p, "!!document.querySelector('.bawah .gen .dn svg')")); cek('outfit tidak menempel di foto profil', J(p, "!document.querySelector('.plk .ava .dn, .plk .ava .outfit')"))
    J(p, "buka_tab('beranda')"); W(p, 1200); cek('outfit dipakai GEN di Beranda', J(p, "!!document.querySelector('.colek .robot .dn svg')"))
    J(p, "buka_tab('kamar')"); W(p, 1200); cek('Trading Room ada di bagian Profil', J(p, "document.querySelector('[data-draw=\"rg-kamar\"] svg') !== null && [...document.querySelectorAll('.subnav [data-tab]')].filter((x) => x.offsetParent).map((x) => x.dataset.tab).join() === 'profil,koleksi,album,kamar,setelan'"))
    J(p, "pakaiRg(MK.cari('x-wk-takhta'))"); W(p, 500); cek('hiasan masuk ke ruangan dan kartu publik', J(p, "PROFIL().rm.wk === 'x-wk-takhta' && ringkasPublik().rm.wk === 'x-wk-takhta'"), J(p, "JSON.stringify([PROFIL().rm, ringkasPublik().rm])"))
    cek('tiga tiket raffle gratis per hari', J(p, 'tiketHari()') == 3, J(p, 'tiketHari()'))
    for _ in range(3):
        J(p, 'bukaPeti()'); W(p, 4200); J(p, "document.querySelectorAll('dialog[open]').forEach((d) => d.close())"); W(p, 200)
    cek('peti terbuka tiga kali lalu tiketnya habis', J(p, 'tiketHari()') == 0 and J(p, 'MS().tarik') == 3, [J(p, 'tiketHari()'), J(p, 'MS().tarik')])
    cek('lima belas batu punya hadiah spesial', J(p, "new Set(EFEK.map((e) => e.no)).size") == 15); cek('sembilan lagu', J(p, 'LAGU.length') == 9)
    J(p, "bukaDapat('k')"); W(p, 600); cek('halaman Cara dapat terbuka', J(p, "document.querySelector('dialog[open]').innerText.length") > 200)
    J(p, "document.querySelectorAll('dialog[open]').forEach((d) => d.close()); GX.arcade.xp = 200; dash.segar(); lihatB('x-h-abadi')"); W(p, 500); cek('barang Mythic terkunci sebelum batunya tercapai', 'Emerald' in J(p, "document.querySelector('dialog[open]').innerText") and J(p, "![...document.querySelectorAll('dialog[open] button')].some((x) => x.textContent.trim() === 'Beli')"))
    cek('tidak ada galat di fitur baru', not p.galat, p.galat); p.context.close()

    # 10. Daily Login: server yang membagikan, satu kali sehari, dan kalender 30 hari
    TIRUAN = """(() => { window.PANGGIL = []; let n = 0, kini = false, koin = 0; const T = TLOGIN; JARING.rpc = async (f, a) => { PANGGIL.push(f); if (window.PUTUS) throw new Error('putus'); const login = () => ({n, kini, tabel: T});
        if (f === 'ambil_login') { if (kini) return {koin, login: login(), ulang: true}; const h = T[n % 30]; n++; kini = true; if (h[0] === 'koin') koin += h[1]; return {koin, login: login(), hasil: h}; }
        if (f === 'ambil_juara') { koin += 600; return {koin, d: 200, juara: {min: 300, tabel: JUARA().tabel, ku: [[a.bulan, 3, 900, true]]}, hasil: [3, 200, 600]}; }
        if (f === 'catat_koin') return {beres: a.e.map((x) => x[0]), koin}; if (f === 'hadir') return {hari: 1, tiket: 3, hadiah: [], login: login(), juara: {min: 300, tabel: [[300, 1000], [250, 800], [200, 600]], ku: window.KU || []}}; throw new Error(f); }; })()"""
    p = buka(); J(p, "buka_tab('beranda')"); W(p, 700); J(p, TIRUAN); J(p, 'window.PUTUS = true'); p.click('[data-rmh=hadiah]'); W(p, 600); p.click('[data-lbr=login]'); W(p, 1500)
    cek('kalender Daily Login berisi 30 hari', J(p, "document.querySelectorAll('.lk-g li').length") == 30); cek('server putus: ada pesan dan tombol coba lagi', 'tetap menunggumu' in J(p, "document.querySelector('.lk-s').textContent") and not J(p, 'LG.sudah()'))
    J(p, 'window.PUTUS = false'); p.click('.lk-d .aksi-s .pill >> nth=0'); W(p, 1900); cek('hari pertama +100 GenCoin', J(p, 'LG.n()') == 1 and J(p, "document.querySelectorAll('.lk-g .sudah').length") == 1 and '100' in J(p, "document.querySelector('.lk-s').textContent"), J(p, 'LG.n()'))
    s0 = J(p, 'DOM().saldo'); J(p, "document.querySelector('.lk-d').close()"); W(p, 300); p.click('[data-lbr=login]'); W(p, 1500); cek('membuka lagi tidak membayar dua kali', J(p, 'DOM().saldo') == s0 and J(p, "PANGGIL.filter((x) => x === 'ambil_login').length") == 1, J(p, 'PANGGIL.join()'))
    J(p, "document.querySelectorAll('.lk-g li button')[19].click()"); W(p, 300); cek('hari ke-20 berisi skin Legendary', 'Magma Eagle' in J(p, "document.querySelector('.lk-s').textContent")); cek('hadiah barang hanya di tiap hari kelima', J(p, "TLOGIN.every((x, i) => (x[0] !== 'koin') === ((i + 1) % 5 === 0))")); cek('koin harian antara 100 dan 500', J(p, "TLOGIN.filter((x) => x[0] === 'koin').every((x) => x[1] >= 100 && x[1] <= 500)"))
    kembali(p); cek('Back menutup kalender, lembar Hadiah tetap ada', J(p, "!document.querySelector('.lk-d') && !!document.querySelector('.lbr') && kiniTab === 'beranda'")); kembali(p); cek('tidak ada galat di Daily Login', not p.galat, p.galat)

    # 11. Bull Run Pass gratis, dan hadiah yang pindah tempat
    cek('Legendary hanya di level 27 dan 28', J(p, "HAD.filter((h) => h && h.r >= 3).map((h) => h.l).join()") == '27,28', J(p, "HAD.filter((h) => h && h.r >= 3).map((h) => h.l).join()")); cek('koin 1000 ke atas hanya di level 25 sampai 30', J(p, "HAD.filter((h) => h && h.j === 'koin' && h.n >= 1000).every((h) => h.l >= 25 && h.sv)"))
    cek('hadiah yang pindah tidak ada lagi di jalur gratis', J(p, "HADL.every((x) => !HAD.some((h) => h && h.j === x.j && h.id === x.id))")); cek('skin Epic baru di jalur', J(p, "['semut-sirkuit', 'buaya-racun', 'owl-badai'].every((id) => HAD.some((h) => h && h.id === id && h.r === 2) && !!skinDari(id))"))
    cek('yang sudah mengambil hadiah lama tetap memilikinya', J(p, "(() => { MS().klaim[10] = PINDAH_T - 1000; const a = punyaMs('bn', 'kawung', true); MS().klaim[10] = PINDAH_T + 1000; const b = punyaMs('bn', 'kawung', true); delete MS().klaim[10]; return a && !b; })()"))

    # 11b. jalur Premium: aturan yang sama, dan hadiah langkanya pindah ke Market
    cek('Premium berisi 15 hadiah, Legendary hanya di level 27 dan 28', J(p, "HADP.length === 15 && HADP.filter((h) => h.r >= 3).map((h) => h.l).join() === '27,28' && !HADP.some((h) => h.r === 4)")); cek('koin Premium hanya di level 25 sampai 30, lewat server', J(p, "HADP.filter((h) => h.j === 'koin').every((h) => h.l >= 25 && h.n >= 1000 && h.n <= 2000 && h.sv)"))
    cek('hadiah lama Premium dijual dengan Red Diamond', J(p, "['x-t-klub', 'x-a-rubi', 'x-m-merah', 'x-h-rubi', 'x-h-bullrun'].every((id) => { const b = MK.cari(id); return b && b.u === 'd' && b.r >= 3 && !b.x; })")); cek('foto dan tema Red Diamond terkunci sebelum dibeli', J(p, "!bolehAv('m-rubi', true) && !punyaMs('tema', 'merah', true) && asalMs('av', 'rubi') === 'Market'"))
    J(p, "window.MKP = MK.punya; MK.punya = (id, a) => ['x-a-rubi', 'x-m-merah'].includes(id) || MKP(id, a); pakaiB(MK.cari('x-a-rubi')); pakaiB(MK.cari('x-m-merah'))"); W(p, 400); cek('foto dan tema dari Market bisa dipakai', J(p, "PROFIL().avatar === 'm-rubi' && document.body.dataset.tema === 'merah' && dipakaiB(MK.cari('x-m-merah'))")); J(p, "lepasB(MK.cari('x-m-merah')); lepasB(MK.cari('x-a-rubi')); MK.punya = MKP"); W(p, 300); cek('melepasnya mengembalikan tampilan awal', J(p, "document.body.dataset.tema === 'zamrud' && (PROFIL().avatar || 'robot') === 'robot'"))

    # 12. 10 besar LIVE RANKING
    J(p, "window.KU = [[bulanKe() - 1, 3, 900, false]]; HD.muat(true); buka_tab('peringkat')"); W(p, 1500); cek('kartu juara menyebut posisinya', 'juara 3' in J(p, "document.querySelector('.jb-b').textContent"), J(p, "document.querySelector('.jb-b').textContent"))
    J(p, "document.querySelector('.jb-b').click()"); W(p, 1400); cek('hadiah juara diambil sekali', J(p, "PANGGIL.filter((x) => x === 'ambil_juara').length") == 1 and J(p, 'siapJr().length') == 0 and '200' in J(p, "document.querySelector('.jb-h').textContent"))
    J(p, "document.querySelectorAll('dialog[open]').forEach((d) => d.close())"); W(p, 400); J(p, "document.querySelector('.jb-b').click()"); W(p, 600); cek('daftar hadiah 10 besar terbuka', J(p, "document.querySelectorAll('.jb-l li').length") == 3 and J(p, "document.querySelectorAll('.jb-u li').length") == 3); cek('tidak ada galat di hadiah juara', not p.galat, p.galat); p.context.close()

    # 13. efek batu terpasang sendiri, dan yang dimatikan tetap mati
    p = buka(xp=1400); W(p, 900); cek('efek batu tertinggi langsung terpasang', J(p, "[efekKu('gs'), efekKu('bt'), efekKu('sw'), efekKu('gi'), efekKu('tk')].join()") == 'emas,peridot,emas,inti,debu', J(p, "[efekKu('gs'), efekKu('bt'), efekKu('sw'), efekKu('gi'), efekKu('tk')].join()"))
    cek('GEN dan tombol ikut berubah', J(p, "document.body.dataset.bt === 'peridot' && document.querySelector('.colek .robot img').getAttribute('src') === 'img/gs/emas.webp'")); J(p, "pakaiEf(efekDari('gs', 'emas'), false)"); W(p, 300); cek('efek yang dilepas tidak kembali sendiri', J(p, "efekKu('gs') === null && document.querySelector('.colek .robot img').getAttribute('src') === 'img/robot.webp'"))
    cek('setiap batu punya paling sedikit dua hadiah', J(p, "Array.from({length: 15}, (_, i) => i + 1).every((n) => EFEK.filter((e) => e.no === n).length + HADIAH.filter((h) => h.no === n).length + HADL.filter((h) => h.asal === 'batu' && h.no === n).length + 1 >= 2)")); p.context.close()

    # 14. barang Market dan belajar yang pindah
    p = buka(); W(p, 600); J(p, "buka_tab('market')"); W(p, 1200); cek('tab Belajar sudah tidak ada di Market', J(p, "![...document.querySelectorAll('.mk-c button')].some((x) => /Belajar/.test(x.textContent)) && !MK.semua().some((b) => b.j === 'bl')"))
    r = J(p, "(() => { const x = []; MK.semua().forEach((b) => { try { const g = gambarB(b, 90); if (!g || !(g.innerHTML || g.tagName === 'CANVAS' || g.textContent)) x.push(b.id); } catch (e) { x.push(b.id + ' ' + e.message); } }); return [MK.semua().length, x]; })()"); cek('semua barang punya gambar', r[0] > 105 and not r[1], r)
    cek('setiap companion punya aura sesuai kelas dan kalimat sendiri', J(p, "Object.keys(TEMAN).every((id) => KATA_TM[id] && gambarT(id, 80).classList.contains('tr' + kelasTm(id)) && (kelasTm(id) === 0 || !!TIER_TM[kelasTm(id)]))"))
    J(p, "buka_tab('akademi')"); W(p, 900); cek('empat latihan chart di Peta Pelajaran', J(p, "document.querySelectorAll('.lp-l li').length") == 4); p.click('.lp-l button >> nth=0'); W(p, 1500); J(p, "document.querySelector('.lb-i .pill').click()"); W(p, 700); cek('latihan gratis berisi 12 soal', J(p, "document.querySelectorAll('.lb-t li').length") == 12, J(p, "document.querySelectorAll('.lb-t li').length")); J(p, "document.querySelectorAll('dialog[open]').forEach((d) => d.close())")
    J(p, "buka_tab('hafalan')"); W(p, 700); cek('tiga tumpukan di Kartu Ingat', J(p, "document.querySelectorAll('[data-dek]').length") == 3 and J(p, "DEK.pola.L().length") == 15 and J(p, "DEK.candle.L().length") == 9)
    J(p, "pilihDek('pola')"); W(p, 500); x0 = J(p, 'GX.arcade.xp'); p.click('.dk-3 .putar'); W(p, 600); p.click('.nilai .pill:not(.alt)'); W(p, 700); cek('kartu pola dinilai dan berganti', J(p, "hafalDek('pola')") == 1 and J(p, 'GX.arcade.xp') == x0 + 3, [J(p, "hafalDek('pola')"), J(p, 'GX.arcade.xp'), x0]); cek('tidak ada galat di materi baru', not p.galat, p.galat); p.context.close()
    # 15. kartu pemain: banner penuh, bingkai dan banner tetap bergerak di semua kualitas, lalu diam saat tidak terlihat
    HG = "document.querySelector('[data-draw=\"kartu-pemain\"] .plk').getAnimations({subtree: true}).filter((a) => !(a instanceof CSSAnimation) && a.playState === 'running').length"
    p = buka(xp=9000); W(p, 600); J(p, "buka_tab('profil')"); W(p, 2600)
    u = J(p, "(() => { const k = document.querySelector('.plk').getBoundingClientRect(), b = document.querySelector('.plk > .plk-b').getBoundingClientRect(); return [k.width, b.width, b.height]; })()"); cek('banner selebar kartu pemain', abs(u[0] - u[1]) < 3 and u[2] > 150, u)
    for k in ('high', 'medium', 'smooth'):
        J(p, f"KUA.setel('{k}')"); W(p, 2300); d = J(p, """(async () => { const X = []; for (const id of [...BINGKAI.slice(1).map((q) => q[0]), ...Object.keys(CINCIN)]) { const w = document.createElement('div'); w.style.cssText = 'position:fixed;left:40px;top:200px;z-index:99'; w.append(berbingkai(avatarKu(132), id, 2)); document.querySelector('.gx-in').append(w); await new Promise((r) => setTimeout(r, 160)); if (!w.getAnimations({subtree: true}).some((a) => a.playState === 'running')) X.push(id); w.remove(); }
          for (const id of Object.keys(BANNER)) { const w = document.createElement('div'); w.style.cssText = 'position:fixed;left:10px;top:200px;z-index:99;width:360px;height:240px'; const b = bannerEl(id, 12); b.style.cssText = 'position:absolute;inset:0'; w.append(b); document.querySelector('.gx-in').append(w); await new Promise((r) => setTimeout(r, 160)); if (!w.getAnimations({subtree: true}).some((a) => a.playState === 'running')) X.push(id); w.remove(); } return X; })()"""); cek(f'semua bingkai dan banner bergerak di kualitas {k}', d == [], d); cek(f'kartu profil bergerak di kualitas {k}', J(p, HG) > 5, J(p, HG))
    J(p, 'scrollTo(0, 2400)'); W(p, 700); cek('kartu yang tidak terlihat berhenti bergerak', J(p, HG) == 0, J(p, HG)); J(p, 'scrollTo(0, 0)'); W(p, 500)
    p.click('.plk-f'); W(p, 120); cek('bingkai bereaksi saat disentuh', J(p, "!!document.querySelector('.plk-w')")); W(p, 1500); cek('reaksinya selesai sendiri', J(p, "!document.querySelector('.plk-w')"))
    J(p, "lihatPemain({...kuPublik(), aku: false, id: 'x', n: 'Sri', bn: 'x-b-komet', bk: 'x-naga'})"); W(p, 1900); cek('kartu publik punya banner, bingkai, dan tiga angka', J(p, "(() => { const c = document.querySelector('dialog[open] .plk'); return !!c.querySelector('.bn-x-b-komet .bn-i svg') && !!c.querySelector('.bkx-x-naga') && c.querySelectorAll('.plk-n > div').length === 3; })()")); kembali(p)
    cek('tidak ada galat di kartu pemain', not p.galat, p.galat); p.context.close()
    # 16. tema: satu warna dasar di semua tab, Inventory per baris, dan tombol Market kecil
    p = buka(xp=900); W(p, 600); RONA = "(() => { const c = getComputedStyle(document.body).getPropertyValue('--lb').match(/[\\d.]+/g).map(Number), [r, g, b] = c, M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m || 1; return Math.round(((M === r ? (g - b) / d + 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) % 6) * 60); })()"
    J(p, "buka_tab('koleksi')"); W(p, 1300); cek('Inventory punya baris terpisah', J(p, "[...document.querySelectorAll('.tas-r')].map((x) => x.dataset.b).slice(0, 5).join()") == 'tema,tiket,gen,hewan,kartu'); cek('enam tema, yang belum dimiliki bergembok', J(p, "document.querySelectorAll('.tas-r[data-b=\"tema\"] .tas-u').length") == 6 and J(p, "document.querySelectorAll('.tas-r[data-b=\"tema\"] .tma-k').length") == 4, J(p, "TEMAS.map((t) => temaAda(t.id))"))
    p.click('.tas-u >> nth=1'); W(p, 1300); cek('tema dipakai dengan satu ketukan dan tersimpan', J(p, "document.body.dataset.tema === 'emas' && PROFIL().tema === 'emas'"))
    p.click('.tas-u >> nth=0'); W(p, 1300); cek('bisa kembali ke hijau', J(p, "document.body.dataset.tema === 'zamrud' && PROFIL().tema === 'zamrud'"))
    J(p, "document.querySelectorAll('.tas-u')[2].click()"); W(p, 900); cek('tema terkunci tidak terpasang, tapi dijelaskan', J(p, "PROFIL().tema === 'zamrud' && !!document.querySelector('.tm-d[open]')")); kembali(p); W(p, 400)
    J(p, "Object.assign(GX.arcade, {xp: 9000}); dash.segar()"); W(p, 500); buruk = []
    for t in ('zamrud', 'emas', 'biru', 'safir', 'putih', 'merah'):
        J(p, f"PROFIL().tema = '{t}'; pakaiTema()"); L = []
        for h in ('beranda', 'agen', 'akademi', 'arcade', 'risiko', 'peringkat', 'market', 'profil'): J(p, f"buka_tab('{h}')"); W(p, 1150); L.append(J(p, RONA))
        beda = max(min(abs(a - c), 360 - abs(a - c)) for a in L for c in L)
        if beda > 16: buruk.append([t, L])
    cek('warna dasar tiap tema sama di semua tab', not buruk, buruk); cek('hijau untuk naik tidak ikut berubah', J(p, "(() => { const i = document.createElement('div'), h = []; i.className = 'jp plus'; i.innerHTML = '<strong>1</strong>'; document.querySelector('.gx-in').append(i); ['zamrud', 'merah', 'biru'].forEach((t) => { document.body.dataset.tema = t; h.push(getComputedStyle(i.firstChild).color); }); i.remove(); return [...new Set(h)].join('|'); })()") == 'rgb(43, 212, 145)')
    J(p, "PROFIL().tema = 'zamrud'; pakaiTema(); buka_tab('akademi')"); W(p, 900); u = J(p, "(() => { const a = document.querySelector('.mkt-f').getBoundingClientRect(), b = document.querySelector('.suara-f').getBoundingClientRect(); return [a.bottom, b.top, a.width]; })()"); cek('tombol Market kecil tepat di atas tombol suara', u[0] <= u[1] and u[1] - u[0] < 24 and u[2] < 60, u)
    p.click('.mkt-f'); W(p, 1300); cek('tombol Market membuka Market dan penjaganya', J(p, "kiniTab === 'market' && !!document.querySelector('.mk-hk .kpr') && document.querySelector('.mkt-f').getAttribute('aria-pressed') === 'true'")); p.click('.mkt-f'); W(p, 900); cek('ditekan lagi kembali ke halaman semula', J(p, 'kiniTab') == 'akademi')
    J(p, "buka_tab('profil')"); W(p, 1500); p.click('.kp-tas'); W(p, 900); cek('tas di kartu pemain membuka Inventory', J(p, 'kiniTab') == 'koleksi'); cek('tidak ada galat di tema dan Inventory', not p.galat, p.galat); p.context.close()
    b.close()

print(f'{sum(hasil)} dari {len(hasil)} lolos')
peta = subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dunia.py')]).returncode  # peta tujuh dunia
sys.exit(0 if all(hasil) and not peta else 1)
