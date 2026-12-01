-- =====================================================================
-- Pusat Pemantauan — catatan login dan klik di toko (gammaweb).
-- Jalankan di Supabase > SQL Editor setelah schema.sql. Aman diulang.
--
-- Siapa pun (pengunjung atau pelanggan) boleh MENULIS catatan, tetapi
-- hanya pemilik (gw_is_owner) yang boleh MEMBACA dan MENGHAPUS.
-- Data identitas (user, email, nama produk, alamat tujuan) diisi oleh
-- trigger di server, bukan dipercaya dari browser, jadi tidak bisa dipalsukan.
-- =====================================================================

create table if not exists public.gw_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  jenis text not null check (jenis in ('login', 'klik_produk', 'klik_order')),
  user_id uuid,
  user_email text,
  user_nama text,
  pengunjung text check (pengunjung is null or char_length(pengunjung) <= 40),
  product_id uuid references public.gw_products(id) on delete set null,
  product_nama text,
  tujuan text,
  halaman text check (halaman is null or char_length(halaman) <= 300),
  perangkat text check (perangkat is null or char_length(perangkat) <= 120)
);
create index if not exists gw_events_waktu on public.gw_events (created_at desc);
create index if not exists gw_events_pengunjung on public.gw_events (pengunjung, created_at desc);

create or replace function public.gw_events_isi() returns trigger
language plpgsql security definer set search_path = public, auth as $$
declare u record; p record;
begin
  -- Aktivitas pemilik sendiri tidak dicatat agar angka tidak tercampur.
  if public.gw_is_owner() then return null; end if;

  new.created_at := now();
  new.user_id := auth.uid();
  new.user_email := null; new.user_nama := null;
  if new.user_id is not null then
    select email, raw_user_meta_data->>'nama' as nama into u from auth.users where id = new.user_id;
    new.user_email := u.email; new.user_nama := u.nama;
  end if;
  if new.jenis = 'login' and new.user_id is null then
    raise exception 'login harus dari akun yang sedang masuk';
  end if;

  new.product_nama := null; new.tujuan := null;
  if new.jenis in ('klik_produk', 'klik_order') then
    select id, nama, link into p from public.gw_products where id = new.product_id;
    if p.id is null then raise exception 'produk tidak dikenal'; end if;
    new.product_nama := p.nama; new.tujuan := p.link;
  else
    new.product_id := null;
  end if;

  -- Rem sederhana: satu browser paling banyak 60 catatan per menit.
  if new.pengunjung is not null and (
    select count(*) from public.gw_events
    where pengunjung = new.pengunjung and created_at > now() - interval '1 minute') >= 60 then
    return null;
  end if;
  return new;
end $$;

drop trigger if exists gw_events_isi on public.gw_events;
create trigger gw_events_isi before insert on public.gw_events
  for each row execute function public.gw_events_isi();

alter table public.gw_events enable row level security;
drop policy if exists "gw_events tulis" on public.gw_events;
create policy "gw_events tulis" on public.gw_events for insert to anon, authenticated with check (true);
drop policy if exists "gw_events baca pemilik" on public.gw_events;
create policy "gw_events baca pemilik" on public.gw_events for select to authenticated using (public.gw_is_owner());
drop policy if exists "gw_events hapus pemilik" on public.gw_events;
create policy "gw_events hapus pemilik" on public.gw_events for delete to authenticated using (public.gw_is_owner());

revoke all on public.gw_events from anon, authenticated;
grant insert on public.gw_events to anon, authenticated;
grant select, delete on public.gw_events to authenticated;
revoke execute on function public.gw_events_isi() from public, anon, authenticated;
