# GenFX

Aplikasi belajar forex dan emas sambil bermain: pelajaran singkat, mini game, simulasi, dan ranking langsung. Alat belajar, bukan nasihat keuangan. Tidak ada order sungguhan yang dikirim.

**Coba di sini: https://greatgennix.github.io/genfx/**

## Cara kerjanya

- Halaman ini ditayangkan GitHub Pages dari cabang `main`. Setiap perubahan di repo tayang sendiri dalam beberapa menit.
- **Actions > Perbarui harga emas** mengambil harga tiap 4 jam di hari kerja. Bisa juga dijalankan sendiri lewat **Run workflow**.

## Menu dan Settings

- **Layar lebar dan tablet:** menu ada di bilah kiri (`bilah.js`, gayanya di akhir `gaya.css`). Bisa diciutkan jadi ikon, dan pilihannya diingat di perangkat pemain. Isi menunya ditulis di `index.html`, di dalam `<aside class="bilah">`.
- **HP:** menu bawah tetap dipakai. Tombol gir di tepi kanan membuka Settings.
- **Settings:** `setelan.js`. Suara, musik, bahasa, kualitas gambar, tema, dan privasi ada di sana. Alamatnya `#setelan`.

## Ranking dan kotak pendapat

Sudah terhubung ke project Supabase `genfx`: tabel, aturan akses, dan kuncinya di `pengaturan.js` sudah terpasang.

Satu setelan harus menyala: **Authentication > Sign In / Providers > Allow anonymous sign-ins**. Tanpa itu pemain tidak bisa masuk ranking atau mengirim pendapat.

Untuk pindah ke project Supabase lain: jalankan `server/siapkan-ranking.sql` di SQL Editor, nyalakan setelan di atas, lalu ganti dua nilai di `pengaturan.js` dengan *Project URL* dan *Publishable key* dari tombol **Connect**. **Jangan pernah** menaruh *Secret key* (`sb_secret_...`) di repo ini.

## Sehari-hari

- **Membaca pendapat:** Supabase > Table Editor > `pendapat`. Hanya kamu yang bisa membukanya.
- **Menyembunyikan pemain:** Table Editor > `peringkat`, ubah kolom `sembunyi` menjadi `true`.
- **Mengosongkan ranking sebelum rilis:** hapus semua baris di `peringkat`.

## Angka pemakaian

Tabel `ukuran` berisi jumlah per hari, tanpa nama dan tanpa nomor pemain. Pemain bisa mematikannya di Settings. Dibuat oleh `server/ukuran.sql`.

- **Membacanya:** Supabase > SQL Editor, jalankan `select * from ukuran_ringkas;`. Isinya pemain baru, sesi, menit per sesi, persen yang menyelesaikan sambutan dan pelajaran pertama, persen game tamat, hadiah yang diambil, ranking yang dibuka, serta persen yang kembali besok dan hari ke-7.
- **Rincian per game:** `select apa, sum(n) from ukuran where apa like 'main_%' or apa like 'tamat_%' group by 1 order by 1;`

## Red Diamond dan ajak teman

Tabelnya `harga`, `dompet`, dan `catatan_diamond`, dibuat oleh `server/diamond.sql`. Pembayaran belum dipasang. Pemain mendapat diamond dari hadiah usaha (lihat bagian Hadiah), dan pemilik bisa menambahnya sendiri.

- **Mengisi diamond pemain:** minta kode pemainnya (ada di tab Dompet), lalu di SQL Editor jalankan `select gx.isi_diamond('KODEPEMAIN', 1000, 'top up 25 Des');`. Angka minus mengurangi.
- **Mengubah harga:** Table Editor > `harga`. `aktif = false` berarti berhenti dijual.
- **Ajak teman:** teman dihitung sah kalau sudah ikut ranking dan punya 50 XP. Hadiahnya GenCoin, paling banyak 20 teman.

## GenFX Market

Toko barang tampilan dan latihan. Dibuat oleh `server/market.sql`, jalankan sesudah `siapkan-ranking.sql` dan `diamond.sql`. Browser hanya meminta; harga, saldo, dan kepemilikan diperiksa server.

