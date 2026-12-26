-- GenFX Market: katalog, buku catatan GenCoin, inventaris, dan pembelian.
-- Jalankan sesudah siapkan-ranking.sql dan diamond.sql. Aman dijalankan ulang: saldo, barang pemain, dan harga yang sudah kamu ubah tidak ditimpa.
-- Prinsipnya: browser hanya meminta. Yang memeriksa harga, saldo, dan kepemilikan adalah server, dalam satu transaksi.

-- Angka ekonomi. Ubah di Table Editor, langsung berlaku.
create table if not exists public.atur_ekonomi (
  kunci text primary key,
  nilai integer not null,
  ket   text not null default ''
);
insert into public.atur_ekonomi (kunci, nilai, ket) values
  ('koin_maks_sehari', 2000, 'GenCoin paling banyak yang bisa masuk per pemain per hari'),
  ('koin_maks_sekali', 500,  'GenCoin paling banyak dalam satu hadiah'),
  ('koin_awal_maks',   3000, 'Saldo lama yang boleh dibawa saat pertama kali tersambung'),
  ('tiket_harian',     3,    'Tiket Raffle gratis per pemain per hari. 0 berarti dimatikan')
on conflict (kunci) do nothing;

-- Katalog. Tambah baris untuk barang baru, aktif = false untuk menariknya dari toko. Barang yang sudah dibeli tetap milik pemain.
create table if not exists public.barang (
  id       text primary key check (id ~ '^x-[a-z0-9-]{2,28}$'),
  jenis    text not null check (jenis in ('tp', 'km', 'bk', 'nk', 'ct', 'bn', 'sc', 'st', 'fx', 'bl', 'sk', 'fp', 'tm', 'wd', 'wj', 'wl', 'wm', 'wy', 'wk', 'wn', 'wr', 'wh')),
  kategori text not null,
  langka   smallint not null default 0 check (langka between 0 and 4),   -- 0 Common, 1 Rare, 2 Epic, 3 Legendary, 4 Mythic
  mata     text not null check (mata in ('koin', 'diamond')),
  harga    integer not null check (harga > 0),
  nama     text not null,
  ket_id   text not null default '',
  ket_en   text not null default '',
  selesai  timestamptz,                                                    -- kosong berarti selalu dijual
  urut     integer not null default 0,
  mulai    timestamptz,
  aktif    boolean not null default true,
  dibuat   timestamptz not null default now(),
  constraint belajar_tanpa_diamond check (jenis <> 'bl' or mata = 'koin')   -- latihan belajar tidak pernah dijual dengan Red Diamond
);
-- Untuk server yang tabelnya sudah ada: jenis barang baru, dan syarat batu rank untuk barang langka.
alter table public.barang drop constraint if exists barang_jenis_check;
alter table public.barang add constraint barang_jenis_check check (jenis in ('tp', 'km', 'bk', 'nk', 'ct', 'bn', 'sc', 'st', 'fx', 'bl', 'sk', 'fp', 'tm', 'wd', 'wj', 'wl', 'wm', 'wy', 'wk', 'wn', 'wr', 'wh'));
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'barang' and column_name = 'syarat') then
    alter table public.barang add column syarat smallint not null default 1 check (syarat between 1 and 15);   -- batu rank paling rendah untuk membeli
    update public.barang set syarat = case langka when 3 then 8 when 4 then 12 else 1 end;
  end if;
