-- 01 · Tabelas, funções e triggers.
-- Rode no SQL Editor do Supabase, antes do 02 e do 03. Pode rodar de novo sem erro.

-- Quem pode escrever. Trocar de admin é inserir/apagar uma linha, sem editar políticas.
create table if not exists public.admins (
  user_id uuid primary key references auth.users on delete cascade
);

-- security definer: lê public.admins mesmo que quem chama não tenha acesso à tabela.
-- search_path vazio evita que alguém "sequestre" a função criando objetos com o mesmo nome.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

create table if not exists public.projetos (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  titulo_pt     text not null check (length(trim(titulo_pt)) > 0),
  titulo_en     text not null check (length(trim(titulo_en)) > 0),
  resumo_pt     text not null check (length(trim(resumo_pt)) > 0),
  resumo_en     text not null check (length(trim(resumo_en)) > 0),
  status_pt     text,
  status_en     text,
  -- Textos longos: uma linha = um item; `crase` vira código. Nunca HTML.
  problema_pt   text,
  problema_en   text,
  construi_pt   text,
  construi_en   text,
  decisoes_pt   text,
  decisoes_en   text,
  tecnologias   text[] not null default '{}',
  repo_url      text check (repo_url ~ '^https://'),
  demo_url      text check (demo_url ~ '^https://'),
  -- Período do projeto. data_fim vazia = em andamento.
  data_inicio   date,
  data_fim      date,
  destaque      boolean not null default false,
  ordem         int not null default 0,
  publicado     boolean not null default false,
  publicado_em  timestamptz,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint periodo_valido check (
    data_fim is null or (data_inicio is not null and data_fim >= data_inicio)
  )
);

create table if not exists public.projeto_midias (
  id          uuid primary key default gen_random_uuid(),
  projeto_id  uuid not null references public.projetos on delete cascade,
  tipo        text not null check (tipo in ('imagem', 'video', 'youtube')),
  caminho     text check (caminho ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]+$'),
  poster      text check (poster ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]+$'),
  youtube_id  text check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  legenda_pt  text,
  legenda_en  text,
  alt_pt      text,
  alt_en      text,
  capa        boolean not null default false,
  ordem       int not null default 0,
  criado_em   timestamptz not null default now(),
  constraint youtube_tem_id    check ((tipo = 'youtube') = (youtube_id is not null)),
  constraint arquivo_tem_path  check ((tipo = 'youtube') = (caminho is null)),
  constraint imagem_tem_alt    check (
    tipo <> 'imagem'
    or (length(trim(coalesce(alt_pt, ''))) > 0 and length(trim(coalesce(alt_en, ''))) > 0)
  ),
  constraint capa_e_imagem     check (not capa or tipo = 'imagem')
);

-- Índice único parcial: no máximo uma capa por projeto, garantido pelo banco.
create unique index if not exists uma_capa_por_projeto
  on public.projeto_midias (projeto_id) where capa;
create index if not exists projeto_midias_ordem
  on public.projeto_midias (projeto_id, ordem);

create or replace function public.projetos_datas_automaticas() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    new.atualizado_em := now();
  end if;
  if new.publicado and new.publicado_em is null then
    new.publicado_em := now();
  end if;
  return new;
end;
$$;

drop trigger if exists projetos_datas on public.projetos;
create trigger projetos_datas before insert or update on public.projetos
  for each row execute function public.projetos_datas_automaticas();

-- Reordenar e trocar a capa numa transação só. São "security invoker" (padrão),
-- então as políticas RLS continuam valendo para quem chama.
create or replace function public.reordenar_projetos(ids uuid[]) returns void
language sql set search_path = '' as $$
  update public.projetos p set ordem = n.posicao
  from unnest(ids) with ordinality as n(id, posicao)
  where p.id = n.id;
$$;

create or replace function public.reordenar_midias(ids uuid[]) returns void
language sql set search_path = '' as $$
  update public.projeto_midias m set ordem = n.posicao
  from unnest(ids) with ordinality as n(id, posicao)
  where m.id = n.id;
$$;

create or replace function public.definir_capa(midia uuid) returns void
language plpgsql set search_path = '' as $$
declare
  projeto uuid;
begin
  select projeto_id into projeto from public.projeto_midias where id = midia and tipo = 'imagem';
  if projeto is null then
    raise exception 'mídia não encontrada ou não é imagem';
  end if;
  update public.projeto_midias set capa = false where projeto_id = projeto and capa;
  update public.projeto_midias set capa = true where id = midia;
end;
$$;
