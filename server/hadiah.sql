-- GenFX: hadiah yang dibagikan server, yaitu Red Diamond, GenCoin, dan barang Market dari usaha pemain. Juga Daily Login 30 hari dan hadiah 10 besar LIVE RANKING.
-- Jalankan sesudah siapkan-ranking.sql, diamond.sql, dan market.sql. Aman dijalankan ulang: hadiah yang sudah diambil dan jumlah yang kamu ubah tidak ditimpa.
-- Kemajuan pemain masih dihitung di HP, jadi server memeriksanya dengan jam dan catatan harinya sendiri, dan tiap hadiah hanya bisa diambil satu kali.

create table if not exists public.hadiah (
  kunci    text primary key,
  jenis    text not null check (jenis in ('diamond', 'koin', 'barang')),
  jumlah   integer not null default 0 check (jumlah >= 0),
  barang   text references public.barang (id),
  syarat_j text not null check (syarat_j in ('xp', 'hari', 'lv', 'batu', 'prem')),   -- XP, hari aktif menurut server, Season Level, nomor batu rank, atau Season Level untuk pemilik Premium
  syarat_n integer not null check (syarat_n > 0),
  aktif    boolean not null default true,
  urut     integer not null default 0,
  check ((jenis = 'barang') = (barang is not null)), check (jenis = 'barang' or jumlah > 0)
);
alter table public.hadiah drop constraint if exists hadiah_syarat_j_check;
alter table public.hadiah add constraint hadiah_syarat_j_check check (syarat_j in ('xp', 'hari', 'lv', 'batu', 'prem'));
insert into public.hadiah (kunci, jenis, jumlah, barang, syarat_j, syarat_n, urut) values
  ('tester',   'diamond', 150, null, 'xp', 10, 0),                          -- hadiah masa uji coba. aktif = false untuk menghentikannya
  ('mulai',    'barang', 0, 'x-wr-zamrud', 'hari', 1, 1),                    -- karpet pertama untuk Trading Room
  ('ms1-5',    'diamond', 15, null, 'lv', 5, 10),  ('ms1-15', 'diamond', 25, null, 'lv', 15, 12),
  ('ms1-20',   'diamond', 30, null, 'lv', 20, 13), ('ms1-25', 'diamond', 35, null, 'lv', 25, 14), ('ms1-30', 'diamond', 50, null, 'lv', 30, 15),
  ('ms1-25k',  'koin', 1000, null, 'lv', 25, 17),  ('ms1-26k', 'koin', 1000, null, 'lv', 26, 18), ('ms1-29k', 'koin', 1500, null, 'lv', 29, 19), ('ms1-30k', 'koin', 2000, null, 'lv', 30, 20),   -- koin besar Bull Run Pass, diambil langsung di jalurnya
  ('ms1-21p',  'barang', 0, 'x-tanduk', 'prem', 21, 21), ('ms1-25p', 'koin', 1000, null, 'prem', 25, 22), ('ms1-26p', 'koin', 1000, null, 'prem', 26, 23), ('ms1-29p', 'koin', 1500, null, 'prem', 29, 24), ('ms1-30p', 'koin', 2000, null, 'prem', 30, 25),   -- jalur Premium Season 1
  ('batu-3',   'diamond', 5, null, 'batu', 3, 30),   ('batu-5',  'diamond', 10, null, 'batu', 5, 31),  ('batu-7',  'diamond', 10, null, 'batu', 7, 32),
  ('batu-8',   'diamond', 15, null, 'batu', 8, 33),  ('batu-9',  'diamond', 15, null, 'batu', 9, 34),  ('batu-10', 'diamond', 20, null, 'batu', 10, 35),
  ('batu-11',  'diamond', 20, null, 'batu', 11, 36), ('batu-12', 'diamond', 25, null, 'batu', 12, 37), ('batu-13', 'diamond', 30, null, 'batu', 13, 38),
  ('batu-14',  'diamond', 40, null, 'batu', 14, 39), ('batu-15', 'diamond', 100, null, 'batu', 15, 40),
  ('batu-4b',  'barang', 0, 'x-h-rimba', 'batu', 4, 41), ('batu-6b', 'barang', 0, 'x-h-sakura', 'batu', 6, 42), ('batu-8b', 'barang', 0, 'x-h-samudra', 'batu', 8, 42), ('batu-10b', 'barang', 0, 'x-h-petir', 'batu', 10, 43),
  ('hari-21b', 'barang', 0, 'x-h-hantu', 'hari', 21, 60)