end $$;
insert into public.barang (id, jenis, kategori, langka, mata, harga, nama, ket_id, ket_en, selesai, urut, syarat) values
  ('x-kaca', 'km', 'outfit', 0, 'koin', 70, 'Round Glasses', 'Kacamata bulat berbingkai emas. GEN jadi terlihat habis membaca satu buku.', 'Round glasses with a gold rim. GEN looks like it just finished a book.', null, 0, 1),
  ('x-topi', 'tp', 'outfit', 0, 'koin', 90, 'Trader Cap', 'Topi zamrud dengan candle emas di depan. Cocok untuk hari pertama.', 'An emerald cap with a gold candle on the front. Good for day one.', null, 1, 1),
  ('x-deal', 'km', 'outfit', 1, 'koin', 170, 'Deal Shades', 'Kacamata hitam kotak-kotak. Dipakai setelah disiplin, bukan sebelum.', 'Blocky black shades. Wear them after the discipline, not before.', null, 2, 1),
  ('x-helm', 'tp', 'outfit', 1, 'koin', 180, 'Miner Helmet', 'Helm tambang dengan lampu yang menyala. Teman setia Gold Mine Runner.', 'A mining helmet with a lamp that glows. A loyal friend of Gold Mine Runner.', null, 3, 1),
  ('x-headset', 'tp', 'outfit', 1, 'koin', 200, 'Desk Headset', 'Headset emas untuk yang serius mendengarkan berita.', 'A gold headset for people who listen to the news properly.', null, 4, 1),
  ('x-monokel', 'km', 'outfit', 2, 'koin', 360, 'Gold Monocle', 'Kacamata satu lensa. The Market Keeper menyetujuinya.', 'A single-lens eyeglass. The Market Keeper approves.', null, 5, 1),
  ('x-tudung', 'tp', 'outfit', 2, 'koin', 450, 'Shadow Hood', 'Tudung ungu gelap bertepi emas. Tenang, tidak banyak bicara.', 'A dark purple hood with a gold edge. Calm, and says little.', null, 6, 1),
  ('x-visor', 'km', 'outfit', 3, 'diamond', 160, 'Ruby Visor', 'Pelindung mata dari rubi tipis. Kilaunya berjalan pelan.', 'A thin ruby visor. The shine moves slowly across it.', null, 7, 8),
  ('x-mahkota', 'tp', 'outfit', 3, 'diamond', 220, 'Emerald Crown', 'Mahkota emas dengan lima zamrud. Untuk yang ingin dilihat dari jauh.', 'A gold crown with five emeralds. For those who want to be seen from afar.', null, 8, 8),
  ('x-pesta', 'tp', 'outfit', 1, 'koin', 120, 'Party Hat 2027', 'Topi pesta pergantian tahun.', 'A party hat for the new year.', '2027-01-31T16:59:59Z', 9, 1),
  ('x-t-candle', 'nk', 'profil', 0, 'koin', 80, 'Candle Master', 'Gelar: hafal bentuk candle satu per satu.', 'Title: knows the candle shapes one by one.', null, 10, 1),
  ('x-daun', 'bk', 'profil', 0, 'koin', 110, 'Emerald Laurel', 'Bingkai daun zamrud, seperti mahkota pemenang zaman dulu.', 'A frame of emerald leaves, like the wreath of an old champion.', null, 11, 1),
  ('x-t-berani', 'nk', 'profil', 1, 'koin', 140, 'Fearless Analyst', 'Gelar: berani menunggu saat orang lain buru-buru.', 'Title: brave enough to wait while others rush.', null, 12, 1),
  ('x-t-selamat', 'nk', 'profil', 1, 'koin', 140, 'Market Survivor', 'Gelar: masih di sini karena menjaga modalnya.', 'Title: still here because the capital was protected.', null, 13, 1),
  ('x-lilin', 'bk', 'profil', 1, 'koin', 240, 'Candle Ring', 'Tiga puluh candle melingkari fotomu.', 'Thirty candles circle your photo.', null, 14, 1),
  ('x-t-zamrud', 'nk', 'profil', 2, 'koin', 260, 'Emerald Strategist', 'Gelar: selalu datang dengan rencana.', 'Title: always arrives with a plan.', null, 15, 1),
  ('x-t-xau', 'nk', 'profil', 2, 'koin', 300, 'The XAU Hunter', 'Gelar: sabar menunggu emas datang ke tempatnya.', 'Title: waits patiently for gold to come to the right place.', null, 16, 1),
  ('x-halo', 'bk', 'profil', 2, 'koin', 480, 'Coin Halo', 'Delapan koin mengelilingi fotomu tanpa berhenti.', 'Eight coins orbit your photo without stopping.', null, 17, 1),
  ('x-neon', 'bk', 'profil', 2, 'koin', 520, 'Neon Pulse', 'Dua cincin cahaya yang berputar berlawanan arah.', 'Two rings of light turning in opposite directions.', null, 18, 1),
  ('x-t-grand', 'nk', 'profil', 3, 'diamond', 180, 'Grand Trader', 'Gelar langka untuk pajangan. Tidak menambah skor apa pun.', 'A rare title for show. It adds nothing to any score.', null, 19, 8),
  ('x-rubi', 'bk', 'profil', 3, 'diamond', 260, 'Ruby Crown', 'Bingkai dari potongan rubi, dengan mahkota kecil di atasnya.', 'A frame of cut rubies with a small crown on top.', null, 20, 8),
  ('x-naga', 'bk', 'profil', 4, 'diamond', 520, 'Dragon Coil', 'Naga emas melingkari fotomu dan menjaganya.', 'A gold dragon coils around your photo and guards it.', null, 21, 12),
  ('x-c-lilin', 'ct', 'teman', 0, 'koin', 150, 'Candle Robot', 'Robot kecil berbentuk candle hijau. Rajin dan mudah senang.', 'A small robot shaped like a green candle. Hardworking and easy to please.', null, 22, 1),
  ('x-c-bull', 'ct', 'teman', 1, 'koin', 260, 'Mini Bull', 'Banteng kecil yang selalu semangat. Ikut melompat saat kamu selesai belajar.', 'A little bull that is always cheerful. Jumps when you finish a lesson.', null, 23, 1),
  ('x-c-bear', 'ct', 'teman', 1, 'koin', 260, 'Mini Bear', 'Beruang tenang yang suka mengingatkan soal stop loss.', 'A calm bear that likes to remind you about the stop loss.', null, 24, 1),
  ('x-c-rubah', 'ct', 'teman', 2, 'koin', 520, 'Emerald Fox', 'Rubah zamrud yang cerdik. Ekornya bergerak saat ia berpikir.', 'A clever emerald fox. Its tail moves when it thinks.', null, 25, 1),
  ('x-c-roh', 'ct', 'teman', 2, 'koin', 540, 'Liquidity Spirit', 'Roh air dari pasar yang ramai. Melayang dan suka bercanda.', 'A water spirit from a busy market. It floats and likes to joke.', null, 26, 1),
  ('x-c-owl', 'ct', 'teman', 2, 'koin', 560, 'Golden Owl', 'Burung hantu emas yang bijak. Menemani belajar malam.', 'A wise golden owl. Good company for late study.', null, 27, 1),
  ('x-c-naga', 'ct', 'teman', 3, 'diamond', 380, 'Gold Dragon', 'Anak naga emas. Menyembur api kecil saat merayakan.', 'A baby gold dragon. Breathes a small flame when it celebrates.', null, 28, 8),
  ('x-c-devil', 'ct', 'teman', 4, 'diamond', 680, 'Shadow Devil', 'Setan kecil penjaga tengah malam. Nakal, tapi patuh pada rencana.', 'A little devil of midnight. Naughty, but it follows the plan.', null, 29, 12),
  ('x-b-tide', 'bn', 'banner', 0, 'koin', 120, 'Emerald Tide', 'Ombak zamrud di bawah bulan.', 'Emerald waves under the moon.', null, 30, 1),
  ('x-b-jalan', 'bn', 'banner', 1, 'koin', 240, 'The Golden Journey', 'Jalan emas menuju puncak. Panjang, tapi terlihat ujungnya.', 'A golden road to the peak. Long, but you can see the end.', null, 31, 1),
  ('x-b-vault', 'bn', 'banner', 2, 'koin', 460, 'The Vault', 'Pintu brankas yang terbuka sedikit. Modalmu aman di dalam.', 'A vault door, slightly open. Your capital is safe inside.', null, 32, 1),
  ('x-b-komet', 'bn', 'banner', 3, 'diamond', 240, 'Ruby Comet', 'Komet merah permata melintas di langit malam.', 'A ruby comet crossing the night sky.', null, 33, 8),
  ('x-b-2027', 'bn', 'banner', 1, 'koin', 150, 'Hello 2027', 'Kembang api di atas kota. Kenangan dari tahun pertama GenFX.', 'Fireworks over the city. A memory from the first year of GenFX.', '2027-01-31T16:59:59Z', 34, 1),
  ('x-s-lantai', 'sc', 'koleksi', 0, 'koin', 100, 'Trading Floor', 'Latar kartu Show Off: lantai bursa di malam hari.', 'Show Off card scene: a trading floor at night.', null, 35, 1),
  ('x-k-bull', 'st', 'koleksi', 0, 'koin', 110, 'Bull Pack', 'Empat stiker semangat untuk kartu Show Off-mu.', 'Four cheerful stickers for your Show Off card.', null, 36, 1),
  ('x-k-disiplin', 'st', 'koleksi', 0, 'koin', 110, 'Discipline Pack', 'Empat stiker untuk yang bangga pada aturannya.', 'Four stickers for people proud of their rules.', null, 37, 1),
  ('x-k-mood', 'st', 'koleksi', 1, 'koin', 180, 'Market Mood Pack', 'Empat stiker suasana hati pasar.', 'Four stickers for every market mood.', null, 38, 1),
  ('x-f-emas', 'fx', 'koleksi', 1, 'koin', 200, 'Gold Rain', 'Perayaanmu berubah jadi hujan koin emas.', 'Your celebrations turn into a rain of gold coins.', null, 39, 1),
  ('x-f-zamrud', 'fx', 'koleksi', 1, 'koin', 200, 'Emerald Burst', 'Perayaanmu berubah jadi ledakan zamrud.', 'Your celebrations turn into a burst of emeralds.', null, 40, 1),
  ('x-s-emas', 'sc', 'koleksi', 1, 'koin', 220, 'Gold Vault', 'Latar kartu Show Off: dinding emas batangan.', 'Show Off card scene: a wall of gold bars.', null, 41, 1),
  ('x-f-2027', 'fx', 'koleksi', 2, 'koin', 300, 'Midnight Fireworks', 'Perayaanmu berubah jadi kembang api tahun baru.', 'Your celebrations turn into New Year fireworks.', '2027-01-31T16:59:59Z', 42, 1),
  ('x-s-aurora', 'sc', 'koleksi', 2, 'koin', 380, 'Night Aurora', 'Latar kartu Show Off: cahaya kutub di atas gunung.', 'Show Off card scene: northern lights above the mountains.', null, 43, 1),
  ('x-f-rubi', 'fx', 'koleksi', 3, 'diamond', 140, 'Ruby Storm', 'Perayaanmu berubah jadi badai permata merah.', 'Your celebrations turn into a storm of red gems.', null, 44, 8),
  ('x-s-karpet', 'sc', 'koleksi', 3, 'diamond', 150, 'Red Carpet', 'Latar kartu Show Off: panggung merah dengan lampu sorot.', 'Show Off card scene: a red stage with spotlights.', null, 45, 8),
  ('x-l-tren', 'bl', 'belajar', 0, 'koin', 60, 'Trend Reader', 'Dua belas chart emas asli. Tentukan arahnya: naik, turun, atau datar.', 'Twelve real gold charts. Decide the direction: up, down, or flat.', null, 46, 1),
  ('x-l-candle', 'bl', 'belajar', 0, 'koin', 60, 'Candle Reader', 'Dua belas candle dari pasar emas sungguhan. Kenali bentuknya.', 'Twelve candles from the real gold market. Recognize the shape.', null, 47, 1),
  ('x-l-level', 'bl', 'belajar', 1, 'koin', 80, 'Support and Resistance', 'Dua belas chart. Cari garis yang paling sering memantulkan harga.', 'Twelve charts. Find the line that bounced the price most often.', null, 48, 1),
  ('x-l-risiko', 'bl', 'belajar', 1, 'koin', 80, 'Risk Desk', 'Dua belas rencana trade. Hitung risk/reward sebelum memutuskan.', 'Twelve trade plans. Work out the risk/reward before deciding.', null, 49, 1),
  ('x-h-rimba', 'sk', 'kulit', 0, 'koin', 120, 'Forest Skin', 'Hewanmu berbulu daun, dengan daun yang berputar pelan di sekelilingnya.', 'Your animal wears leaves, with more leaves drifting around it.', null, 50, 1),
  ('x-h-sakura', 'sk', 'kulit', 1, 'koin', 240, 'Sakura Skin', 'Merah muda lembut dengan kelopak bunga yang jatuh satu per satu.', 'Soft pink with petals falling one by one.', null, 51, 1),
  ('x-h-samudra', 'sk', 'kulit', 1, 'koin', 270, 'Ocean Skin', 'Biru laut dalam. Ombak melingkar dan gelembung naik di sekitarnya.', 'Deep sea blue. Waves circle around it and bubbles rise.', null, 52, 1),
  ('x-h-petir', 'sk', 'kulit', 2, 'koin', 520, 'Thunder Skin', 'Garis tepinya menyala kuning, dan petir menyambar di sampingnya.', 'Glowing yellow edges, with lightning striking beside it.', null, 53, 1),
  ('x-h-hantu', 'sk', 'kulit', 2, 'koin', 560, 'Phantom Skin', 'Setengah bayangan. Kabut ungu naik dan tiga cahaya mengitarinya.', 'Half shadow. Purple mist rises and three lights circle it.', null, 54, 1),
  ('x-h-surya', 'sk', 'kulit', 3, 'diamond', 420, 'Solar Skin', 'Mahkota matahari yang berputar di belakang hewanmu.', 'A crown of sunlight turns behind your animal.', null, 55, 8),
  ('x-h-abadi', 'sk', 'kulit', 4, 'diamond', 900, 'Celestial Skin', 'Sayap cahaya, lingkaran bintang, dan kristal putih dari ujung ke ujung.', 'Wings of light, a ring of stars, and white crystal from end to end.', null, 56, 12),
  ('x-wr-zamrud', 'wr', 'ruang', 0, 'koin', 90, 'Emerald Rug', 'Karpet bundar zamrud bertepi emas.', 'A round emerald rug with a gold edge.', null, 57, 1),
  ('x-wh-tanaman', 'wh', 'ruang', 0, 'koin', 80, 'Monstera', 'Tanaman hijau besar. Ruangan jadi terasa hidup.', 'A big green plant. The room feels alive.', null, 58, 1),
  ('x-wl-kayu', 'wl', 'ruang', 0, 'koin', 100, 'Herringbone Oak', 'Lantai kayu bermotif tulang ikan.', 'Wooden floor in a herringbone pattern.', null, 59, 1),
  ('x-wd-panel', 'wd', 'ruang', 0, 'koin', 110, 'Walnut Panels', 'Dinding kayu kenari yang hangat.', 'Warm walnut wall panels.', null, 60, 1),
  ('x-wj-kota', 'wj', 'ruang', 0, 'koin', 130, 'City Night', 'Jendela dengan lampu kota di malam hari.', 'A window over the city lights at night.', null, 61, 1),
  ('x-wy-dua', 'wy', 'ruang', 0, 'koin', 150, 'Dual Monitors', 'Dua layar berdampingan. Satu untuk candle, satu untuk garis.', 'Two screens side by side. One for candles, one for lines.', null, 62, 1),
  ('x-wn-xau', 'wn', 'ruang', 1, 'koin', 190, 'XAU Neon', 'Lampu neon XAU berwarna emas.', 'An XAU neon sign in gold.', null, 63, 1),
  ('x-wn-bull', 'wn', 'ruang', 1, 'koin', 210, 'Bull Neon', 'Kepala banteng dari lampu neon hijau.', 'A bull head in green neon.', null, 64, 1),
  ('x-wm-jati', 'wm', 'ruang', 1, 'koin', 220, 'Teak Desk', 'Meja jati dengan enam laci bergagang emas.', 'A teak desk with six gold-handled drawers.', null, 65, 1),
  ('x-wk-game', 'wk', 'ruang', 1, 'koin', 230, 'Racing Chair', 'Kursi balap hitam hijau untuk sesi yang panjang.', 'A black and green racing chair for long sessions.', null, 66, 1),
  ('x-wl-marmer', 'wl', 'ruang', 1, 'koin', 240, 'Pearl Marble', 'Lantai marmer putih mutiara dengan garis emas.', 'Pearl white marble with gold lines.', null, 67, 1),
  ('x-wr-batik', 'wr', 'ruang', 1, 'koin', 250, 'Batik Kawung Rug', 'Karpet bermotif kawung, dari Indonesia.', 'A rug with the kawung pattern, from Indonesia.', null, 68, 1),
  ('x-wd-marmer', 'wd', 'ruang', 1, 'koin', 260, 'Emerald Marble', 'Dinding marmer zamrud dengan urat emas.', 'Emerald marble walls with gold veins.', null, 69, 1),
  ('x-wh-bull', 'wh', 'ruang', 1, 'koin', 270, 'Bronze Bull', 'Patung banteng perunggu di atas alas batu.', 'A bronze bull on a stone base.', null, 70, 1),
  ('x-wj-sawah', 'wj', 'ruang', 1, 'koin', 280, 'Rice Terrace Dawn', 'Pagi di sawah bertingkat, dengan gunung di kejauhan.', 'Morning over the rice terraces, with a mountain far away.', null, 71, 1),
  ('x-wr-raja', 'wr', 'ruang', 2, 'koin', 380, 'Royal Rug', 'Karpet merah bertabur butiran emas.', 'A red rug scattered with gold beads.', null, 72, 1),
  ('x-wk-kulit', 'wk', 'ruang', 2, 'koin', 420, 'Leather Boss Chair', 'Kursi kulit cokelat dengan kancing emas.', 'A brown leather chair with gold buttons.', null, 73, 1),
  ('x-wl-grid', 'wl', 'ruang', 2, 'koin', 430, 'Neon Grid', 'Lantai kaca gelap dengan garis cahaya.', 'A dark glass floor with lines of light.', null, 74, 1),
  ('x-wh-emas', 'wh', 'ruang', 2, 'koin', 440, 'Gold Bar Stack', 'Enam emas batangan yang tersusun rapi.', 'Six gold bars, neatly stacked.', null, 75, 1),
  ('x-wd-beludru', 'wd', 'ruang', 2, 'koin', 460, 'Midnight Velvet', 'Dinding beludru ungu dengan paku emas.', 'Purple velvet walls with gold studs.', null, 76, 1),
  ('x-wm-direktur', 'wm', 'ruang', 2, 'koin', 470, 'Executive Desk', 'Meja direktur berlapis kulit hijau dan emas.', 'An executive desk in green leather and gold.', null, 77, 1),
  ('x-wj-aurora', 'wj', 'ruang', 2, 'koin', 480, 'Polar Lights', 'Cahaya kutub menari di luar jendela.', 'Northern lights dance outside the window.', null, 78, 1),
  ('x-wh-brankas', 'wh', 'ruang', 2, 'koin', 490, 'Private Vault', 'Brankas pribadi. Pengingat bahwa modal dijaga dulu.', 'A private vault. A reminder to protect the capital first.', null, 79, 1),
  ('x-wy-tiga', 'wy', 'ruang', 2, 'koin', 500, 'Triple Ultrawide', 'Tiga layar lengkung bertepi emas.', 'Three curved screens with gold edges.', null, 80, 1),
  ('x-wh-koi', 'wh', 'ruang', 2, 'koin', 520, 'Koi Tank', 'Akuarium dengan dua ikan koi yang berenang pelan.', 'A tank with two koi swimming slowly.', null, 81, 1),
  ('x-wn-diamond', 'wn', 'ruang', 3, 'diamond', 180, 'Red Diamond Neon', 'Neon Red Diamond yang menyala di dinding.', 'A Red Diamond neon glowing on the wall.', null, 82, 8),
  ('x-wd-emas', 'wd', 'ruang', 3, 'diamond', 240, 'Vault Wall', 'Dinding dari emas batangan, dengan kilau yang lewat pelan.', 'A wall of gold bars, with a slow passing shine.', null, 83, 8),
  ('x-wj-orbit', 'wj', 'ruang', 3, 'diamond', 280, 'Orbit View', 'Bumi terlihat dari jendelamu.', 'You can see the Earth from your window.', null, 84, 8),
  ('x-wm-rubi', 'wm', 'ruang', 3, 'diamond', 320, 'Ruby Command Desk', 'Meja komando dengan rubi besar yang berdenyut.', 'A command desk with a large pulsing ruby.', null, 85, 8),
  ('x-wh-telur', 'wh', 'ruang', 4, 'diamond', 540, 'Dragon Egg', 'Telur naga emas. Sesekali ada cahaya dari dalam retakannya.', 'A golden dragon egg. Now and then light escapes from the crack.', null, 86, 12),
  ('x-wy-holo', 'wy', 'ruang', 4, 'diamond', 560, 'Hologram Chart', 'Chart emas asli yang melayang di atas meja.', 'The real gold chart, floating above your desk.', null, 87, 12),
  ('x-wk-takhta', 'wk', 'ruang', 4, 'diamond', 620, 'Golden Throne', 'Takhta emas berlapis beludru merah.', 'A golden throne lined with red velvet.', null, 88, 12)
