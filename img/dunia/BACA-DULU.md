# Gambar Peta Tujuh Dunia

Semua gambar di folder ini dipakai oleh Peta Pelajaran (`dunia.js`, `dunia-data.js`). Tidak ada tulisan, logo, atau tombol di dalam gambarnya.

## Susunan folder

| Folder | Dunia | Pelajaran | Isi pelajaran |
|---|---|---|---|
| `1-kerajaan` | The Medieval Origins, The First Kingdom | 1 sampai 6 | Dasar Forex |
| `2-ksatria` | The Knight's Order, The Warrior's Path | 7 sampai 11 | Membaca Chart |
| `3-mesin` | The Steamworks Era, The Age of Machines | 12 sampai 16 | Analisis Teknikal |
| `4-siber` | The Cyberpunk Exchange, The Currency Wars | 17 sampai 21 | Manajemen Risiko |
| `5-bulan` | The Lunar Frontier, The Golden Moon | 22 sampai 26 | Psikologi Trading |
| `6-orbit` | The Orbital Command, Beyond the Markets | 27 sampai 30 | XAUUSD Lanjutan, bagian 1 |
| `7-tak-hingga` | The Infinity Protocol, The Master of Markets | 31 dan 32 | XAUUSD Lanjutan, bagian 2 |

Di tiap folder dunia:

| File | Ukuran | Dipakai di |
|---|---|---|
| `latar-hp.webp` | 960 x 540 | Kartu info dunia |
| `bangunan.webp` | sisi terpanjang 760, latar tembus pandang | Tampilan Daftar |
| `emblem.webp` | 256 x 256, latar tembus pandang | Deretan tujuh dunia, penanda di peta, kartu |
| `benda.webp` | 256 x 256, latar tembus pandang | Benda yang bergerak pelan di peta |
| `kabut.webp` | seukuran wilayahnya, tembus pandang | Kabut untuk dunia yang belum terbuka (dunia 1 selalu terbuka) |

Di folder `peta`:

| File | Ukuran | Dimuat kapan |
|---|---|---|
| `dasar-768.webp` | 768 x 512 | Paling awal di HP |
| `dasar-1280.webp` | 1280 x 853 | Paling awal di laptop |
| `s-baris-kolom.webp` | 24 potong, 384 x 384 | HP, hanya potongan yang sedang dilihat |
| `u-baris-kolom.webp` | 24 potong, 640 x 640 | Laptop, hanya potongan yang sedang dilihat |

## Asal dan lisensi

| Gambar | Asal |
|---|---|
| Peta utama, `latar` 1 dan 2 | Dibuat dengan AI Canva di akun pemilik GenFX, lalu dirapikan dan dibesarkan. Jembatan cahaya dari kota ke pulau ditambahkan sendiri |
| `latar` 3 sampai 7 | Dipotong dari peta utama yang sama |
| `bangunan` 1, 2, 4, 5, 6, 7 | Dipotong dari peta utama atau `latar` di atas |
| `bangunan` 3, semua `emblem`, semua `benda`, semua `kabut` | Karya baru, dibuat dari nol sebagai gambar 3D dan gambar hitung untuk GenFX |

Tidak ada gambar dari situs lain atau bank foto. Ketentuan Canva mengizinkan pemakaian komersial untuk hasil AI-nya, tapi hasil AI tidak dijamin unik, dan tidak boleh diakui sebagai buatan tangan. Karena itu label "dibuat dengan AI" disimpan di dalam file dan ditulis kecil di bawah peta. Jangan dihapus.

Latar ukuran penuh (1920 x 1080), peta utama 3840 x 2560, emblem PNG 512, dan lembar referensi cahaya ada di paket aset yang terpisah, supaya aplikasi tetap ringan.

Alat bantu: Blender untuk 3D, Real-ESRGAN (BSD-3) untuk membesarkan, ISNet dari rembg untuk memotong latar.