on conflict (kunci) do nothing;
-- dua hadiah lama Bull Run Pass sudah pindah. Yang sudah mengambilnya tetap memilikinya
update public.hadiah set aktif = false where kunci in ('ms1-10', 'ms1-12b') and aktif;
insert into public.hadiah (kunci, jenis, jumlah, syarat_j, syarat_n, urut)
  select 'hari-' || n * 7, 'diamond', 25, 'hari', n * 7, 60 + n from generate_series(1, 26) n on conflict (kunci) do nothing;   -- tiap 7 hari aktif, setengah tahun ke depan

create table if not exists public.klaim (
  pemain uuid not null references auth.users (id) on delete cascade,
  kunci  text not null references public.hadiah (kunci),
  waktu  timestamptz not null default now(),
  primary key (pemain, kunci)
);
create index if not exists klaim_kunci on public.klaim (kunci);
alter table public.hadiah enable row level security;
alter table public.klaim  enable row level security;
revoke all on public.hadiah, public.klaim from anon, authenticated;
drop trigger if exists catat_admin on public.hadiah;
create trigger catat_admin after insert or update or delete on public.hadiah for each row execute function gx.catat_admin();

-- poin yang dibutuhkan untuk satu Season Level
create or replace function gx.tangga(l integer) returns integer
language sql immutable set search_path = '' as $$ select least(l, 5) * 60 + greatest(0, least(l, 15) - 5) * 100 + greatest(0, l - 15) * 130 $$;
create or replace function gx.boleh_hadiah(d public.dompet, h public.hadiah) returns boolean
language sql stable set search_path = '' as $$
  select case h.syarat_j when 'xp' then d.xp >= h.syarat_n when 'hari' then d.hari >= h.syarat_n when 'lv' then d.lv >= h.syarat_n when 'batu' then gx.batu(d.xp) >= h.syarat_n
    when 'prem' then d.lv >= h.syarat_n and 1 = any (d.premium) else false end
$$;

-- DAILY LOGIN. Tiga puluh hadiah berurutan. Harinya dihitung server: satu kali per tanggal WIB, dan hari yang terlewat tidak menghapus kemajuan.
-- jumlah = GenCoin. Untuk barang, jumlah adalah penggantinya kalau pemain sudah punya. lokal = hadiah tampilan yang gambarnya ada di aplikasi.
create table if not exists public.hadiah_login (
  hari   smallint primary key check (hari between 1 and 30),
  jenis  text not null check (jenis in ('koin', 'barang', 'lokal')),
  jumlah integer not null check (jumlah between 1 and 5000),
  barang text references public.barang (id),
  kode   text check (kode ~ '^(av|bn|nick|skin):[a-z0-9-]{2,30}$'),
  check ((jenis = 'barang') = (barang is not null)), check ((jenis = 'lokal') = (kode is not null))
);
insert into public.hadiah_login (hari, jenis, jumlah, barang, kode) values
  (1, 'koin', 100, null, null), (2, 'koin', 120, null, null), (3, 'koin', 150, null, null), (4, 'koin', 110, null, null), (5, 'lokal', 300, null, 'bn:neon'),
  (6, 'koin', 180, null, null), (7, 'koin', 250, null, null), (8, 'koin', 130, null, null), (9, 'koin', 200, null, null), (10, 'lokal', 300, null, 'av:piala'),
  (11, 'koin', 160, null, null), (12, 'koin', 220, null, null), (13, 'koin', 140, null, null), (14, 'koin', 300, null, null), (15, 'barang', 400, 'x-fajar', null),
  (16, 'koin', 180, null, null), (17, 'koin', 240, null, null), (18, 'koin', 150, null, null), (19, 'koin', 350, null, null), (20, 'lokal', 600, null, 'skin:elang-magma'),
  (21, 'koin', 200, null, null), (22, 'koin', 260, null, null), (23, 'koin', 170, null, null), (24, 'koin', 400, null, null), (25, 'lokal', 400, null, 'skin:serigala-neon'),
  (26, 'koin', 220, null, null), (27, 'koin', 300, null, null), (28, 'koin', 350, null, null), (29, 'koin', 500, null, null), (30, 'lokal', 1000, null, 'skin:cheetah-merah')
on conflict (hari) do nothing;
alter table public.dompet add column if not exists login integer not null default 0, add column if not exists login_akhir date;

