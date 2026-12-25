-- GenFX: Red Diamond, Bull Run Pass Premium, tiket Raffle, dan ajak teman.
-- Jalankan sesudah siapkan-ranking.sql. Aman dijalankan ulang: saldo dan catatan yang sudah ada tidak dihapus.
-- Saldo diamond hanya bisa bertambah dari sini, oleh pemilik. Browser pemain tidak punya jalan untuk menulisnya.

-- Harga. Ubah angkanya di Table Editor, langsung berlaku tanpa mengubah website. aktif = false berarti tidak dijual.
create table if not exists public.harga (
  barang  text primary key,
  diamond integer not null check (diamond > 0),
  aktif   boolean not null default true
);
insert into public.harga (barang, diamond) values ('premium1', 1000), ('tiket', 100) on conflict (barang) do nothing;

create table if not exists public.dompet (
  id             uuid primary key references auth.users (id) on delete cascade,
  diamond        integer not null default 0 check (diamond >= 0),
  premium        integer[] not null default '{}',
  kode           text not null unique,          -- kode pemain, dipakai untuk ajakan dan top up
  pengajak       uuid references auth.users (id) on delete set null,
  ajakan_diambil integer not null default 0,
  dibuat         timestamptz not null default now()
);
create index if not exists dompet_pengajak on public.dompet (pengajak);

create table if not exists public.catatan_diamond (
  no     bigint generated always as identity primary key,
  pemain uuid not null references auth.users (id) on delete cascade,
  waktu  timestamptz not null default now(),
  jumlah integer not null,
  barang text not null,
  ket    text not null default ''
);
create index if not exists catatan_diamond_pemain on public.catatan_diamond (pemain, no desc);

-- Tidak ada yang boleh membaca atau menulis langsung ke tabel ini. Semuanya lewat fungsi di bawah.
alter table public.harga           enable row level security;
alter table public.dompet          enable row level security;
alter table public.catatan_diamond enable row level security;
revoke all on public.harga, public.dompet, public.catatan_diamond from anon, authenticated;

create schema if not exists gx;
revoke all on schema gx from public;

