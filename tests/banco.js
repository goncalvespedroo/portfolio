// Postgres de verdade (PGlite, em WebAssembly) com o mínimo do Supabase imitado:
// papéis anon/authenticated, auth.uid() e as tabelas do Storage.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';

export const ADMIN = '11111111-1111-4111-8111-111111111111';
export const INTRUSO = '22222222-2222-4222-8222-222222222222';

const sql = (nome) => readFileSync(new URL(`../supabase/${nome}`, import.meta.url), 'utf8');
export const ARQUIVOS = ['01_schema.sql', '02_rls_storage.sql', '03_seed.sql'];

// grantsAutomaticos imita projetos antigos do Supabase, que davam tudo a anon.
// Os testes rodam nos dois modos: a segurança não pode depender de nenhum deles.
export async function criarBanco({ grantsAutomaticos = false } = {}) {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    create schema storage;
    create table storage.buckets (id text primary key, name text, public boolean,
      file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(),
      bucket_id text references storage.buckets, name text);
    alter table storage.objects enable row level security;
    grant usage on schema storage to anon, authenticated;
    grant all on storage.objects to anon, authenticated;
    grant usage on schema public to anon, authenticated, service_role;
  `);
  if (grantsAutomaticos) {
    await db.exec(`
      alter default privileges in schema public grant all on tables to anon, authenticated;
      alter default privileges in schema public grant execute on functions to anon, authenticated;
    `);
  }
  for (const arquivo of ARQUIVOS) await db.exec(sql(arquivo));
  await db.query('insert into auth.users (id) values ($1), ($2)', [ADMIN, INTRUSO]);
  await db.query('insert into public.admins (user_id) values ($1)', [ADMIN]);
  return db;
}

export const rodarDeNovo = async (db) => {
  for (const arquivo of ARQUIVOS) await db.exec(sql(arquivo));
};

// Executa fn como um visitante (sem usuário) ou como um usuário logado.
export async function como(db, usuario, fn) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [usuario ?? '']);
    await tx.exec(`set local role ${usuario ? 'authenticated' : 'anon'}`);
    return fn(tx);
  });
}