-- 10 BESAR LIVE RANKING. Dihitung dari ranking bulanan, ditutup sendiri saat bulan berganti.
create table if not exists public.hadiah_juara (
  pos     smallint primary key check (pos between 1 and 10),
  diamond integer not null check (diamond between 0 and 300),
  koin    integer not null check (koin between 0 and 5000)
);
insert into public.hadiah_juara (pos, diamond, koin) values (1, 300, 1000), (2, 250, 800), (3, 200, 600), (4, 150, 500), (5, 150, 500), (6, 100, 400), (7, 100, 400), (8, 100, 400), (9, 100, 400), (10, 100, 400) on conflict (pos) do nothing;
insert into public.atur_ekonomi (kunci, nilai, ket) values ('juara_min_xp', 300, 'XP paling sedikit dalam sebulan supaya masuk hadiah 10 besar') on conflict (kunci) do nothing;
create table if not exists public.juara (
  bulan   integer not null,                                                -- tahun dikali 12 ditambah bulan mulai dari nol, menurut WIB
  pos     smallint not null check (pos between 1 and 10),
  pemain  uuid not null references auth.users (id) on delete cascade,
  xp      integer not null,
  diambil timestamptz,
  primary key (bulan, pos), unique (bulan, pemain)
);
create index if not exists juara_pemain on public.juara (pemain);
create table if not exists public.bulan_tutup (bulan integer primary key, waktu timestamptz not null default now(), peserta integer not null default 0);
alter table public.peringkat add column if not exists awal integer not null default 0;   -- XP saat bulan ini dimulai, diisi waktu penutupan
do $$ declare t text; begin
  foreach t in array array['hadiah_login', 'hadiah_juara', 'juara', 'bulan_tutup'] loop
    execute format('alter table public.%I enable row level security', t); execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
  foreach t in array array['hadiah_login', 'hadiah_juara'] loop
    execute format('drop trigger if exists catat_admin on public.%I', t); execute format('create trigger catat_admin after insert or update or delete on public.%I for each row execute function gx.catat_admin()', t);
  end loop;
end $$;

create or replace function gx.bulan_ini() returns integer
language sql stable set search_path = '' as $$ select (extract(year from now() at time zone 'Asia/Jakarta') * 12 + extract(month from now() at time zone 'Asia/Jakarta') - 1)::integer $$;
-- Menutup bulan lalu: sepuluh XP terbanyak dicatat satu kali. Dipanggil sebelum skor bulan baru ditulis, jadi angka bulan lalu belum tertimpa.
-- XP bulanan yang dilaporkan browser tidak boleh melebihi kenaikan XP total sejak bulan itu dimulai.
create or replace function gx.tutup_bulan() returns void
language plpgsql security definer set search_path = '' as $$
declare lalu integer := gx.bulan_ini() - 1; n integer;
begin
  if exists (select 1 from public.bulan_tutup b where b.bulan = lalu) then return; end if;
  perform pg_advisory_xact_lock(20261226);
  if exists (select 1 from public.bulan_tutup b where b.bulan = lalu) then return; end if;
  insert into public.juara (bulan, pos, pemain, xp)
    select lalu, row_number() over (order by q.v desc, q.diubah), q.id, q.v from (
      select p.id, p.diubah, least(coalesce((p.isi ->> 'xb')::numeric, 0), coalesce((p.isi ->> 'x')::numeric, 0) - p.awal)::integer as v
      from public.peringkat p where (p.isi ->> 'bl')::numeric = lalu and not p.sembunyi) q
    where q.v >= gx.atur('juara_min_xp') order by q.v desc, q.diubah limit 10;
  get diagnostics n = row_count;
  update public.peringkat p set awal = coalesce((p.isi ->> 'x')::numeric, 0)::integer where coalesce((p.isi ->> 'bl')::numeric, 0) <= lalu;
  insert into public.bulan_tutup (bulan, peserta) values (lalu, n);
end $$;
create or replace function gx.login_isi(d public.dompet) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('n', d.login, 'kini', d.login_akhir is not distinct from (now() at time zone 'Asia/Jakarta')::date,
    'tabel', coalesce((select jsonb_agg(jsonb_build_array(h.jenis, h.jumlah, coalesce(h.barang, h.kode)) order by h.hari) from public.hadiah_login h), '[]'::jsonb))
