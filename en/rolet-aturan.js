// Market Roulette, aturan dan angka. Semua yang menentukan keseimbangan ada di berkas ini, jadi mengubah tingkat kesulitan tidak perlu menyentuh mesin atau tampilannya.
const RO = {
  hp: 100, giliranRonde: 5, tangan: 3, tamengKedua: true, tanganMaks: 4, bantuan: 1, pulihMaks: 80, sekaliMaks: 60, bolehTumpuk: false, jaga: .2, panasMulai: 5, panas: .25,
  // tiga senjata energi: tidak ada yang selalu paling kuat, bedanya di cara memakainya
  senjata: {
    volt: {n: 'Volt Shotgun', s: 'Fierce late in a duel', p: 'High Impact', t: 'An electric punch. It gets fiercer when the enemy is low on HP.', isi: 4, kuat: 25, tembus: 0, jeda: 0, kedua: 1, habisi: {batas: 40, tambah: 8}, jurus: 'Finisher: +8 damage when the enemy has 40 HP or less. Double Ammo hits hardest here.'},
    revolver: {n: 'Market Revolver', s: 'The easiest', p: 'Balanced', t: 'The most rounds, and it can peek at the market.', isi: 6, kuat: 20, tembus: 0, jeda: 0, kedua: .7, scanGratis: true, terbaca: 1, jurus: 'Market Scan is free, and damage is +1 once the market is read.'},
    laser: {n: 'XAU Laser', s: 'Hurts, but slow', p: 'Precision', t: 'One big shot, then it has to recharge.', isi: 3, kuat: 35, tembus: .5, jeda: 1, kedua: .7, kunci: {tambah: 8, tembus: 1}, jurus: 'Pierces half of a shield. Target Lock: your next shot gets +8, pierces fully, and you brace too.'}
  },
  // enam peluru pasar
  peluru: {
    bull: {n: 'Bullish Round', t: 'Normal damage.', kali: 1, w: '#2BD491'}, bear: {n: 'Bearish Round', t: 'Normal damage. The next hit on the enemy hurts 20% more.', kali: 1, lemah: .2, w: '#F0665C'},
    vola: {n: 'Volatility Round', t: 'Random damage, from 40% to 170%.', min: .4, maks: 1.7, w: '#A98BE8'}, kosong: {n: 'Liquidity Blank', t: 'No damage. In return, you see your next round and the next hit on you is 20% weaker.', kali: 0, w: '#8FB3A6'},
    emas: {n: 'Golden Round', t: 'One and a half times the damage, plus bonus score.', kali: 1.5, skor: 60, w: '#FFD95A'}, crash: {n: 'Crash Round', t: 'Almost double damage. There is a 35% chance you also take 15.', kali: 1.9, balik: .35, sakit: 15, w: '#FF8A2E'}
  },
  // kondisi pasar menentukan isi stok yang dibagikan tiap ronde. Stok ini diketahui kedua pihak, urutannya tidak
  pasar: {
    tenang: {n: 'Calm Market', t: 'Mostly normal rounds. Few surprises.', stok: {bull: 4, bear: 2, vola: 1, kosong: 4, emas: 1, crash: 0}},
    tren: {n: 'Trending Market', t: 'More strong rounds, fewer blanks.', stok: {bull: 4, bear: 2, vola: 1, kosong: 3, emas: 1, crash: 1}},
    gejolak: {n: 'Volatile Market', t: 'Damage is hard to predict, and there are more blanks.', stok: {bull: 1, bear: 2, vola: 3, kosong: 4, emas: 1, crash: 1}}
  },
  item: {
    da: {n: 'Double Ammo', s: '2 rounds', g: 'a', t: 'Your next shot uses two rounds at once.', j: 1}, dd: {n: 'Double Damage', s: 'Damage ×2', g: 'a', t: 'Your next shot deals double damage. If the round is blank, this item is wasted.', j: 1, kali: 2},
    pulih: {n: 'Market Recovery', s: '+25 HP', g: 'b', t: 'Restores 25 HP.', j: 1, hp: 25}, sabot: {n: 'Market Sabotage', s: 'Lock the enemy', g: 'c', t: 'On their next turn, the enemy can\'t use items, cards, or scan.', j: 1}
  },
  kartu: {
    beku: {n: 'Time Freeze', s: '+2 supports', g: 'c', t: 'Adds 20 seconds to think, and you may use two more boosts.', b: 2, detik: 20, tambah: 2}, skip: {n: 'Skip Turn', s: 'Skip the enemy', g: 'c', t: 'The enemy skips one turn.', b: 1, kebal: 2},
    darurat: {n: 'Emergency Recovery', s: '+20 HP', g: 'b', t: 'Restores 20 HP. Only works at 60 HP or less.', b: 2, hp: 20, batas: 60}, intip: {n: 'Market Insight', s: 'Peek at 1 round', g: 'c', t: 'See the next round in your weapon.', b: 2},
    tameng: {n: 'Volatility Shield', s: 'Block half', g: 'b', t: 'The next attack on you is cut in half.', b: 2, tahan: .5}, papar: {n: 'Double Exposure', s: 'Damage +60%', g: 'a', t: 'Your damage is +60%, but the next attack on you is +40% too.', b: 2, kali: 1.6, risiko: .4}
  },
  // tiga tingkat lawan. asal = seberapa sering ia bergerak tanpa berpikir, acau = seberapa meleset penilaiannya, hemat = seberapa sayang pada item, baca = membaca kebiasaan pemain
  tingkat: {
    novice: {n: 'Novice', t: 'Often picks at random.', lawan: 'FOMO', asal: .78, acau: 26, hemat: .3, baca: false, scan: false, detik: 45}, trader: {n: 'Trader', t: 'Calculates the odds.', lawan: 'GREED', asal: .25, acau: 10, hemat: .8, baca: false, scan: true, detik: 30}, master: {n: 'Market Master', t: 'Reads your habits.', lawan: 'MARKET MASTER', asal: 0, acau: 1, hemat: 1, baca: true, scan: true, detik: 25}
  },
  // seberapa sayang lawan komputer pada tiap bantuan, dan seberapa ia menghargai informasi. Hasil dari ribuan duel melawan dirinya sendiri
  harga: {da: 9, dd: 15, pulih: 17, sabot: 5, beku: 3, skip: 13, darurat: 14, intip: 4, tameng: 9, papar: 8, info: 4, kosong: 4, kunci: 12, scan: 3},
  skor: {menang: 500, hp: 5, scan: 20, hemat: 50, bertahan: 100, cermat: 15, emas: 60, runtun: 25, kalah: 40}
};
const RO_TIPE = Object.keys(RO.peluru), RO_ITEM = Object.keys(RO.item), RO_KARTU = Object.keys(RO.kartu);