- **Mengubah harga, nama, atau berhenti menjual:** Table Editor > `barang`. Kolom `harga`, `mata` (`koin` atau `diamond`), `nama`, `aktif` (`false` berarti berhenti dijual, yang sudah punya tetap punya), dan `selesai` untuk barang terbatas. Pemain melihatnya saat membuka Market lagi. Setiap perubahan tercatat di `catatan_admin`.
- **Syarat batu:** kolom `syarat` berisi nomor batu rank paling rendah untuk membeli, 1 sampai 15. Sekarang Legendary mulai 8 (Topaz) dan Mythic mulai 12 (Emerald).
- **Barang baru:** gambarnya dibuat dulu di `barang.js`, `barang3.js`, `teman.js`, `skin.js`, atau `ruang.js`, lalu tambah barisnya di tabel `barang` dengan `id` yang sama.
- **Batas GenCoin per hari dan per hadiah:** tabel `atur_ekonomi`.
- **Tiket Raffle gratis per hari:** baris `tiket_harian` di `atur_ekonomi`. Isi 2, 3, atau 0 untuk mematikannya.
- **Memberi barang atau GenCoin:** `select gx.beri_barang('KODEPEMAIN', 'x-c-bull');` dan `select gx.beri_koin('KODEPEMAIN', 100, 'ganti rugi');`
- **Melihat ekonominya:** `select * from ekonomi_ringkas;` dan `select * from barang_laris;`
- `katalog.json` hanya cadangan untuk melihat-lihat saat server tidak terjangkau. Tidak bisa dipakai membeli.

## Market Roulette dan duel online

Melawan komputer tidak butuh server. Duel dua pemain lewat link room dibuat oleh `server/duel.sql`, jalankan sesudah `siapkan-ranking.sql` dan `market.sql`. Server yang memegang urutan candle, menghitung damage, dan menentukan giliran, jadi tidak bisa dicurangi dari browser.

- **Tidak ada taruhan:** tidak ada GenCoin atau Red Diamond yang berpindah. XP duel teman kecil dan tetap, dan duel yang ditinggal di tengah jalan tidak dihitung.
- **Batasnya:** 45 detik per giliran, 60 room per pemain per hari. Room yang lewat dua hari dihapus saat ada room baru dibuat.
- **Isi candle tertutup:** browser hanya menerima jumlah candle yang tersisa. Isinya hanya dikirim kepada pemain yang memang boleh melihat: sesaat sesudah Market Scan, atau pemilik Market Manipulation. Sesudah Market Scan, candle selalu diacak lagi. Lawan komputer juga tidak mengintip: ia menaksir dari candle yang sudah keluar.
- **Tiga pilihan tiap giliran:** BUY menembak, SELL berlindung, HOLD melewati giliran dan memulihkan 10 HP (`DU.hold`). SELL dan HOLD tidak bisa dua kali berturut-turut, dan sesudah tiga giliran tanpa menembak (`DU.diam`) pemain harus BUY, jadi duel tidak bisa diulur tanpa akhir. Aturan yang sama berlaku untuk lawan komputer.
- **Purple Candle:** satu di tiap isi ulang. Yang menembaknya memilih satu dari tiga kartu tertutup, dari 15 kartu di `DU.kartu` (`duel-mesin.js`) dan `gx.duel_tiga()` (`server/duel.sql`).
- **Tiga alat, tiga isi:** Revolver 6 candle campuran, Shotgun 6 candle dengan satu merah, Laser 4 candle (2 kosong, 1 emas, 1 ungu). Isinya di `DU.senjata` dan `gx.duel_isi()`. Urutan angkanya hijau, emas, kosong, ungu, merah.
- **Critical Hit:** semua pukulan di atas 40 damage (`DU.kritis`). Candle merah selalu 45.
- **Flip Coin:** koinnya 50 banding 50. Angka yang benar memberi satu kartu bebas, kecuali All In Bonus, Black Swan, dan Flip Coin sendiri. Bitcoin yang benar membuka babak penentuan: HP keduanya 1, enam candle baru, suit, lalu pemenangnya mengambil satu candle dan langsung menembak. Tebakan yang salah tidak mengubah apa pun. Di duel teman, koin dan suit diputuskan server, dan pilihan suit pertama tidak pernah dikirim ke lawan sebelum keduanya memilih.
- **Peluang kartu langka:** All In Bonus 2% dan kartu rahasia (Black Swan) 5% tiap Purple Candle, masing-masing dengan pengaturannya sendiri. Ubah `peluang` di `DU.kartu`, dan angka `.06` dan `.21` di `gx.duel_tiga()`. Angka itu peluang satu kartu dikali tiga, karena ada tiga tempat: `.06` untuk All In, lalu ditambah `.15` untuk Black Swan. Tiga belas kartu lain berbagi sisanya sama rata, 7,15% masing-masing.
- **Duel teman mulai kalau dua-duanya siap:** pembuat room memilih tokoh, temannya memilih sesudah masuk, lalu keduanya melihat tokoh dan kemampuan masing-masing di ruang pilih (`status = 'siap'`). `siap_duel()` memeriksa pilihannya: tokoh tidak boleh sama, dan kalau salah satu mengganti tokoh, tanda siap temannya dilepas. Aplikasi versi lama yang belum mengenal ruang ini tetap langsung mulai seperti dulu.
- **500 GenCoin dari All In Bonus** di duel teman ditulis server di `catatan_koin`. Saat melawan komputer, hadiahnya dilaporkan aplikasi, jadi ikut dibatasi `koin_maks_sekali` dan `koin_maks_sehari`.
- **Aturannya ditulis dua kali:** `duel-mesin.js` untuk lawan komputer, `server/duel.sql` untuk lawan teman. Kalau satu angka diubah, ubah juga yang lain.