on conflict (id) do nothing;

-- Barang tambahan, Desember 2026. Epic dan Legendary baru dijual dengan GenCoin, supaya koin dari Daily Login dan Bull Run Pass punya tujuan.
insert into public.barang (id, jenis, kategori, langka, mata, harga, nama, ket_id, ket_en, selesai, urut, syarat) values
  ('x-beret', 'tp', 'outfit', 0, 'koin', 100, 'Lofi Beret', 'Baret krem dengan pensil terselip. Teman menggambar garis tren.', 'A cream beret with a pencil tucked in. Made for drawing trend lines.', null, 89, 1),
  ('x-bunga', 'tp', 'outfit', 1, 'koin', 260, 'Frangipani Crown', 'Mahkota bunga kamboja dari Bali. Kelopaknya bergerak pelan.', 'A frangipani flower crown from Bali. The petals move gently.', null, 90, 1),
  ('x-astro', 'tp', 'outfit', 2, 'koin', 1100, 'Astro Helmet', 'Helm astronaut dengan bintang yang lewat di kacanya.', 'An astronaut helmet with stars passing across the glass.', null, 91, 1),
  ('x-sihir', 'tp', 'outfit', 2, 'koin', 1200, 'Wick Wizard Hat', 'Topi penyihir dengan candle yang melayang di sekelilingnya.', 'A wizard hat with candles floating around it.', null, 92, 1),
  ('x-kabuto', 'tp', 'outfit', 3, 'koin', 3200, 'Golden Kabuto', 'Helm samurai emas. Tanduknya memantulkan cahaya.', 'A golden samurai helmet. Light runs along its horns.', null, 93, 8),
  ('x-malaikat', 'tp', 'outfit', 4, 'diamond', 780, 'Celestial Halo', 'Lingkaran cahaya dan sepasang sayap kecil yang mengepak.', 'A ring of light and a pair of small wings that flap.', null, 94, 12),
  ('x-bintang', 'km', 'outfit', 1, 'koin', 220, 'Star Shades', 'Kacamata bintang berwarna emas. Untuk hari yang cerah.', 'Golden star glasses. For the bright days.', null, 95, 1),
  ('x-vr', 'km', 'outfit', 2, 'koin', 950, 'VR Rig', 'Kacamata VR dengan chart kecil yang berjalan di depannya.', 'A VR headset with a tiny chart running across the front.', null, 96, 1),
  ('x-laser', 'km', 'outfit', 3, 'koin', 2800, 'Laser Eyes', 'Dua sorot laser merah. Tatapannya tajam, tangannya tetap sabar.', 'Two red laser beams. Sharp eyes, patient hands.', null, 97, 8),
  ('x-c-koin', 'ct', 'teman', 0, 'koin', 180, 'Coin Buddy', 'Koin emas kecil yang suka berputar saat senang.', 'A little gold coin that loves to spin when it is happy.', null, 98, 1),
  ('x-c-pinguin', 'ct', 'teman', 1, 'koin', 380, 'Pip Penguin', 'Penguin mungil bersyal hijau. Jalannya goyang, rencananya lurus.', 'A tiny penguin in a green scarf. Wobbly walk, straight plan.', null, 99, 1),
  ('x-c-kucing', 'ct', 'teman', 1, 'koin', 420, 'Lucky Kitten', 'Kucing putih yang terus melambai. Loncengnya berbunyi pelan.', 'A white cat that never stops waving. Its bell rings softly.', null, 100, 1),
  ('x-c-axo', 'ct', 'teman', 2, 'koin', 1300, 'Crystal Axolotl', 'Axolotl kristal dengan insang yang menyala bergantian.', 'A crystal axolotl whose gills light up one by one.', null, 101, 1),
  ('x-c-phoenix', 'ct', 'teman', 3, 'koin', 3800, 'Phoenix Chick', 'Anak phoenix yang terbakar tanpa pernah habis. Terbang memutar saat kamu menang.', 'A phoenix chick that burns without fading. It flies a loop when you win.', null, 102, 8),
  ('x-c-paus', 'ct', 'teman', 4, 'diamond', 1000, 'Cosmic Whale', 'Paus dari luar angkasa. Galaksi berputar di tubuhnya, dan bintang mengikutinya.', 'A whale from outer space. A galaxy turns inside it, and stars follow along.', null, 103, 12),
  ('x-h-salju', 'sk', 'kulit', 0, 'koin', 150, 'Snow Skin', 'Bulu putih bersih dengan butiran salju yang turun pelan.', 'Clean white fur with snowflakes falling slowly.', null, 104, 1),
  ('x-h-permen', 'sk', 'kulit', 1, 'koin', 320, 'Candy Skin', 'Warna permen yang ceria, dengan taburan gula di sekelilingnya.', 'Cheerful candy colours, with sprinkles all around.', null, 105, 1),
  ('x-h-cyber', 'sk', 'kulit', 2, 'koin', 1200, 'Cyber Skin', 'Garis cahaya biru dan cincin data yang berputar.', 'Blue lines of light and a turning ring of data.', null, 106, 1),
  ('x-h-lava', 'sk', 'kulit', 3, 'koin', 3500, 'Lava Skin', 'Batu hitam yang retak, dengan lava dan bara yang naik.', 'Cracked black stone, with lava and rising embers.', null, 107, 8),
  ('x-h-kosmos', 'sk', 'kulit', 4, 'diamond', 950, 'Cosmos Skin', 'Galaksi berputar di belakang hewanmu, dikelilingi planet dan bintang jatuh.', 'A galaxy turns behind your animal, with planets and shooting stars.', null, 108, 12),
  ('x-wh-bonsai', 'wh', 'ruang', 0, 'koin', 140, 'Bonsai Tree', 'Bonsai tua di pot biru. Simbol kesabaran.', 'An old bonsai in a blue pot. A symbol of patience.', null, 109, 1),
  ('x-wh-kucing', 'wh', 'ruang', 1, 'koin', 330, 'Maneki-neko', 'Kucing keberuntungan yang tangannya terus melambai.', 'A lucky cat whose paw never stops waving.', null, 110, 1),
  ('x-wn-roket', 'wn', 'ruang', 2, 'koin', 900, 'Moonshot Neon', 'Roket neon yang meluncur ke bulan, lalu mengulanginya.', 'A neon rocket that flies to the moon, then does it again.', null, 111, 1),
  ('x-wh-gramofon', 'wh', 'ruang', 2, 'koin', 980, 'Gold Gramophone', 'Gramofon emas. Piringannya berputar dan notnya melayang.', 'A gold gramophone. The record spins and the notes float.', null, 112, 1),
  ('x-wk-telur', 'wk', 'ruang', 2, 'koin', 1050, 'Pearl Egg Chair', 'Kursi telur mutiara dengan bantalan zamrud.', 'A pearl egg chair with emerald cushions.', null, 113, 1),
  ('x-wm-es', 'wm', 'ruang', 2, 'koin', 1150, 'Crystal Desk', 'Meja kristal biru yang membiaskan cahaya.', 'A blue crystal desk that bends the light.', null, 114, 1),
  ('x-wj-laut', 'wj', 'ruang', 2, 'koin', 1250, 'Deep Sea View', 'Paus dan ikan lewat di luar jendelamu.', 'A whale and fish drift past your window.', null, 115, 1),
  ('x-wr-naga', 'wr', 'ruang', 3, 'koin', 3000, 'Dragon Rug', 'Naga emas melingkar di karpet hitam. Matanya menyala.', 'A gold dragon coiled on a black rug. Its eyes glow.', null, 116, 8),
  ('x-wl-awan', 'wl', 'ruang', 3, 'koin', 3400, 'Cloud Floor', 'Lantai awan yang bergerak pelan di bawah kakimu.', 'A floor of clouds drifting slowly under your feet.', null, 117, 8),
  ('x-wd-galaksi', 'wd', 'ruang', 3, 'koin', 3600, 'Galaxy Wall', 'Dinding galaksi dengan bintang yang berkelip dan jatuh.', 'A galaxy wall with stars that twinkle and fall.', null, 118, 8)
