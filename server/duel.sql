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
  status  text not null default 'tunggu' check (status in ('tunggu', 'main', 'usai')),
  no      integer not null default 0,      -- nomor langkah, naik setiap ada perubahan
  s       jsonb,                           -- keadaan duel yang boleh dilihat dua pemain
  ev      jsonb not null default '[]',     -- kejadian dari beberapa langkah terakhir
  lagi    text[] not null default '{}',    -- siapa yang sudah menekan Main lagi
  ronde   integer not null default 0,
  batas   timestamptz,                     -- batas waktu giliran ini
  dibuat  timestamptz not null default now(),
  diubah  timestamptz not null default now()
);
create index if not exists duel_a on public.duel (a, dibuat);
create index if not exists duel_b on public.duel (b);
create index if not exists duel_diubah on public.duel (diubah);
-- urutan candle dan hasil scan disimpan terpisah, dan tidak bisa dibaca pemain
create table if not exists gx.duel_mag (id uuid primary key references public.duel (id) on delete cascade, mag text[] not null default '{}');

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
    'ef', '{"tahan": false, "sabar": false, "dobel": false, "lindung": false, "dendam": false, "psycho": false}'::jsonb, 'tahu', false, 'pakai', false, 'akhir', null, 'gil', 0, 'lagi', false, 'absen', 0)
