// Nama yang dipamerkan memakai bahasa Inggris, artinya selalu ditulis dalam bahasa Indonesia.
const ARTI = {
  r1: 'Baru masuk pasar, siap belajar.', r2: 'Mulai bisa mengikuti jejak candle.', r3: 'Jeli melihat gerakan kecil harga.', r4: 'Tahu ke mana arus harga mengalir.', r5: 'Paham biaya, jadi tidak asal masuk.',
  r6: 'Menjaga modal dengan stop loss.', r7: 'Meracik rencana sebelum bertindak.', r8: 'Ikut arah tren, tidak melawannya.', r9: 'Sabar menunggu momen yang tepat.', r10: 'Merancang risiko sampai rapi.',
  r11: 'Tetap tenang saat pasar sedang liar.', r12: 'Hafal jam ramai dan jam sepi pasar.', r13: 'Mengerti di mana uang besar berkumpul.', r14: 'Menunggu adalah senjatanya.', r15: 'Puncak perjalanan belajar emas.',
  k0: 'Menyalakan api belajar.', k1: 'Chart sudah jinak di tangannya.', k2: 'Memecahkan sandi pasar satu per satu.', k3: 'Tidak pernah berhenti mengasah diri.', k4: 'Tiga puluh kartu sudah di tangannya.',
  m1: 'Menambang ilmu sejak fajar.', m2: 'Pemegang kunci brankas modal.', m3: 'Melewati badai emas dengan tenang.', m4: 'Sampai ke batu Emerald di Season 1.',
  p1: 'Berlari di depan bersama banteng api.', p2: 'Anggota klub permata merah.'
};
const ARTI_BN = {tembaga: 'Tembaga yang ditempa', raksa: 'Air raksa yang mengalir', lantakan: 'Tumpukan emas batangan', rimba: 'Hutan zamrud', kutub: 'Dinginnya Kutub Utara', bara: 'Bara yang baru menyala', aurora: 'Cahaya kutub dari candle', badai: 'Badai serbuk emas', prisma: 'Cahaya yang terurai', supernova: 'Ledakan bintang', kawung: 'Batik kawung berwarna emas', neon: 'Kota di malam hari', galaksi: 'Pusaran bintang', bullrun: 'Orang-orang menyambut api', rubi: 'Potongan permata merah'};
const ARTI_BK = {polos: 'Tanpa bingkai', perak: 'Bingkai perak', emas: 'Bingkai emas', zamrud: 'Bingkai zamrud', berlian: 'Bingkai berlian'};
const artiNick = (r) => { if (NICKX[r.nk]) return ARTI[r.nk]; const id = NICKM[r.nk] && (r.lv || 0) >= lvItem('nick', r.nk) ? r.nk : /^k[0-4]$/.test(r.nk || '') ? r.nk : `r${Math.min(rankDari(r.x).no, +(/^r(\d{1,2})$/.exec(r.nk || '') || [0, 99])[1] || 1)}`; return ARTI[id] || ''; };
