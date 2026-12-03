-- MaiPet Supabase Schema (Free Tier — Idempotent)
-- Paste and run this entire script in: Supabase Dashboard -> SQL Editor -> New Query

-- 1. User profiles & roles
create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    role text not null default 'user' check (role in ('user', 'admin')),
    created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    insert into public.profiles (id)
    values (new.id)
    on conflict (id) do nothing;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();

-- Backfill profiles for any existing auth.users rows
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
    select exists (
        select 1 from public.profiles
        where id = auth.uid() and role = 'admin'
    );
$$;

alter table public.profiles enable row level security;

drop policy if exists "Users can read own profile or admin reads all" on public.profiles;
create policy "Users can read own profile or admin reads all"
    on public.profiles
    for select
    to authenticated
    using (auth.uid() = id or public.is_admin());

-- 2. Dynamic payment settings (singleton row id = 1)
create table if not exists public.payment_settings (
    id integer primary key default 1 check (id = 1),
    qris_image_url text not null default '',
    bank_name text not null default 'BCA',
    bank_account_number text not null default '',
    bank_account_name text not null default '',
    admin_whatsapp text not null default '',
    instructions text not null default 'Transfer sesuai nominal paket, lalu unggah bukti pembayaran di bawah ini.',
    updated_at timestamptz not null default now()
);

insert into public.payment_settings (id)
values (1)
on conflict (id) do nothing;

alter table public.payment_settings enable row level security;

drop policy if exists "Anyone can read payment settings" on public.payment_settings;
create policy "Anyone can read payment settings"
    on public.payment_settings
    for select
    using (true);

drop policy if exists "Admins can insert payment settings" on public.payment_settings;
create policy "Admins can insert payment settings"
    on public.payment_settings
    for insert
    to authenticated
    with check (public.is_admin());

drop policy if exists "Admins can update payment settings" on public.payment_settings;
create policy "Admins can update payment settings"
    on public.payment_settings
    for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

-- 3. Listings table
create table if not exists public.iklan (
    id uuid primary key default gen_random_uuid(),
    user_id uuid references auth.users(id) on delete set null,
    judul text not null,
    jenis text not null,
    kontak text not null,
    lokasi text not null,
    harga bigint,
    microchip boolean not null default false,
    obat_cacing boolean not null default false,
    stambum boolean not null default false,
    vaksin boolean not null default false,
    rank text not null default 'Basic1',
    anjing jsonb not null default '[]'::jsonb,
    body text not null,
    status text not null default 'Pending' check (status in ('Pending', 'Active', 'Rejected', 'Expired', 'Sold')),
    gambar text not null default '',
    payment_method text check (payment_method in ('QRIS', 'BCA')),
    payment_proof_url text not null default '',
    payment_status text not null default 'WaitingVerification' check (payment_status in ('Unpaid', 'WaitingVerification', 'Verified', 'Rejected')),
    admin_note text not null default '',
    expires_at timestamptz,
    created_at timestamptz not null default now()
);

-- Safely add new columns if `public.iklan` already existed before Phase 1
alter table public.iklan add column if not exists harga bigint;
alter table public.iklan add column if not exists payment_method text;
alter table public.iklan add column if not exists payment_proof_url text not null default '';
alter table public.iklan add column if not exists payment_status text not null default 'WaitingVerification';
alter table public.iklan add column if not exists admin_note text not null default '';
alter table public.iklan add column if not exists expires_at timestamptz;

do $$
begin
    if not exists (
        select 1 from pg_constraint where conname = 'iklan_payment_method_check'
    ) then
        alter table public.iklan
            add constraint iklan_payment_method_check
            check (payment_method in ('QRIS', 'BCA'));
    end if;

    if not exists (
        select 1 from pg_constraint where conname = 'iklan_payment_status_check'
    ) then
        alter table public.iklan
            add constraint iklan_payment_status_check
            check (payment_status in ('Unpaid', 'WaitingVerification', 'Verified', 'Rejected'));
    end if;
end $$;

create index if not exists idx_iklan_status_created on public.iklan (status, created_at desc);
create index if not exists idx_iklan_jenis on public.iklan (jenis);

