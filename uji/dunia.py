"""Uji Peta Pelajaran tujuh dunia di ukuran HP dan laptop. Server sungguhan tidak disentuh: semua permintaan keluar diblokir.
Jalankan: pip install playwright && playwright install chromium && python uji/dunia.py"""
import functools, http.server, json, os, sys, threading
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
    print('OK   ' if ok else 'GAGAL', nama, '' if ok else ket, flush=True)


URUT = 'forex pair pip spread leverage margin candle waktu tren sr struktur ema rsi macd fib aksi sl tp rr ukuran dd takut serakah fomo dendam disiplin fundamental dolar bunga kalender volatil strategi'.split()
J, W = (lambda p, s, *a: p.evaluate(s, *a)), (lambda p, ms: p.wait_for_timeout(ms))
KINI = 'PETA.kini()'
DIAM = "(() => { const k = PETA.kini(); return [k.cx, k.cy, k.s].map((x) => +x.toFixed(3)).join() })()"


def tenang(p, maks=9000):
    a = None
    for _ in range(maks // 250):
        W(p, 250); b = J(p, DIAM)
        if a == b: return
        a = b


with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox'])

    def buka(hp=True, selesai=0, bahasa='id', mulai=0, ukuran=None, hemat=False):
        w, h = ukuran or ((390, 844) if hp else (1440, 900))
        c = b.new_context(viewport={'width': w, 'height': h}, has_touch=hp, is_mobile=hp, locale='id-ID', timezone_id='Asia/Jakarta', reduced_motion='reduce' if hemat else 'no-preference')
        c.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://127.0.0.1') else r.abort())
        p = c.new_page(); p.galat, p.hilang, p.muat = [], [], []
        p.on('pageerror', lambda e: p.galat.append(str(e)[:200])); p.on('response', lambda r: (p.hilang.append(r.url) if r.status == 404 else None, p.muat.append(r.url) if '/img/dunia/' in r.url else None))
        # progres lama, ditulis dengan bentuk yang sudah dipakai sejak sebelum peta ini ada
        data = {'hafal': {}, 'kelas': {}, 'modul': {k: {'t': 1766000000000 + i, 'n': 3} for i, k in enumerate(URUT[:selesai])}}
        p.add_init_script("if (!localStorage.getItem('gx-dok-belajar')) localStorage.setItem('gx-dok-belajar', %s); localStorage.setItem('gx-kualitas', '\"high\"');" % json.dumps(json.dumps(data)))
        p.goto(ALAMAT + ('?lang=en' if bahasa == 'en' else '')); p.wait_for_function("typeof GX !== 'undefined' && GX.termuat", timeout=30000); W(p, 500)
        J(p, "(m) => { Object.assign(PROFIL(), {onboard: Date.now(), mulai: m}); document.querySelectorAll('.sambut, .sbt').forEach((e) => e.remove()); document.querySelector('.gx-in').inert = false; GX.arcade.main = {kuis: 1}; GX.arcade.xp = 300; simpanProfil(); }", mulai)
        return p, data

    st = lambda p: J(p, "[...document.querySelectorAll('.plj')].map((x) => ['beres', 'kini', 'bisa', 'mati'].find((k) => x.classList.contains(k)))")

    # 1. progres lama tetap utuh, dan urutannya sama
    p, data = buka(True, 7); J(p, "buka_tab('akademi')"); W(p, 700)
    cek('peta memuat 32 pelajaran, 7 dunia, dan 1 gerbang', J(p, "[document.querySelectorAll('.plj').length, document.querySelectorAll('.lam').length, document.querySelectorAll('.grb').length].join()") == '32,7,1')
    cek('urutan pelajaran tidak berubah', J(p, 'MODUL.map((m) => m.id)') == URUT); cek('tujuh dunia mencakup semua pelajaran tanpa bolong', J(p, 'REALM.flatMap((d) => MODUL.slice(d.dari, d.sampai).map((m) => m.id))') == URUT)
    tenang(p); cek('progres lama terbaca: 7 selesai, pelajaran ke-8 sekarang, sisanya terkunci', st(p) == ['beres'] * 7 + ['kini'] + ['mati'] * 24, st(p)); cek('data progres tidak diubah oleh peta', J(p, 'BELAJAR().modul') == data['modul'])
    cek('kamera berhenti di dunia pemain', J(p, KINI)['dl'] == 1 and J(p, "document.querySelector('.p7-n b').textContent") == "The Knight's Order", J(p, KINI))
    LIHAT = "(s) => { const e = document.querySelector(s).getBoundingClientRect(), p = document.querySelector('.p7-p').getBoundingClientRect(), k = document.querySelector('.p7-k').getBoundingClientRect(); return e.left >= p.left && e.right <= p.right && e.top >= p.top && e.bottom <= k.top + 2; }"
    cek('posisi pemain terlihat di layar HP', J(p, LIHAT, '.plj.kini > span'))
    awal = [u.split('/img/dunia/')[1] for u in p.muat]; cek('HP memakai gambar kecil, bukan ubin besar', 'peta/dasar-768.webp' in awal and not any(u.startswith('peta/u-') for u in awal), awal); cek('ubin dimuat hanya di sekitar layar', 0 < sum(u.startswith('peta/s-') for u in awal) < 16, awal); cek('latar besar tidak dimuat di awal', not any('latar' in u for u in awal), awal)

    # 2. ketuk penanda
    J(p, "document.querySelectorAll('.plj')[9].click()"); tenang(p); cek('pelajaran terkunci hanya menjelaskan syaratnya', J(p, "!ruang && document.querySelector('.p7-k .p7-kh').textContent.includes('Selesaikan dulu: Timeframe')"), J(p, "document.querySelector('.p7-k').textContent"))
    cek('penanda yang dipilih tidak tertutup kartu', J(p, LIHAT, '.plj.dipilih > span')); p.click('.p7-ka .pill'); tenang(p); cek('tombolnya membawa ke pelajaran sekarang', J(p, "document.querySelector('.plj.dipilih') === document.querySelector('.plj.kini')"))
    p.click('.p7-x'); W(p, 300); cek('kartu bisa ditutup', J(p, "document.querySelector('.p7-k').classList.contains('siap')")); J(p, "document.querySelectorAll('.lam')[4].click()"); tenang(p)
    cek('lambang dunia membuka isinya', J(p, "document.querySelectorAll('.p7-kl li').length") == 5 and 'The Lunar Frontier' in J(p, "document.querySelector('.p7-k').textContent")); cek('gambar dunia baru dimuat saat dibuka', any('5-bulan/latar-hp' in u for u in p.muat)); J(p, 'PETA.kartu(null)')

    # 3. geser, cubit, dan perbesar dengan jari
    J(p, 'PETA.keTitik(12)'); tenang(p); k0 = J(p, KINI); kt = p.locator('.p7-p').bounding_box(); cdp = p.context.new_cdp_session(p); X, Y = kt['x'] + 120, kt['y'] + 150
    T = lambda j, *P: cdp.send('Input.dispatchTouchEvent', {'type': j, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(P)]})
    T('touchStart', (X, Y))
    for i in range(1, 9): T('touchMove', (X + i * 12, Y)); W(p, 16)
    T('touchEnd'); W(p, 900); k1 = J(p, KINI); cek('peta bisa digeser dengan jari', k1["cx"] < k0["cx"] - 40, [k0['cx'], k1['cx']]); cek('menggeser tidak membuka kartu', k1['pilih'] is None)
    T('touchStart', (X, Y), (X + 60, Y))
    for i in range(1, 9): T('touchMove', (X - i * 5, Y), (X + 60 + i * 9, Y)); W(p, 16)
    T('touchEnd'); W(p, 500); k2 = J(p, KINI); cek('cubitan dua jari memperbesar', k2['s'] > k1['s'] * 1.25, [k1['s'], k2['s']])
    for _ in range(9): J(p, "document.querySelectorAll('.p7-z button')[1].click()"); W(p, 380)
    k3 = J(p, KINI); cek('tombol kurang berhenti di batas dan tidak ada tepi kosong', abs(k3['s'] - max(k3['vw'] / 1536, k3['vh'] / 1024)) < .002 and J(p, "document.querySelectorAll('.p7-z button')[1].disabled"), k3); cek('dari jauh, penanda jadi titik dan lambang dunia tetap terlihat', J(p, "document.querySelector('.p7-p').classList.contains('jauh') && getComputedStyle(document.querySelector('.plj.mati > span')).width === '16px'"))
    p.click('.p7-z button >> nth=2'); tenang(p); cek('tombol posisiku kembali ke pemain', J(p, LIHAT, '.plj.kini > span'))

    # 4. layar penuh dan tombol Back
    p.click('.p7-z button >> nth=3'); W(p, 700); cek('layar penuh menutup seluruh layar', J(p, "(() => { const r = document.querySelector('.p7.penuh').getBoundingClientRect(); return r.width === innerWidth && r.height === innerHeight; })()")); J(p, 'history.back()'); W(p, 700); cek('Back menutup layar penuh, tetap di peta', J(p, "!PETA.penuh() && kiniTab === 'akademi' && document.querySelector('[data-draw=dunia] > .p7') !== null"))

    # 5. selesai satu pelajaran terakhir di sebuah dunia: jalan menyala, kabut terangkat, dunia baru terbuka
    J(p, "MODUL.slice(7, 10).forEach((m) => { BELAJAR().modul[m.id] = {t: Date.now(), n: 3}; }); simpanBelajar(); dash.segar()"); tenang(p, 12000); cek('dunia ketiga masih berkabut', J(p, "!document.querySelectorAll('.p7-kb')[1].classList.contains('buka')"))
    J(p, "document.querySelector('.plj.kini').click()"); tenang(p); p.click('.p7-ka .pill'); W(p, 900); cek('tombol Lanjut membuka pelajarannya', J(p, "!!ruang && document.querySelector('.ruang') !== null")); J(p, "selesaikanModul(MODUL[10], 3, null, true); dash.segar()"); W(p, 600); cek('peta menunggu selama pelajaran terbuka', st(p)[10] == 'kini')
    J(p, "tutupRuang(); buka_tab('akademi')"); W(p, 1500); tenang(p, 14000); W(p, 500); cek('pulang dari pelajaran: dunia ketiga terbuka', st(p)[10:12] == ['beres', 'kini'] and J(p, "document.querySelectorAll('.p7-kb')[1].classList.contains('buka')"), st(p)); cek('kartu dunia baru muncul sendiri', 'The Steamworks Era' in J(p, "document.querySelector('.p7-k').textContent"), J(p, "document.querySelector('.p7-k').textContent"))
    cek('garis emas sampai ke pelajaran sekarang', J(p, "(() => { const L = document.querySelector('.p7-j .jl'), q = L.getPointAtLength(L.getTotalLength()), t = JALUR7.find((x) => x[2] === 11); return Math.hypot(q.x - t[0], q.y - t[1]); })()") < 2)

    # 6. tampilan daftar
    J(p, 'PETA.kartu(null)'); p.click('.p7-sg button >> nth=1'); W(p, 700); cek('daftar memuat tujuh dunia dan 32 pelajaran', J(p, "[document.querySelectorAll('.p7-d').length, document.querySelectorAll('.p7-d li button').length].join()") == '7,32'); J(p, "document.querySelectorAll('.p7-d li button')[20].click()"); W(p, 400); cek('pelajaran terkunci di daftar tidak terbuka', J(p, '!ruang')); J(p, "document.querySelector('.p7-d li .kini').click()"); W(p, 900); cek('pelajaran sekarang terbuka dari daftar', J(p, "!!ruang || kiniTab !== 'akademi' || !!document.querySelector('.ruang, dialog[open]')"))
    cek('tidak ada galat dan gambar hilang di HP', not p.galat and not p.hilang, [p.galat, p.hilang]); p.context.close()

    # 7. laptop: roda, tetikus, papan ketik, semua selesai
    p, _ = buka(False, 32); J(p, "buka_tab('akademi')"); W(p, 900); tenang(p); cek('semua selesai: gerbang terbuka', J(p, "document.querySelector('.grb').classList.contains('beres') && document.querySelector('.p7-k .pill').textContent === 'Masuk'")); cek('laptop memakai gambar tajam', any('peta/u-' in u for u in p.muat) and not any('peta/s-' in u for u in p.muat))
    J(p, 'PETA.keDunia(3)'); tenang(p); kt = p.locator('.p7-p').bounding_box(); X, Y = kt['x'] + kt['width'] / 2, kt['y'] + kt['height'] / 2; k0 = J(p, KINI); p.mouse.move(X, Y); p.mouse.wheel(0, -240); W(p, 400); cek('roda biasa tidak membajak gulir halaman', abs(J(p, KINI)['s'] - k0['s']) < 1e-6)
    J(p, 'scrollTo(0, 0)'); p.keyboard.down('Control'); p.mouse.wheel(0, 200); W(p, 100); p.mouse.wheel(0, 200); p.keyboard.up('Control'); W(p, 500); k1 = J(p, KINI); cek('Ctrl dan roda mengubah ukuran peta', k1['s'] < k0['s'] * .9, [k0['s'], k1['s']])
    p.mouse.move(X, Y); p.mouse.down(); p.mouse.move(X - 90, Y - 40, steps=8); p.mouse.move(X - 160, Y - 60, steps=6); p.mouse.up(); W(p, 900); k2 = J(p, KINI); cek('peta bisa ditarik dengan tetikus', k2['cx'] > k1['cx'] + 40 or k2['cy'] > k1['cy'] + 10, [k1, k2])
    J(p, 'PETA.keDunia(0)'); tenang(p); J(p, "document.querySelector('.p7-p').focus()"); p.keyboard.press('ArrowRight'); W(p, 400); k3 = J(p, KINI); p.keyboard.press('+'); W(p, 500); cek('panah dan tombol plus bekerja di papan ketik', J(p, KINI)['s'] > k3['s'] * 1.1); p.keyboard.press('Tab'); p.keyboard.press('Tab'); W(p, 500); cek('penanda bisa dicapai dengan Tab', J(p, "document.activeElement.classList.contains('p7-t')"), J(p, 'document.activeElement.className')); p.keyboard.press('Enter'); tenang(p); cek('Enter membuka kartu', J(p, KINI)['pilih'] is not None); p.keyboard.press('Escape'); W(p, 300); cek('Escape menutup kartu', J(p, KINI)['pilih'] is None)
    for i in range(7): J(p, f'PETA.keDunia({i})'); tenang(p)
    ada = {u.split('?')[0].split('/')[-1] for u in p.muat if 'peta/u-' in u}; cek('ubin baru dimuat saat dikunjungi', 12 <= len(ada) <= 24, len(ada)); cek('nama dunia di kepala mengikuti', J(p, "document.querySelector('.p7-n b').textContent") == 'The Infinity Protocol')
    J(p, "document.querySelector('.grb').click()"); tenang(p); p.click('.p7-ka .pill'); W(p, 1500); cek('Gerbang Emas masuk ke Arena Emas', J(p, "kiniTab === 'arcade' && !document.getElementById('panggung').hidden"), J(p, 'kiniTab')); cek('tidak ada galat dan gambar hilang di laptop', not p.galat and not p.hilang, [p.galat, p.hilang]); p.context.close()

    # 8. mulai dari level lain, gerak dikurangi, bahasa Inggris, dan semua ukuran
    p, _ = buka(True, 0, mulai=2, hemat=True); J(p, "buka_tab('akademi')"); W(p, 900); s = st(p); cek('pemain yang mulai di level 3 langsung berada di dunia ketiga', s[11] == 'kini' and s[12] == 'mati' and J(p, KINI)['dl'] == 2, [s, J(p, KINI)]); cek('gerak dikurangi: tidak ada animasi berulang', J(p, "document.querySelector('.p7').getAnimations({subtree: true}).filter((a) => a.effect.getComputedTiming().iterations === Infinity).length") == 0); p.context.close()
    p, _ = buka(True, 3, bahasa='en'); J(p, "buka_tab('akademi')"); W(p, 700); tenang(p); teks = J(p, "document.getElementById('akademi').innerText"); J(p, "document.querySelectorAll('.lam')[2].click()"); tenang(p); teks += J(p, "document.querySelector('.p7-k').innerText"); J(p, "document.querySelector('.grb').click()"); tenang(p); teks += J(p, "document.querySelector('.p7-k').innerText + [...document.querySelectorAll('.p7 [aria-label]')].map((x) => x.getAttribute('aria-label')).join(' ')")
    sisa = [w for w in (' dan ', 'Pelajaran', 'pelajaran', 'Dunia', 'Terkunci', 'terkunci', 'Selesai', 'Kamu', 'Lanjut', 'Mulai', 'Peta', 'Daftar', 'Gerbang', 'Perbesar', 'Geser') if w in teks]; cek('versi Inggris tidak menyisakan bahasa Indonesia', not sisa, sisa); p.context.close()
    for w, h, hp in ((320, 640, True), (360, 740, True), (430, 932, True), (844, 390, True), (820, 1180, True), (1024, 768, False), (1920, 1080, False)):
        p, _ = buka(hp, 5, ukuran=(w, h)); J(p, "buka_tab('akademi')"); W(p, 700); tenang(p); u = J(p, "(() => { const r = document.querySelector('.p7-p').getBoundingClientRect(); return [document.documentElement.scrollWidth - innerWidth, Math.round(r.width), Math.round(r.height), document.querySelector('.p7-k').getBoundingClientRect().right <= r.right + 1]; })()"); cek(f'pas di layar {w}x{h}', u[0] <= 0 and u[1] > 250 and u[2] >= 380 and u[3] and not p.galat, [u, p.galat]); p.context.close()
    b.close()

print(f'{sum(hasil)} dari {len(hasil)} lolos')
sys.exit(0 if all(hasil) else 1)
