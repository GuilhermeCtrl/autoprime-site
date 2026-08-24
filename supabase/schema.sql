-- =========================================================
-- OficinaFlow — schema inicial (tabela tickets)
-- Execute este arquivo inteiro no SQL Editor do Supabase.
-- =========================================================

-- Extensão usada para gerar UUIDs (já vem habilitada na maioria dos
-- projetos Supabase; o "if not exists" evita erro caso já exista).
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------
-- Tabela principal: tickets
-- ---------------------------------------------------------
create table if not exists public.tickets (
  id              uuid primary key default gen_random_uuid(),
  nome            text not null,
  telefone        text not null,
  email           text,
  marca           text not null,
  modelo          text not null,
  ano             text,
  motor           text,
  cambio          text,
  quilometragem   text,
  sintomas        text[] not null default '{}',
  descricao       text,
  urgencia        text not null default 'agendar'
                    check (urgencia in ('agendar', 'hoje', 'emergencia')),
  status          text not null default 'Novo'
                    check (status in (
                      'Novo',
                      'Contato Feito',
                      'Aguardando Veículo',
                      'Em Diagnóstico',
                      'Orçamento Enviado',
                      'Em Serviço',
                      'Finalizado'
                    )),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

comment on table public.tickets is 'Solicitações de orçamento recebidas pelo site público (AutoPrime) e trabalhadas no painel OficinaFlow.';

-- Índices para os filtros mais comuns do painel
create index if not exists tickets_status_idx on public.tickets (status);
create index if not exists tickets_created_at_idx on public.tickets (created_at desc);
create index if not exists tickets_nome_idx on public.tickets using gin (to_tsvector('simple', nome));
create index if not exists tickets_telefone_idx on public.tickets (telefone);

-- Mantém "updated_at" sempre atualizado a cada mudança de status/dados
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists tickets_set_updated_at on public.tickets;
create trigger tickets_set_updated_at
  before update on public.tickets
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------
-- Realtime: garante que a tabela publique eventos de INSERT/UPDATE
-- ---------------------------------------------------------
alter publication supabase_realtime add table public.tickets;

-- ---------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------
-- MVP: o formulário público do site roda com a chave "anon" e precisa
-- conseguir CRIAR tickets (mas não ler/alterar os de outras pessoas).
-- O painel do mecânico, por enquanto, também usa a chave anon (ainda
-- não há login por oficina) — quando a autenticação por oficina for
-- implementada, troque a policy "leitura/atualização" abaixo por uma
-- que exija auth.uid() e uma coluna oficina_id.

alter table public.tickets enable row level security;

drop policy if exists "Qualquer pessoa pode criar ticket" on public.tickets;
create policy "Qualquer pessoa pode criar ticket"
  on public.tickets for insert
  to anon
  with check (true);

drop policy if exists "Painel pode ler tickets" on public.tickets;
create policy "Painel pode ler tickets"
  on public.tickets for select
  to anon
  using (true);

drop policy if exists "Painel pode atualizar tickets" on public.tickets;
create policy "Painel pode atualizar tickets"
  on public.tickets for update
  to anon
  using (true)
  with check (true);

-- NOTA DE SEGURANÇA: estas policies são deliberadamente abertas para o
-- MVP funcionar sem autenticação. Antes de vender para mais de uma
-- oficina, adicione uma coluna `oficina_id`, autentique o painel com
-- Supabase Auth e restrinja SELECT/UPDATE a `oficina_id = auth.jwt() ...`.