-- teman dihitung sah kalau sudah daftar di ranking dan punya 50 XP
create or replace function gx.teman_sah(siapa uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.dompet t join public.peringkat p on p.id = t.id
  where t.pengajak = siapa and coalesce((p.isi ->> 'x')::numeric, 0) >= 50
$$;

create or replace function public.buka_dompet() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.dompet; huruf text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; k text; i integer;
begin
  if aku is null then raise exception 'belum masuk' using errcode = '28000'; end if;
  select * into d from public.dompet where id = aku;
  while d.id is null loop
    k := ''; for i in 1..7 loop k := k || substr(huruf, 1 + floor(random() * length(huruf))::integer, 1); end loop;
    insert into public.dompet (id, kode) values (aku, k) on conflict do nothing;
    select * into d from public.dompet where id = aku;
  end loop;
  return jsonb_build_object(
    'd', d.diamond, 'kode', d.kode, 'premium', to_jsonb(d.premium), 'diajak', d.pengajak is not null,
    'harga', coalesce((select jsonb_object_agg(h.barang, h.diamond) from public.harga h where h.aktif), '{}'::jsonb),
    'tiket', coalesce((select jsonb_agg(c.no order by c.no) from public.catatan_diamond c where c.pemain = aku and c.barang = 'tiket'), '[]'::jsonb),
    'catatan', coalesce((select jsonb_agg(jsonb_build_array(c.no, extract(epoch from c.waktu)::bigint * 1000, c.jumlah, c.barang) order by c.no desc) from (select * from public.catatan_diamond where pemain = aku order by no desc limit 20) c), '[]'::jsonb),
    'teman', (select count(*) from public.dompet t where t.pengajak = aku), 'sah', gx.teman_sah(aku), 'diambil', d.ajakan_diambil);
end $$;

create or replace function public.pakai_kode(kode text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); t public.dompet; a public.dompet;
begin
  perform public.buka_dompet();
  select * into a from public.dompet where id = aku for update;
  if a.pengajak is not null then return public.buka_dompet(); end if;
  select * into t from public.dompet x where x.kode = upper(btrim(pakai_kode.kode));
  if t.id is null then raise exception 'kode tidak ditemukan' using errcode = '22023'; end if;
  if t.id = aku or t.pengajak = aku then raise exception 'kode sendiri' using errcode = '22023'; end if;
  if (select u.created_at from auth.users u where u.id = aku) < now() - interval '14 days' then raise exception 'hanya untuk pemain baru' using errcode = '22023'; end if;
  update public.dompet set pengajak = t.id where id = aku;
  return public.buka_dompet();
end $$;

-- hadiah ajakan berupa GenCoin dan dihitung di aplikasi; server hanya memastikan satu teman dibayar satu kali, paling banyak 20 teman
create or replace function public.ambil_ajakan() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.dompet; n integer;
begin
  perform public.buka_dompet();
  select * into d from public.dompet where id = aku for update;
  n := greatest(0, least(20, gx.teman_sah(aku)) - d.ajakan_diambil);
  if n > 0 then update public.dompet set ajakan_diambil = ajakan_diambil + n where id = aku; end if;
  return public.buka_dompet() || jsonb_build_object('baru', n);
end $$;

create or replace function public.beli(barang text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.dompet; h integer; musim integer;
begin
  perform public.buka_dompet();
  select * into d from public.dompet where id = aku for update;
  select x.diamond into h from public.harga x where x.barang = beli.barang and x.aktif;
  if h is null then raise exception 'tidak dijual' using errcode = '22023'; end if;
  if beli.barang ~ '^premium\d+$' then
    musim := substr(beli.barang, 8)::integer; if musim = any (d.premium) then raise exception 'sudah punya' using errcode = '22023'; end if;
  elsif beli.barang = 'tiket' then
    if (select count(*) from public.catatan_diamond c where c.pemain = aku and c.barang = 'tiket' and (c.waktu at time zone 'Asia/Jakarta')::date = (now() at time zone 'Asia/Jakarta')::date) >= 5 then raise exception 'cukup untuk hari ini' using errcode = '54000'; end if;
  else raise exception 'tidak dijual' using errcode = '22023'; end if;
  if d.diamond < h then raise exception 'diamond kurang' using errcode = 'P0001'; end if;
  update public.dompet set diamond = diamond - h, premium = case when musim is null then premium else array_append(premium, musim) end where id = aku;
  insert into public.catatan_diamond (pemain, jumlah, barang) values (aku, -h, beli.barang);
  return public.buka_dompet();
end $$;

revoke all on function gx.teman_sah(uuid) from public;
revoke all on function public.buka_dompet(), public.pakai_kode(text), public.ambil_ajakan(), public.beli(text) from public, anon;
grant execute on function public.buka_dompet(), public.pakai_kode(text), public.ambil_ajakan(), public.beli(text) to authenticated;

-- HANYA PEMILIK, lewat SQL Editor di Supabase. Contoh: select gx.isi_diamond('KODEPEMAIN', 1000, 'top up 25 Des');
create or replace function gx.isi_diamond(kode_pemain text, jumlah integer, ket text default 'top up') returns text
language plpgsql set search_path = '' as $$
declare d public.dompet;
begin
  if jumlah is null or jumlah = 0 or abs(jumlah) > 100000 then raise exception 'jumlah tidak wajar'; end if;
  select * into d from public.dompet x where x.kode = upper(btrim(kode_pemain)) for update;
  if d.id is null then raise exception 'kode pemain tidak ditemukan'; end if;
  update public.dompet set diamond = diamond + jumlah where id = d.id;
  insert into public.catatan_diamond (pemain, jumlah, barang, ket) values (d.id, jumlah, 'top up', left(ket, 200));
  return 'Saldo ' || d.kode || ' sekarang ' || (d.diamond + jumlah);
end $$;
revoke all on function gx.isi_diamond(text, integer, text) from public, anon, authenticated;

select 'Beres. Red Diamond dan ajak teman siap dipakai.' as hasil;