## Layar duel

- **Layar persiapan** ada di `menu()` di `duel.js`, gayanya di `dualenam.css`: Difficulty berwajah karakter (Easy Innocent, Medium Annoying, Hard Void) di samping Game Guide di kanan atas, judul, lokasi di tengah, Start, lalu satu panel menu tegak berisi Play With Your Friend, Quest Mode, Introduction Character, dan Battle History. Tingkat hanya mengatur kepintaran lawan; lawannya tetap bergantian. Latar dan panelnya mengikuti map: gambarnya di belakang menu, warnanya kolom kelima di `DA` (`duel-tokoh.js`) yang diubah jadi `--zm` dan kawan-kawan oleh `warnai()`.
- **Hadiah Quest Mode** ada di `HADIAH_Q` di `duel.js`: Survival 350 GenCoin kalau keempat lawan tumbang, Daily Challenge 100 GenCoin kalau menang. Masing-masing sekali sehari (WIB), dicatat di `DOM().harian.ambil` sebagai `q-serbu` dan `q-harian`.
- **Perkenalan dan tutorial** ada di `duel-tutorial.js`. Muncul sekali untuk pemain yang belum pernah duel (tandanya `gx-duel-tutor`), selalu bisa dilewati, dan bisa diulang dari Game Guide. Link ajakan teman tidak pernah tertahan tutorial.
- **Chart tengah** ada di `duel-meja.js`. Empat instrumen (`DU_PASAR`), satu per duel. Di antara tembakan gambarnya diam. Saat menembak, candle terbang masuk (`dekat()`, `putar()`), naik turun makin pelan (`tik()`), berhenti di hasilnya (`hasil()`), lalu menjadi bagian dari chart (`lepas()`). Isinya simulasi, jadi tidak pernah menampilkan angka harga.
- **Isi ulang sebelum tiap tembakan** lamanya 1,5 detik (`ISI_L` di `duel.js`). Bingkainya `img/duel/g-{alat}-{p|k|s}.webp`, dirender dari model 3D yang sama dengan gambar alatnya; letak potongannya di `DU_GERAK` dan geraknya di `saat()` dan `gaya()` (`duel-alat.js`).
- **Tanda giliran** ada di `duel-giliran.js`. `set('p')` memutar YOUR TURN, `set('k')` memutar ENEMY TURN, dan panggilan berulang untuk giliran yang sama tidak berbuat apa-apa. Gambarnya `img/duel/gl-*.webp`.
- **`duel-efek.js`** menjelaskan Buff dan Debuff. Ikon di samping nama bisa diketuk, untuk pemain, lawan komputer, dan teman. Isinya diambil dari keadaan duel yang memang terlihat kedua pihak. Isi candle, hasil Market Scan, dan sisa skill lawan tidak pernah ditulis di sana. Efek baru: tambahkan satu baris di `daftar()`.
- **`duel-panduan.js`** adalah Game Guide: Mulai, Candle, Kartu, Strategi, Menang. Semua angkanya diambil dari `duel-mesin.js`.
- **Menu jeda** semua game ada di `G.jeda` di `layar.js`: Kualitas gambar di atas, Keluar di kiri, Lanjut di kanan.

- **`duel-wajah.js`** menampilkan lawan. Satu tokoh satu gambar (`img/duel/<tokoh>.webp`), dan gambarnya tidak pernah berganti. Ia berayun pelan, redup saat diam, dan menyala saat bicara, menembak, atau kena.
- **Perasaannya** ditunjukkan motion graphic di sekeliling gambar: ngomong, marah, sedih, kaget, senang, panik. Kejadian mana memunculkan rasa apa ada di tabel `R`, gambarnya di `GR`, geraknya di `gaya.css` (awalan `wj-`).
- **Supaya mulus di HP,** tempat duel dan lawan adalah lapisan sendiri di belakang kanvas (`du-dn`) yang digerakkan CSS. Kanvasnya hanya menggambar meja, alat, dan ledakan.
- **`duel-kenalan.js`** adalah tab hijau Introduction. Videonya di `vid/kenal-<tokoh>.mp4` dengan gambar awal `.webp`. Menambah tokoh: taruh dua berkas itu, gambar ikonnya di `KN_IKON`, lalu tambahkan namanya di `URUT`.
- **`duel-adegan.js`** berisi bar notifikasi, isi ulang 1,5 detik, lemparan koin, suit, dan petir merah. Kata pujiannya di `DU_PUJI`.
- **`duel-panduan.js`** adalah buku panduan di menu Market Roulette. Semua angkanya dibaca dari `duel-mesin.js`; kisah, kelemahan, dan tujuan tiap lawan ada di `DU_KISAH`.
- **Suara tembakan** disusun di `suara.js`, bagian `RESEP`, tanpa berkas audio.