on conflict (id) do nothing;
-- Barang Red Diamond yang dulu ada di jalur Premium Bull Run Pass. fp = foto profil, tm = tema aplikasi.
insert into public.barang (id, jenis, kategori, langka, mata, harga, nama, ket_id, ket_en, selesai, urut, syarat) values
  ('x-t-klub', 'nk', 'profil', 3, 'diamond', 200, 'Red Diamond Club', 'Gelar anggota klub permata merah.', 'The title of the red gem club.', null, 119, 8),
  ('x-a-rubi', 'fp', 'profil', 3, 'diamond', 250, 'Red Diamond Photo', 'Foto profil bergambar permata merah.', 'A profile photo with the red gem.', null, 120, 8),
  ('x-m-merah', 'tm', 'profil', 3, 'diamond', 400, 'Red Diamond Theme', 'Seluruh aplikasi berganti ke merah burgundy.', 'The whole app turns burgundy red.', null, 121, 8),
  ('x-h-rubi', 'sk', 'kulit', 3, 'diamond', 450, 'Ruby Skin', 'Hewanmu dipahat dari rubi, dikelilingi delapan permata.', 'Your animal carved from ruby, circled by eight gems.', null, 122, 8),
  ('x-h-bullrun', 'sk', 'kulit', 4, 'diamond', 980, 'Bull Run Skin', 'Tanduk emas, api hijau, dan candle yang naik di sekeliling hewanmu.', 'Golden horns, green fire, and rising candles around your animal.', null, 123, 12)
