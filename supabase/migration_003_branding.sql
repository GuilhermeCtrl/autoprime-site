-- =========================================================
-- Migração 003 — Branding por oficina (logo + nome editável)
-- Execute inteiro no SQL Editor do Supabase. Pode rodar mais de uma vez.
-- =========================================================

alter table public.workshops add column if not exists logo_url text;

alter table public.workshops enable row level security;

drop policy if exists "membro lê a própria oficina" on public.workshops;
create policy "membro lê a própria oficina"
  on public.workshops for select to authenticated
  using (public.is_workshop_member(id));

drop policy if exists "membro edita a própria oficina" on public.workshops;
create policy "membro edita a própria oficina"
  on public.workshops for update to authenticated
  using (public.is_workshop_member(id))
  with check (public.is_workshop_member(id));

-- Bucket público para as logos (máx. 1 MB, sem SVG por segurança)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('workshop-logos', 'workshop-logos', true, 1048576,
        array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Cada oficina só mexe na própria pasta: workshop-logos/<workshop_id>/...
drop policy if exists "membro envia logo" on storage.objects;
create policy "membro envia logo" on storage.objects for insert to authenticated
  with check (bucket_id = 'workshop-logos'
    and public.is_workshop_member(((storage.foldername(name))[1])::uuid));

drop policy if exists "membro troca logo" on storage.objects;
create policy "membro troca logo" on storage.objects for update to authenticated
  using (bucket_id = 'workshop-logos'
    and public.is_workshop_member(((storage.foldername(name))[1])::uuid));

drop policy if exists "membro apaga logo" on storage.objects;
create policy "membro apaga logo" on storage.objects for delete to authenticated
  using (bucket_id = 'workshop-logos'
    and public.is_workshop_member(((storage.foldername(name))[1])::uuid));
