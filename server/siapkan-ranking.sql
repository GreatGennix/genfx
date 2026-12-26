-- GenFX: ranking bersama dan kotak pendapat.
-- Tempel seluruh isi file ini di Supabase, menu SQL Editor, lalu tekan Run.
-- Aman dijalankan ulang: data yang sudah ada tidak dihapus.

create table if not exists public.peringkat (
  id       uuid primary key references auth.users (id) on delete cascade,
  isi      jsonb not null,
  sembunyi boolean not null default false,   -- ubah jadi true di Table Editor untuk menyembunyikan pemain
  dibuat   timestamptz not null default now(),
  diubah   timestamptz not null default now()
);

create table if not exists public.pendapat (
  no       bigint generated always as identity primary key,
  dibuat   timestamptz not null default now(),
  nilai    smallint not null check (nilai between 1 and 5),
  bagian   text not null default '',
  suka     text not null default '',
  bingung  text not null default '',
  layar    text not null default '',
  xp       integer not null default 0,
  pengirim uuid references auth.users (id) on delete set null
);
create index if not exists pendapat_pengirim on public.pendapat (pengirim, dibuat);

-- Siapa boleh apa: ranking boleh dibaca semua orang, pendapat hanya terlihat oleh pemilik di dashboard Supabase.
-- Tidak ada yang boleh menulis langsung ke tabel. Semua kiriman lewat fungsi di bawah, yang memeriksa isinya.
alter table public.peringkat enable row level security;
alter table public.pendapat  enable row level security;
revoke all on public.peringkat, public.pendapat from anon, authenticated;
grant select on public.peringkat to anon, authenticated;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'peringkat' and policyname = 'ranking boleh dibaca') then
    create policy "ranking boleh dibaca" on public.peringkat for select to anon, authenticated using (not sembunyi);
  end if;
end $$;

create schema if not exists gx;
revoke all on schema gx from public;

create or replace function gx.angka(s jsonb, k text, kecil numeric, besar numeric) returns numeric
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(s -> k) = 'number' then least(besar, greatest(kecil, (s ->> k)::numeric)) end
$$;

create or replace function gx.kode(s jsonb, k text, pola text) returns text
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(s -> k) = 'string' and s ->> k ~ pola then s ->> k end
$$;

