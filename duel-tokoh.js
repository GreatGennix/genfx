// Market Roulette, empat lawan. Tiap lawan mewakili satu kebiasaan trading yang harus dihindari, dengan watak dan cara bicaranya sendiri.
// k: kalimat menurut kejadian. pribadi: kalimat yang memakai kejadian nyata pemain, dan hanya muncul kalau memang terjadi.
const DT = {
  // Annoying: berisik, pamer, selalu buru-buru. Gue, lo, bro
  fomo: {n: 'Annoying', s: 'FOMO', g: 'The Noise Trader', w: '#FFD42E', w2: '#1FC77E', mata: null, suara: {f: 318, jenis: 'sawtooth', bentuk: 1.14, ayun: .5},
    obat: 'Obat FOMO: tunggu setup-mu. Kesempatan baru selalu datang lagi.',
    k: {
      mulai: ['Masih mikir? Lah, gue udah cuan dari tadi!', 'Lo belajar chart? Gue belajar dari notifikasi grup!', 'Duduk, bro. Candle gue udah lari duluan!', 'Satu grup bilang naik. Lo mau ngelawan?', 'Cepetan! Tiap detik lo mikir, harga naik!'],
      besar: ['BOOM! Lo beli di pucuk lagi. Betah ya di situ?', 'Itu bukan entry, bro. Itu sumbangan!', 'Analisis lo apa? "Kayaknya naik"? Hahaha!', 'Lo telat masuk, tapi tepat waktu buat rugi!', 'Akun lo merahnya konsisten. Cuma itu yang konsisten!', 'Lo tuh likuiditas, bro. Makasih ya!', 'Udah ikut sinyal, masih salah. Bakat itu, bro!', 'Stop loss lo mana? Oh iya, di doa!', 'Lo bukan trader. Lo penonton yang beli tiket!', 'Semua orang udah keluar, lo baru masuk. Kompak banget!', 'Muka lo pas candle merah tuh mahal banget, bro!'],
      kena: ['Kena! Cepat itu gratis, mikir itu mahal!', 'Refleks lo kayak chart hari libur. Datar!', 'Nah, begitu rasanya ngejar harga!', 'Santai, baru segitu. Malam masih panjang!', 'Lihat? Yang gercep yang dapat!', 'Kalah cepat, kalah cuan, kalah gaya!', 'Itu namanya slippage, bro. Slippage mental!'],
      kosong: ['Eh, zonk? Lag nih pasti!', 'Santai, itu cuma gimmick!', 'Grup gue bilang itu isi! Siapa adminnya?!', 'Oke, itu fake breakout. Gue sengaja!'],
      zonk: ['ZONK! Kosong, persis kayak analisis lo!', 'Lo nembak angin, bro. Anginnya menang!', 'Itu tadi feeling ya? Feeling lo lagi cuti!', 'Harusnya scan dulu. Tapi ya, namanya juga lo!', 'Buru-buru sih! Eh, itu kan gaya gue!', 'Selamat, lo baru beli hype kosong!', 'Klik dulu, nyesel kemudian. Klasik!'],
      luka: ['Aduh! Hoki doang itu!', 'Hei, curang! Lo nunggu ya?', 'Oke, oke, itu lumayan. Jangan baper dulu!', 'Sakit, bro! Padahal barusan gue post cuan!', 'Lo hafal urutannya? Siapa yang hafalin gituan?!', 'Tunggu, gue belum siap! Ulang, ulang!', 'Admin! Ada yang main pakai otak!'],
      lukaB: ['WOI! Siapa yang ngajarin lo sabar?!', 'Gila, entry-nya rapi. Gue benci!', 'Stop, stop! Gue bukan samsak!', 'Aaaa! Follower gue lihat semua ini!', 'Itu bukan hoki... itu rencana?! Jijik!'],
      skip: ['Skip? Lo baru aja ngelewatin sejarah, bro!', 'Istirahat? Market nggak pernah tidur, gue juga!', 'Lo minum teh dulu? Gue udah tiga posisi!', 'Skip terus, nanti nangis pas hijau!'],
      tahan: ['Nunggu? Keburu terbang harganya!', 'Yah, dia bengong. Seru amat!', 'Sabar, sabar. Lo trader apa petapa?', 'Lo takut ya? Ngaku aja, nggak gue screenshot kok!', 'Semua lagi pesta, lo malah jaga parkiran!', 'Tiap lo diam, satu roket berangkat!'],
      ungu: ['Ungu! Gue nggak tahu isinya, gue suka!', 'Wih, airdrop! Ambil, ambil, ambil!', 'Tiga kartu? Gue ambil empat!'], untung: ['HAHA! Rezeki anak gercep!', 'Tuh kan, gue bilang juga apa!', 'Lo pilih, gue yang cuan. Makasih, bro!'],
      apes: ['Curang! Kocokannya miring!', 'Itu kartu gue! Harusnya punya gue!', 'Halah, hoki lagi, hoki lagi!'],
      skill: ['Pakai alat? Gue pakai feeling!', 'Hafalan? Gue ulangan aja nyontek!', 'Lo riset, gue ribut. Kita lihat siapa menang!', 'Hitung terus, kapan masuknya?'],
      unik: ['Sekali nggak cukup! Masuk lagi, masuk lagi!', 'Overtrade? Itu gaya hidup, bro!', 'Dua posisi! Eh, tiga! Eh, gue lupa berapa!'],
      lama: ['Halo? Lo trading apa meditasi?', 'Gue udah tiga kali entry, lo masih baca soal!', 'Kelamaan, bro. Candle-nya keburu pensiun!', 'Lo nunggu apa? Restu mertua?'],
      menang: ['Makasih donasinya! Besok FOMO lagi ya!', 'Gue bikin konten dulu: "Cara Ngalahin Lo dalam 3 Menit"!', 'Ikut-ikutan, panik, kalah. Paket lengkap, bro!', 'Jangan sedih. Lo jago kok, jago masuk telat!'],
      kalah: ['Hah?! Gue kalah sama orang yang sabar?', 'Oke, lo menang. Tapi gue tetap paling berisik!', 'Lo nggak ikut-ikutan siapa pun... Ngeri juga.', 'Hapus rekamannya! Hapus!'],
    },
    pribadi: [
      ['mulai besar', (x) => x.kalah >= 2 && `${x.kalah} kali kalah dari gue, masih balik. Itu loyalitas, bro!`], ['besar zonk kena', (x) => x.buta >= 3 && `${x.buta} kali nembak tanpa scan. Lo main merem, bro?`], ['zonk', (x) => x.zonk >= 2 && `Zonk ke-${x.zonk}! Lo koleksi, ya?`], ['mulai lama', (x) => x.hewan && `Tipe trading lo ${x.hewan}? Dari tadi gue lihatnya keong!`],
      ['mulai lama kena', (x) => x.nama && `Eh, ${x.nama}! Kontak lo gue simpan pakai nama "Beli di Pucuk"!`], ['mulai lama', (x) => (x.jam >= 23 || x.jam < 4) && 'Jam segini masih buka chart? Mata lo udah kayak candle merah!'], ['besar kena', (x) => x.hp <= 30 && `HP tinggal ${x.hp}! Mirip saldo tanggal tua!`], ['luka lukaB', (x) => x.run >= 2 && `${x.run} kali kena beruntun?! Lo punya contekan ya?!`],
      ['mulai', (x) => x.menang >= 2 && `Lo pernah ngalahin gue ${x.menang} kali. Gue bilang ke grup itu editan!`], ['mulai besar', (x) => x.runtun >= 3 && `Menang ${x.runtun} kali beruntun? Itu pucuk, bro. Waktunya turun!`], ['tahan', (x) => x.tahan >= 3 && `Tahan lagi? Udah ${x.tahan} kali. Lo jualan kesabaran?`]
    ]},
  // Innocent: manis, bertanya polos tapi menusuk. Begitu Psycho Mode aktif, kalimatnya dingin (akhiran P)
  naif: {n: 'Innocent', s: 'Naivety', g: 'The Sweet Trap', w: '#FF8FC4', w2: '#FF3B6B', mata: null, suara: {f: 560, jenis: 'triangle', bentuk: 1.28, ayun: .34},
    obat: 'Obat naif: cek dulu, baru percaya. Tidak ada harga yang pasti naik terus.',
    k: {
      mulai: ['Hai! Ini pasti naik terus, kan? Kan? Kan?', 'Aku bawa semua tabunganku. Kamu juga, kan? Hihi.', 'Kamu kelihatan gampang percaya. Aku suka!', 'Kata orang di internet, kita nggak mungkin rugi!', 'Yuk, ALL IN! Nggak usah dibaca, kelamaan!'],
      besar: ['Ups! Maaf ya, tadi kamu percaya aku, sih.', 'Loh, kok sakit? Katanya kamu sudah pengalaman?', 'Hehe... kamu nggak baca risikonya, ya?', 'Kasihan. Semua telurnya di satu keranjang, ya?', 'Aku cuma bilang "pasti naik". Kamu yang percaya.', 'Kamu baik banget. Uangnya dikasih semua ke market!', 'Tadi stop loss-nya lupa, atau nggak tahu? Hihi.', 'Jangan nangis. Nanti chart-nya basah.', 'Kamu tuh polosnya asli, ya? Aku kan cuma pura-pura.', 'Wah, merahnya cantik! Kamu memang cocok sama merah.', 'Yang begini ada di halaman pertama, lho. Kamu lewati, ya?'],
      kena: ['Eh, kena ya? Aku nggak sengaja, kok!', 'Hihi, angkanya turun lucu banget!', 'Tenang, nanti juga naik lagi. Mungkin.', 'Sakit? Sini, aku tiupin. Fuuh.', 'Kamu kaget? Padahal ada tulisannya.', 'Aduh, kasihan. Mau aku kasih janji manis lagi?', 'Kok kamu percaya terus, sih? Gemas!'],
      kosong: ['Yah, kosong. Padahal katanya pasti isi...', 'Hmm? Kok nggak bunyi?', 'Loh, aku dibohongi? Begini ya rasanya?', 'Ah, mungkin candle-nya malu.'],
      zonk: ['Kosong! Tapi kamu tadi yakin banget, ya?', 'Yah... padahal aku sudah siap sakit.', 'Kamu nggak ngecek dulu? Sama, dong! Hihi.', 'Percaya diri sama asal percaya itu beda, lho.', 'Kasihan candle-nya. Kamu paksa padahal kosong.', 'Yakinnya seratus, hasilnya nol. Lucu ya, matematika!', 'Nggak apa-apa, semua orang pernah polos. Kamu sering.'],
      luka: ['Aduh! Kok kamu tega sama aku?', 'Sakit... Aku kan cuma nanya!', 'Kamu ngecek dulu, ya? Nggak seru.', 'Hiks. Tadi kamu baik, sekarang pintar.', 'Jangan dihafal, dong! Itu curang namanya!', 'Kamu berubah. Dulu kamu percaya semua orang.', 'Aw! Aku bilangin ke admin grupku, lho!'],
      lukaB: ['Kamu... nggak percaya aku lagi?', 'AW! Itu bukan cara main sama teman!', 'Kok kamu bisa bedain janji sama bukti?!', 'Aku nggak suka kamu yang teliti.', 'Berhenti baca! Berhenti ngecek!'],
      skip: ['Kamu istirahat? Aku tungguin, kok. Selalu.', 'Skip? Padahal aku sudah siapkan kejutan.', 'Pelan-pelan ya. Aku suka yang lama.', 'Kamu mundur? Lucu, pintunya sudah kukunci.'],
      tahan: ['Kok diam? Ayo dong, percaya aja!', 'Ragu? Kan sudah aku bilang pasti!', 'Kamu mikir? Aduh, jangan. Nanti pusing.', 'Takut ya? Padahal niatku cuma baik. Hihi.', 'Nunggu bukti? Janjiku kurang manis?', 'Yah, dia hati-hati. Siapa yang ngajarin?'],
      ungu: ['Warnanya cantik. Pasti isinya baik, kan?', 'Pilih yang tengah! Eh, atau pinggir? Hihi.', 'Aku suka kejutan. Kamu nggak, ya?'], untung: ['Yeay! Kartunya sayang aku!', 'Kamu baik banget pilihkan itu buatku!', 'Aku nggak minta, lho. Kamu yang kasih!'],
      apes: ['Loh? Kok kartunya jahat sama aku?', 'Katanya pasti bagus... kata siapa, ya?', 'Hiks. Aku kira ungu itu warna baik.'],
      skill: ['Ngecek lagi? Kamu nggak percaya, ya?', 'Buat apa hitung risiko? Kan pasti naik!', 'Kamu baca syarat dan ketentuan? Serius?', 'Dihafal? Aku saja lupa sandi akunku.'],
      unik: ['Hehe... hehe... HAHAHA! Sudah, main baiknya sampai sini.', 'Kamu kira aku polos? Manis sekali.', 'Topengnya gerah. Aku lepas, ya.'],
      lama: ['Kamu masih di sana? Aku kangen uangmu. Eh, kamu.', 'Lama ya mikirnya. Padahal tinggal klik!', 'Aku hitung sampai tiga, ya. Satu, dua, percaya!', 'Kamu baca semuanya? Aku juga! Bohong, deng.'],
      menang: ['Makasih sudah percaya. Hihi. Besok lagi, ya!', 'Lain kali baca dulu, ya. Sayangnya sudah telat.', 'Kamu korban favoritku hari ini!', 'Jangan marah. Kan kamu sendiri yang klik.'],
      kalah: ['Hah? Kamu benar-benar ngecek semuanya?', 'Baiklah... Kali ini kamu tidak tertipu.', 'Kamu nggak seru. Kamu... pintar.', 'Curang. Kamu pakai otak.'],
      besarP: ['Itu harga dari satu klik tanpa baca.', 'Semua orang manis sebelum minta uangmu.', 'Baru sadar sekarang? Terlambat itu lucu.', 'Aku tidak pernah bohong. Kamu yang tidak pernah bertanya.', 'Lihat mataku. Masih percaya?'],
      kenaP: ['Satu lagi. Aku belum selesai main.', 'Jangan berkedip.', 'Merah. Akhirnya kita punya warna favorit yang sama.'],
      zonkP: ['Kosong. Sama seperti janji yang kamu beli.', 'Masih menebak? Di depan aku?', 'Kamu berharap. Aku menghitung.'],
      lukaP: ['Hahaha! Lagi. Lagi!', 'Kamu belajar. Sayang sekali.', 'Oke. Sekarang aku serius.'], lukaBP: ['HAHAHA! Akhirnya kamu mengecek!', 'Siapa yang membangunkanmu?!'],
      tahanP: ['Diam tidak membuatmu aman.', 'Bagus. Takutlah sedikit.'],
    },
    pribadi: [
      ['mulai', (x) => x.kalah >= 2 && `Kamu balik lagi! Sudah ${x.kalah} kali aku tipu, masih percaya?`], ['besar zonk', (x) => x.buta >= 3 && `${x.buta} kali nembak tanpa ngecek. Kamu percaya siapa, sih?`], ['zonk', (x) => x.zonk >= 2 && `Kosong lagi, yang ke-${x.zonk}. Kamu konsisten, lho!`], ['mulai lama', (x) => x.hewan && `Kamu tipe ${x.hewan}, ya? Aku kira tipe yang gampang ditipu. Hihi.`],
      ['mulai kena', (x) => x.nama && `${x.nama}? Nama yang bagus buat daftar korbanku. Hihi.`], ['mulai lama', (x) => (x.jam >= 23 || x.jam < 4) && 'Sudah malam, lho. Orang ngantuk paling gampang percaya.'], ['besar kena', (x) => x.hp <= 30 && `HP-mu tinggal ${x.hp}. Mau aku pinjami harapan?`], ['luka lukaB', (x) => x.run >= 2 && `${x.run} kali kena?! Kamu ngintip, ya? Jahat!`],
      ['mulai', (x) => x.menang >= 2 && `Kamu sudah ${x.menang} kali mengalahkan aku. Aku nggak dendam, kok. Nggak.`], ['mulai', (x) => x.runtun >= 3 && `Menang ${x.runtun} kali beruntun? Berarti berikutnya pasti menang juga, dong? Pasti!`], ['tahan', (x) => x.tahan >= 3 && `Sudah ${x.tahan} kali diam. Kamu takut sama aku yang imut?`]
    ]},
  // Grit: bangsawan yang haus. Bicaranya halus, penuh perumpamaan minuman, dan selalu membujuk untuk tambah lagi. Aku, kau
  grit: {n: 'Grit', s: 'Greed', g: 'The Red Vampire', w: '#FF4A55', w2: '#D8A23A', mata: [[371, 171], [545, 222]], suara: {f: 142, jenis: 'sawtooth', bentuk: .93, ayun: .16},
    obat: 'Obat serakah: tentukan target untung sebelum masuk, lalu patuhi.',
    k: {
      mulai: ['Duduklah. Malam ini aku minum dari akunmu.', 'Cuma segitu modalmu? Kita besarkan... pelan-pelan.', 'Aku suka tamu yang tidak kenal kata cukup.', 'Profit lebih besar ada di depan mata. Selalu di depan mata.', 'Tuangkan. Aku haus, dan kau kelihatan serakah.'],
      besar: ['Lezat. Rasanya seperti margin call.', 'Tadi sudah untung, kan? Kenapa tidak keluar?', 'Serakahmu yang menekan tombolnya. Aku cuma minum.', 'Terima kasih. Lot besarmu mengenyangkan.', '"Sedikit lagi," katamu. Itu kalimat favoritku.', 'Kau pegang terus sampai jadi rugi. Setia sekali.', 'Untungmu tadi indah. Sayang cuma sempat kau pandangi.', 'Kau tidak kalah dari market. Kau kalah dari "tambah lagi".', 'Target untungmu berapa? Oh. Tidak ada. Sempurna.', 'Akunmu tipis, mimpimu tebal. Perpaduan favoritku.', 'Orang sabar rasanya hambar. Kau... sangat gurih.'],
      kena: ['Manis, seperti untung yang tidak diambil.', 'Terus pegang. Aku masih haus.', 'Satu tegukan lagi.', 'Jangan dilap. Merah itu cocok untukmu.', 'Kau menyebutnya rugi. Aku menyebutnya makan malam.', 'Hmm. Tahun yang buruk untuk akunmu.', 'Pelan-pelan. Aku ingin menikmati kesalahanmu.'],
      kosong: ['Gelas kosong. Tidak apa, malam masih panjang.', 'Sabar. Mangsaku tidak ke mana-mana.', 'Hambar. Siapa yang menuang ini?', 'Udara. Bahkan aku pernah salah pilih botol.'],
      zonk: ['Kosong. Kau membayar untuk harapan.', 'Meleset. Biasanya kau tambah lot sesudah ini.', 'Kau menuang dari botol kosong. Dengan percaya diri pula.', 'Serakah membuatmu menembak. Malas membuatmu tidak mengecek.', 'Udara. Mahal sekali udaramu.', 'Kau mau semuanya, dapatnya tidak ada. Puitis.', 'Begitulah rasanya mengejar yang tidak ada.'],
      luka: ['Berani juga. Tapi kau pasti mau lebih.', 'Kau ambil untung? Membosankan.', 'Luka kecil. Aku bisa minum lagi.', 'Tenang. Yang tumpah itu anggur. Mungkin.', 'Tembakan rapi. Siapa yang mengajarimu berhenti?', 'Kau menghafal? Disiplin itu bau.', 'Setetes saja. Kau harus bayar lebih dari itu.'],
      lukaB: ['Kau... tahu kapan harus berhenti?!', 'Jubahku! Itu lebih mahal dari akunmu!', 'Cukup! ...Tidak. Aku benci kata itu.', 'Kau mengambil untung dariku?! Dari AKU?!', 'Gelasku pecah. Kau yang akan mengisinya lagi.'],
      skip: ['Kau beristirahat. Lukamu berbau lezat.', 'Skip? Aku punya waktu berabad-abad.', 'Pulihlah. Mangsa yang sehat lebih manis.', 'Menepi sebentar? Itu cara orang waras.'],
      tahan: ['Menunggu? Padahal untungnya di depan mata.', 'Kau menahan diri. Menjengkelkan.', 'Puasa? Di pesta makan malamku?', 'Ayolah. Satu posisi lagi tidak akan menyakitimu.', 'Kau menutup botolnya. Kejam.', 'Sabar itu kebiasaan orang yang tidurnya nyenyak.'],
      ungu: ['Kejutan. Seperti anggur tanpa label.', 'Taruhan kecil selalu berujung besar.', 'Pilihlah. Keserakahanmu tahu jalannya.'], untung: ['Nasib pun ikut mencicipi.', 'Manis. Tuangkan lagi.', 'Kau membuka pintu, aku yang masuk.'],
      apes: ['Itu milikku. Kembalikan.', 'Hmm. Sedikit asam.', 'Nikmati. Yang gratis selalu ada tagihannya.'],
      skill: ['Rencana? Aku lebih suka nafsu.', 'Pakai pengaman? Merusak selera.', 'Kau mengintip botolnya dulu? Tidak sopan.', 'Hafalkan saja. Nafsu akan membuatmu lupa.'],
      unik: ['Untungmu, sekarang jadi untungku.', 'Ah... segar kembali.', 'Kau merah, aku awet muda.'],
      lama: ['Aku abadi. Kau tidak. Cepatlah.', 'Kau menghitung? Bagus. Hitung berapa yang akan kuminum.', 'Minumanku sampai hangat menunggumu.', 'Takut memilih? Orang serakah biasanya lebih cepat.'],
      menang: ['Kau hampir kaya. Hampir.', 'Datang lagi saat kau merasa kurang.', 'Habis. Kau bahkan tidak menyisakan untuk besok.', 'Terima kasih jamuannya. Akunmu lezat.'],
      kalah: ['Mustahil. Kau pergi saat sudah cukup?', 'Cukup... kata itu menyakitiku.', 'Kau menang, lalu berhenti. Monster macam apa kau?', 'Simpan untungmu. Aku tidak bisa minum dari orang disiplin.'],
    },
    pribadi: [
      ['mulai', (x) => x.kalah >= 2 && `Kau kembali. ${x.kalah} kali kuminum, dan masih berdiri. Awet juga.`], ['besar zonk kena', (x) => x.buta >= 3 && `${x.buta} tembakan tanpa mengintip. Kau rakus, atau malas?`], ['zonk', (x) => x.zonk >= 2 && `Botol kosong ke-${x.zonk}. Kau tamu yang boros.`], ['mulai lama', (x) => x.hewan && `Tipe ${x.hewan}. Aku belum pernah mencicipi yang itu.`],
      ['mulai kena', (x) => x.nama && `${x.nama}... nama yang enak diucapkan sebelum margin call.`], ['mulai lama', (x) => (x.jam >= 23 || x.jam < 4) && 'Selarut ini kau masih membuka chart. Kita mirip. Itu bukan pujian.'], ['besar kena', (x) => x.hp <= 30 && `Tinggal ${x.hp}. Tegukan terakhir selalu paling manis.`], ['luka lukaB', (x) => x.run >= 2 && `${x.run} kali beruntun. Nah, sekarang kau merasa tak terkalahkan. Bagus...`],
      ['mulai', (x) => x.menang >= 2 && `${x.menang} kali kau lolos dariku. Malam ini kutambah es batu.`], ['mulai besar', (x) => x.runtun >= 3 && `Menang ${x.runtun} kali beruntun. Baunya harum. Bau orang yang akan kebablasan.`], ['tahan', (x) => x.tahan >= 3 && `${x.tahan} kali menahan diri. Kau menyiksaku.`]
    ]},
  // Void: penagih yang mencatat semua kesalahan. Kalimatnya pendek, dingin, dan tidak pernah berteriak
  void: {n: 'Void', s: 'Revenge', g: 'The Black Devil', w: '#FF2A2A', w2: '#8A1020', mata: [[350, 482], [492, 478]], suara: {f: 82, jenis: 'sawtooth', bentuk: .8, ayun: .08},
    obat: 'Obat balas dendam: habis rugi, berhenti dulu. Market tidak punya urusan pribadi denganmu.',
    k: {
      mulai: ['Kamu meremehkan market. Sekarang giliran market membalasmu.', 'Setiap kesalahan ada tagihannya. Aku penagihnya.', 'Catatanmu tebal. Duduk.', 'Kamu datang karena marah. Semua begitu.', 'Aku tidak marah. Aku mencatat.'],
      besar: ['Rugi sekali, lalu lot kamu gandakan. Aku hafal polanya.', 'Kamu tidak trading. Kamu cuma marah.', 'Itu bunga dari dendammu sendiri.', 'Market tidak kenal kamu. Aku kenal.', 'Kamu mau balik modal? Aku mau semuanya.', 'Kamu membalas siapa? Chart tidak punya wajah.', 'Stop loss kamu geser. Lalu kamu geser lagi. Ingat?', 'Kamu menyebutnya kesempatan kedua. Aku menyebutnya halaman dua.', 'Satu klik karena emosi. Satu malam tanpa tidur. Setimpal.', 'Kamu selalu tahu salahnya di mana. Kamu tetap melakukannya.', 'Marahmu rapi. Rencanamu berantakan.'],
      kena: ['Satu.', 'Dicatat.', 'Kesalahan kecil, bayar kecil.', 'Aku belum selesai.', 'Itu untuk entry yang kamu paksakan.', 'Tarik napas. Kamu lupa lagi.', 'Kamu merasakannya. Bagus. Ingat.'],
      kosong: ['Kamu beruntung. Sekali.', 'Tunggu saja.', 'Kutunda. Bukan kuhapus.', 'Kosong. Tagihannya tetap.'],
      zonk: ['Kosong. Seperti alasanmu.', 'Kamu menembak karena kesal, bukan karena yakin.', 'Sia-sia.', 'Marah tidak mengisi peluru.', 'Kamu tidak mengecek. Kamu cuma ingin cepat impas.', 'Satu tembakan. Nol rencana.', 'Dicatat: ceroboh.'],
      luka: ['Aku ingat itu.', 'Pukul lagi. Tambah tagihanmu.', 'Bagus. Sekarang giliranku.', 'Kamu tenang. Aku tidak suka.', 'Itu tidak ada di catatanku.', 'Hafalanmu bagus. Emosimu belum diuji.', 'Satu untukmu.'],
      lukaB: ['Itu... akan kubalas dua kali.', 'Kamu akan menyesali angka itu.', 'Kamu memukul tanpa marah. Berbahaya.', 'Halaman ini kurobek.', 'Siapa yang mengajarimu berhenti sebelum membalas?!'],
      skip: ['Kamu melewatkan giliran. Aku tidak pernah.', 'Istirahatlah. Aku sudah lupa caranya.', 'Nyawamu kembali sedikit. Utangmu tetap.', 'Kamu menepi. Dulu aku juga seharusnya begitu.'],
      tahan: ['Kamu berhenti dulu? Tidak banyak yang bisa.', 'Diam tidak menghapus tagihan.', 'Kamu menahan diri. Halamanku jadi kosong.', 'Tunggu saja. Dendam punya banyak waktu.', 'Kamu belajar bernapas.', 'Tenang. Itu menggangguku.'],
      ungu: ['Acak. Aku benci yang acak.', 'Ambil. Aku mencatatnya.', 'Tiga pilihan. Satu penyesalan.'], untung: ['Akhirnya. Setimpal.', 'Bahkan nasib menagihmu.', 'Bagus. Satu utang lunas.'],
      apes: ['Kucatat. Kau akan membayarnya.', 'Nikmati selagi bisa.', 'Keberuntunganmu punya batas.'],
      skill: ['Persiapan. Akhirnya kamu belajar.', 'Alat tidak menolong orang yang panas.', 'Hafalkan. Marah akan menghapusnya.', 'Kamu mengecek. Dulu kamu cuma membalas.'],
      unik: ['Dendam terisi.', 'Sekarang lebih sakit.', 'Kamu yang memulai ini.'],
      lama: ['Aku punya waktu. Kamu punya tagihan.', 'Ragu. Dicatat.', 'Jam berjalan. Bunganya juga.', 'Pilih. Atau marahmu yang memilih.'],
      menang: ['Pulang. Jangan balas malam ini.', 'Dendammu selesai di sini.', 'Lunas.', 'Besok kamu kembali lebih marah. Aku tunggu.'],
      kalah: ['Kamu tidak terpancing. Pergilah.', 'Tanpa amarahmu, aku tidak punya tenaga.', 'Buku ini kututup. Jangan kamu buka lagi.', 'Kamu tetap tenang. Itu langka.'],
    },
    pribadi: [
      ['mulai', (x) => x.kalah >= 2 && `Kamu kalah dariku ${x.kalah} kali. Kamu datang untuk main, atau membalas?`], ['besar zonk kena', (x) => x.buta >= 3 && `${x.buta} tembakan tanpa melihat. Itu bukan strategi. Itu amarah.`], ['zonk', (x) => x.zonk >= 2 && `Kosong ke-${x.zonk}. Polanya jelas.`], ['mulai lama', (x) => x.hewan && `Tipe ${x.hewan}. Di catatanku tertulis: mudah tersulut.`],
      ['mulai kena', (x) => x.nama && `${x.nama}. Halaman satu.`], ['mulai lama', (x) => (x.jam >= 23 || x.jam < 4) && 'Sudah larut. Di jam ini orang membalas, bukan berpikir.'], ['besar kena', (x) => x.hp <= 30 && `Sisa ${x.hp}. Sekarang kamu akan gegabah. Semua begitu.`], ['luka lukaB', (x) => x.run >= 2 && `${x.run} beruntun. Kamu tidak marah. Kenapa?`],
      ['mulai', (x) => x.menang >= 2 && `${x.menang} halaman atas namamu. Semuanya kekalahanku.`], ['mulai besar', (x) => x.runtun >= 3 && `${x.runtun} kemenangan beruntun. Satu kekalahan cukup untuk membuatmu lupa semuanya.`], ['tahan', (x) => x.tahan >= 3 && `${x.tahan} kali diam. Kamu menghitung, atau takut?`]
    ]}
};
// pemilih kalimat: tiap kelompok dikocok seperti kartu dan dihabiskan dulu sebelum ada yang terulang, juga antar duel. Kalimat pribadi hanya keluar kalau kejadiannya nyata, dan sekali saja per sesi
const DT_PAKAI = new Set(), kocokDT = (n, akhir) => { const L = Array.from({length: n}, (_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); if (n > 1 && L[0] === akhir) L.push(L.shift()); return L; };
function kataDT(id, jenis, x = null) {
  const D = DT[id], J = jenis.replace(/P$/, ''); if (x && Math.random() < .5) { const L = D.pribadi.map(([j, f], i) => [j.split(' ').includes(J) && !DT_PAKAI.has(`${id}${i}`) && f(x), `${id}${i}`]).filter((q) => q[0]); if (L.length) { const [t, k] = L[Math.floor(Math.random() * L.length)]; DT_PAKAI.add(k); return t; } }
  const L = D.k[jenis] || []; if (!L.length) return ''; const Q = ingat.baca('gx-dt', {}), k = `${id}.${jenis}`; let q = (Q[k] || []).filter((i) => i >= 0 && i < L.length); const akhir = q[0]; q = q.slice(1); if (!q.length) q = kocokDT(L.length, akhir ?? -1); const i = q[0]; Q[k] = q; ingat.tulis('gx-dt', Q); return L[i];
}
// lawan berikutnya: keempatnya bergiliran dalam urutan acak, dan tidak pernah sama dua kali berturut-turut
function lawanBaru() { let L = ingat.baca('gx-duel-antre', []).filter((x) => DT[x]); const akhir = ingat.baca('gx-duel-akhir', null); if (!L.length) { L = DU_TOKOH.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); if (L[0] === akhir) L.push(L.shift()); } const t = L.shift(); ingat.tulis('gx-duel-antre', L); ingat.tulis('gx-duel-akhir', t); return t; }

