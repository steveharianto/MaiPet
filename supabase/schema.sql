-- MaiPet Supabase Schema (Free Tier)
-- Paste and run this entire script in: Supabase Dashboard -> SQL Editor -> New Query

-- 1. Listings table
create table if not exists public.iklan (
    id uuid primary key default gen_random_uuid(),
    user_id uuid references auth.users(id) on delete set null,
    judul text not null,
    jenis text not null,
    kontak text not null,
    lokasi text not null,
    microchip boolean not null default false,
    obat_cacing boolean not null default false,
    stambum boolean not null default false,
    vaksin boolean not null default false,
    rank text not null default 'Basic1',
    anjing jsonb not null default '[]'::jsonb,
    body text not null,
    status text not null default 'Pending' check (status in ('Pending', 'Active', 'Rejected', 'Expired', 'Sold')),
    gambar text not null default '',
    -- TBD: Add price (harga bigint), expires_at (timestamptz), and payment_status when payment gateway is integrated
    created_at timestamptz not null default now()
);

create index if not exists idx_iklan_status_created on public.iklan (status, created_at desc);
create index if not exists idx_iklan_jenis on public.iklan (jenis);

-- 2. Row Level Security (RLS)
alter table public.iklan enable row level security;

-- Anyone can view active listings; owners can view their own listings regardless of status
create policy "Public can read active listings"
    on public.iklan
    for select
    using (status = 'Active' or auth.uid() = user_id);

-- Anyone can submit a new listing, but only as Pending (prevents self-approving paid ads)
-- TBD: Change `to anon, authenticated` to `to authenticated` if you want to require login before posting
create policy "Users can submit pending listings"
    on public.iklan
    for insert
    to anon, authenticated
    with check (status = 'Pending');

-- Owners can update or delete their own listings
create policy "Owners can update own listings"
    on public.iklan
    for update
    to authenticated
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

create policy "Owners can delete own listings"
    on public.iklan
    for delete
    to authenticated
    using (auth.uid() = user_id);

-- 3. Storage bucket for listing images
insert into storage.buckets (id, name, public)
values ('iklan-images', 'iklan-images', true)
on conflict (id) do nothing;

create policy "Public can view iklan images"
    on storage.objects
    for select
    using (bucket_id = 'iklan-images');

-- TBD: Restrict uploads to `to authenticated` once login is required to post ads
create policy "Users can upload iklan images"
    on storage.objects
    for insert
    to anon, authenticated
    with check (bucket_id = 'iklan-images');
