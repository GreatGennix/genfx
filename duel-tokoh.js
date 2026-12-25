// Market Roulette, empat lawan. Tiap lawan mewakili satu kebiasaan trading yang harus dihindari. Semua kalimatnya ada di sini.
const DT = {
  fomo: {n: 'Annoying', s: 'FOMO', g: 'The Noise Trader', w: '#FFD42E', w2: '#1FC77E', mata: null, nada: [520, 'square', 1.2], lengan: .5,
    obat: 'Obat FOMO: tunggu setup-mu. Kesempatan baru selalu datang lagi.',
    k: {
      mulai: ['Masih mikir? Lah, gue aja udah cuan dari tadi!', 'Kebanyakan mikir, bro! Gas aja!'],
      besar: ['BOOM! Itu akibat masuk pas harga sudah di pucuk!', 'Sakit? Makanya jangan beli gara-gara grup sebelah!', 'Hahaha! Entry telat, rugi tepat waktu!', 'Itu tadi analisis atau tebak-tebakan, bro?', 'Akunmu merah banget. Cocok buat Natalan!'],
      kena: ['Kena! Cepat itu gratis, mikir itu mahal!', 'Segini doang? Baru pemanasan!', 'Lihat? Yang gercep yang dapat!'],
      kosong: ['Eh, kok zonk? Lag nih pasti!', 'Santai, itu cuma gimmick!'],
      zonk: ['ZONK! Kosong, persis kayak analisismu!', 'Hahaha! Itu tadi sinyal dari mana?', 'Buru-buru sih! Eh, itu kan gayaku!'],
      luka: ['Aduh! Hoki doang itu!', 'Hei, curang! Kamu nunggu ya?', 'Oke, oke, itu lumayan.'],
      lukaB: ['WOI! Siapa yang ngajarin kamu sabar?!', 'Gila, itu entry yang rapi. Gue benci!'],
      tahan: ['Nunggu? Keburu terbang harganya!', 'Yah, dia bengong. Seru amat!'],
      skill: ['Pakai alat bantu? Gue pakai feeling!', 'Hitung terus, kapan masuknya?'],
      unik: ['Sekali nggak cukup! Masuk lagi, masuk lagi!', 'Overtrade? Itu gaya hidup, bro!'],
      menang: ['Makasih donasinya! Besok FOMO lagi ya!', 'Sudah kubilang, jangan ikut-ikutan!'], kalah: ['Hah?! Gue kalah sama orang yang sabar?', 'Oke, kamu menang. Tapi gue tetap paling berisik!']
    }},
  naif: {n: 'Innocent', s: 'Naivety', g: 'The Sweet Trap', w: '#FF8FC4', w2: '#FF3B6B', mata: null, nada: [880, 'sine', 1.05], lengan: .5,
    obat: 'Obat naif: cek dulu, baru percaya. Tidak ada harga yang pasti naik terus.',
    k: {
      mulai: ['Aduh, seriusan? Ini pasti naik terus, kan?', 'Yuk, ALL IN! Hehe... hehe...'],
      besar: ['Ups! Maaf ya, tadi kamu percaya aku sih.', 'Loh, kok sakit? Katanya pasti untung?', 'Hehe... kamu nggak baca risikonya, ya?', 'Kasihan. Semua uangnya di satu tempat, ya?', 'Aku cuma bilang "pasti naik". Kamu yang percaya.'],
      kena: ['Eh, kena ya? Aku nggak sengaja, kok!', 'Hihi, lucu ya angkanya merah semua!', 'Tenang, nanti juga naik lagi. Mungkin.'],
      kosong: ['Yah, kosong. Tapi katanya pasti isi?', 'Hmm? Kok nggak bunyi?'],
      zonk: ['Kosong! Tapi kamu tadi yakin banget, ya?', 'Hihi, peluangnya tertulis, lho.', 'Yah... padahal aku sudah siap sakit.'],
      luka: ['Aduh! Kok kamu tega sama aku?', 'Sakit... Aku kan cuma nanya!', 'Kamu ngecek dulu, ya? Nggak seru.'],
      lukaB: ['Kamu... nggak percaya aku lagi?', 'AW! Itu bukan cara main sama teman!'],
      tahan: ['Kok diam? Ayo dong, percaya aja!', 'Ragu? Kan sudah aku bilang pasti!'],
      skill: ['Ngecek lagi? Kamu nggak percaya, ya?', 'Buat apa hitung risiko? Kan pasti naik!'],
      unik: ['Hehe... hehe... HAHAHA! Sudah, main baiknya sampai sini.', 'Kamu kira aku polos? Manis sekali.'],
      menang: ['Makasih sudah percaya. Hehe... hehe...', 'Lain kali baca dulu ya, sayangnya sudah telat.'], kalah: ['Hah? Kamu benar-benar ngecek semuanya?', 'Baiklah... Kali ini kamu tidak tertipu.']
    }},
  grit: {n: 'Grit', s: 'Greed', g: 'The Red Vampire', w: '#FF4A55', w2: '#D8A23A', mata: [[371, 171], [545, 222]], nada: [196, 'triangle', .96], lengan: .5,
    obat: 'Obat serakah: tentukan target untung sebelum masuk, lalu patuhi.',
    k: {
      mulai: ['Cuma segitu? Profit lebih gede ada di depan mata...', 'Jangan berhenti sekarang. Tambah lagi...'],
      besar: ['Lezat. Rasanya seperti margin call.', 'Tadi sudah untung, kan? Kenapa tidak keluar?', 'Serakahmu yang menekan tombolnya. Aku cuma minum.', 'Terima kasih. Lot besarmu mengenyangkan.', 'Sedikit lagi, katamu. Itu kalimat favoritku.'],
      kena: ['Hmm. Manis, seperti untung yang tidak diambil.', 'Terus pegang. Aku masih haus.', 'Satu tegukan lagi.'],
      kosong: ['Gelas kosong. Tidak apa, malam masih panjang.', 'Sabar. Mangsaku tidak ke mana-mana.'],
      zonk: ['Kosong. Kau membayar untuk harapan.', 'Meleset. Biasanya kau tambah lot sesudah ini.', 'Udara. Aku minum yang lain saja.'],
      luka: ['Berani juga. Tapi kau pasti mau lebih.', 'Kau ambil untung? Membosankan.', 'Luka kecil. Aku bisa minum lagi.'],
      lukaB: ['Kau... tahu kapan harus berhenti?!', 'Jubahku! Itu lebih mahal dari akunmu!'],
      tahan: ['Menunggu? Padahal untungnya di depan mata.', 'Kau menahan diri. Menjengkelkan.'],
      skill: ['Rencana? Aku lebih suka nafsu.', 'Stop loss itu untuk yang takut kaya.'],
      unik: ['Untungmu, sekarang jadi untungku.', 'Ah... segar kembali.'],
      menang: ['Kau hampir kaya. Hampir.', 'Datang lagi saat kau merasa kurang.'], kalah: ['Mustahil. Kau pergi saat sudah cukup?', 'Cukup... kata itu menyakitiku.']
    }},
  void: {n: 'Void', s: 'Revenge', g: 'The Black Devil', w: '#FF2A2A', w2: '#8A1020', mata: [[350, 482], [492, 478]], nada: [104, 'sawtooth', .9], lengan: .5,
    obat: 'Obat balas dendam: habis rugi, berhenti dulu. Market tidak punya urusan pribadi denganmu.',
    k: {
      mulai: ['Kamu meremehkan market... Sekarang giliran market membalasmu.', 'Setiap kesalahan ada tagihannya.'],
      besar: ['Rugi sekali, lalu lot kamu gandakan. Aku hafal polanya.', 'Kamu tidak trading. Kamu cuma marah.', 'Rasakan. Itu bunga dari dendammu sendiri.', 'Market tidak kenal kamu. Aku kenal.', 'Kamu mau balik modal? Aku mau semuanya.'],
      kena: ['Satu.', 'Kesalahan kecil, bayar kecil.', 'Aku belum selesai.'],
      kosong: ['Kamu beruntung. Sekali.', 'Tunggu saja.'],
      zonk: ['Kosong. Seperti alasanmu.', 'Kamu menembak karena kesal, bukan karena yakin.', 'Sia-sia.'],
      luka: ['Aku ingat itu.', 'Pukul lagi. Tambah hutangmu.', 'Bagus. Sekarang giliranku.'],
      lukaB: ['Itu... akan kubalas dua kali.', 'Kamu akan menyesali angka itu.'],
      tahan: ['Kamu berhenti dulu? Tidak banyak yang bisa.', 'Diam tidak menghapus hutang.'],
      skill: ['Persiapan. Akhirnya kamu belajar.', 'Alat tidak menolong orang yang panas.'],
      unik: ['Dendam terisi.', 'Sekarang lebih sakit.'],
      menang: ['Pulang. Jangan balas malam ini.', 'Dendammu selesai di sini. Akunmu juga.'], kalah: ['Kamu tidak terpancing... Pergilah.', 'Tanpa amarahmu, aku tidak punya tenaga.']
    }}
};
// kalimat tidak pernah sama dua kali berturut-turut
const DT_INGAT = {}; const kataDT = (id, jenis) => { const L = DT[id].k[jenis], k = `${id}${jenis}`; let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === DT_INGAT[k]) i = (i + 1) % L.length; DT_INGAT[k] = i; return L[i]; };
// lawan berikutnya: keempatnya bergiliran dalam urutan acak, dan tidak pernah sama dua kali berturut-turut
function lawanBaru() { let L = ingat.baca('gx-duel-antre', []).filter((x) => DT[x]); const akhir = ingat.baca('gx-duel-akhir', null); if (!L.length) { L = DU_TOKOH.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); if (L[0] === akhir) L.push(L.shift()); } const t = L.shift(); ingat.tulis('gx-duel-antre', L); ingat.tulis('gx-duel-akhir', t); return t; }