// sembilan tempat duel
// id, nama, keterangan, warna cahaya, lalu warna dasar untuk panel dan latar layar depan
const DA = [
  ['forex', 'Forex Room', 'Ruang mata uang', '#3BE8A8', '#1FA877'], ['crypto', 'Crypto Core', 'Server kripto', '#9B6BFF', '#8A5CFF'], ['saham', 'Stock Exchange', 'Lantai bursa saham', '#FFD27A', '#C97A34'], ['obligasi', 'Bond Hall', 'Gedung obligasi negara', '#8FB4FF', '#5F86D8'], ['uang', 'Cash Vault', 'Brankas uang dan emas', '#FFB84A', '#D9791F'],
  ['langit', 'Above the Clouds', 'Di atas awan', '#FF9A6A', '#F0705A'], ['dubai', 'Dubai Nights', 'Dubai saat senja', '#FF7BA8', '#D8508F'], ['gedung', 'Skyscraper Roof', 'Atap gedung tinggi', '#6FB6FF', '#3D8FE0'], ['kantor', 'Corner Office', 'Kantor lantai atas', '#FFCF8A', '#C2693A']
];
const daCari = (id) => DA.find((a) => a[0] === id) || DA[0];
// gambar dimuat saat dibutuhkan saja, dan disimpan supaya duel berikutnya langsung tampil
const DG = {}, muatDG = (n) => DG[n] || (DG[n] = new Promise((ya) => { const i = new Image(); i.decoding = 'async'; i.onload = () => { DG[n].i = i; ya(i); }; i.onerror = () => { delete DG[n]; ya(null); }; i.src = `img/duel/${n}.webp`; })), gbDG = (n) => { const p = DG[n]; return p && p.i || (muatDG(n), null); };
