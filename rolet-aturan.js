// Market Roulette, aturan dan angka. Semua yang menentukan keseimbangan ada di berkas ini, jadi mengubah tingkat kesulitan tidak perlu menyentuh mesin atau tampilannya.
const RO = {
  hp: 100, giliranRonde: 5, tangan: 3, tamengKedua: true, tanganMaks: 4, bantuan: 1, pulihMaks: 80, sekaliMaks: 60, bolehTumpuk: false, jaga: .2, panasMulai: 5, panas: .25,
  // tiga senjata energi: tidak ada yang selalu paling kuat, bedanya di cara memakainya
  senjata: {
    volt: {n: 'Volt Shotgun', s: 'Ganas di akhir duel', p: 'High Impact', t: 'Pukulan listrik. Makin ganas saat HP lawan tinggal sedikit.', isi: 4, kuat: 25, tembus: 0, jeda: 0, kedua: 1, habisi: {batas: 40, tambah: 8}, jurus: 'Finisher: +8 damage kalau HP lawan 40 ke bawah. Double Ammo-nya paling kuat.'},
    revolver: {n: 'Market Revolver', s: 'Paling gampang', p: 'Balanced', t: 'Isi paling banyak, dan bisa mengintip pasar.', isi: 6, kuat: 20, tembus: 0, jeda: 0, kedua: .7, scanGratis: true, terbaca: 1, jurus: 'Market Scan gratis, dan damage +1 setelah pasar terbaca.'},
    laser: {n: 'XAU Laser', s: 'Sakit, tapi pelan', p: 'Precision', t: 'Satu tembakan besar, lalu harus mengisi daya.', isi: 3, kuat: 35, tembus: .5, jeda: 1, kedua: .7, kunci: {tambah: 8, tembus: 1}, jurus: 'Menembus separuh perisai. Target Lock: tembakan berikutnya +8, menembus penuh, dan kamu ikut berlindung.'}
  },
  // enam peluru pasar
  peluru: {
    bull: {n: 'Bullish Round', t: 'Damage biasa.', kali: 1, w: '#2BD491'}, bear: {n: 'Bearish Round', t: 'Damage biasa. Pukulan berikutnya ke lawan 20% lebih sakit.', kali: 1, lemah: .2, w: '#F0665C'},
    vola: {n: 'Volatility Round', t: 'Damage acak, dari 40% sampai 170%.', min: .4, maks: 1.7, w: '#A98BE8'}, kosong: {n: 'Liquidity Blank', t: 'Tidak ada damage. Gantinya, kamu tahu peluru berikutnya dan serangan ke kamu berkurang 20%.', kali: 0, w: '#8FB3A6'},
    emas: {n: 'Golden Round', t: 'Damage satu setengah kali, plus bonus skor.', kali: 1.5, skor: 60, w: '#FFD95A'}, crash: {n: 'Crash Round', t: 'Damage hampir dua kali. Ada peluang 35% kamu ikut kena 15.', kali: 1.9, balik: .35, sakit: 15, w: '#FF8A2E'}
  },
  // kondisi pasar menentukan isi stok yang dibagikan tiap ronde. Stok ini diketahui kedua pihak, urutannya tidak
  pasar: {
    tenang: {n: 'Calm Market', t: 'Banyak peluru biasa. Jarang ada kejutan.', stok: {bull: 4, bear: 2, vola: 1, kosong: 4, emas: 1, crash: 0}},
    tren: {n: 'Trending Market', t: 'Peluru kuat lebih banyak, peluru kosong lebih sedikit.', stok: {bull: 4, bear: 2, vola: 1, kosong: 3, emas: 1, crash: 1}},
    gejolak: {n: 'Volatile Market', t: 'Damage susah ditebak, dan peluru kosong lebih banyak.', stok: {bull: 1, bear: 2, vola: 3, kosong: 4, emas: 1, crash: 1}}
  },
  item: {
    da: {n: 'Double Ammo', s: '2 peluru', g: 'a', t: 'Tembakan berikutnya memakai dua peluru sekaligus.', j: 1}, dd: {n: 'Double Damage', s: 'Damage ×2', g: 'a', t: 'Damage tembakan berikutnya dua kali. Kalau pelurunya kosong, item ini hangus.', j: 1, kali: 2},
    pulih: {n: 'Market Recovery', s: '+25 HP', g: 'b', t: 'HP bertambah 25.', j: 1, hp: 25}, sabot: {n: 'Market Sabotage', s: 'Kunci lawan', g: 'c', t: 'Giliran berikutnya lawan tidak bisa memakai item, kartu, atau scan.', j: 1}
  },
  kartu: {
    beku: {n: 'Time Freeze', s: '+2 bantuan', g: 'c', t: 'Waktu berpikir bertambah 20 detik, dan kamu boleh memakai dua bantuan lagi.', b: 2, detik: 20, tambah: 2}, skip: {n: 'Skip Turn', s: 'Lewati lawan', g: 'c', t: 'Lawan melewatkan satu giliran.', b: 1, kebal: 2},
    darurat: {n: 'Emergency Recovery', s: '+20 HP', g: 'b', t: 'HP bertambah 20. Hanya bisa saat HP 60 ke bawah.', b: 2, hp: 20, batas: 60}, intip: {n: 'Market Insight', s: 'Intip 1 peluru', g: 'c', t: 'Lihat peluru berikutnya di senjatamu.', b: 2},
    tameng: {n: 'Volatility Shield', s: 'Tahan separuh', g: 'b', t: 'Serangan berikutnya ke kamu tinggal setengah.', b: 2, tahan: .5}, papar: {n: 'Double Exposure', s: 'Damage +60%', g: 'a', t: 'Damage-mu +60%, tapi serangan berikutnya ke kamu juga +40%.', b: 2, kali: 1.6, risiko: .4}
  },
  // tiga tingkat lawan. asal = seberapa sering ia bergerak tanpa berpikir, acau = seberapa meleset penilaiannya, hemat = seberapa sayang pada item, baca = membaca kebiasaan pemain
  tingkat: {
    novice: {n: 'Novice', t: 'Sering asal pilih.', lawan: 'FOMO', asal: .78, acau: 26, hemat: .3, baca: false, scan: false, detik: 45}, trader: {n: 'Trader', t: 'Menghitung peluang.', lawan: 'GREED', asal: .25, acau: 10, hemat: .8, baca: false, scan: true, detik: 30}, master: {n: 'Market Master', t: 'Membaca kebiasaanmu.', lawan: 'MARKET MASTER', asal: 0, acau: 1, hemat: 1, baca: true, scan: true, detik: 25}
  },
  // seberapa sayang lawan komputer pada tiap bantuan, dan seberapa ia menghargai informasi. Hasil dari ribuan duel melawan dirinya sendiri
  harga: {da: 9, dd: 15, pulih: 17, sabot: 5, beku: 3, skip: 13, darurat: 14, intip: 4, tameng: 9, papar: 8, info: 4, kosong: 4, kunci: 12, scan: 3},
  skor: {menang: 500, hp: 5, scan: 20, hemat: 50, bertahan: 100, cermat: 15, emas: 60, runtun: 25, kalah: 40}
};
const RO_TIPE = Object.keys(RO.peluru), RO_ITEM = Object.keys(RO.item), RO_KARTU = Object.keys(RO.kartu);