## Dua bahasa

Bahasa dipilih pemain di awal, di Settings, atau di panel suara. Link langsung ke versi Inggris: tambahkan `?lang=en`. Isi folder `en/` dirakit otomatis dari kamus, jadi jangan diubah satu per satu.

## Batasnya

- Isi repo publik bisa dilihat dan disalin siapa saja.
- Skor dihitung di browser pemain. Server menolak lonjakan yang mustahil, tetapi belum anti curang sepenuhnya, jadi jangan dipakai untuk lomba berhadiah.
- Progres terikat ke browser. Ganti HP atau hapus data browser berarti mulai dari awal.
- Paket gratis Supabase dijeda kalau seminggu tidak dipakai (tinggal dinyalakan lagi dari dashboard), dan membatasi 30 pemain baru per jam dari satu jaringan internet.
- GitHub Pages tidak untuk situs yang menjual sesuatu. Pindahkan ke hosting lain sebelum top up Red Diamond dibuka.
- GEN menjawab dari hitungan data, belum memakai AI.

## Hadiah dan hari aktif

Dibuat oleh `server/hadiah.sql`, jalankan paling akhir. Tabel `hadiah` berisi semua hadiah Red Diamond dan barang dari Bull Run Pass, tiap 7 hari aktif, dan tiap batu rank. Tabel `klaim` mencatat siapa yang sudah mengambil, satu kali per hadiah.

- **Menghentikan hadiah tester 150 Red Diamond:** Table Editor > `hadiah`, baris `tester`, ubah `aktif` jadi `false`.
- **Mengubah jumlah atau syarat:** kolom `jumlah` dan `syarat_n` di tabel yang sama.
- **Daily Login:** tabel `hadiah_login`, satu baris per hari dari 1 sampai 30. `koin` memakai kolom `jumlah`, `barang` memakai kode di tabel `barang`, `lokal` memakai kode tampilan yang gambarnya ada di aplikasi. Satu kali per tanggal WIB menurut jam server. Hari yang terlewat tidak menghapus hitungan. Sesudah hari ke-30, putaran berikutnya mengganti hadiah barang dengan GenCoin.
- **10 besar LIVE RANKING:** tabel `hadiah_juara` berisi Red Diamond dan GenCoin per posisi. Bulan ditutup sendiri begitu ada pemain yang membuka aplikasi di bulan berikutnya, pemenangnya dicatat di tabel `juara`. Syarat minimal XP ada di `atur_ekonomi`, baris `juara_min_xp`. XP masih dihitung di HP pemain dan hanya dibatasi server, jadi hadiahnya sebaiknya tetap barang di dalam aplikasi, bukan uang.
- **Koin besar Bull Run Pass** (level 25, 26, 29, 30) dibagikan server lewat baris `ms1-..k`, supaya tidak bisa diambil dua kali.
- Hari aktif dihitung dengan jam server. XP dan Season Level masih dihitung di HP pemain, lalu kenaikannya dibatasi server.

## Isi folder

| Folder atau file | Gunanya |
|---|---|
| `pengaturan.js` | Alamat dan kunci publik Supabase |
| `server/` | Tabel, aturan akses, dan pemeriksa skor |
| `img/dunia/` | Gambar Peta Tujuh Dunia. Daftar file, asal, dan lisensinya ada di `img/dunia/BACA-DULU.md` |
| `alat/`, `.github/`, `data/` | Pembaruan harga emas otomatis dan hasilnya |
| `uji/` | Uji otomatis: mesin duel Market Roulette dengan 15 kartunya, dan pemeriksaan interaksi di layar, termasuk urutan layar depan Market Roulette, perkenalan dan tutorial, chart yang diam di antara giliran, tanda YOUR TURN dan ENEMY TURN, kartu Purple Candle, empat karakter dan motion graphic-nya, video Introduction, Flip Coin, buku panduan, sambutan pemain baru, Beranda, Daily Login, Bull Run Pass, 10 besar, efek batu, tema, Inventory, Mode lain, Market Keeper, Show Off, Market, dan Trading Room. `uji/dunia.py` memeriksa Peta Tujuh Dunia dan memastikan progres lama tidak berubah. Berjalan sendiri tiap ada perubahan, lihat di tab Actions |
| Selebihnya | Aplikasinya |

## Hak cipta

Nama, logo, karakter, gambar, musik, dan kode GenFX dilindungi hak cipta. Boleh dilihat, tidak boleh dipakai ulang tanpa izin tertulis. Milik pihak lain: d3 (ISC), supabase-js (MIT), font Archivo dan Pixelify Sans (OFL).