$$;
create or replace function gx.juara_isi(aku uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('min', coalesce(gx.atur('juara_min_xp'), 0),
    'tabel', coalesce((select jsonb_agg(jsonb_build_array(h.diamond, h.koin) order by h.pos) from public.hadiah_juara h), '[]'::jsonb),
    'ku', coalesce((select jsonb_agg(jsonb_build_array(j.bulan, j.pos, j.xp, j.diambil is not null) order by j.bulan desc) from public.juara j where j.pemain = aku), '[]'::jsonb))
$$;

-- Dipanggil saat aplikasi dibuka. Mencatat hari aktif dengan jam server, dan kemajuan yang dilaporkan HP dengan batas yang masuk akal.
create or replace function public.hadir(x integer, lv integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.dompet; hari_ini date := (now() at time zone 'Asia/Jakarta')::date; batas integer; l integer;
begin
  if aku is null then raise exception 'belum masuk' using errcode = '28000'; end if;
  perform public.buka_dompet();
  select * into d from public.dompet where id = aku for update;
  if d.hari_akhir is distinct from hari_ini then d.hari := d.hari + 1; d.hari_akhir := hari_ini; end if;
  if d.xp_waktu is null then batas := greatest(400 + 20 * least(10080, floor(extract(epoch from now() - d.dibuat) / 60))::integer, coalesce((select (p.isi ->> 'x')::numeric::integer from public.peringkat p where p.id = aku), 0));
  else batas := d.xp + 400 + 20 * least(10080, floor(extract(epoch from now() - d.xp_waktu) / 60))::integer; end if;
  d.xp := greatest(d.xp, least(batas, greatest(0, coalesce(hadir.x, 0))));
  l := greatest(0, least(30, coalesce(hadir.lv, 0)));
  while l > 0 and gx.tangga(l) > 1400 + 350 * d.hari loop l := l - 1; end loop;
  d.lv := greatest(d.lv, l);
  update public.dompet set hari = d.hari, hari_akhir = d.hari_akhir, xp = d.xp, xp_waktu = now(), lv = d.lv where id = aku;
  perform gx.tutup_bulan();
  return jsonb_build_object('hari', d.hari, 'xp', d.xp, 'lv', d.lv, 'tiket', coalesce(gx.atur('tiket_harian'), 0), 'login', gx.login_isi(d), 'juara', gx.juara_isi(aku),
    'hadiah', coalesce((select jsonb_agg(jsonb_build_array(h.kunci, h.jenis, h.jumlah, h.barang, h.syarat_j, h.syarat_n,
        case when exists (select 1 from public.klaim c where c.pemain = aku and c.kunci = h.kunci) then 2 when gx.boleh_hadiah(d, h) then 1 else 0 end) order by h.urut)
      from public.hadiah h where h.aktif), '[]'::jsonb));
end $$;

create or replace function public.klaim_hadiah(kunci text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.dompet; h public.hadiah; b public.barang; hasil jsonb;
begin
  if aku is null then raise exception 'belum masuk' using errcode = '28000'; end if;
  perform public.buka_dompet();
  select * into d from public.dompet where id = aku for update;
  select * into h from public.hadiah x where x.kunci = klaim_hadiah.kunci and x.aktif;
  if d.koin is null then raise exception 'catatan GenCoin belum tersambung' using errcode = '55000'; end if;
  if h.kunci is null then raise exception 'hadiah tidak ada' using errcode = '22023'; end if;
  if not gx.boleh_hadiah(d, h) then raise exception 'syarat belum tercapai' using errcode = '22023'; end if;
  insert into public.klaim (pemain, kunci) values (aku, h.kunci) on conflict do nothing;
  if not found then return public.buka_market() || '{"ulang": true}'::jsonb; end if;
  hasil := jsonb_build_array(h.jenis, h.jumlah, h.barang);
  if h.jenis = 'diamond' then
    update public.dompet set diamond = diamond + h.jumlah where id = aku;
    insert into public.catatan_diamond (pemain, jumlah, barang, ket) values (aku, h.jumlah, 'hadiah', h.kunci);
  elsif h.jenis = 'koin' then
    update public.dompet set koin = coalesce(koin, 0) + h.jumlah where id = aku;
    insert into public.catatan_koin (pemain, jumlah, sebab, kunci) values (aku, h.jumlah, 'Hadiah', 'hadiah-' || h.kunci) on conflict do nothing;
  else
    select * into b from public.barang x where x.id = h.barang;
    insert into public.milik (pemain, barang, cara) values (aku, b.id, 'hadiah') on conflict do nothing;
    if not found then   -- sudah dibeli sendiri, jadi diganti GenCoin seharga barangnya
      update public.dompet set koin = coalesce(koin, 0) + b.harga where id = aku;
      insert into public.catatan_koin (pemain, jumlah, sebab, kunci) values (aku, b.harga, 'Pengganti ' || b.nama, 'hadiah-' || h.kunci) on conflict do nothing;
      hasil := jsonb_build_array('koin', b.harga, null);
    end if;
  end if;
  return public.buka_market() || jsonb_build_object('hasil', hasil);
end $$;

-- Satu hari satu hadiah. Tanggalnya dari jam server, jadi memajukan jam HP tidak berpengaruh.
create or replace function public.ambil_login() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.dompet; h public.hadiah_login; hari_ini date := (now() at time zone 'Asia/Jakarta')::date; n integer; k integer := 0; hasil jsonb;
begin
  if aku is null then raise exception 'belum masuk' using errcode = '28000'; end if;
  perform public.buka_dompet();
  select * into d from public.dompet where id = aku for update;
  if d.koin is null then raise exception 'catatan GenCoin belum tersambung' using errcode = '55000'; end if;
  if d.login_akhir is not distinct from hari_ini then return public.buka_market() || jsonb_build_object('login', gx.login_isi(d), 'ulang', true); end if;
  n := d.login + 1;
  select * into h from public.hadiah_login x where x.hari = (n - 1) % 30 + 1;
  if h.hari is null then raise exception 'hadiah tidak ada' using errcode = '22023'; end if;
  if h.jenis = 'koin' then k := h.jumlah;
  elsif h.jenis = 'barang' then insert into public.milik (pemain, barang, cara) values (aku, h.barang, 'login') on conflict do nothing; if not found then k := h.jumlah; end if;
  elsif n > 30 then k := h.jumlah; end if;                                 -- putaran berikutnya: hadiah tampilan sudah dimiliki, jadi diganti GenCoin
  hasil := case when k > 0 then jsonb_build_array('koin', k, null) else jsonb_build_array(h.jenis, 0, coalesce(h.barang, h.kode)) end;
  update public.dompet set login = n, login_akhir = hari_ini, koin = koin + k where id = aku returning * into d;
  if k > 0 then insert into public.catatan_koin (pemain, jumlah, sebab, kunci) values (aku, k, 'Daily Login hari ' || n, 'login-' || n); end if;
  return public.buka_market() || jsonb_build_object('login', gx.login_isi(d), 'hasil', hasil);
end $$;

-- Hadiah 10 besar: gelar, bingkai, GenCoin, dan Red Diamond. Foto profilnya dibuka di aplikasi dari catatan yang sama.
create or replace function public.ambil_juara(bulan integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); j public.juara; h public.hadiah_juara;
begin
  if aku is null then raise exception 'belum masuk' using errcode = '28000'; end if;
  perform public.buka_dompet();
  perform 1 from public.dompet where id = aku for update;
  select * into j from public.juara x where x.bulan = ambil_juara.bulan and x.pemain = aku for update;
  if j.pemain is null then raise exception 'tidak ada hadiah' using errcode = '22023'; end if;
  if (select d.koin from public.dompet d where d.id = aku) is null then raise exception 'catatan GenCoin belum tersambung' using errcode = '55000'; end if;
  if j.diambil is not null then return public.buka_market() || jsonb_build_object('juara', gx.juara_isi(aku), 'ulang', true); end if;
  select * into h from public.hadiah_juara x where x.pos = j.pos;
  update public.juara x set diambil = now() where x.bulan = j.bulan and x.pemain = aku;
  update public.dompet set diamond = diamond + h.diamond, koin = koin + h.koin where id = aku;
  if h.diamond > 0 then insert into public.catatan_diamond (pemain, jumlah, barang, ket) values (aku, h.diamond, 'hadiah', 'juara-' || j.bulan || '-' || j.pos); end if;
  if h.koin > 0 then insert into public.catatan_koin (pemain, jumlah, sebab, kunci) values (aku, h.koin, 'Peringkat ' || j.pos || ' LIVE RANKING', 'juara-' || j.bulan) on conflict do nothing; end if;
  insert into public.milik (pemain, barang, cara) select aku, b, 'juara' from unnest(case when j.pos = 1 then array['x-t-top10', 'x-juara', 'x-t-juara'] else array['x-t-top10', 'x-juara'] end) b on conflict do nothing;
  return public.buka_market() || jsonb_build_object('juara', gx.juara_isi(aku), 'hasil', jsonb_build_array(j.pos, h.diamond, h.koin));
end $$;

revoke all on function gx.tangga(integer), gx.boleh_hadiah(public.dompet, public.hadiah), gx.bulan_ini(), gx.tutup_bulan(), gx.login_isi(public.dompet), gx.juara_isi(uuid) from public;
revoke all on function public.hadir(integer, integer), public.klaim_hadiah(text), public.ambil_login(), public.ambil_juara(integer) from public, anon;
grant execute on function public.hadir(integer, integer), public.klaim_hadiah(text), public.ambil_login(), public.ambil_juara(integer) to authenticated;

select 'Beres. Hadiah, Daily Login, dan 10 besar siap dibagikan.' as hasil;