on conflict (id) do nothing;
-- Tema aplikasi yang dijual dengan GenCoin. Tema yang sama juga terbuka gratis di batunya masing-masing.
insert into public.barang (id, jenis, kategori, langka, mata, harga, nama, ket_id, ket_en, selesai, urut, syarat) values
  ('x-m-ombak', 'tm', 'profil', 1, 'koin', 400, 'Ocean Wave Theme', 'Seluruh aplikasi berganti ke biru laut, lengkap dengan ombaknya.', 'The whole app turns ocean blue, waves included.', null, 124, 1),
  ('x-m-biru', 'tm', 'profil', 2, 'koin', 900, 'Blue Diamond Theme', 'Seluruh aplikasi berganti ke biru berlian.', 'The whole app turns diamond blue.', null, 125, 1),
  ('x-m-putih', 'tm', 'profil', 2, 'koin', 900, 'White Diamond Theme', 'Seluruh aplikasi berganti ke perak mutiara.', 'The whole app turns silver pearl.', null, 126, 1)
on conflict (id) do nothing;
-- Hadiah yang tidak dijual: hanya dari Daily Login, jalur Premium, dan 10 besar LIVE RANKING.
insert into public.barang (id, jenis, kategori, langka, mata, harga, nama, ket_id, ket_en, urut, aktif) values
  ('x-fajar', 'bk', 'profil', 2, 'koin', 1000, 'Sunrise Orbit', 'Bingkai matahari terbit dari Daily Login hari ke-15.', 'A sunrise frame from day 15 of Daily Login.', 130, false),
  ('x-juara', 'bk', 'profil', 3, 'koin', 1000, 'Top 10 Wreath', 'Bingkai khusus 10 besar LIVE RANKING. Tidak dijual.', 'The frame of the LIVE RANKING top 10. Not for sale.', 131, false),
  ('x-tanduk', 'bk', 'profil', 2, 'koin', 1000, 'Golden Horns', 'Bingkai bertanduk emas dari Bull Run Pass Premium. Tidak dijual.', 'A golden horned frame from Bull Run Pass Premium. Not for sale.', 134, false),
  ('x-t-top10', 'nk', 'profil', 3, 'koin', 1000, 'Top 10 Elite', 'Gelar 10 besar LIVE RANKING bulanan. Tidak dijual.', 'The title of the monthly LIVE RANKING top 10. Not for sale.', 132, false),
  ('x-t-juara', 'nk', 'profil', 4, 'koin', 1000, 'Monthly Champion', 'Gelar juara 1 LIVE RANKING bulanan. Tidak dijual.', 'The title of the monthly LIVE RANKING winner. Not for sale.', 133, false)
