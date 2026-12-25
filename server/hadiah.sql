-- GenFX: hadiah yang dibagikan server, yaitu Red Diamond, GenCoin, dan barang Market dari usaha pemain.
-- Jalankan sesudah siapkan-ranking.sql, diamond.sql, dan market.sql. Aman dijalankan ulang: hadiah yang sudah diambil dan jumlah yang kamu ubah tidak ditimpa.
-- Kemajuan pemain masih dihitung di HP, jadi server memeriksanya dengan jam dan catatan harinya sendiri, dan tiap hadiah hanya bisa diambil satu kali.

create table if not exists public.hadiah (
  kunci    text primary key,
  jenis    text not null check (jenis in ('diamond', 'koin', 'barang')),
  jumlah   integer not null default 0 check (jumlah >= 0),
  barang   text references public.barang (id),
  syarat_j text not null check (syarat_j in ('xp', 'hari', 'lv', 'batu')),   -- XP, hari aktif menurut server, Season Level, atau nomor batu rank
  syarat_n integer not null check (syarat_n > 0),
  aktif    boolean not null default true,
  urut     integer not null default 0,
  check ((jenis = 'barang') = (barang is not null)), check (jenis = 'barang' or jumlah > 0)
);
insert into public.hadiah (kunci, jenis, jumlah, barang, syarat_j, syarat_n, urut) values
  ('tester',   'diamond', 150, null, 'xp', 10, 0),                          -- hadiah masa uji coba. aktif = false untuk menghentikannya
  ('mulai',    'barang', 0, 'x-wr-zamrud', 'hari', 1, 1),                    -- karpet pertama untuk Trading Room
  ('ms1-5',    'diamond', 15, null, 'lv', 5, 10),  ('ms1-10', 'diamond', 20, null, 'lv', 10, 11), ('ms1-15', 'diamond', 25, null, 'lv', 15, 12),
  ('ms1-20',   'diamond', 30, null, 'lv', 20, 13), ('ms1-25', 'diamond', 35, null, 'lv', 25, 14), ('ms1-30', 'diamond', 50, null, 'lv', 30, 15),
  ('ms1-12b',  'barang', 0, 'x-h-samudra', 'lv', 12, 16),
  ('batu-3',   'diamond', 5, null, 'batu', 3, 30),   ('batu-5',  'diamond', 10, null, 'batu', 5, 31),  ('batu-7',  'diamond', 10, null, 'batu', 7, 32),
  ('batu-8',   'diamond', 15, null, 'batu', 8, 33),  ('batu-9',  'diamond', 15, null, 'batu', 9, 34),  ('batu-10', 'diamond', 20, null, 'batu', 10, 35),
  ('batu-11',  'diamond', 20, null, 'batu', 11, 36), ('batu-12', 'diamond', 25, null, 'batu', 12, 37), ('batu-13', 'diamond', 30, null, 'batu', 13, 38),
  ('batu-14',  'diamond', 40, null, 'batu', 14, 39), ('batu-15', 'diamond', 100, null, 'batu', 15, 40),
  ('batu-4b',  'barang', 0, 'x-h-rimba', 'batu', 4, 41), ('batu-6b', 'barang', 0, 'x-h-sakura', 'batu', 6, 42), ('batu-10b', 'barang', 0, 'x-h-petir', 'batu', 10, 43),
  ('hari-21b', 'barang', 0, 'x-h-hantu', 'hari', 21, 60)
on conflict (kunci) do nothing;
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
  select case h.syarat_j when 'xp' then d.xp >= h.syarat_n when 'hari' then d.hari >= h.syarat_n when 'lv' then d.lv >= h.syarat_n when 'batu' then gx.batu(d.xp) >= h.syarat_n else false end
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
  return jsonb_build_object('hari', d.hari, 'xp', d.xp, 'lv', d.lv, 'tiket', coalesce(gx.atur('tiket_harian'), 0),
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

revoke all on function gx.tangga(integer), gx.boleh_hadiah(public.dompet, public.hadiah) from public;
revoke all on function public.hadir(integer, integer), public.klaim_hadiah(text) from public, anon;
grant execute on function public.hadir(integer, integer), public.klaim_hadiah(text) to authenticated;

select 'Beres. Hadiah Red Diamond siap dibagikan.' as hasil;
