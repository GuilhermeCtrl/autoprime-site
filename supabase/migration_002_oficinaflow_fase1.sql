-- =========================================================
-- OficinaFlow — Fase 1 (migração incremental)
-- Execute DEPOIS do schema.sql original + depois de já ter
-- workshop_id, workshops, workshop_members e is_workshop_member()
-- funcionando (não recria nada disso).
--
-- Este arquivo é seguro para rodar mais de uma vez (idempotente):
-- todos os comandos usam IF NOT EXISTS / IF EXISTS onde possível.
-- =========================================================

-- ---------------------------------------------------------
-- 1) Coluna nova: data prevista do serviço
-- ---------------------------------------------------------
alter table public.tickets
  add column if not exists data_prevista date;

comment on column public.tickets.data_prevista is
  'Data prevista para realização do serviço. NÃO significa que o serviço foi confirmado/aprovado pelo cliente — é apenas uma previsão interna da oficina.';

-- Nenhuma policy nova é necessária aqui: a policy de UPDATE existente
-- ("Members can update own workshop tickets") já cobre esta coluna,
-- pois RLS no Postgres opera por LINHA, não por coluna.

-- ---------------------------------------------------------
-- 2) Renomear status "Orçamento Enviado" → "Proposta Enviada"
-- ---------------------------------------------------------

-- 2a) Migra os dados existentes primeiro (senão a constraint nova
--     rejeitaria as linhas antigas que ainda dizem "Orçamento Enviado").
update public.tickets
  set status = 'Proposta Enviada'
  where status = 'Orçamento Enviado';

-- 2b) Remove a constraint de status antiga, seja qual for o nome dela
--     (evita depender de você saber o nome exato).
do $$
declare
  con_name text;
begin
  select conname into con_name
  from pg_constraint
  where conrelid = 'public.tickets'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) ilike '%status%in%';
  if con_name is not null then
    execute format('alter table public.tickets drop constraint %I', con_name);
  end if;
end $$;

-- 2c) Recria a constraint com a lista de status atualizada.
alter table public.tickets
  add constraint tickets_status_check
  check (status in (
    'Novo',
    'Contato Feito',
    'Aguardando Veículo',
    'Em Diagnóstico',
    'Proposta Enviada',
    'Em Serviço',
    'Finalizado'
  ));

-- ---------------------------------------------------------
-- 3) Nova tabela: histórico de comunicação/eventos do ticket
-- ---------------------------------------------------------
create table if not exists public.ticket_communications (
  id           uuid primary key default gen_random_uuid(),
  ticket_id    uuid not null references public.tickets(id) on delete cascade,
  workshop_id  uuid not null references public.workshops(id),
  type         text not null,
  description  text not null,
  created_at   timestamptz not null default now()
);

comment on table public.ticket_communications is
  'Linha do tempo de eventos de um ticket (não armazena o conteúdo das conversas de WhatsApp, só o registro do evento).';

create index if not exists ticket_communications_ticket_idx
  on public.ticket_communications (ticket_id);
create index if not exists ticket_communications_workshop_idx
  on public.ticket_communications (workshop_id);

alter table public.ticket_communications enable row level security;

-- Só o mecânico autenticado (dono da oficina do ticket) lê e cria eventos.
-- Nenhuma policy para "anon" nesta tabela — o cliente do site público
-- nunca acessa ticket_communications diretamente.
drop policy if exists "Members can read own workshop communications" on public.ticket_communications;
create policy "Members can read own workshop communications"
  on public.ticket_communications for select
  to authenticated
  using (is_workshop_member(workshop_id));

drop policy if exists "Members can create own workshop communications" on public.ticket_communications;
create policy "Members can create own workshop communications"
  on public.ticket_communications for insert
  to authenticated
  with check (is_workshop_member(workshop_id));

-- Realtime (opcional, mas recomendado para o histórico atualizar sozinho).
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'ticket_communications'
  ) then
    alter publication supabase_realtime add table public.ticket_communications;
  end if;
end $$;

-- ---------------------------------------------------------
-- 4) Evento automático "Ticket criado"
-- ---------------------------------------------------------
-- Dispara sozinho a cada INSERT em tickets (inclusive os feitos pelo
-- site público como "anon"). Usa SECURITY DEFINER para poder gravar em
-- ticket_communications mesmo sem existir policy de INSERT para "anon"
-- nela — mas repare que a função só grava exatamente esta linha fixa
-- (ticket_id/workshop_id da própria linha recém-criada, type/description
-- fixos). Ela não expõe uma forma geral de burlar RLS: não aceita
-- parâmetros externos, não pode ser chamada para inserir eventos
-- arbitrários em outro ticket.
create or replace function public.log_ticket_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.ticket_communications (ticket_id, workshop_id, type, description)
  values (new.id, new.workshop_id, 'ticket_criado', 'Ticket criado');
  return new;
end;
$$;

drop trigger if exists trg_log_ticket_created on public.tickets;
create trigger trg_log_ticket_created
  after insert on public.tickets
  for each row execute function public.log_ticket_created();

-- =========================================================
-- Fim da migração. Nada além disto foi tocado:
-- - workshop_id, workshops, workshop_members: inalterados.
-- - is_workshop_member(): inalterada.
-- - Policies de tickets (INSERT anon / SELECT authenticated /
--   UPDATE authenticated): inalteradas.
-- - Nenhuma policy pública (anon) nova foi criada.
-- - Nenhuma credencial administrativa foi usada aqui — isto roda no
--   SQL Editor do Supabase (contexto de owner), não no frontend.
-- =========================================================
