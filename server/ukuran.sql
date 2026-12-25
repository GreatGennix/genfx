-- GenFX: hitungan pemakaian tanpa identitas.
-- Yang disimpan hanya jumlah per hari, misalnya "game selesai: 31". Tidak ada nama, tidak ada nomor pemain, tidak ada urutan kegiatan seseorang.
-- Jalankan sesudah siapkan-ranking.sql. Aman dijalankan ulang.

create table if not exists public.ukuran (
  hari date    not null,
  apa  text    not null,
  n    bigint  not null default 0,
  primary key (hari, apa)
);
-- pembatas supaya satu browser tidak bisa membanjiri hitungan. Isinya hanya jumlah kiriman hari ini, lalu dihapus
create table if not exists public.ukuran_batas (
  id   uuid not null references auth.users (id) on delete cascade,
  hari date not null,
  n    integer not null default 0,
  primary key (id, hari)
);
alter table public.ukuran       enable row level security;
alter table public.ukuran_batas enable row level security;
revoke all on public.ukuran, public.ukuran_batas from anon, authenticated;

create or replace function public.catat_ukuran(d jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare aku uuid := auth.uid(); hr date := (now() at time zone 'Asia/Jakarta')::date; kali integer;
begin
  if aku is null then raise exception 'belum masuk' using errcode = '28000'; end if;
  if jsonb_typeof(d) is distinct from 'object' or length(d::text) > 2000 then raise exception 'isi tidak dikenal' using errcode = '22023'; end if;
  insert into public.ukuran_batas as b (id, hari, n) values (aku, hr, 1) on conflict (id, hari) do update set n = b.n + 1 returning b.n into kali;
  if kali > 60 then raise exception 'cukup untuk hari ini' using errcode = '54000'; end if;
  if kali = 1 then delete from public.ukuran_batas where hari < hr - 1; end if;
  insert into public.ukuran as u (hari, apa, n)
  select hr, e.key, least(500, greatest(0, floor((e.value #>> '{}')::numeric)))::bigint
  from jsonb_each(d) e where e.key ~ '^[a-z][a-z0-9_]{1,39}$' and jsonb_typeof(e.value) = 'number' order by e.key limit 40
  on conflict (hari, apa) do update set n = u.n + excluded.n;
end $$;
revoke all on function public.catat_ukuran(jsonb) from public, anon;
grant execute on function public.catat_ukuran(jsonb) to authenticated;

-- ringkasan untuk pemilik, dibuka dari Table Editor atau SQL Editor: select * from public.ukuran_ringkas;
create or replace view public.ukuran_ringkas with (security_invoker = true) as
with p as (
  select hari, coalesce(sum(n) filter (where apa = 'baru'), 0) as baru, coalesce(sum(n) filter (where apa = 'buka'), 0) as sesi,
    coalesce(sum(n) filter (where apa = 'menit'), 0) as menit, coalesce(sum(n) filter (where apa = 'sambut_selesai'), 0) as sambut,
    coalesce(sum(n) filter (where apa = 'sesi1_selesai'), 0) as sesi1, coalesce(sum(n) filter (where apa = 'pelajaran1'), 0) as pelajaran1,
    coalesce(sum(n) filter (where apa like 'main\_%'), 0) as main, coalesce(sum(n) filter (where apa like 'tamat\_%'), 0) as tamat,
    coalesce(sum(n) filter (where apa like 'hadiah\_%'), 0) as hadiah, coalesce(sum(n) filter (where apa in ('ranking_buka', 'profil_buka')), 0) as ranking,
    coalesce(sum(n) filter (where apa = 'balik_1'), 0) as balik_1, coalesce(sum(n) filter (where apa = 'balik_7'), 0) as balik_7
  from public.ukuran group by hari)
select p.hari, p.baru as pemain_baru, p.sesi as sesi, round(p.menit::numeric / nullif(p.sesi, 0), 1) as menit_per_sesi,
  round(100.0 * p.sambut / nullif(p.baru, 0)) as persen_selesai_sambutan, round(100.0 * p.pelajaran1 / nullif(p.baru, 0)) as persen_pelajaran_pertama, round(100.0 * p.sesi1 / nullif(p.baru, 0)) as persen_sesi_pertama,
  round(100.0 * p.tamat / nullif(p.main, 0)) as persen_game_tamat, p.hadiah as hadiah_diambil, p.ranking as ranking_dibuka,
  round(100.0 * p.balik_1 / nullif((select q.baru from p q where q.hari = p.hari - 1), 0)) as persen_kembali_besok, round(100.0 * p.balik_7 / nullif((select q.baru from p q where q.hari = p.hari - 7), 0)) as persen_kembali_hari_7
from p order by p.hari desc;
revoke all on public.ukuran_ringkas from anon, authenticated;

select 'Beres. Hitungan pemakaian siap dipakai.' as hasil;
