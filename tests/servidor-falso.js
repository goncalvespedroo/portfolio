// Supabase de mentira para testar o site e o painel sem conta nenhuma.
// Serve os arquivos do site e imita só as chamadas de API que o site faz,
// executando-as num Postgres real (PGlite) com as mesmas regras RLS.
//
//   cd tests && npm install && npm run servidor
//   http://localhost:8788        admin: admin@teste.local / senha-de-teste-123
//
// Tudo fica em memória: ao parar o servidor, some.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { criarBanco, como, ADMIN, INTRUSO } from './banco.js';

const RAIZ = fileURLToPath(new URL('../public', import.meta.url));
const PORTA = Number(process.env.PORTA || 8788);
const ORIGEM = `http://localhost:${PORTA}`;
const CHAVE = 'chave-publica-de-teste';
const USUARIOS = {
  'admin@teste.local': { id: ADMIN, senha: 'senha-de-teste-123' },
  'intruso@teste.local': { id: INTRUSO, senha: 'senha-de-teste-123' },
};
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.pdf': 'application/pdf',
};
// mesma política de segurança que o Cloudflare vai aplicar
const CSP = readFileSync(join(RAIZ, '_headers'), 'utf8').match(/Content-Security-Policy: (.*)/)[1];

const db = await criarBanco();
const arquivos = new Map();
let foraDoAr = false;

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function sessao(email) {
  const { id } = USUARIOS[email];
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: id, exp, role: 'authenticated', email })}.assinatura`;
  return { access_token: token, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: `r-${email}`, user: { id, email, aud: 'authenticated', role: 'authenticated' } };
}
function usuarioDe(req) {
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  if (!token || token === CHAVE) return null;
  try { return JSON.parse(Buffer.from(token.split('.')[1], 'base64url')).sub; } catch { return null; }
}

const nome = (n) => { if (!/^[a-z_]+$/.test(n)) throw Object.assign(new Error('nome inválido'), { code: '42601' }); return n; };
function filtros(params, valores) {
  const partes = [];
  for (const [coluna, valor] of params) {
    if (['select', 'order', 'limit', 'columns'].includes(coluna)) continue;
    const [op, ...resto] = valor.split('.');
    if (op === 'eq') { valores.push(resto.join('.')); partes.push(`${nome(coluna)} = $${valores.length}`); }
    else if (op === 'is' && ['true', 'false'].includes(resto[0])) partes.push(`${nome(coluna)} is ${resto[0]}`);
    else throw new Error(`filtro não suportado: ${valor}`);
  }
  return partes.length ? ` where ${partes.join(' and ')}` : '';
}
const ordenar = (params) => {
  const o = params.get('order');
  return o ? ` order by ${o.split(',').map((p) => nome(p.split('.')[0])).join(', ')}` : '';
};

async function rest(req, tabela, params, corpo) {
  const usuario = usuarioDe(req);
  return como(db, usuario, async (tx) => {
    if (tabela.startsWith('rpc/')) {
      const fn = nome(tabela.slice(4));
      const chaves = Object.keys(corpo ?? {}).map(nome);
      const { rows } = await tx.query(
        `select public.${fn}(${chaves.map((c, i) => `${c} => $${i + 1}`).join(', ')}) as r`,
        chaves.map((c) => corpo[c]));
      return { status: 200, corpo: rows[0].r === '' ? null : rows[0].r };
    }
    const alvo = `public.${nome(tabela)}`;
    const valores = [];
    let sql;
    if (req.method === 'GET') {
      sql = `select * from ${alvo}${filtros(params, valores)}${ordenar(params)}`;
    } else if (req.method === 'POST') {
      const chaves = Object.keys(corpo).map(nome);
      valores.push(...chaves.map((c) => corpo[c]));
      sql = `insert into ${alvo} (${chaves}) values (${chaves.map((_, i) => `$${i + 1}`)}) returning *`;
    } else if (req.method === 'PATCH') {
      const chaves = Object.keys(corpo).map(nome);
      valores.push(...chaves.map((c) => corpo[c]));
      const set = chaves.map((c, i) => `${c} = $${i + 1}`).join(', ');
      sql = `update ${alvo} set ${set}${filtros(params, valores)} returning *`;
    } else if (req.method === 'DELETE') {
      sql = `delete from ${alvo}${filtros(params, valores)} returning *`;
    }
    const ordem = req.method === 'GET' ? ordenar(params) : '';
    const { rows } = await tx.query(`with r as (${sql}) select to_jsonb(r) as j from r${ordem}`, valores);
    const linhas = rows.map((r) => r.j);
    if (params.get('select')?.includes('projeto_midias')) {
      for (const linha of linhas) {
        const filhas = await tx.query(
          'select to_jsonb(m) as j from public.projeto_midias m where projeto_id = (select id from public.projetos where slug = $1)',
          [linha.slug]);
        linha.projeto_midias = filhas.rows.map((r) => r.j);
      }
    }
    if (req.headers.accept?.includes('vnd.pgrst.object')) {
      if (linhas.length !== 1) return { status: 406, corpo: { code: 'PGRST116', message: 'a consulta não devolveu exatamente uma linha' } };
      return { status: 200, corpo: linhas[0] };
    }
    return { status: req.method === 'POST' ? 201 : 200, corpo: linhas };
  });
}

const ler = (req) => new Promise((ok) => {
  const partes = [];
  req.on('data', (p) => partes.push(p));
  req.on('end', () => ok(Buffer.concat(partes)));
});

createServer(async (req, res) => {
  const url = new URL(req.url, ORIGEM);
  const responder = (status, corpo, tipo = 'application/json', extra = {}) => {
    res.writeHead(status, { 'Content-Type': tipo, 'Cache-Control': 'no-store', ...extra });
    res.end(Buffer.isBuffer(corpo) || typeof corpo === 'string' ? corpo : corpo === undefined ? '' : JSON.stringify(corpo));
  };
  const pagina = async (arquivo, status = 200) =>
    responder(status, await readFile(join(RAIZ, arquivo)), TIPOS['.html'], { 'Content-Security-Policy': CSP });

  try {
    const caminho = decodeURIComponent(url.pathname);
    const cru = ['POST', 'PATCH', 'DELETE'].includes(req.method) ? await ler(req) : null;
    const json = () => (cru?.length ? JSON.parse(cru) : undefined);

    // controle dos testes: simula o banco fora do ar
    if (caminho === '/_teste/fora-do-ar') { foraDoAr = url.searchParams.get('v') === '1'; return responder(200, { foraDoAr }); }
    if (foraDoAr && /^\/(rest|auth)\//.test(caminho)) return responder(503, { message: 'fora do ar (teste)' });

    if (caminho === '/auth/v1/token') {
      const { email, password, refresh_token: refresh } = json();
      const quem = refresh ? refresh.slice(2) : email;
      if (!USUARIOS[quem] || (!refresh && USUARIOS[quem].senha !== password)) {
        return responder(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
      }
      return responder(200, sessao(quem));
    }
    if (caminho === '/auth/v1/logout') return responder(204);

    if (caminho.startsWith('/rest/v1/')) {
      const r = await rest(req, caminho.slice('/rest/v1/'.length), url.searchParams, json());
      return responder(r.status, r.corpo);
    }

    if (caminho.startsWith('/storage/v1/object/public/projetos/')) {
      const guardado = arquivos.get(caminho.slice('/storage/v1/object/public/projetos/'.length));
      return guardado ? responder(200, guardado.dados, guardado.tipo) : responder(404, { message: 'não achei' });
    }
    if (caminho.startsWith('/storage/v1/object/projetos')) {
      const usuario = usuarioDe(req);
      if (req.method === 'DELETE') {
        const { prefixes } = json();
        const apagados = await como(db, usuario, (tx) => tx.query(
          `delete from storage.objects where bucket_id = 'projetos' and name = any($1) returning name`, [prefixes]));
        for (const { name } of apagados.rows) arquivos.delete(name);
        return responder(200, apagados.rows);
      }
      const chave = caminho.slice('/storage/v1/object/projetos/'.length);
      await como(db, usuario, (tx) => tx.query(`insert into storage.objects (bucket_id, name) values ('projetos', $1)`, [chave]));
      arquivos.set(chave, { dados: cru, tipo: req.headers['content-type'] });
      return responder(200, { Key: `projetos/${chave}` });
    }

    if (caminho === '/js/config.js') {
      return responder(200, `export const CONFIG = ${JSON.stringify({ SUPABASE_URL: ORIGEM, SUPABASE_CHAVE_PUBLICA: CHAVE, FOTO_RECORTE: '', FOTO_FUNDO: '' })};`, TIPOS['.js']);
    }
    if (caminho === '/' || /^\/projetos\/[^/]+\/?$/.test(caminho)) return pagina('index.html');
    if (caminho === '/admin') return pagina('admin.html');

    const alvo = normalize(join(RAIZ, caminho));
    const permitido = alvo.startsWith(RAIZ.endsWith(sep) ? RAIZ : RAIZ + sep) && !/(^|\/)(\.|tests\/)/.test(caminho.slice(1));
    if (permitido && TIPOS[extname(alvo)]) {
      try { return responder(200, await readFile(alvo), TIPOS[extname(alvo)]); } catch { /* cai no 404 */ }
    }
    return pagina('404.html', 404);
  } catch (erro) {
    const status = erro.code === '42501' ? (usuarioDe(req) ? 403 : 401) : erro.code === '23505' ? 409 : 400;
    return responder(status, { code: erro.code, message: erro.message });
  }
}).listen(PORTA, '127.0.0.1', () => console.log(`Site de teste em ${ORIGEM}`));