on conflict (id) do nothing;
-- Paket latihan pindah ke Peta Pelajaran dan Kartu Ingat, dan gratis untuk semua orang.
update public.barang set aktif = false where jenis = 'bl' and aktif;

alter table public.dompet add column if not exists koin integer check (koin >= 0);   -- kosong berarti belum pernah tersambung
-- catatan kehadiran, dihitung dengan jam server. Dipakai untuk hadiah dan syarat barang langka
alter table public.dompet add column if not exists hari integer not null default 0, add column if not exists hari_akhir date,
  add column if not exists xp integer not null default 0, add column if not exists xp_waktu timestamptz, add column if not exists lv integer not null default 0;

create table if not exists public.catatan_koin (
  no     bigint generated always as identity primary key,
  pemain uuid not null references auth.users (id) on delete cascade,
  waktu  timestamptz not null default now(),
  jumlah integer not null,
  sebab  text not null default '',
  kunci  text not null,
  unique (pemain, kunci)                                                   -- satu kejadian hanya bisa dicatat satu kali
);
create index if not exists catatan_koin_hari on public.catatan_koin (pemain, waktu desc);

create table if not exists public.milik (
  pemain uuid not null references auth.users (id) on delete cascade,
  barang text not null references public.barang (id),
  waktu  timestamptz not null default now(),
  cara   text not null default 'beli',
  primary key (pemain, barang)
);
create index if not exists milik_barang on public.milik (barang);

create table if not exists public.pembelian (
  pemain uuid not null references auth.users (id) on delete cascade,
  kunci  uuid not null,                                                    -- nomor unik dari satu ketukan tombol beli
  barang text not null references public.barang (id),
  mata   text not null,
  harga  integer not null,
  waktu  timestamptz not null default now(),
  primary key (pemain, kunci)
);
create index if not exists pembelian_barang on public.pembelian (barang);
create index if not exists pembelian_waktu on public.pembelian (waktu);

