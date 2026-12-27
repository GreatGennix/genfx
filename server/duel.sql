-- GenFX: duel online Market Roulette lewat link room. Jalankan sesudah siapkan-ranking.sql. Aman dijalankan ulang.
-- Server yang memegang isi magasin, menghitung damage, dan memutuskan giliran. Browser hanya mengirim pilihan tombol.
-- Tidak ada taruhan: tidak ada GenCoin atau Red Diamond yang berpindah di antara pemain.

create table if not exists public.duel (
  id      uuid primary key default gen_random_uuid(),
  kode    text not null unique,
  a       uuid not null references auth.users (id) on delete cascade,
  b       uuid references auth.users (id) on delete cascade,
  na      text not null, nb text,          -- nama panggilan
  ta      text not null, tb text,          -- tokoh yang dipakai
  arena   text not null,
  status  text not null default 'tunggu' check (status in ('tunggu', 'siap', 'main', 'usai')),
  no      integer not null default 0,      -- nomor langkah, naik setiap ada perubahan
  s       jsonb,                           -- keadaan duel yang boleh dilihat dua pemain
  ev      jsonb not null default '[]',     -- kejadian dari beberapa langkah terakhir
  lagi    text[] not null default '{}',    -- siapa yang sudah menekan Main lagi
  ronde   integer not null default 0,
  batas   timestamptz,                     -- batas waktu giliran ini
  dibuat  timestamptz not null default now(),
  diubah  timestamptz not null default now()
);
-- siap: siapa yang sudah menekan Siap di ruang pilih tokoh. Kosong (null) berarti room dari aplikasi versi lama, yang langsung mulai begitu temannya masuk
alter table public.duel add column if not exists siap text[];
alter table public.duel drop constraint if exists duel_status_check;
alter table public.duel add constraint duel_status_check check (status in ('tunggu', 'siap', 'main', 'usai'));
create index if not exists duel_a on public.duel (a, dibuat);
create index if not exists duel_b on public.duel (b);
create index if not exists duel_diubah on public.duel (diubah);
-- urutan candle, kartu ungu, dan hasil scan disimpan terpisah, dan tidak bisa dibaca pemain
create table if not exists gx.duel_mag (id uuid primary key references public.duel (id) on delete cascade, mag text[] not null default '{}');
alter table gx.duel_mag add column if not exists kartu text[], add column if not exists intip text[], add column if not exists palsu text[], add column if not exists suit text;   -- tiga kartu ungu yang masih tertutup, isi yang dibuka Market Scan terakhir, warna palsu Market Manipulation, dan pilihan suit pertama yang belum boleh dilihat lawan

alter table public.duel enable row level security;
alter table gx.duel_mag enable row level security;
revoke all on public.duel from anon, authenticated;
revoke all on gx.duel_mag from public, anon, authenticated;
grant select on public.duel to authenticated;
drop policy if exists "duel milik sendiri" on public.duel;
create policy "duel milik sendiri" on public.duel for select to authenticated using ((select auth.uid()) in (a, b));
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'duel') then
    alter publication supabase_realtime add table public.duel;
  end if;
end $$;

-- ATURAN. Angkanya sama dengan duel-mesin.js
create or replace function gx.duel_lain(x text) returns text language sql immutable set search_path = '' as $$ select case x when 'a' then 'b' else 'a' end $$;
create or replace function gx.duel_nama(t text) returns text language sql immutable set search_path = '' as $$
  select coalesce(nullif(left(btrim(regexp_replace(regexp_replace(coalesce(t, ''), '[[:cntrl:]<>\u200b-\u200f\u202a-\u202e\u2060-\u206f]', '', 'g'), '\s+', ' ', 'g')), 18), ''), 'Pemain')
$$;
create or replace function gx.duel_sisi(tokoh text) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('hp', 100, 'sifat', tokoh, 'buff', null, 'skill', '{"intip": 1, "dobel": 1, "lindung": 1, "pulih": 1}'::jsonb,
    'ef', '{"tahan": false, "sabar": false, "dobel": false, "lindung": false, "dendam": false, "psycho": false, "boost": false, "kebal": false, "lemah": false, "sinyal": false}'::jsonb,
    'tahu', 0, 'pakai', false, 'akhir', null, 'gil', 0, 'lagi', 0, 'lewat', 0, 'diam', 0, 'absen', 0)
