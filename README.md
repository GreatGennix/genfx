# GenFX

Aplikasi belajar forex dan emas sambil bermain: pelajaran singkat, mini game, simulasi, dan ranking langsung. Alat belajar, bukan nasihat keuangan. Tidak ada order sungguhan yang dikirim.

**Coba di sini: https://greatgennix.github.io/genfx/**

## Cara kerjanya

- Halaman ini ditayangkan GitHub Pages dari cabang `main`. Setiap perubahan di repo tayang sendiri dalam beberapa menit.
- **Actions > Perbarui harga emas** mengambil harga tiap 4 jam di hari kerja. Bisa juga dijalankan sendiri lewat **Run workflow**.

## Ranking dan kotak pendapat

Sudah terhubung ke project Supabase `genfx`: tabel, aturan akses, dan kuncinya di `pengaturan.js` sudah terpasang.

Satu setelan harus menyala: **Authentication > Sign In / Providers > Allow anonymous sign-ins**. Tanpa itu pemain tidak bisa masuk ranking atau mengirim pendapat.

Untuk pindah ke project Supabase lain: jalankan `server/siapkan-ranking.sql` di SQL Editor, nyalakan setelan di atas, lalu ganti dua nilai di `pengaturan.js` dengan *Project URL* dan *Publishable key* dari tombol **Connect**. **Jangan pernah** menaruh *Secret key* (`sb_secret_...`) di repo ini.

## Sehari-hari

- **Membaca pendapat:** Supabase > Table Editor > `pendapat`. Hanya kamu yang bisa membukanya.
- **Menyembunyikan pemain:** Table Editor > `peringkat`, ubah kolom `sembunyi` menjadi `true`.
- **Mengosongkan ranking sebelum rilis:** hapus semua baris di `peringkat`.

## Angka pemakaian

Tabel `ukuran` berisi jumlah per hari, tanpa nama dan tanpa nomor pemain. Pemain bisa mematikannya di Profil. Dibuat oleh `server/ukuran.sql`.

- **Membacanya:** Supabase > SQL Editor, jalankan `select * from ukuran_ringkas;`. Isinya pemain baru, sesi, menit per sesi, persen yang menyelesaikan sambutan dan pelajaran pertama, persen game tamat, hadiah yang diambil, ranking yang dibuka, serta persen yang kembali besok dan hari ke-7.
- **Rincian per game:** `select apa, sum(n) from ukuran where apa like 'main_%' or apa like 'tamat_%' group by 1 order by 1;`

## Red Diamond dan ajak teman

Tabelnya `harga`, `dompet`, dan `catatan_diamond`, dibuat oleh `server/diamond.sql`. Pembayaran belum dipasang, jadi diamond hanya bisa ditambah pemilik.

- **Mengisi diamond pemain:** minta kode pemainnya (ada di tab Dompet), lalu di SQL Editor jalankan `select gx.isi_diamond('KODEPEMAIN', 1000, 'top up 25 Des');`. Angka minus mengurangi.
- **Mengubah harga:** Table Editor > `harga`. `aktif = false` berarti berhenti dijual.
- **Ajak teman:** teman dihitung sah kalau sudah ikut ranking dan punya 50 XP. Hadiahnya GenCoin, paling banyak 20 teman.

## Dua bahasa

Bahasa dipilih pemain di awal, di Settings, atau di panel suara. Link langsung ke versi Inggris: tambahkan `?lang=en`. Isi folder `en/` dirakit otomatis dari kamus, jadi jangan diubah satu per satu.

## Batasnya

- Isi repo publik bisa dilihat dan disalin siapa saja.
- Skor dihitung di browser pemain. Server menolak lonjakan yang mustahil, tetapi belum anti curang sepenuhnya, jadi jangan dipakai untuk lomba berhadiah.
- Progres terikat ke browser. Ganti HP atau hapus data browser berarti mulai dari awal.
- Paket gratis Supabase dijeda kalau seminggu tidak dipakai (tinggal dinyalakan lagi dari dashboard), dan membatasi 30 pemain baru per jam dari satu jaringan internet.
- GitHub Pages tidak untuk situs yang menjual sesuatu. Pindahkan ke hosting lain sebelum top up Red Diamond dibuka.
- GEN menjawab dari hitungan data, belum memakai AI.

## Isi folder

| Folder atau file | Gunanya |
|---|---|
| `pengaturan.js` | Alamat dan kunci publik Supabase |
| `server/` | Tabel, aturan akses, dan pemeriksa skor |
| `alat/`, `.github/`, `data/` | Pembaruan harga emas otomatis dan hasilnya |
| `uji/` | Uji otomatis: mesin Market Roulette dan 28 interaksi penting. Berjalan sendiri tiap ada perubahan, lihat di tab Actions |
| Selebihnya | Aplikasinya |

## Hak cipta

Nama, logo, karakter, gambar, musik, dan kode GenFX dilindungi hak cipta. Boleh dilihat, tidak boleh dipakai ulang tanpa izin tertulis. Milik pihak lain: d3 (ISC), supabase-js (MIT), font Archivo dan Pixelify Sans (OFL).