-- Catatan perubahan harga dan aturan, terisi sendiri
create table if not exists public.catatan_admin (
  no    bigint generated always as identity primary key,
  waktu timestamptz not null default now(),
  siapa text not null default '',
  tabel text not null,
  aksi  text not null,
  lama  jsonb,
  baru  jsonb
);
create schema if not exists gx;
revoke all on schema gx from public;
create or replace function gx.catat_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.catatan_admin (siapa, tabel, aksi, lama, baru)
  values (coalesce(auth.uid()::text, session_user::text), tg_table_name, tg_op, case when tg_op <> 'INSERT' then to_jsonb(old) end, case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;
revoke all on function gx.catat_admin() from public;
do $$ declare t text; begin
  foreach t in array array['barang', 'harga', 'atur_ekonomi'] loop
    execute format('drop trigger if exists catat_admin on public.%I', t);
    execute format('create trigger catat_admin after insert or update or delete on public.%I for each row execute function gx.catat_admin()', t);
  end loop;
end $$;

-- Tidak ada yang boleh membaca atau menulis langsung ke tabel ini. Semuanya lewat fungsi di bawah.
alter table public.atur_ekonomi  enable row level security;
alter table public.barang        enable row level security;
alter table public.catatan_koin  enable row level security;
alter table public.milik         enable row level security;
alter table public.pembelian     enable row level security;
alter table public.catatan_admin enable row level security;
revoke all on public.atur_ekonomi, public.barang, public.catatan_koin, public.milik, public.pembelian, public.catatan_admin from anon, authenticated;

create or replace function gx.atur(k text) returns integer
language sql stable security definer set search_path = '' as $$ select nilai from public.atur_ekonomi where kunci = k $$;
create or replace function gx.punya_barang(siapa uuid, kode text, macam text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.milik m join public.barang b on b.id = m.barang where m.pemain = siapa and m.barang = kode and b.jenis = macam)
$$;
-- XP jadi nomor batu rank, 1 Agate sampai 15 Red Diamond
create or replace function gx.batu(x integer) returns integer
language sql immutable set search_path = '' as $$ select count(*)::integer from unnest(array[0, 60, 140, 240, 360, 500, 660, 850, 1080, 1350, 1700, 2100, 2600, 3300, 4200]) a where a <= coalesce(x, 0) $$;
revoke all on function gx.atur(text), gx.punya_barang(uuid, text, text), gx.batu(integer) from public;

create or replace function public.buka_market() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.dompet;
begin
  if aku is null then raise exception 'belum masuk' using errcode = '28000'; end if;
  perform public.buka_dompet();
  select * into d from public.dompet where id = aku;
  return jsonb_build_object(
    'd', d.diamond, 'koin', d.koin,
    'milik', coalesce((select jsonb_agg(jsonb_build_array(m.barang, extract(epoch from m.waktu)::bigint * 1000) order by m.waktu desc) from public.milik m where m.pemain = aku), '[]'::jsonb),
    'barang', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'j', b.jenis, 'kat', b.kategori, 'r', b.langka, 'u', case b.mata when 'koin' then 'k' else 'd' end, 'h', b.harga, 'n', b.nama, 't', b.ket_id, 'e', b.ket_en,
        's', b.selesai, 'o', b.urut, 'y', b.syarat, 'w', extract(epoch from b.dibuat)::bigint * 1000, 'l', (select count(*) from public.milik m where m.barang = b.id),
        'x', not (b.aktif and (b.mulai is null or b.mulai <= now()) and (b.selesai is null or b.selesai > now()))) order by b.urut, b.id)
      from public.barang b where (b.aktif and (b.mulai is null or b.mulai <= now()) and (b.selesai is null or b.selesai > now())) or exists (select 1 from public.milik m where m.barang = b.id and m.pemain = aku)), '[]'::jsonb));
end $$;

