-- =========================================================
-- Migração 004 — Branding por oficina (logo + nome), versão completa
-- Substitui a 003: rode SOMENTE este arquivo, inteiro, no SQL Editor.
-- Pode ser executado quantas vezes quiser.
-- =========================================================

-- 1) Coluna da logo
alter table public.workshops add column if not exists logo_url text;

-- 2) Função auxiliar: o usuário logado pertence a esta oficina?
create or replace function public.is_my_workshop(p_workshop uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.workshop_members m
    where m.workshop_id = p_workshop and m.user_id = auth.uid()
  );
$$;
revoke all on function public.is_my_workshop(uuid) from public, anon;
grant execute on function public.is_my_workshop(uuid) to authenticated;

-- 3) Funções que o painel usa (ignoram RLS, mas só enxergam a oficina do próprio usuário)
create or replace function public.get_my_workshop()
returns json
language sql stable security definer set search_path = public
as $$
  select json_build_object('id', w.id, 'name', w.name, 'logo_url', w.logo_url)
  from public.workshops w
  join public.workshop_members m on m.workshop_id = w.id
  where m.user_id = auth.uid()
  order by m.created_at
  limit 1;
$$;
revoke all on function public.get_my_workshop() from public, anon;
grant execute on function public.get_my_workshop() to authenticated;

create or replace function public.update_my_workshop(
  p_name text, p_logo_url text default null, p_set_logo boolean default false)
returns json
language plpgsql security definer set search_path = public
as $$
declare
  v_id   uuid;
  v_name text := nullif(btrim(p_name), '');
begin
  if auth.uid() is null then raise exception 'Não autenticado'; end if;
  select m.workshop_id into v_id
    from public.workshop_members m
    where m.user_id = auth.uid()
    order by m.created_at limit 1;
  if v_id is null then raise exception 'Usuário sem oficina vinculada'; end if;
  if v_name is null then raise exception 'Informe o nome da oficina'; end if;
  if length(v_name) > 80 then raise exception 'Nome muito longo (máx. 80 caracteres)'; end if;
  if p_set_logo and p_logo_url is not null and p_logo_url !~ '^https://' then
    raise exception 'URL de logo inválida';
  end if;
  update public.workshops w
     set name = v_name,
         logo_url = case when p_set_logo then p_logo_url else w.logo_url end
   where w.id = v_id;
  return (select json_build_object('id', w.id, 'name', w.name, 'logo_url', w.logo_url)
            from public.workshops w where w.id = v_id);
end;
$$;
revoke all on function public.update_my_workshop(text, text, boolean) from public, anon;
grant execute on function public.update_my_workshop(text, text, boolean) to authenticated;

-- 4) Policies de leitura/edição direta em workshops (reserva, caso o painel use a tabela)
alter table public.workshops enable row level security;

drop policy if exists "membro lê a própria oficina" on public.workshops;
create policy "membro lê a própria oficina"
  on public.workshops for select to authenticated
  using (public.is_my_workshop(id));

drop policy if exists "membro edita a própria oficina" on public.workshops;
create policy "membro edita a própria oficina"
  on public.workshops for update to authenticated
  using (public.is_my_workshop(id))
  with check (public.is_my_workshop(id));

-- 5) Bucket público das logos (máx. 1 MB; sem SVG por segurança)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('workshop-logos', 'workshop-logos', true, 1048576,
        array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- 6) Cada oficina mexe só na própria pasta: workshop-logos/<workshop_id>/...
drop policy if exists "membro envia logo" on storage.objects;
create policy "membro envia logo" on storage.objects for insert to authenticated
  with check (bucket_id = 'workshop-logos'
    and public.is_my_workshop(((storage.foldername(name))[1])::uuid));

drop policy if exists "membro lê logo" on storage.objects;
create policy "membro lê logo" on storage.objects for select to authenticated
  using (bucket_id = 'workshop-logos'
    and public.is_my_workshop(((storage.foldername(name))[1])::uuid));

drop policy if exists "membro troca logo" on storage.objects;
create policy "membro troca logo" on storage.objects for update to authenticated
  using (bucket_id = 'workshop-logos'
    and public.is_my_workshop(((storage.foldername(name))[1])::uuid));

drop policy if exists "membro apaga logo" on storage.objects;
create policy "membro apaga logo" on storage.objects for delete to authenticated
  using (bucket_id = 'workshop-logos'
    and public.is_my_workshop(((storage.foldername(name))[1])::uuid));

-- 7) Atualiza o cache da API do Supabase (para enxergar as funções novas na hora)
notify pgrst, 'reload schema';
