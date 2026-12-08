-- 02 · Permissões, Row Level Security e bucket de arquivos.
-- Rode depois do 01. Pode rodar de novo sem erro.

-- 1) GRANTs: o que cada papel PODE tentar fazer.
-- Desde 2026 o Supabase não expõe tabelas novas à API sozinho, então é explícito aqui.
revoke all on public.admins, public.projetos, public.projeto_midias from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.projetos, public.projeto_midias to anon, authenticated;
grant insert, update, delete on public.projetos, public.projeto_midias to authenticated;
grant all on public.admins, public.projetos, public.projeto_midias to service_role;

revoke execute on function public.reordenar_projetos(uuid[]) from public, anon;
revoke execute on function public.reordenar_midias(uuid[]) from public, anon;
revoke execute on function public.definir_capa(uuid) from public, anon;
grant execute on function public.reordenar_projetos(uuid[]) to authenticated;
grant execute on function public.reordenar_midias(uuid[]) to authenticated;
grant execute on function public.definir_capa(uuid) to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- 2) RLS: QUAIS LINHAS cada um enxerga ou altera.
-- admins fica sem nenhuma política: pela API ninguém lê nem escreve.
alter table public.admins         enable row level security;
alter table public.projetos       enable row level security;
alter table public.projeto_midias enable row level security;

drop policy if exists "le publicados ou admin" on public.projetos;
create policy "le publicados ou admin" on public.projetos for select
  using (publicado or (select public.is_admin()));

drop policy if exists "admin insere" on public.projetos;
create policy "admin insere" on public.projetos for insert to authenticated
  with check ((select public.is_admin()));

drop policy if exists "admin altera" on public.projetos;
create policy "admin altera" on public.projetos for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "admin exclui" on public.projetos;
create policy "admin exclui" on public.projetos for delete to authenticated
  using ((select public.is_admin()));

drop policy if exists "le midia de projeto visivel" on public.projeto_midias;
create policy "le midia de projeto visivel" on public.projeto_midias for select
  using (exists (
    select 1 from public.projetos p
    where p.id = projeto_id and (p.publicado or (select public.is_admin()))
  ));

drop policy if exists "admin insere" on public.projeto_midias;
create policy "admin insere" on public.projeto_midias for insert to authenticated
  with check ((select public.is_admin()));

drop policy if exists "admin altera" on public.projeto_midias;
create policy "admin altera" on public.projeto_midias for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "admin exclui" on public.projeto_midias;
create policy "admin exclui" on public.projeto_midias for delete to authenticated
  using ((select public.is_admin()));

-- 3) Storage. Limite de 15 MB por arquivo: demos maiores vão para o YouTube.
-- O bucket é público (leitura pela URL /object/public/...), a escrita é só do admin.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('projetos', 'projetos', true, 15728640,
        array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "projetos: so admin gerencia arquivos" on storage.objects;
create policy "projetos: so admin gerencia arquivos" on storage.objects for all to authenticated
  using (bucket_id = 'projetos' and (select public.is_admin()))
  with check (bucket_id = 'projetos' and (select public.is_admin()));