-- 4. Row Level Security (RLS) on public.iklan
alter table public.iklan enable row level security;

drop policy if exists "Public can read active listings" on public.iklan;
drop policy if exists "Public can read active unexpired listings" on public.iklan;
create policy "Public can read active unexpired listings"
    on public.iklan
    for select
    using (
        (status = 'Active' and (expires_at is null or expires_at > now()))
        or auth.uid() = user_id
        or public.is_admin()
    );

drop policy if exists "Users can submit pending listings" on public.iklan;
drop policy if exists "Authenticated users can submit pending listings" on public.iklan;
create policy "Authenticated users can submit pending listings"
    on public.iklan
    for insert
    to authenticated
    with check (
        auth.uid() = user_id
        and status = 'Pending'
        and payment_status in ('Unpaid', 'WaitingVerification')
    );

drop policy if exists "Admins can update any listing" on public.iklan;
create policy "Admins can update any listing"
    on public.iklan
    for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

drop policy if exists "Owners can update own listings" on public.iklan;
create policy "Owners can update own listings"
    on public.iklan
    for update
    to authenticated
    using (auth.uid() = user_id)
    with check (
        auth.uid() = user_id
        and status in ('Pending', 'Sold')
        and payment_status in ('Unpaid', 'WaitingVerification', 'Rejected')
    );

drop policy if exists "Owners can delete own listings" on public.iklan;
drop policy if exists "Owners or admins can delete listings" on public.iklan;
create policy "Owners or admins can delete listings"
    on public.iklan
    for delete
    to authenticated
    using (auth.uid() = user_id or public.is_admin());

-- 5. Storage buckets & policies
insert into storage.buckets (id, name, public)
values ('iklan-images', 'iklan-images', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('payment-proofs', 'payment-proofs', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('site-assets', 'site-assets', true)
on conflict (id) do nothing;

-- iklan-images (public read, authenticated upload)
drop policy if exists "Public can view iklan images" on storage.objects;
create policy "Public can view iklan images"
    on storage.objects
    for select
    using (bucket_id = 'iklan-images');

drop policy if exists "Users can upload iklan images" on storage.objects;
drop policy if exists "Authenticated users can upload iklan images" on storage.objects;
create policy "Authenticated users can upload iklan images"
    on storage.objects
    for insert
    to authenticated
    with check (bucket_id = 'iklan-images');

-- payment-proofs (private: owner folder or admin read; owner folder insert)
drop policy if exists "Users can upload own payment proofs" on storage.objects;
create policy "Users can upload own payment proofs"
    on storage.objects
    for insert
    to authenticated
    with check (
        bucket_id = 'payment-proofs'
        and (storage.foldername(name))[1] = auth.uid()::text
    );

drop policy if exists "Owners and admins can view payment proofs" on storage.objects;
create policy "Owners and admins can view payment proofs"
    on storage.objects
    for select
    to authenticated
    using (
        bucket_id = 'payment-proofs'
        and (
            (storage.foldername(name))[1] = auth.uid()::text
            or public.is_admin()
        )
    );

-- site-assets (public read, admin insert/update/delete for QRIS image)
drop policy if exists "Public can view site assets" on storage.objects;
create policy "Public can view site assets"
    on storage.objects
    for select
    using (bucket_id = 'site-assets');

drop policy if exists "Admins can upload site assets" on storage.objects;
create policy "Admins can upload site assets"
    on storage.objects
    for insert
    to authenticated
    with check (bucket_id = 'site-assets' and public.is_admin());

drop policy if exists "Admins can update site assets" on storage.objects;
create policy "Admins can update site assets"
    on storage.objects
    for update
    to authenticated
    using (bucket_id = 'site-assets' and public.is_admin())
    with check (bucket_id = 'site-assets' and public.is_admin());

drop policy if exists "Admins can delete site assets" on storage.objects;
create policy "Admins can delete site assets"
    on storage.objects
    for delete
    to authenticated
    using (bucket_id = 'site-assets' and public.is_admin());

-- =====================================================================
-- Promote your account to admin (run after signing up once):
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');
-- =====================================================================