$$;
create or replace function gx.duel_damage(t text, x jsonb, y jsonb, n integer) returns integer
language plpgsql immutable set search_path = '' as $$
declare d numeric := case t when 'e' then 35 when 'h' then 20 else 0 end;
begin
  if d = 0 then return 0; end if;
  if (x #>> '{ef,sabar}')::boolean then d := d * 1.5; end if;
  if (x #>> '{ef,dobel}')::boolean then d := d * 2; end if;
  if (x #>> '{ef,psycho}')::boolean then d := d * 1.5; end if;
  if (x #>> '{ef,dendam}')::boolean then d := d * 1.3; end if;
  d := least(60, d * (1 + greatest(0, n - 3) * .25));
  if (y #>> '{ef,tahan}')::boolean then d := d * .5; end if;
  if (y #>> '{ef,lindung}')::boolean then d := least(d, 10); end if;
  return greatest(1, floor(d + .5)::integer);
end $$;

-- magasin baru: jumlah tiap candle diumumkan, urutannya tidak
create or replace function gx.duel_isi(p_id uuid, s jsonb, inout ev jsonb, out r jsonb)
language plpgsql security definer set search_path = '' as $$
declare l jsonb := ('[[3,0,3],[3,1,2],[2,1,3],[3,1,3],[4,0,2]]'::jsonb) -> floor(random() * 5)::integer; m text[]; k text;
begin
  select array_agg(q.t order by q.u) into m from (select z.t, random() u from (values ('h', 0), ('e', 1), ('k', 2)) z(t, i), generate_series(1, (l ->> z.i)::integer)) q;
  insert into gx.duel_mag (id, mag) values (p_id, m) on conflict (id) do update set mag = excluded.mag;
  s := s || jsonb_build_object('n', (s ->> 'n')::integer + 1, 'jml', array_length(m, 1), 'buka', '[]'::jsonb);
  foreach k in array array['a', 'b'] loop s := jsonb_set(jsonb_set(s, array['sisi', k, 'tahu'], 'false'), array['sisi', k, 'skill', 'intip'], to_jsonb(greatest(1, (s #>> array['sisi', k, 'skill', 'intip'])::integer))); end loop;
  ev := ev || jsonb_build_array(jsonb_build_object('e', 'magasin', 'n', s -> 'n', 'jml', s -> 'jml')); r := s;
end $$;
create or replace function gx.duel_giliran(s jsonb, x text, inout ev jsonb, out r jsonb)
language plpgsql immutable set search_path = '' as $$
declare g integer := (s #>> array['sisi', x, 'gil'])::integer + 1; l boolean := (s #>> array['sisi', x, 'sifat']) = 'fomo' and g % 4 = 0;
begin
  s := jsonb_set(s, '{giliran}', to_jsonb(x)); s := jsonb_set(s, array['sisi', x], (s #> array['sisi', x]) || jsonb_build_object('gil', g, 'pakai', false, 'lagi', l)); s := jsonb_set(s, array['sisi', x, 'ef', 'tahan'], 'false');
  ev := ev || jsonb_build_array(jsonb_build_object('e', 'giliran', 's', x, 'lagi', l)); r := s;
end $$;

-- satu aksi pemain. Aksi yang tidak sah ditolak tanpa mengubah apa pun
create or replace function gx.duel_jalan(p_id uuid, s jsonb, j text, sk text, inout ev jsonb, out r jsonb)
language plpgsql security definer set search_path = '' as $$
declare i text := s ->> 'giliran'; o text := gx.duel_lain(i); x jsonb := s #> array['sisi', i]; y jsonb := s #> array['sisi', o]; m text[]; t text; d integer; pol integer; h integer; hx integer := (x ->> 'hp')::integer; hy integer := (y ->> 'hp')::integer;
begin
  if s ->> 'usai' is not null then raise exception 'duel selesai' using errcode = '22023'; end if;
  if j = 'skill' then
    if sk is null or sk not in ('intip', 'dobel', 'lindung', 'pulih') then raise exception 'skill tidak dikenal' using errcode = '22023'; end if;
    if (x ->> 'pakai')::boolean or (x #>> array['skill', sk])::integer < 1 then raise exception 'skill tidak bisa dipakai' using errcode = '22023'; end if;
    if (sk = 'pulih' and hx >= 100) or (sk in ('dobel', 'lindung') and (x #>> array['ef', sk])::boolean) then raise exception 'skill belum perlu' using errcode = '22023'; end if;
    x := jsonb_set(jsonb_set(x, array['skill', sk], to_jsonb((x #>> array['skill', sk])::integer - 1)), '{pakai}', 'true');
    if sk = 'pulih' then h := least(25, 100 - hx); x := jsonb_set(x, '{hp}', to_jsonb(hx + h)); ev := ev || jsonb_build_array(jsonb_build_object('e', 'skill', 's', i, 'id', sk, 'd', h, 'hp', hx + h));
    else if sk = 'intip' then x := jsonb_set(x, '{tahu}', 'true'); else x := jsonb_set(x, array['ef', sk], 'true'); end if; ev := ev || jsonb_build_array(jsonb_build_object('e', 'skill', 's', i, 'id', sk)); end if;
    r := jsonb_set(s, array['sisi', i], x); return;
  end if;
  if j = 'tahan' then
    if x ->> 'akhir' = 'tahan' then raise exception 'tidak bisa menahan dua kali berturut-turut' using errcode = '22023'; end if;
    x := jsonb_set(jsonb_set(x || '{"akhir": "tahan", "lagi": false}'::jsonb, '{ef,tahan}', 'true'), '{ef,sabar}', 'true'); s := jsonb_set(s, array['sisi', i], x); ev := ev || jsonb_build_array(jsonb_build_object('e', 'tahan', 's', i));
    select q.ev, q.r into ev, r from gx.duel_giliran(s, o, ev) q; return;
  end if;
  if j is distinct from 'serang' then raise exception 'aksi tidak dikenal' using errcode = '22023'; end if;

  select g.mag into m from gx.duel_mag g where g.id = p_id for update; t := m[1]; m := m[2:]; update gx.duel_mag g set mag = m where g.id = p_id;
  s := jsonb_set(s, '{jml}', to_jsonb((s ->> 'jml')::integer - 1)); s := jsonb_set(s, '{buka}', (s -> 'buka') || to_jsonb(t)); x := x || '{"akhir": "serang", "tahu": false}'::jsonb; y := y || '{"tahu": false}'::jsonb;
  ev := ev || jsonb_build_array(jsonb_build_object('e', 'tembak', 's', i, 't', t));
  if t = 'k' then x := jsonb_set(jsonb_set(x, '{ef,sabar}', 'false'), '{ef,dobel}', 'false'); ev := ev || jsonb_build_array(jsonb_build_object('e', 'kosong', 's', i));
  else
    pol := gx.duel_damage(t, x, y, (s ->> 'n')::integer); d := least(pol, hy); hy := hy - d;
    ev := ev || jsonb_build_array(jsonb_build_object('e', 'kena', 's', i, 'ke', o, 't', t, 'd', pol, 'hp', hy, 'tahan', y #> '{ef,tahan}', 'lindung', y #> '{ef,lindung}', 'dendam', x #> '{ef,dendam}'));
    x := jsonb_set(x, '{ef}', (x -> 'ef') || '{"sabar": false, "dobel": false, "dendam": false}'::jsonb); y := jsonb_set(jsonb_set(y, '{ef,lindung}', 'false'), '{hp}', to_jsonb(hy));
    if x ->> 'sifat' = 'grit' then h := least(100 - hx, floor(d * .33 + .5)::integer); if h > 0 then hx := hx + h; x := jsonb_set(x, '{hp}', to_jsonb(hx)); ev := ev || jsonb_build_array(jsonb_build_object('e', 'hisap', 's', i, 'd', h, 'hp', hx)); end if; end if;
    if hy <= 0 then r := jsonb_set(jsonb_set(jsonb_set(s, array['sisi', i], x), array['sisi', o], y), '{usai}', to_jsonb(i)); ev := ev || jsonb_build_array(jsonb_build_object('e', 'usai', 's', i)); return; end if;
    if y ->> 'sifat' = 'void' and not (y #>> '{ef,dendam}')::boolean then y := jsonb_set(y, '{ef,dendam}', 'true'); ev := ev || jsonb_build_array(jsonb_build_object('e', 'dendam', 's', o)); end if;
    if y ->> 'sifat' = 'naif' and not (y #>> '{ef,psycho}')::boolean and hy <= 50 then y := jsonb_set(y, '{ef,psycho}', 'true'); ev := ev || jsonb_build_array(jsonb_build_object('e', 'psycho', 's', o)); end if;
  end if;
  s := jsonb_set(jsonb_set(s, array['sisi', i], x), array['sisi', o], y);
  if coalesce(array_length(m, 1), 0) = 0 then select q.ev, q.r into ev, s from gx.duel_isi(p_id, s, ev) q; end if;
  if (x ->> 'lagi')::boolean then r := jsonb_set(jsonb_set(s, array['sisi', i, 'lagi'], 'false'), array['sisi', i, 'pakai'], 'false'); ev := ev || jsonb_build_array(jsonb_build_object('e', 'lagi', 's', i)); return; end if;
  select q.ev, q.r into ev, r from gx.duel_giliran(s, o, ev) q;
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
  s := jsonb_build_object('n', 0, 'jml', 0, 'buka', '[]'::jsonb, 'giliran', m, 'mulai', m, 'usai', null, 'sisi', jsonb_build_object('a', gx.duel_sisi(d.ta), 'b', gx.duel_sisi(d.tb)));
  select q.ev, q.r into ev, s from gx.duel_isi(d.id, s, ev) q; select q.ev, q.r into ev, s from gx.duel_giliran(s, m, ev) q;
  update public.duel q set ronde = d.ronde + 1, lagi = '{}', ev = '[]' where q.id = d.id returning q.* into d;
  return gx.duel_simpan(d, s, ev, false);
end $$;
-- yang dikirim ke pemain: keadaan duel, sisinya, dan hasil scan miliknya sendiri
create or replace function gx.duel_lihat(d public.duel, aku uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare i text := case aku when d.a then 'a' when d.b then 'b' end; m text[];
begin
  -- urutan candle hanya ikut dikirim kalau langkah terakhir adalah Market Scan milik pemain ini
  if d.status = 'main' and (d.ev -> -1 -> 'ev') @> jsonb_build_array(jsonb_build_object('e', 'skill', 's', i, 'id', 'intip')) then select g.mag into m from gx.duel_mag g where g.id = d.id; end if;
  return jsonb_build_object('id', d.id, 'kode', d.kode, 'aku', i, 'status', d.status, 'no', d.no, 'ronde', d.ronde, 'arena', d.arena, 'nama', jsonb_build_object('a', d.na, 'b', d.nb), 'tokoh', jsonb_build_object('a', d.ta, 'b', d.tb),
    's', d.s, 'ev', d.ev, 'lihat', to_jsonb(m), 'lagi', to_jsonb(d.lagi), 'sisa', case when d.status = 'main' then greatest(0, extract(epoch from d.batas - now()))::integer end);
end $$;

-- PINTU UNTUK PEMAIN
create or replace function public.buat_duel(nama text, tokoh text, arena text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.duel; k text; huruf constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if aku is null then raise exception 'belum masuk' using errcode = '28000'; end if;
  if tokoh not in ('fomo', 'naif', 'grit', 'void') or arena !~ '^[a-z]{3,10}$' then raise exception 'pilihan tidak dikenal' using errcode = '22023'; end if;
  delete from public.duel q where q.diubah < now() - interval '2 days'; delete from public.duel q where q.a = aku and q.status = 'tunggu';
  if (select count(*) from public.duel q where q.a = aku and q.dibuat > now() - interval '1 day') >= 60 then raise exception 'terlalu sering' using errcode = '54000'; end if;
  loop
    select string_agg(substr(huruf, 1 + floor(random() * length(huruf))::integer, 1), '') into k from generate_series(1, 6);
    begin insert into public.duel (kode, a, na, ta, arena) values (k, aku, gx.duel_nama(nama), tokoh, arena) returning * into d; exit; exception when unique_violation then null; end;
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
create or replace function public.masuk_duel(kode text, nama text, tokoh text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.duel;
begin
  if aku is null then raise exception 'belum masuk' using errcode = '28000'; end if;
  select * into d from public.duel q where q.kode = upper(btrim(masuk_duel.kode)) for update;
  if d.id is null then raise exception 'room tidak ada' using errcode = 'P0002'; end if;
  if aku in (d.a, d.b) then return gx.duel_lihat(d, aku); end if;
  if d.b is not null then raise exception 'room penuh' using errcode = '54000'; end if;
  if tokoh not in ('fomo', 'naif', 'grit', 'void') or tokoh = d.ta then raise exception 'tokoh sudah dipakai' using errcode = '22023'; end if;
  update public.duel q set b = aku, nb = gx.duel_nama(nama), tb = tokoh where q.id = d.id returning q.* into d;
  return gx.duel_lihat(gx.duel_mulai(d), aku);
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
-- ambil keadaan terbaru. Kalau waktu giliran habis, server yang bergerak: sekali ditahankan, dua kali dianggap meninggalkan duel
create or replace function public.tengok_duel(id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); d public.duel; i text; s jsonb; ev jsonb := '[]'; g text; n integer;
begin
  select * into d from public.duel q where q.id = tengok_duel.id; i := case aku when d.a then 'a' when d.b then 'b' end;
  if i is null then return null; end if;
  if d.status <> 'main' or now() <= d.batas + interval '2 seconds' then return gx.duel_lihat(d, aku); end if;
  select * into d from public.duel q where q.id = tengok_duel.id for update; if d.status <> 'main' or now() <= d.batas + interval '2 seconds' then return gx.duel_lihat(d, aku); end if;
  g := d.s ->> 'giliran'; n := (d.s #>> array['sisi', g, 'absen'])::integer + 1; s := jsonb_set(d.s, array['sisi', g, 'absen'], to_jsonb(n));
  if n >= 2 then s := jsonb_set(s, '{usai}', to_jsonb(gx.duel_lain(g))); ev := jsonb_build_array(jsonb_build_object('e', 'pergi', 's', g), jsonb_build_object('e', 'usai', 's', gx.duel_lain(g)));
  else ev := jsonb_build_array(jsonb_build_object('e', 'waktu', 's', g)); select q.ev, q.r into ev, s from gx.duel_jalan(d.id, s, case when s #>> array['sisi', g, 'akhir'] = 'tahan' then 'serang' else 'tahan' end, null, ev) q; end if;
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
  if d.status = 'tunggu' then delete from public.duel q where q.id = d.id; return; end if;
  if d.status = 'main' then perform gx.duel_simpan(d, jsonb_set(d.s, '{usai}', to_jsonb(o)), jsonb_build_array(jsonb_build_object('e', 'pergi', 's', i), jsonb_build_object('e', 'usai', 's', o)), true); end if;
  update public.duel q set lagi = array_remove(q.lagi, i) || array['x' || i], diubah = now() where q.id = d.id;   -- tanda sudah keluar, jadi tidak ditunggu
end $$;

revoke all on function gx.duel_lain(text), gx.duel_nama(text), gx.duel_sisi(text), gx.duel_damage(text, jsonb, jsonb, integer), gx.duel_isi(uuid, jsonb, jsonb), gx.duel_giliran(jsonb, text, jsonb), gx.duel_jalan(uuid, jsonb, text, text, jsonb), gx.duel_simpan(public.duel, jsonb, jsonb, boolean), gx.duel_mulai(public.duel), gx.duel_lihat(public.duel, uuid) from public, anon, authenticated;
revoke all on function public.buat_duel(text, text, text), public.lihat_ajakan(text), public.masuk_duel(text, text, text), public.aksi_duel(uuid, integer, text, text), public.tengok_duel(uuid), public.lagi_duel(uuid), public.tinggal_duel(uuid) from public, anon;
grant execute on function public.buat_duel(text, text, text), public.lihat_ajakan(text), public.masuk_duel(text, text, text), public.aksi_duel(uuid, integer, text, text), public.tengok_duel(uuid), public.lagi_duel(uuid), public.tinggal_duel(uuid) to authenticated;

select 'Beres. Duel online siap.' as hasil;