-- tampilan pemain: kode biasa diteruskan, kode barang market diperiksa kepemilikannya (tabelnya dibuat di market.sql)
create or replace function gx.hias(aku uuid, s jsonb, k text, macam text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare v text := gx.kode(s, k, '^[A-Za-z0-9_-]{1,30}$');
begin
  if v is null or v !~ '^x-' then return case when macam in ('tp', 'km', 'ct') then null else v end; end if;
  if to_regclass('public.milik') is null then return null; end if;
  return case when gx.punya_barang(aku, v, macam) then v end;
end $$;
-- kulit hewan dari market berkode x-h-nama_hewan, dan bisa juga dipakai sebagai foto (s-x-h-nama_hewan)
create or replace function gx.kulit(aku uuid, s jsonb, k text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare v text := gx.kode(s, k, '^[A-Za-z0-9_-]{1,30}$');
begin
  -- avatar juara hanya untuk yang pernah masuk 10 besar menurut server, dan avatar Red Diamond hanya untuk yang membelinya di Market
  if v = 'm-juara' then return case when to_regclass('public.milik') is not null and gx.punya_barang(aku, 'x-juara', 'bk') then v end; end if;
  if v = 'm-rubi' then return case when to_regclass('public.milik') is not null and gx.punya_barang(aku, 'x-a-rubi', 'fp') then v end; end if;
  if v is null or v !~ '^(s-)?x-' then return v; end if;
  if to_regclass('public.milik') is null then return null; end if;
  return case when gx.punya_barang(aku, split_part(regexp_replace(v, '^s-', ''), '_', 1), 'sk') then v end;
end $$;
-- Trading Room: tiap tempat hanya boleh berisi barang milik sendiri
create or replace function gx.ruang(aku uuid, r jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare h jsonb := '{}'::jsonb; k text; v text;
begin
  if jsonb_typeof(r) is distinct from 'object' or to_regclass('public.milik') is null then return null; end if;
  foreach k in array array['wd', 'wj', 'wl', 'wm', 'wy', 'wk', 'wn', 'wr', 'wa', 'wb'] loop
    v := gx.kode(r, k, '^x-[a-z0-9-]{2,28}$');
    if v is not null and gx.punya_barang(aku, v, case when k in ('wa', 'wb') then 'wh' else k end) then h := h || jsonb_build_object(k, v); end if;
  end loop;
  return h || jsonb_build_object('at', coalesce(gx.angka(r, 'at', 0, 7), 0)::integer);
end $$;
revoke all on function gx.hias(uuid, jsonb, text, text), gx.kulit(uuid, jsonb, text), gx.ruang(uuid, jsonb) from public;

create or replace function public.kirim_skor(s jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  aku   uuid := auth.uid();
  lama  public.peringkat;
  nama  text;
  menit numeric;
  hari   integer := floor((extract(epoch from now()) + 25200) / 86400);   -- hari menurut WIB
  minggu integer := floor((hari + 3) / 7.0);
  bulan  integer := (extract(year from now() at time zone 'Asia/Jakarta') * 12 + extract(month from now() at time zone 'Asia/Jakarta') - 1)::integer;
  x numeric; ax numeric; b jsonb;
begin
  if aku is null then raise exception 'belum masuk' using errcode = '28000'; end if;
  if jsonb_typeof(s) is distinct from 'object' or length(s::text) > 3000 then raise exception 'isi tidak dikenal' using errcode = '22023'; end if;
  -- bulan lalu ditutup dulu sebelum angkanya tertimpa. Fungsinya dibuat di hadiah.sql
  if to_regprocedure('gx.tutup_bulan()') is not null then execute 'select gx.tutup_bulan()'; end if;
  nama := left(btrim(regexp_replace(regexp_replace(coalesce(s ->> 'n', ''), '[[:cntrl:]<>\u200b-\u200f\u202a-\u202e\u2060-\u206f]', '', 'g'), '\s+', ' ', 'g')), 20);
  if length(nama) < 2 then raise exception 'nama terlalu pendek' using errcode = '22023'; end if;

  select * into lama from public.peringkat p where p.id = aku for update;
  if found and lama.diubah > now() - interval '3 seconds' then raise exception 'terlalu sering' using errcode = '54000'; end if;

  -- skor dihitung di browser pemain, jadi kenaikannya dibatasi supaya angka yang mustahil tidak masuk
  x  := round(coalesce(gx.angka(s, 'x', 0, 500000), 0));
  ax := round(coalesce(gx.angka(s, 'ax', 0, 99999), 0));
  if lama.id is null then
    x := least(x, 3000); ax := least(ax, 3000);
  else
    menit := least(10080, extract(epoch from now() - lama.diubah) / 60);
    x  := least(x,  coalesce((lama.isi ->> 'x')::numeric, 0)  + 400 + 20 * menit);
    ax := least(ax, coalesce((lama.isi ->> 'ax')::numeric, 0) + 600 + 60 * menit);
  end if;
  x := floor(x); ax := floor(ax);

  b := jsonb_build_object(
    'n', nama, 'x', x, 'ax', ax,
    'xu', least(x, coalesce(gx.angka(s, 'xu', 0, 500000), 0)),
    'w',  least(minggu, coalesce(gx.angka(s, 'w', 0, 100000), 0)), 'xw', least(x, coalesce(gx.angka(s, 'xw', 0, 500000), 0)),
    'bl', least(bulan, coalesce(gx.angka(s, 'bl', 0, 1000000), 0)),              'xb', least(x, coalesce(gx.angka(s, 'xb', 0, 500000), 0)),
    'hr', least(hari, coalesce(gx.angka(s, 'hr', 0, 1000000), 0)), 'xh', least(x, coalesce(gx.angka(s, 'xh', 0, 500000), 0)),
    -- bagian profil yang hanya dikirim kalau pemain mengizinkan: game yang paling sering dimainkan, XP per minggu, dan lencana bulanan
    'gb', gx.kode(s, 'gb', '^[a-z]{2,10}:[0-9]{1,7}:[0-9]{1,6}(,[a-z]{2,10}:[0-9]{1,7}:[0-9]{1,6}){0,3}$'),
    'rh', gx.kode(s, 'rh', '^[0-9]{1,6}(,[0-9]{1,6}){0,7}$'), 'lb', gx.kode(s, 'lb', '^[0-4]{1,12}$'),
    'b',  coalesce(gx.angka(s, 'b', 0, 5000), 0), 'm', coalesce(gx.angka(s, 'm', 0, 200), 0), 's', coalesce(gx.angka(s, 's', 0, 5000), 0),
    'd',  gx.angka(s, 'd', 0, 100), 'dn', coalesce(gx.angka(s, 'dn', 0, 100000), 0),
    'e',  gx.angka(s, 'e', -5, 5),  'en', coalesce(gx.angka(s, 'en', 0, 100000), 0),
    'at', coalesce(gx.angka(s, 'at', 0, 100000), 0), 'kk', coalesce(gx.angka(s, 'kk', 0, 100), 0),
    'lv', coalesce(gx.angka(s, 'lv', 0, 30), 0), 'nu', coalesce(gx.angka(s, 'nu', 0, 100), 0),
    'a',  coalesce(nullif(gx.kulit(aku, s, 'a'), 'foto'), 'robot'),   -- foto pemain tidak pernah masuk server
    -- barang dari market diawali x- dan hanya ikut tampil kalau pemain benar-benar memilikinya menurut server
    'nk', coalesce(gx.hias(aku, s, 'nk', 'nk'), ''), 'bn', coalesce(gx.hias(aku, s, 'bn', 'bn'), ''), 'bk', coalesce(gx.hias(aku, s, 'bk', 'bk'), ''),
    'tp', gx.hias(aku, s, 'tp', 'tp'), 'km', gx.hias(aku, s, 'km', 'km'), 'ct', gx.hias(aku, s, 'ct', 'ct'), 'pn', coalesce(gx.kode(s, 'pn', '^[A-Za-z0-9_,-]{0,80}$'), ''),
    'pc', coalesce(gx.kode(s, 'pc', '^[0-4]{14}$'), ''), 'sk', gx.kulit(aku, s, 'sk'), 'rm', gx.ruang(aku, s -> 'rm'), 'h', gx.kode(s, 'h', '^[A-Za-z0-9_-]{1,30}$'));

  insert into public.peringkat as p (id, isi) values (aku, b)
  on conflict (id) do update set isi = excluded.isi, diubah = now();
end $$;

create or replace function public.keluar_ranking() returns void
language sql security definer set search_path = '' as $$ delete from public.peringkat where id = auth.uid() $$;

create or replace function public.kirim_pendapat(nilai integer, bagian text, suka text, bingung text, layar text, xp integer) returns void
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid();
begin
  if aku is null then raise exception 'belum masuk' using errcode = '28000'; end if;
  if (select count(*) from public.pendapat p where p.pengirim = aku and p.dibuat > now() - interval '1 day') >= 5 then raise exception 'cukup untuk hari ini' using errcode = '54000'; end if;
  insert into public.pendapat (nilai, bagian, suka, bingung, layar, xp, pengirim)
  values (least(5, greatest(1, kirim_pendapat.nilai)), left(coalesce(kirim_pendapat.bagian, ''), 120), left(coalesce(kirim_pendapat.suka, ''), 600),
          left(coalesce(kirim_pendapat.bingung, ''), 600), left(coalesce(kirim_pendapat.layar, ''), 30), least(500000, greatest(0, coalesce(kirim_pendapat.xp, 0))), aku);
end $$;

revoke all on function public.kirim_skor(jsonb), public.keluar_ranking(), public.kirim_pendapat(integer, text, text, text, text, integer) from public, anon;
grant execute on function public.kirim_skor(jsonb), public.keluar_ranking(), public.kirim_pendapat(integer, text, text, text, text, integer) to authenticated;

-- nyalakan perubahan langsung untuk ranking
do $$ begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then create publication supabase_realtime; end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'peringkat') then
    alter publication supabase_realtime add table public.peringkat;
  end if;
end $$;

select 'Beres. Ranking dan kotak pendapat siap dipakai.' as hasil;