// sembilan tempat duel
const DA = [
  ['forex', 'Forex Room', 'Ruang mata uang', '#3BE8A8'], ['crypto', 'Crypto Core', 'Server kripto', '#9B6BFF'], ['saham', 'Stock Exchange', 'Lantai bursa saham', '#FFD27A'], ['obligasi', 'Bond Hall', 'Gedung obligasi negara', '#8FB4FF'], ['uang', 'Cash Vault', 'Brankas uang dan emas', '#FFB84A'],
  ['langit', 'Above the Clouds', 'Di atas awan', '#FF9A6A'], ['dubai', 'Dubai Nights', 'Dubai saat senja', '#FF7BA8'], ['gedung', 'Skyscraper Roof', 'Atap gedung tinggi', '#6FB6FF'], ['kantor', 'Corner Office', 'Kantor lantai atas', '#FFCF8A']
];
const daCari = (id) => DA.find((a) => a[0] === id) || DA[0];
// gambar dimuat saat dibutuhkan saja, dan disimpan supaya duel berikutnya langsung tampil
const DG = {}, muatDG = (n) => DG[n] || (DG[n] = new Promise((ya) => { const i = new Image(); i.decoding = 'async'; i.onload = () => { DG[n].i = i; ya(i); }; i.onerror = () => { delete DG[n]; ya(null); }; i.src = `img/duel/${n}.webp`; })), gbDG = (n) => { const p = DG[n]; return p && p.i || (muatDG(n), null); };