$$;
-- versi lama dari fungsi yang bentuknya berubah
drop function if exists gx.duel_damage(text, jsonb, jsonb, integer, text), gx.duel_acak(uuid, jsonb, text, jsonb), gx.duel_lanjut(jsonb, text, jsonb), gx.duel_efek(jsonb, text, text, jsonb);
-- pertahanan: Head Shield menghapus semuanya, lalu Hold, lalu Stop Loss. Dipakai candle dan Volatile Bomb
create or replace function gx.duel_tertahan(d numeric, y jsonb) returns integer language plpgsql immutable set search_path = '' as $$
begin
  if (y #>> '{ef,kebal}')::boolean then return 0; end if;
  if (y #>> '{ef,tahan}')::boolean then d := d * .5; end if;
  if (y #>> '{ef,lindung}')::boolean then d := least(d, 10); end if;
  return greatest(1, floor(d + .5)::integer);
end $$;
create or replace function gx.duel_damage(t text, x jsonb, y jsonb, n integer) returns integer
language plpgsql immutable set search_path = '' as $$
declare d numeric := case t when 'e' then 35 when 'h' then 20 when 'm' then 45 else 0 end;
begin
  if d = 0 then return 0; end if;
  if (x #>> '{ef,sabar}')::boolean then d := d * 1.5; end if;
  if (x #>> '{ef,dobel}')::boolean then d := d * 2; end if;
  if (x #>> '{ef,psycho}')::boolean then d := d * 1.5; end if;
  if (x #>> '{ef,dendam}')::boolean then d := d * 1.3; end if;
  if (x #>> '{ef,boost}')::boolean then d := d * 1.5; end if;
  if (x #>> '{ef,lemah}')::boolean then d := d * .5; end if;
  return gx.duel_tertahan(least(60, d * (1 + greatest(0, n - 3) * .25)), y);
end $$;

-- PENCATAT EFEK KARTU: pemilik, sasaran, giliran mulai, syarat berakhir, dan statusnya
create or replace function gx.duel_lama(k text) returns text language sql immutable set search_path = '' as $$ select case when k in ('boost', 'shield', 'reduce', 'palsu') then 'putaran' when k in ('barrel', 'skip') then 'sekali' when k = 'jam' then 'candle' else 'langsung' end $$;
create or replace function gx.duel_bendera(k text) returns text language sql immutable set search_path = '' as $$ select case k when 'boost' then 'boost' when 'shield' then 'kebal' when 'reduce' then 'lemah' when 'palsu' then 'sinyal' end $$;
create or replace function gx.duel_tutup(s jsonb, z integer, st text, inout ev jsonb, out r jsonb)
language plpgsql immutable set search_path = '' as $$
declare e jsonb := s -> 'efek' -> z; b text := gx.duel_bendera(e ->> 'id');
begin
  r := jsonb_set(s, array['efek', z::text], e || jsonb_build_object('status', st, 'akhir', s -> 'ke'));
  if b is not null then r := jsonb_set(r, array['sisi', e ->> 'sasaran', 'ef', b], 'false'); end if;
  if e ->> 'id' = 'palsu' then r := jsonb_set(r, array['sisi', e ->> 'pemilik', 'tahu'], '0'); end if;
  ev := ev || jsonb_build_array(jsonb_build_object('e', 'efekUsai', 's', e -> 'pemilik', 'ke', e -> 'sasaran', 'id', e -> 'id', 'status', st));
end $$;
-- menutup semua efek aktif yang cocok, menurut nomornya. x: pemilik (putaran) atau sasaran (sekali)
create or replace function gx.duel_tutup_semua(s jsonb, macam text, x text, st text, inout ev jsonb, out r jsonb)
language plpgsql immutable set search_path = '' as $$
declare z integer; e jsonb;
begin
  r := s; for z in 0 .. jsonb_array_length(s -> 'efek') - 1 loop
    e := r -> 'efek' -> z; if e ->> 'status' <> 'aktif' then continue; end if;
    if (macam = 'putaran' and e ->> 'sampai' = 'putaran' and e ->> 'pemilik' = x and (e ->> 'mulai')::integer < (r ->> 'ke')::integer) or (macam = 'sekali' and e ->> 'sampai' = 'sekali' and e ->> 'sasaran' = x) or (macam = 'jam' and e ->> 'id' = 'jam') then select q.ev, q.r into ev, r from gx.duel_tutup(r, z, st, ev) q; end if;
  end loop;
end $$;
create or replace function gx.duel_pasang(s jsonb, i text, k text, ke text, inout ev jsonb, out r jsonb)
language plpgsql immutable set search_path = '' as $$
declare z integer; e jsonb; l text := gx.duel_lama(k); b text := gx.duel_bendera(k);
begin
  r := s;
  if k = 'palsu' then for z in 0 .. jsonb_array_length(r -> 'efek') - 1 loop e := r -> 'efek' -> z; if e ->> 'id' = 'palsu' and e ->> 'status' = 'aktif' then select q.ev, q.r into ev, r from gx.duel_tutup(r, z, case when e ->> 'pemilik' = i then 'diganti' else 'dibatalkan' end, ev) q; end if; end loop; end if;
  for z in 0 .. jsonb_array_length(r -> 'efek') - 1 loop e := r -> 'efek' -> z; if e ->> 'id' = k and e ->> 'sasaran' = ke and e ->> 'status' = 'aktif' then r := jsonb_set(r, array['efek', z::text], e || jsonb_build_object('status', 'diganti', 'akhir', r -> 'ke')); exit; end if; end loop;
  r := jsonb_set(r, '{efek}', (r -> 'efek') || jsonb_build_array(jsonb_build_object('no', jsonb_array_length(r -> 'efek') + 1, 'id', k, 'pemilik', i, 'sasaran', ke, 'mulai', r -> 'ke', 'sampai', l, 'status', case when l = 'langsung' then 'selesai' else 'aktif' end, 'akhir', case when l = 'langsung' then r -> 'ke' else 'null'::jsonb end)));
  if b is not null then r := jsonb_set(r, array['sisi', ke, 'ef', b], 'true'); end if;
end $$;
-- Market Manipulation: sasaran melihat warna acak yang tidak berhubungan dengan isi aslinya, pemiliknya melihat yang asli
create or replace function gx.duel_sinyal(p_id uuid, s jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e jsonb; n integer := (s ->> 'jml')::integer;
begin
  select x into e from jsonb_array_elements(s -> 'efek') x where x ->> 'id' = 'palsu' and x ->> 'status' = 'aktif'; if e is null then return s; end if;
  update gx.duel_mag g set palsu = array(select case when q.u < .4 then 'h' when q.u < .54 then 'e' when q.u < .6 then 'm' when q.u < .92 then 'k' else 'u' end from (select random() u from generate_series(1, n)) q) where g.id = p_id;
  return jsonb_set(jsonb_set(s, array['sisi', e ->> 'sasaran', 'tahu'], '0'), array['sisi', e ->> 'pemilik', 'tahu'], to_jsonb(n));
end $$;

-- memasukkan candle baru: HOLD dan Market Scan terisi lagi, dan kunci di candle lama ikut hilang
create or replace function gx.duel_muat(p_id uuid, s jsonb, l jsonb, w text, inout ev jsonb, out r jsonb)
language plpgsql security definer set search_path = '' as $$
declare m text[]; k text; x jsonb;
begin
  select array_agg(q.t order by q.u) into m from (select z.t, random() u from (values ('h', 0), ('e', 1), ('k', 2), ('u', 3), ('m', 4)) z(t, i), generate_series(1, (l ->> z.i)::integer)) q;
  insert into gx.duel_mag (id, mag) values (p_id, m) on conflict (id) do update set mag = excluded.mag;
  s := s || jsonb_build_object('n', (s ->> 'n')::integer + 1, 'jml', array_length(m, 1), 'buka', '[]'::jsonb, 'senjata', w);
  foreach k in array array['a', 'b'] loop
    x := (s #> array['sisi', k]) || '{"tahu": 0}'::jsonb; x := jsonb_set(x, '{skill,intip}', to_jsonb(greatest(1, (x #>> '{skill,intip}')::integer))); s := jsonb_set(s, array['sisi', k], x);
  end loop;
  if s ->> 'jam' is not null then s := jsonb_set(s, '{jam}', 'null'); select q.ev, q.r into ev, s from gx.duel_tutup_semua(s, 'jam', null, 'hangus', ev) q; end if;
  ev := ev || jsonb_build_array(jsonb_build_object('e', 'magasin', 'n', s -> 'n', 'jml', s -> 'jml', 'w', w)); r := gx.duel_sinyal(p_id, s);
end $$;
-- isi ulang. Alatnya selalu berganti, dan tiap alat punya isinya sendiri: [hijau, emas, kosong, ungu, merah]
create or replace function gx.duel_isi(p_id uuid, s jsonb, inout ev jsonb, out r jsonb)
language plpgsql security definer set search_path = '' as $$
declare w text; l jsonb;
begin
  select z.w into w from unnest(array['revolver', 'shotgun', 'laser']) z(w) where z.w is distinct from s ->> 'senjata' order by random() limit 1;
  l := case w when 'revolver' then '[[3,0,2,1,0],[2,1,2,1,0],[3,1,1,1,0],[4,0,1,1,0],[2,0,3,1,0]]'::jsonb when 'shotgun' then '[[2,0,2,1,1],[1,1,2,1,1],[1,0,3,1,1]]'::jsonb else '[[0,1,2,1,0]]'::jsonb end;
  select q.ev, q.r into ev, r from gx.duel_muat(p_id, s, l -> floor(random() * jsonb_array_length(l))::integer, w, ev) q;
end $$;
-- mengacak candle yang tersisa. l daftar pertukarannya, dikirim ke layar, jadi yang dilihat pemain memang yang terjadi. Candle yang terkunci tetap terkunci di tempat barunya
create or replace function gx.duel_acak(p_id uuid, s jsonb, out l jsonb, out r jsonb)
language plpgsql security definer set search_path = '' as $$
declare m text[]; d integer[]; n integer; i integer; j integer; c integer; t text; q integer; k text; h integer;
begin
  l := '[]'; select g.mag into m from gx.duel_mag g where g.id = p_id for update; n := coalesce(array_length(m, 1), 0); d := array(select generate_series(1, n));
  if n > 1 then
    for c in 1 .. n + 1 loop
      if c <= 2 then i := 1 + floor(random() * n)::integer; j := 1 + (i + floor(random() * (n - 1))::integer) % n; else i := n - (c - 3); j := 1 + floor(random() * i)::integer; end if;
      if i <> j then l := l || jsonb_build_array(jsonb_build_array(i - 1, j - 1)); t := m[i]; m[i] := m[j]; m[j] := t; q := d[i]; d[i] := d[j]; d[j] := q; end if;
    end loop;
  end if;
  update gx.duel_mag g set mag = m where g.id = p_id;
  if s ->> 'jam' is not null then s := jsonb_set(s, '{jam,i}', to_jsonb(array_position(d, (s #>> '{jam,i}')::integer + 1) - 1)); end if;
  foreach k in array array['a', 'b'] loop h := 0; while h < n and d[h + 1] <= (s #>> array['sisi', k, 'tahu'])::integer loop h := h + 1; end loop; s := jsonb_set(s, array['sisi', k, 'tahu'], to_jsonb(h)); end loop;
  r := gx.duel_sinyal(p_id, s);
end $$;
create or replace function gx.duel_giliran(s jsonb, x text, inout ev jsonb, out r jsonb)
language plpgsql immutable set search_path = '' as $$
declare g integer; l integer; p jsonb;
begin
  loop
    s := jsonb_set(s, '{ke}', to_jsonb((s ->> 'ke')::integer + 1)); s := jsonb_set(s, array['sisi', x, 'ef', 'tahan'], 'false'); exit when (s #>> array['sisi', x, 'lewat'])::integer < 1;
    s := jsonb_set(s, array['sisi', x, 'lewat'], '0'); select q.ev, q.r into ev, s from gx.duel_tutup_semua(s, 'sekali', x, 'dipakai', ev) q; ev := ev || jsonb_build_array(jsonb_build_object('e', 'lewat', 's', x)); select q.ev, q.r into ev, s from gx.duel_tutup_semua(s, 'putaran', x, 'selesai', ev) q; x := gx.duel_lain(x);
  end loop;
  p := s #> array['sisi', x]; g := (p ->> 'gil')::integer + 1; l := case when p ->> 'sifat' = 'fomo' and g % 4 = 0 then 1 else 0 end;
  r := jsonb_set(jsonb_set(s, '{giliran}', to_jsonb(x)), array['sisi', x], p || jsonb_build_object('gil', g, 'pakai', false, 'lagi', l)); ev := ev || jsonb_build_array(jsonb_build_object('e', 'giliran', 's', x, 'lagi', l));
end $$;
create or replace function gx.duel_habis(s jsonb, x text, inout ev jsonb, out r jsonb)
language plpgsql immutable set search_path = '' as $$
begin
  r := s; if (s #>> array['sisi', x, 'hp'])::integer > 0 then return; end if;
  r := jsonb_set(s, '{usai}', to_jsonb(gx.duel_lain(x))); ev := ev || jsonb_build_array(jsonb_build_object('e', 'usai', 's', gx.duel_lain(x)));
end $$;
-- yang terpicu sesudah HP seseorang berkurang: Balas Dendam dan Psycho Mode
create or replace function gx.duel_picu(s jsonb, x text, inout ev jsonb, out r jsonb)
language plpgsql immutable set search_path = '' as $$
declare y jsonb := s #> array['sisi', x];
begin
  r := s;
  if y ->> 'sifat' = 'void' and not (y #>> '{ef,dendam}')::boolean then r := jsonb_set(r, array['sisi', x, 'ef', 'dendam'], 'true'); ev := ev || jsonb_build_array(jsonb_build_object('e', 'dendam', 's', x)); end if;
  if y ->> 'sifat' = 'naif' and not (y #>> '{ef,psycho}')::boolean and (y ->> 'hp')::integer <= 50 then r := jsonb_set(r, array['sisi', x, 'ef', 'psycho'], 'true'); ev := ev || jsonb_build_array(jsonb_build_object('e', 'psycho', 's', x)); end if;
end $$;
-- tiga kartu berbeda. All In Bonus 2% dan Black Swan (kartu rahasia) 5% diundi dulu, masing-masing dengan jatahnya sendiri: 3 x 2% = .06 dan 3 x 5% = .15. Tempatnya satu dari tiga, jadi yang benar-benar didapat persis 2% dan 5%
create or replace function gx.duel_tiga() returns text[] language plpgsql volatile set search_path = '' as $$
declare u double precision := random(); k text := case when u < .06 then 'allin' when u < .21 then 'swan' end; l text[];
begin
  select array_agg(q.k) into l from (select z.k from unnest(array['barrel', 'boost', 'bomb', 'shield', 'reduce', 'skip', 'jam', 'shuffle', 'palsu', 'flip', 'wild', 'koin', 'hati']) z(k) order by random() limit 3) q;
  if k is not null then l[1 + floor(random() * 3)::integer] := k; end if; return l;
end $$;
-- akibat satu candle yang sudah terbuka. Dipakai tembakan biasa dan candle yang diambil pemenang suit
create or replace function gx.duel_kenai(p_id uuid, s jsonb, i text, t text, inout ev jsonb, out r jsonb)
language plpgsql security definer set search_path = '' as $$
declare o text := gx.duel_lain(i); w text := s ->> 'senjata'; x jsonb := s #> array['sisi', i]; y jsonb := s #> array['sisi', o]; hx integer := (x ->> 'hp')::integer; hy integer := (y ->> 'hp')::integer; pol integer; d integer; h integer; kebal boolean;
begin
  if t = 'k' then r := jsonb_set(s, array['sisi', i, 'ef'], (x -> 'ef') || '{"sabar": false, "dobel": false}'::jsonb); ev := ev || jsonb_build_array(jsonb_build_object('e', 'kosong', 's', i, 'w', w)); return; end if;
  pol := gx.duel_damage(t, x, y, (s ->> 'n')::integer); d := least(pol, hy); hy := hy - d; kebal := (y #>> '{ef,kebal}')::boolean;
  ev := ev || jsonb_build_array(jsonb_build_object('e', 'kena', 's', i, 'ke', o, 't', t, 'w', w, 'd', pol, 'hp', hy, 'tahan', (y #>> '{ef,tahan}')::boolean and not kebal, 'lindung', (y #>> '{ef,lindung}')::boolean and not kebal, 'kebal', kebal, 'dendam', x #> '{ef,dendam}'));
  x := jsonb_set(x, '{ef}', (x -> 'ef') || '{"sabar": false, "dobel": false, "dendam": false}'::jsonb); if kebal then r := jsonb_set(s, array['sisi', i], x); return; end if;
  y := jsonb_set(jsonb_set(y, '{ef,lindung}', 'false'), '{hp}', to_jsonb(hy));
  if x ->> 'sifat' = 'grit' then h := least(100 - hx, floor(d * .33 + .5)::integer); if h > 0 then hx := hx + h; x := jsonb_set(x, '{hp}', to_jsonb(hx)); ev := ev || jsonb_build_array(jsonb_build_object('e', 'hisap', 's', i, 'd', h, 'hp', hx)); end if; end if;
  select q.ev, q.r into ev, s from gx.duel_habis(jsonb_set(jsonb_set(s, array['sisi', i], x), array['sisi', o], y), o, ev) q; r := s; if s ->> 'usai' is null then select q.ev, q.r into ev, r from gx.duel_picu(s, o, ev) q; end if;
end $$;
-- satu candle keluar dari ruangnya. Candle yang terkunci keluar kosong kalau sasarannya sendiri yang menembak
create or replace function gx.duel_tembak(p_id uuid, s jsonb, i text, oto boolean, inout ev jsonb, out r jsonb)
language plpgsql security definer set search_path = '' as $$
declare m text[]; t text; macet boolean := false; w text := s ->> 'senjata'; k text;
begin
  select g.mag into m from gx.duel_mag g where g.id = p_id for update; t := m[1]; update gx.duel_mag g set mag = m[2:], palsu = g.palsu[2:] where g.id = p_id;
  s := jsonb_set(s, '{jml}', to_jsonb((s ->> 'jml')::integer - 1)); foreach k in array array['a', 'b'] loop s := jsonb_set(s, array['sisi', k, 'tahu'], to_jsonb(greatest(0, (s #>> array['sisi', k, 'tahu'])::integer - 1))); end loop;
  if s ->> 'jam' is not null then
    if (s #>> '{jam,i}')::integer = 0 then macet := s #>> '{jam,ke}' = i; s := jsonb_set(s, '{jam}', 'null'); select q.ev, q.r into ev, s from gx.duel_tutup_semua(s, 'jam', null, case when macet then 'dipakai' else 'hangus' end, ev) q;
    else s := jsonb_set(s, '{jam,i}', to_jsonb((s #>> '{jam,i}')::integer - 1)); end if;
  end if;
  if macet then t := 'k'; end if; s := jsonb_set(s, '{buka}', (s -> 'buka') || to_jsonb(case when macet then '?' else t end));
  ev := ev || jsonb_build_array(jsonb_build_object('e', 'tembak', 's', i, 't', t, 'w', w) || case when macet then '{"macet": true}'::jsonb else '{}' end || case when oto then '{"oto": true}'::jsonb else '{}' end);
  if t = 'u' then update gx.duel_mag g set kartu = gx.duel_tiga() where g.id = p_id; r := jsonb_set(s, '{pilih}', jsonb_build_object('s', i)); ev := ev || jsonb_build_array(jsonb_build_object('e', 'ungu', 's', i)); return; end if;
  select q.ev, q.r into ev, r from gx.duel_kenai(p_id, s, i, t, ev) q;
end $$;
-- hadiah All In Bonus ditulis server sendiri di buku catatan koin, sekali untuk tiap langkah duel
drop function if exists gx.duel_jackpot(uuid, text);
create or replace function gx.duel_jackpot(p_id uuid, i text) returns boolean language plpgsql security definer set search_path = '' as $$
declare p uuid; n integer;
begin
  select case i when 'a' then d.a else d.b end, d.no into p, n from public.duel d where d.id = p_id;
  if not exists (select 1 from public.dompet q where q.id = p and q.koin is not null) then return false; end if;   -- dompetnya belum tersambung: aplikasinya yang mencatat
  insert into public.catatan_koin (pemain, jumlah, sebab, kunci) values (p, 500, 'All In Bonus', 'allin-' || p_id || '-' || n) on conflict do nothing; if found then update public.dompet q set koin = q.koin + 500 where q.id = p; end if; return true;
end $$;
-- BABAK PENENTUAN dari Flip Coin: HP keduanya tinggal 1, semua efek dan pelindung lepas, enam candle baru tanpa ungu, lalu suit
create or replace function gx.duel_penentuan(p_id uuid, s jsonb, i text, inout ev jsonb, out r jsonb)
language plpgsql security definer set search_path = '' as $$
declare z integer; k text; x jsonb;
begin
  for z in 0 .. jsonb_array_length(s -> 'efek') - 1 loop if s -> 'efek' -> z ->> 'status' = 'aktif' then select q.ev, q.r into ev, s from gx.duel_tutup(s, z, 'hangus', ev) q; end if; end loop;
  s := s || '{"jam": null, "otomatis": 0}'::jsonb;
  foreach k in array array['a', 'b'] loop x := s #> array['sisi', k]; s := jsonb_set(s, array['sisi', k], x || jsonb_build_object('hp', 1, 'lewat', 0, 'lagi', 0, 'ef', (x -> 'ef') || '{"tahan": false, "lindung": false, "sabar": false, "dobel": false}'::jsonb)); end loop;
  ev := ev || jsonb_build_array(jsonb_build_object('e', 'penentuan', 's', i)); select q.ev, q.r into ev, s from gx.duel_muat(p_id, s, '[2,1,2,0,1]', s ->> 'senjata', ev) q;
  foreach k in array array[i, gx.duel_lain(i)] loop select q.ev, q.r into ev, s from gx.duel_picu(s, k, ev) q; end loop;
  update gx.duel_mag g set suit = null where g.id = p_id; r := s || jsonb_build_object('suit', jsonb_build_object('dari', i), 'pilih', jsonb_build_object('s', i, 'suit', true), 'giliran', i);
end $$;
-- LIMA BELAS KARTU. i yang memilih, o lawannya. Satu kartu, satu akibat
create or replace function gx.duel_efek(p_id uuid, s jsonb, i text, kartu text, inout ev jsonb, out r jsonb)
language plpgsql security definer set search_path = '' as $$
declare o text := gx.duel_lain(i); x jsonb; y jsonb; hx integer; hy integer; v jsonb := jsonb_build_object('e', 'efek', 's', i, 'id', kartu); m text[]; l jsonb; c integer; d integer; kebal boolean; z integer[];
begin
  select q.ev, q.r into ev, s from gx.duel_pasang(s, i, kartu, case when kartu in ('boost', 'shield', 'barrel', 'wild', 'allin', 'shuffle', 'flip', 'hati', 'koin') then i when kartu = 'swan' then 'semua' else o end, ev) q;
  if kartu = 'skip' then s := jsonb_set(s, array['sisi', o, 'lewat'], '1');
  elsif kartu = 'barrel' then s := jsonb_set(jsonb_set(s, array['sisi', i, 'lewat'], '1'), '{otomatis}', '2');
  elsif kartu = 'bomb' then
    y := s #> array['sisi', o]; hy := (y ->> 'hp')::integer; kebal := (y #>> '{ef,kebal}')::boolean; d := gx.duel_tertahan(40, y); v := v || jsonb_build_object('kebal', kebal, 'tahan', (y #>> '{ef,tahan}')::boolean and not kebal, 'lindung', (y #>> '{ef,lindung}')::boolean and not kebal, 'd', d, 'hs', s #> array['sisi', i, 'hp'], 'hl', greatest(0, hy - d));
    if not kebal then y := jsonb_set(y, '{ef,lindung}', 'false'); end if; s := jsonb_set(s, array['sisi', o], jsonb_set(y, '{hp}', to_jsonb(greatest(0, hy - d)))); ev := ev || jsonb_build_array(v); r := s; if d = 0 then return; end if;
    select q.ev, q.r into ev, r from gx.duel_habis(s, o, ev) q; if r ->> 'usai' is null then select q.ev, q.r into ev, r from gx.duel_picu(r, o, ev) q; end if; return;
  elsif kartu = 'swan' then hx := greatest(1, floor(((s #>> '{sisi,a,hp}')::numeric + (s #>> '{sisi,b,hp}')::numeric) / 2 + .5)::integer); s := jsonb_set(jsonb_set(s, '{sisi,a,hp}', to_jsonb(hx)), '{sisi,b,hp}', to_jsonb(hx));
  elsif kartu = 'jam' then c := floor(random() * (s ->> 'jml')::integer)::integer; s := jsonb_set(s, '{jam}', jsonb_build_object('i', c, 'ke', o)); v := v || jsonb_build_object('i', c, 'ke', o);
  elsif kartu = 'shuffle' then select q.l, q.r into l, s from gx.duel_acak(p_id, s) q; v := v || jsonb_build_object('L', l);
  elsif kartu = 'palsu' then s := gx.duel_sinyal(p_id, s);
  elsif kartu = 'flip' then
    select g.mag into m from gx.duel_mag g where g.id = p_id for update; z := array(select q.n from unnest(m) with ordinality q(t, n) where q.t in ('h', 'k') order by random() limit 2); foreach c in array z loop m[c] := 'e'; end loop;
    update gx.duel_mag g set mag = m where g.id = p_id; v := v || jsonb_build_object('n', cardinality(z)); s := gx.duel_sinyal(p_id, jsonb_set(jsonb_set(s, '{sisi,a,tahu}', '0'), '{sisi,b,tahu}', '0'));
  elsif kartu = 'allin' then v := v || '{"koin": 500}'::jsonb; if not gx.duel_jackpot(p_id, i) then v := v || '{"klien": true}'::jsonb; end if;
  elsif kartu = 'hati' then hx := (s #>> array['sisi', i, 'hp'])::integer; d := least(35, 100 - hx); s := jsonb_set(s, array['sisi', i, 'hp'], to_jsonb(hx + d)); v := v || jsonb_build_object('d', d);
  elsif kartu = 'koin' then s := jsonb_set(s, '{pilih}', jsonb_build_object('s', i, 'koin', true));
  elsif kartu = 'wild' then s := jsonb_set(s, '{pilih}', jsonb_build_object('s', i, 'wild', true, 'L', '["boost", "shield", "skip"]'::jsonb));
  end if;
  r := s; ev := ev || jsonb_build_array(v || jsonb_build_object('hs', s #> array['sisi', i, 'hp'], 'hl', s #> array['sisi', o, 'hp']));
end $$;
-- sisa giliran: tembakan Double Barrel yang belum keluar, magasin baru kalau habis, lalu tembakan tambahan atau giliran berpindah
create or replace function gx.duel_lanjut(p_id uuid, s jsonb, x text, inout ev jsonb, out r jsonb)
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  while (s ->> 'otomatis')::integer > 0 and s ->> 'usai' is null and s ->> 'pilih' is null and (s ->> 'jml')::integer > 0 loop s := jsonb_set(s, '{otomatis}', to_jsonb((s ->> 'otomatis')::integer - 1)); select q.ev, q.r into ev, s from gx.duel_tembak(p_id, s, x, true, ev) q; end loop;
  r := s; if s ->> 'usai' is not null or s ->> 'pilih' is not null then return; end if; s := jsonb_set(s, '{otomatis}', '0'); if (s ->> 'jml')::integer < 1 then select q.ev, q.r into ev, s from gx.duel_isi(p_id, s, ev) q; end if;
  n := (s #>> array['sisi', x, 'lagi'])::integer; if n > 0 then r := jsonb_set(jsonb_set(s, array['sisi', x, 'lagi'], to_jsonb(n - 1)), array['sisi', x, 'pakai'], 'false'); ev := ev || jsonb_build_array(jsonb_build_object('e', 'lagi', 's', x)); return; end if;
  select q.ev, q.r into ev, s from gx.duel_tutup_semua(s, 'putaran', x, 'selesai', ev) q; select q.ev, q.r into ev, r from gx.duel_giliran(s, gx.duel_lain(x), ev) q;
end $$;

-- satu aksi pemain. Aksi yang tidak sah ditolak tanpa mengubah apa pun
create or replace function gx.duel_jalan(p_id uuid, s jsonb, j text, sk text, inout ev jsonb, out r jsonb)
language plpgsql security definer set search_path = '' as $$
declare i text := s ->> 'giliran'; o text := gx.duel_lain(i); x jsonb := s #> array['sisi', i]; m text[]; kr text[]; t text; l jsonb; h integer; hx integer := (x ->> 'hp')::integer; wild boolean; p jsonb := s -> 'pilih'; perlu text; k2 text; mn text; c integer; sinyal boolean := (x #>> '{ef,sinyal}')::boolean; tahu integer := (x ->> 'tahu')::integer;
begin
  if s ->> 'usai' is not null then raise exception 'duel selesai' using errcode = '22023'; end if;
  perlu := case when s ->> 'pilih' is null then null when p ? 'koin' then 'koin' when p ? 'bebas' then 'bebas' when p ? 'suit' then 'suit' when p ? 'ambil' then 'ambil' else 'kartu' end;
  if perlu is not null and j is distinct from perlu then raise exception 'pilih dulu' using errcode = '22023'; end if;
  if perlu is null and j in ('kartu', 'koin', 'bebas', 'suit', 'ambil') then raise exception 'tidak sedang memilih' using errcode = '22023'; end if;
  -- Flip Coin: koinnya diundi di sini, 50 banding 50. Tebakan yang meleset tidak mengubah apa pun
  if j = 'koin' then
    if sk is null or sk not in ('angka', 'btc') then raise exception 'sisi tidak dikenal' using errcode = '22023'; end if; t := case when random() < .5 then 'angka' else 'btc' end; s := jsonb_set(s, '{pilih}', 'null');
    ev := ev || jsonb_build_array(jsonb_build_object('e', 'koin', 's', i, 'tebak', sk, 'hasil', t, 'angka', 1 + floor(random() * 7)::integer));
    if sk <> t then select q.ev, q.r into ev, r from gx.duel_lanjut(p_id, s, i, ev) q; return; end if;
    if t = 'angka' then r := jsonb_set(s, '{pilih}', jsonb_build_object('s', i, 'bebas', true)); return; end if;
    select q.ev, q.r into ev, r from gx.duel_penentuan(p_id, s, i, ev) q; return;
  end if;
  if j = 'bebas' then
    if sk is null or sk not in ('barrel', 'boost', 'bomb', 'shield', 'reduce', 'skip', 'jam', 'shuffle', 'palsu', 'flip', 'wild', 'hati') then raise exception 'kartu tidak bisa dipilih' using errcode = '22023'; end if;
    s := jsonb_set(s, '{pilih}', 'null'); ev := ev || jsonb_build_array(jsonb_build_object('e', 'kartu', 's', i, 'id', sk, 'bebas', true)); select q.ev, q.r into ev, s from gx.duel_efek(p_id, s, i, sk, ev) q; select q.ev, q.r into ev, r from gx.duel_lanjut(p_id, s, i, ev) q; return;
  end if;
  -- suit: pilihan pertama disimpan di tempat yang tidak bisa dibaca pemain, dan baru dibuka sesudah keduanya memilih
  if j = 'suit' then
    if sk is null or sk not in ('batu', 'gunting', 'kertas') then raise exception 'suit tidak dikenal' using errcode = '22023'; end if; select g.suit into k2 from gx.duel_mag g where g.id = p_id for update;
    if k2 is null then update gx.duel_mag g set suit = sk where g.id = p_id; r := s || jsonb_build_object('giliran', o, 'pilih', jsonb_build_object('s', o, 'suit', true)); ev := ev || jsonb_build_array(jsonb_build_object('e', 'suitSiap', 's', i)); return; end if;
    update gx.duel_mag g set suit = null where g.id = p_id; mn := case when k2 = sk then null when (sk, k2) in (('batu', 'gunting'), ('gunting', 'kertas'), ('kertas', 'batu')) then i else o end;
    ev := ev || jsonb_build_array(jsonb_build_object('e', 'suit', i, sk, o, k2, 'm', mn)); r := s || case when mn is null then jsonb_build_object('giliran', s #> '{suit,dari}', 'pilih', jsonb_build_object('s', s #> '{suit,dari}', 'suit', true)) else jsonb_build_object('giliran', mn, 'pilih', jsonb_build_object('s', mn, 'ambil', true)) end; return;
  end if;
  -- pemenang suit mengambil satu candle dan langsung menembak. Kalau kosong, suit lagi
  if j = 'ambil' then
    if sk is null or sk !~ '^[0-9]$' or sk::integer >= (s ->> 'jml')::integer then raise exception 'candle tidak ada' using errcode = '22023'; end if; c := sk::integer; select g.mag into m from gx.duel_mag g where g.id = p_id for update; t := m[c + 1]; update gx.duel_mag g set mag = m[:c] || m[c + 2:] where g.id = p_id;
    s := s || jsonb_build_object('jml', (s ->> 'jml')::integer - 1, 'buka', (s -> 'buka') || to_jsonb(t), 'pilih', null); foreach k2 in array array['a', 'b'] loop s := jsonb_set(s, array['sisi', k2, 'tahu'], '0'); end loop;
    ev := ev || jsonb_build_array(jsonb_build_object('e', 'ambil', 's', i, 'i', c), jsonb_build_object('e', 'tembak', 's', i, 't', t, 'w', s -> 'senjata', 'ambil', true)); select q.ev, q.r into ev, r from gx.duel_kenai(p_id, s, i, t, ev) q;
    if r ->> 'usai' is null then r := r || jsonb_build_object('giliran', s #> '{suit,dari}', 'pilih', jsonb_build_object('s', s #> '{suit,dari}', 'suit', true)); end if; return;
  end if;
  -- kartu ungu: isinya baru dibuka sekarang. Pilihan Wild Strategy memang terbuka
  if j = 'kartu' then
    if sk is null or sk not in ('0', '1', '2') then raise exception 'kartu tidak dikenal' using errcode = '22023'; end if; wild := coalesce((s #>> '{pilih,wild}')::boolean, false);
    if wild then kr := array(select jsonb_array_elements_text(s #> '{pilih,L}')); else select g.kartu into kr from gx.duel_mag g where g.id = p_id for update; end if; t := kr[sk::integer + 1]; s := jsonb_set(s, '{pilih}', 'null');
    ev := ev || jsonb_build_array(jsonb_build_object('e', 'kartu', 's', i, 'i', sk::integer, 'L', to_jsonb(kr), 'id', t) || case when wild then '{"wild": true}'::jsonb else '{}' end);
    if (s ->> 'jml')::integer < 1 then select q.ev, q.r into ev, s from gx.duel_isi(p_id, s, ev) q; end if;
    select q.ev, q.r into ev, s from gx.duel_efek(p_id, s, i, t, ev) q; select q.ev, q.r into ev, r from gx.duel_lanjut(p_id, s, i, ev) q; return;
  end if;
  -- HOLD: giliran dilewati, candle tidak dibuka, dan HP bertambah sedikit. SELL dan HOLD tidak bisa dua kali berturut-turut, dan paling banyak tiga giliran tanpa menembak
  if j in ('hold', 'tahan') and (x ->> 'akhir' = j or (x ->> 'diam')::integer >= 3) then raise exception 'giliran ini harus lain' using errcode = '22023'; end if;
  if j = 'hold' then
    h := least(10, 100 - hx); s := jsonb_set(s, array['sisi', i], x || jsonb_build_object('hp', hx + h, 'akhir', 'hold', 'lagi', 0, 'diam', (x ->> 'diam')::integer + 1)); ev := ev || jsonb_build_array(jsonb_build_object('e', 'hold', 's', i, 'd', h, 'hp', hx + h));
    select q.ev, q.r into ev, s from gx.duel_tutup_semua(s, 'putaran', i, 'selesai', ev) q; select q.ev, q.r into ev, r from gx.duel_giliran(s, o, ev) q; return;
  end if;
  if j = 'skill' then
    if sk is null or sk not in ('intip', 'dobel', 'lindung', 'pulih') then raise exception 'skill tidak dikenal' using errcode = '22023'; end if;
    if (x ->> 'pakai')::boolean or (x #>> array['skill', sk])::integer < 1 then raise exception 'skill tidak bisa dipakai' using errcode = '22023'; end if;
    if (sk = 'pulih' and hx >= 100) or (sk = 'intip' and (sinyal or tahu >= (s ->> 'jml')::integer)) or (sk in ('dobel', 'lindung') and (x #>> array['ef', sk])::boolean) then raise exception 'skill belum perlu' using errcode = '22023'; end if;
    x := jsonb_set(jsonb_set(x, array['skill', sk], to_jsonb((x #>> array['skill', sk])::integer - 1)), '{pakai}', 'true');
    if sk = 'pulih' then h := least(25, 100 - hx); x := jsonb_set(x, '{hp}', to_jsonb(hx + h)); ev := ev || jsonb_build_array(jsonb_build_object('e', 'skill', 's', i, 'id', sk, 'd', h, 'hp', hx + h));
    else if sk <> 'intip' then x := jsonb_set(x, array['ef', sk], 'true'); end if; ev := ev || jsonb_build_array(jsonb_build_object('e', 'skill', 's', i, 'id', sk)); end if;
    r := jsonb_set(s, array['sisi', i], x); if sk = 'intip' then update gx.duel_mag g set intip = g.mag where g.id = p_id; select q.l, q.r into l, r from gx.duel_acak(p_id, r) q; ev := ev || jsonb_build_array(jsonb_build_object('e', 'acak', 's', i, 'L', l)); end if; return;
  end if;
  if j = 'tahan' then
    x := jsonb_set(jsonb_set(x || jsonb_build_object('akhir', 'tahan', 'lagi', 0, 'diam', (x ->> 'diam')::integer + 1), '{ef,tahan}', 'true'), '{ef,sabar}', 'true'); s := jsonb_set(s, array['sisi', i], x); ev := ev || jsonb_build_array(jsonb_build_object('e', 'tahan', 's', i));
    select q.ev, q.r into ev, s from gx.duel_tutup_semua(s, 'putaran', i, 'selesai', ev) q; select q.ev, q.r into ev, r from gx.duel_giliran(s, o, ev) q; return;
  end if;
  if j is distinct from 'serang' then raise exception 'aksi tidak dikenal' using errcode = '22023'; end if;
  s := jsonb_set(s, array['sisi', i], x || '{"akhir": "serang", "diam": 0}'::jsonb); select q.ev, q.r into ev, s from gx.duel_tembak(p_id, s, i, false, ev) q; select q.ev, q.r into ev, r from gx.duel_lanjut(p_id, s, i, ev) q;
end $$;

-- simpan satu langkah: nomor naik, kejadian dari sepuluh langkah terakhir ikut disimpan untuk pemain yang sempat putus
create or replace function gx.duel_simpan(d public.duel, s jsonb, ev jsonb, absen boolean) returns public.duel
language plpgsql security definer set search_path = '' as $$
declare z jsonb; g text := s ->> 'giliran';
begin
  z := d.ev || jsonb_build_array(jsonb_build_object('no', d.no + 1, 'ev', ev)); while jsonb_array_length(z) > 10 loop z := z - 0; end loop;
  update public.duel q set s = duel_simpan.s, ev = z, no = d.no + 1, status = case when duel_simpan.s ->> 'usai' is null then 'main' else 'usai' end, batas = now() + interval '45 seconds', diubah = now() where q.id = d.id returning q.* into d;
  return d;
end $$;
create or replace function gx.duel_mulai(d public.duel) returns public.duel
language plpgsql security definer set search_path = '' as $$
declare s jsonb; ev jsonb := '[]'; m text := case when d.ronde = 0 then (array['a', 'b'])[1 + floor(random() * 2)::integer] when d.s ->> 'mulai' = 'a' then 'b' else 'a' end;
begin
  s := jsonb_build_object('v', 5, 'n', 0, 'ke', 0, 'jml', 0, 'buka', '[]'::jsonb, 'giliran', m, 'mulai', m, 'usai', null, 'pilih', null, 'otomatis', 0, 'efek', '[]'::jsonb, 'jam', null, 'suit', null, 'senjata', null, 'sisi', jsonb_build_object('a', gx.duel_sisi(d.ta), 'b', gx.duel_sisi(d.tb)));
  select q.ev, q.r into ev, s from gx.duel_isi(d.id, s, ev) q; select q.ev, q.r into ev, s from gx.duel_giliran(s, m, ev) q;
  update public.duel q set ronde = d.ronde + 1, lagi = '{}', ev = '[]' where q.id = d.id returning q.* into d;
  return gx.duel_simpan(d, s, ev, false);
end $$;
-- yang dikirim ke pemain: keadaan duel, sisinya, dan candle yang memang ia ketahui
create or replace function gx.duel_lihat(d public.duel, aku uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare i text := case aku when d.a then 'a' when d.b then 'b' end; m text[]; l text[];
begin
  if d.status = 'main' then
    -- isi yang dibuka Market Scan hanya ikut dikirim kalau langkah terakhir memang scan milik pemain ini
    if (d.ev -> -1 -> 'ev') @> jsonb_build_array(jsonb_build_object('e', 'skill', 's', i, 'id', 'intip')) then select g.intip into l from gx.duel_mag g where g.id = d.id; end if;
    -- candle terdepan sesudah HOLD, semuanya untuk pemilik Market Manipulation, dan warna palsunya untuk sasarannya
    select case when (d.s #>> array['sisi', i, 'ef', 'sinyal'])::boolean then g.palsu else g.mag[1:(d.s #>> array['sisi', i, 'tahu'])::integer] end into m from gx.duel_mag g where g.id = d.id; if cardinality(m) = 0 then m := null; end if;
  end if;
  return jsonb_build_object('id', d.id, 'kode', d.kode, 'aku', i, 'status', d.status, 'no', d.no, 'ronde', d.ronde, 'arena', d.arena, 'nama', jsonb_build_object('a', d.na, 'b', d.nb), 'tokoh', jsonb_build_object('a', d.ta, 'b', d.tb),
    's', d.s, 'ev', d.ev, 'lihat', to_jsonb(l), 'tahu', to_jsonb(m), 'lagi', to_jsonb(d.lagi), 'siap', to_jsonb(d.siap), 'sisa', case when d.status = 'main' then greatest(0, extract(epoch from d.batas - now()))::integer end);
end $$;

-- PINTU UNTUK PEMAIN
drop function if exists public.buat_duel(text, text, text), public.masuk_duel(text, text, text);
create or replace function public.buat_duel(nama text, tokoh text, arena text, pilih boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.duel; k text; huruf constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if aku is null then raise exception 'belum masuk' using errcode = '28000'; end if;
  if tokoh not in ('fomo', 'naif', 'grit', 'void') or arena !~ '^[a-z]{3,10}$' then raise exception 'pilihan tidak dikenal' using errcode = '22023'; end if;
  delete from public.duel q where q.diubah < now() - interval '2 days'; delete from public.duel q where q.a = aku and q.status = 'tunggu';
  if (select count(*) from public.duel q where q.a = aku and q.dibuat > now() - interval '1 day') >= 60 then raise exception 'terlalu sering' using errcode = '54000'; end if;
  loop
    select string_agg(substr(huruf, 1 + floor(random() * length(huruf))::integer, 1), '') into k from generate_series(1, 6);
    begin insert into public.duel (kode, a, na, ta, arena, siap) values (k, aku, gx.duel_nama(nama), tokoh, arena, case when pilih then '{}'::text[] end) returning * into d; exit; exception when unique_violation then null; end;
  end loop;
  return gx.duel_lihat(d, aku);
end $$;
-- dibuka dari link: siapa yang mengajak, sebelum memutuskan ikut
create or replace function public.lihat_ajakan(kode text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.duel;
begin
  select * into d from public.duel q where q.kode = upper(btrim(lihat_ajakan.kode));
  if d.id is null then return null; end if;
  return jsonb_build_object('nama', d.na, 'tokoh', d.ta, 'arena', d.arena, 'milikku', d.a = aku, 'boleh', d.b is null or aku in (d.a, d.b), 'id', case when aku in (d.a, d.b) then d.id end);
end $$;
create or replace function public.masuk_duel(kode text, nama text, tokoh text, pilih boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.duel;
begin
  if aku is null then raise exception 'belum masuk' using errcode = '28000'; end if;
  select * into d from public.duel q where q.kode = upper(btrim(masuk_duel.kode)) for update;
  if d.id is null then raise exception 'room tidak ada' using errcode = 'P0002'; end if;
  if aku in (d.a, d.b) then return gx.duel_lihat(d, aku); end if;
  if d.b is not null then raise exception 'room penuh' using errcode = '54000'; end if;
  if tokoh not in ('fomo', 'naif', 'grit', 'void') or tokoh = d.ta then raise exception 'tokoh sudah dipakai' using errcode = '22023'; end if;
  -- dua aplikasi yang baru bertemu di ruang pilih tokoh. Kalau salah satunya versi lama, duelnya langsung mulai seperti dulu
  if pilih and d.siap is not null then
    update public.duel q set b = aku, nb = gx.duel_nama(nama), tb = tokoh, status = 'siap', siap = '{}', diubah = now() where q.id = d.id returning q.* into d;
    return gx.duel_lihat(d, aku);
  end if;
  update public.duel q set b = aku, nb = gx.duel_nama(nama), tb = tokoh, siap = null where q.id = d.id returning q.* into d;
  return gx.duel_lihat(gx.duel_mulai(d), aku);
end $$;
-- ruang pilih tokoh: mengganti tokoh sendiri, atau menekan Siap. dia: tokoh lawan yang sedang dilihat pemain, jadi tidak ada yang siap melawan tokoh yang belum ia lihat
create or replace function public.siap_duel(id uuid, tokoh text default null, siap boolean default null, dia text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.duel; i text; punya text; lawan text;
begin
  select * into d from public.duel q where q.id = siap_duel.id for update; if d.id is null then return null; end if;
  i := case aku when d.a then 'a' when d.b then 'b' end; if i is null then raise exception 'bukan duelmu' using errcode = '42501'; end if;
  if d.status <> 'siap' then return gx.duel_lihat(d, aku); end if;
  punya := case i when 'a' then d.ta else d.tb end; lawan := case i when 'a' then d.tb else d.ta end;
  if siap_duel.tokoh is not null and siap_duel.tokoh <> punya and not i = any (d.siap) then
    if siap_duel.tokoh not in ('fomo', 'naif', 'grit', 'void') or siap_duel.tokoh = lawan then raise exception 'tokoh sudah dipakai' using errcode = '22023'; end if;
    -- lawannya harus melihat pilihan baru ini dulu, jadi tanda siapnya dilepas
    update public.duel q set ta = case i when 'a' then siap_duel.tokoh else q.ta end, tb = case i when 'b' then siap_duel.tokoh else q.tb end, siap = '{}', diubah = now() where q.id = d.id returning q.* into d;
  end if;
  if siap_duel.siap and not i = any (d.siap) and siap_duel.dia = lawan then update public.duel q set siap = q.siap || i, diubah = now() where q.id = d.id returning q.* into d;
  elsif not siap_duel.siap then update public.duel q set siap = array_remove(q.siap, i), diubah = now() where q.id = d.id returning q.* into d; end if;
  if cardinality(d.siap) = 2 then d := gx.duel_mulai(d); end if;
  return gx.duel_lihat(d, aku);
end $$;
create or replace function public.aksi_duel(id uuid, no integer, aksi text, skill text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.duel; i text; s jsonb; ev jsonb := '[]';
begin
  select * into d from public.duel q where q.id = aksi_duel.id for update; i := case aku when d.a then 'a' when d.b then 'b' end;
  if i is null then raise exception 'bukan duelmu' using errcode = '42501'; end if;
  -- ketukan ganda atau kiriman ulang setelah jaringan putus: cukup kirim keadaan terbaru
  if d.status <> 'main' or d.no <> aksi_duel.no or d.s ->> 'giliran' <> i then return gx.duel_lihat(d, aku); end if;
  select q.ev, q.r into ev, s from gx.duel_jalan(d.id, jsonb_set(d.s, array['sisi', i, 'absen'], '0'), aksi, skill, ev) q;
  return gx.duel_lihat(gx.duel_simpan(d, s, ev, false), aku);
end $$;
-- ambil keadaan terbaru. Kalau waktu giliran habis, server yang bergerak: sekali ditahankan (atau dipilihkan kartunya), dua kali dianggap meninggalkan duel
create or replace function public.tengok_duel(id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.duel; i text; s jsonb; ev jsonb := '[]'; g text; n integer; a text;
begin
  select * into d from public.duel q where q.id = tengok_duel.id; i := case aku when d.a then 'a' when d.b then 'b' end;
  if i is null then return null; end if;
  if d.status <> 'main' or now() <= d.batas + interval '2 seconds' then return gx.duel_lihat(d, aku); end if;
  select * into d from public.duel q where q.id = tengok_duel.id for update; if d.status <> 'main' or now() <= d.batas + interval '2 seconds' then return gx.duel_lihat(d, aku); end if;
  g := d.s ->> 'giliran'; a := case when d.s ->> 'pilih' is null then case when d.s #>> array['sisi', g, 'akhir'] = 'tahan' or (d.s #>> array['sisi', g, 'diam'])::integer >= 3 then 'serang' else 'tahan' end when d.s -> 'pilih' ? 'koin' then 'koin' when d.s -> 'pilih' ? 'bebas' then 'bebas' when d.s -> 'pilih' ? 'suit' then 'suit' when d.s -> 'pilih' ? 'ambil' then 'ambil' else 'kartu' end; n := (d.s #>> array['sisi', g, 'absen'])::integer + 1; s := jsonb_set(d.s, array['sisi', g, 'absen'], to_jsonb(n));
  if n >= 2 then s := jsonb_set(s, '{usai}', to_jsonb(gx.duel_lain(g))); ev := jsonb_build_array(jsonb_build_object('e', 'pergi', 's', g), jsonb_build_object('e', 'usai', 's', gx.duel_lain(g)));
  else ev := jsonb_build_array(jsonb_build_object('e', 'waktu', 's', g)); select q.ev, q.r into ev, s from gx.duel_jalan(d.id, s, a, case a when 'kartu' then floor(random() * 3)::integer::text when 'koin' then 'angka' when 'bebas' then (array['hati', 'shield', 'boost', 'bomb', 'skip'])[1 + floor(random() * 5)::integer] when 'suit' then (array['batu', 'gunting', 'kertas'])[1 + floor(random() * 3)::integer] when 'ambil' then floor(random() * (s ->> 'jml')::integer)::integer::text end, ev) q; end if;
  return gx.duel_lihat(gx.duel_simpan(d, s, ev, true), aku);
end $$;
create or replace function public.lagi_duel(id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.duel; i text;
begin
  select * into d from public.duel q where q.id = lagi_duel.id for update; i := case aku when d.a then 'a' when d.b then 'b' end;
  if i is null then raise exception 'bukan duelmu' using errcode = '42501'; end if;
  if d.status <> 'usai' or i = any (d.lagi) then return gx.duel_lihat(d, aku); end if;
  update public.duel q set lagi = q.lagi || i, diubah = now() where q.id = d.id returning q.* into d;
  if cardinality(d.lagi) >= 2 then d := gx.duel_mulai(d); end if;
  return gx.duel_lihat(d, aku);
end $$;
create or replace function public.tinggal_duel(id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.duel; i text; o text;
begin
  select * into d from public.duel q where q.id = tinggal_duel.id for update; i := case aku when d.a then 'a' when d.b then 'b' end;
  if i is null then return; end if; o := gx.duel_lain(i);
  if d.status in ('tunggu', 'siap') then delete from public.duel q where q.id = d.id; return; end if;
  if d.status = 'main' then perform gx.duel_simpan(d, jsonb_set(d.s, '{usai}', to_jsonb(o)), jsonb_build_array(jsonb_build_object('e', 'pergi', 's', i), jsonb_build_object('e', 'usai', 's', o)), true); end if;
  update public.duel q set lagi = array_remove(q.lagi, i) || array['x' || i], diubah = now() where q.id = d.id;   -- tanda sudah keluar, jadi tidak ditunggu
end $$;

revoke all on function gx.duel_lain(text), gx.duel_nama(text), gx.duel_sisi(text), gx.duel_tertahan(numeric, jsonb), gx.duel_damage(text, jsonb, jsonb, integer), gx.duel_lama(text), gx.duel_bendera(text), gx.duel_tutup(jsonb, integer, text, jsonb), gx.duel_tutup_semua(jsonb, text, text, text, jsonb), gx.duel_pasang(jsonb, text, text, text, jsonb), gx.duel_sinyal(uuid, jsonb), gx.duel_isi(uuid, jsonb, jsonb), gx.duel_muat(uuid, jsonb, jsonb, text, jsonb), gx.duel_kenai(uuid, jsonb, text, text, jsonb), gx.duel_penentuan(uuid, jsonb, text, jsonb), gx.duel_acak(uuid, jsonb), gx.duel_giliran(jsonb, text, jsonb), gx.duel_lanjut(uuid, jsonb, text, jsonb), gx.duel_habis(jsonb, text, jsonb), gx.duel_picu(jsonb, text, jsonb), gx.duel_tiga(), gx.duel_tembak(uuid, jsonb, text, boolean, jsonb), gx.duel_jackpot(uuid, text), gx.duel_efek(uuid, jsonb, text, text, jsonb), gx.duel_jalan(uuid, jsonb, text, text, jsonb), gx.duel_simpan(public.duel, jsonb, jsonb, boolean), gx.duel_mulai(public.duel), gx.duel_lihat(public.duel, uuid) from public, anon, authenticated;
revoke all on function public.buat_duel(text, text, text, boolean), public.lihat_ajakan(text), public.masuk_duel(text, text, text, boolean), public.siap_duel(uuid, text, boolean, text), public.aksi_duel(uuid, integer, text, text), public.tengok_duel(uuid), public.lagi_duel(uuid), public.tinggal_duel(uuid) from public, anon;
grant execute on function public.buat_duel(text, text, text, boolean), public.lihat_ajakan(text), public.masuk_duel(text, text, text, boolean), public.siap_duel(uuid, text, boolean, text), public.aksi_duel(uuid, integer, text, text), public.tengok_duel(uuid), public.lagi_duel(uuid), public.tinggal_duel(uuid) to authenticated;

select 'Beres. Duel online siap.' as hasil;