-- GenCoin yang didapat dan dipakai di aplikasi dicatat di sini. Kejadiannya masih dilaporkan browser, jadi jumlahnya dibatasi per hadiah dan per hari.
create or replace function public.catat_koin(e jsonb, awal integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.dompet; x jsonb; k text; j integer; n integer := 0; masuk integer; saldo integer; maks_hari integer := gx.atur('koin_maks_sehari'); maks_satu integer := gx.atur('koin_maks_sekali'); beres jsonb := '[]'::jsonb;
begin
  if aku is null then raise exception 'belum masuk' using errcode = '28000'; end if;
  if jsonb_typeof(e) is distinct from 'array' or jsonb_array_length(e) > 200 or length(e::text) > 40000 then raise exception 'isi tidak dikenal' using errcode = '22023'; end if;
  perform public.buka_dompet();
  select * into d from public.dompet where id = aku for update;
  saldo := d.koin;
  if saldo is null then
    saldo := least(gx.atur('koin_awal_maks'), greatest(0, coalesce(awal, 0)));
    insert into public.catatan_koin (pemain, jumlah, sebab, kunci) values (aku, saldo, 'saldo awal', 'awal') on conflict do nothing;
  end if;
  select coalesce(sum(c.jumlah), 0) into masuk from public.catatan_koin c
    where c.pemain = aku and c.jumlah > 0 and c.kunci <> 'awal' and c.waktu >= date_trunc('day', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta';
  for x in select * from jsonb_array_elements(e) loop
    k := x ->> 0;
    if jsonb_typeof(x) is distinct from 'array' or k is null or k !~ '^[a-z0-9]{8,40}$' or jsonb_typeof(x -> 1) is distinct from 'number' then continue; end if;
    beres := beres || to_jsonb(k);
    if exists (select 1 from public.catatan_koin c where c.pemain = aku and c.kunci = k) then continue; end if;
    j := trunc(least(100000, greatest(-100000, (x ->> 1)::numeric)))::integer;
    if j > 0 then j := greatest(0, least(j, maks_satu, maks_hari - masuk)); masuk := masuk + j; else j := greatest(j, -saldo); end if;
    if j = 0 then continue; end if;
    insert into public.catatan_koin (pemain, jumlah, sebab, kunci) values (aku, j, left(coalesce(x ->> 2, ''), 80), k);
    saldo := saldo + j; n := n + 1;
  end loop;
  update public.dompet set koin = saldo where id = aku;
  return jsonb_build_object('koin', saldo, 'beres', beres, 'baru', n);
end $$;

-- Membeli: saldo dikunci dulu, jadi dua ketukan bersamaan tidak bisa lolos dua kali. Nomor pembelian yang sama hanya diproses sekali.
create or replace function public.beli_barang(barang text, kunci uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.dompet; b public.barang;
begin
  if aku is null then raise exception 'belum masuk' using errcode = '28000'; end if;
  if beli_barang.kunci is null then raise exception 'nomor pembelian kosong' using errcode = '22023'; end if;
  perform public.buka_dompet();
  select * into d from public.dompet where id = aku for update;
  if exists (select 1 from public.pembelian p where p.pemain = aku and p.kunci = beli_barang.kunci) then return public.buka_market() || '{"ulang": true}'::jsonb; end if;
  select * into b from public.barang x where x.id = beli_barang.barang and x.aktif and (x.mulai is null or x.mulai <= now()) and (x.selesai is null or x.selesai > now());
  if b.id is null then raise exception 'tidak dijual' using errcode = '22023'; end if;
  if exists (select 1 from public.milik m where m.pemain = aku and m.barang = b.id) then raise exception 'sudah punya' using errcode = '22023'; end if;
  if b.syarat > gx.batu(d.xp) then raise exception 'syarat batu belum tercapai' using errcode = '22023'; end if;
  if b.mata = 'koin' then
    if coalesce(d.koin, 0) < b.harga then raise exception 'koin kurang' using errcode = 'P0001'; end if;
    update public.dompet set koin = koin - b.harga where id = aku;
    insert into public.catatan_koin (pemain, jumlah, sebab, kunci) values (aku, -b.harga, 'Market: ' || b.nama, 'beli-' || beli_barang.kunci);
  else
    if d.diamond < b.harga then raise exception 'diamond kurang' using errcode = 'P0001'; end if;
    update public.dompet set diamond = diamond - b.harga where id = aku;
    insert into public.catatan_diamond (pemain, jumlah, barang, ket) values (aku, -b.harga, b.id, 'Market: ' || b.nama);
  end if;
  insert into public.milik (pemain, barang) values (aku, b.id);
  insert into public.pembelian (pemain, kunci, barang, mata, harga) values (aku, beli_barang.kunci, b.id, b.mata, b.harga);
  return public.buka_market() || jsonb_build_object('beli', b.id, 'harga', b.harga);
end $$;

revoke all on function public.buka_market(), public.catat_koin(jsonb, integer), public.beli_barang(text, uuid) from public, anon;
grant execute on function public.buka_market(), public.catat_koin(jsonb, integer), public.beli_barang(text, uuid) to authenticated;

-- HANYA PEMILIK, lewat SQL Editor. Contoh: select gx.beri_barang('KODEPEMAIN', 'x-c-bull');   select gx.beri_koin('KODEPEMAIN', 200, 'hadiah lomba');
create or replace function gx.beri_barang(kode_pemain text, kode_barang text) returns text
language plpgsql set search_path = '' as $$
declare s uuid;
begin
  select id into s from public.dompet x where x.kode = upper(btrim(kode_pemain));
  if s is null then raise exception 'kode pemain tidak ditemukan'; end if;
  insert into public.milik (pemain, barang, cara) values (s, kode_barang, 'hadiah') on conflict do nothing;
  return 'Beres';
end $$;
create or replace function gx.beri_koin(kode_pemain text, jumlah integer, ket text default 'hadiah') returns text
language plpgsql set search_path = '' as $$
declare d public.dompet;
begin
  if jumlah is null or jumlah = 0 or abs(jumlah) > 100000 then raise exception 'jumlah tidak wajar'; end if;
  select * into d from public.dompet x where x.kode = upper(btrim(kode_pemain)) for update;
  if d.id is null then raise exception 'kode pemain tidak ditemukan'; end if;
  if d.koin is null then raise exception 'pemain ini belum pernah tersambung ke market'; end if;
  update public.dompet set koin = koin + jumlah where id = d.id;
  insert into public.catatan_koin (pemain, jumlah, sebab, kunci) values (d.id, jumlah, left(ket, 80), 'pemilik-' || gen_random_uuid());
  return 'Saldo ' || d.kode || ' sekarang ' || (d.koin + jumlah) || ' GenCoin';
end $$;
revoke all on function gx.beri_barang(text, text), gx.beri_koin(text, integer, text) from public, anon, authenticated;

-- Ringkasan untuk pemilik. Contoh: select * from ekonomi_ringkas;   select * from barang_laris;
create or replace view public.ekonomi_ringkas with (security_invoker = true) as
  with k as (select (waktu at time zone 'Asia/Jakarta')::date as hari, count(distinct pemain) as pemain, sum(jumlah) filter (where jumlah > 0 and kunci <> 'awal') as masuk, -sum(jumlah) filter (where jumlah < 0) as keluar, -sum(jumlah) filter (where jumlah < 0 and kunci like 'beli-%') as belanja from public.catatan_koin group by 1),
       d as (select (waktu at time zone 'Asia/Jakarta')::date as hari, sum(jumlah) filter (where jumlah > 0) as masuk, -sum(jumlah) filter (where jumlah < 0) as keluar from public.catatan_diamond group by 1),
       p as (select (waktu at time zone 'Asia/Jakarta')::date as hari, count(*) as n, count(distinct pemain) as orang from public.pembelian group by 1)
  select coalesce(k.hari, d.hari, p.hari) as hari, k.pemain as pemain_aktif, coalesce(k.masuk, 0) as gencoin_masuk, coalesce(k.keluar, 0) as gencoin_keluar, coalesce(k.belanja, 0) as gencoin_di_market,
    round(coalesce(k.masuk, 0)::numeric / nullif(k.pemain, 0)) as masuk_per_pemain, round(100.0 * coalesce(k.keluar, 0) / nullif(k.masuk, 0)) as persen_terpakai,
    coalesce(d.masuk, 0) as diamond_masuk, coalesce(d.keluar, 0) as diamond_keluar, coalesce(p.n, 0) as pembelian, coalesce(p.orang, 0) as pembeli
  from k full join d using (hari) full join p using (hari) order by 1 desc;
create or replace view public.barang_laris with (security_invoker = true) as
  select b.id, b.nama, b.kategori, b.mata, b.harga, count(p.kunci) as terjual, count(p.kunci) filter (where p.waktu > now() - interval '7 days') as terjual_7_hari, coalesce(sum(p.harga), 0) as total
  from public.barang b left join public.pembelian p on p.barang = b.id group by b.id order by terjual desc, b.urut;
revoke all on public.ekonomi_ringkas, public.barang_laris from anon, authenticated;

select 'Beres. GenFX Market siap dipakai.' as hasil;
