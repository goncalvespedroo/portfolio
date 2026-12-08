# Portfólio · Pedro Gonçalves

Site pessoal em HTML, CSS e JavaScript puros, **sem build**. Bilíngue (PT/EN), com projetos
guardados no Supabase, painel em `/admin` e publicação no Cloudflare (Worker com arquivos estáticos).

## Estrutura

```
public/                    TUDO o que vai para a internet, e nada mais
  index.html, style.css    site (as 5 cores ficam no topo do style.css)
  script.js                troca de idioma (dicionário PT/EN)
  admin.html, admin.css    painel
  404.html                 página de endereço inexistente
  js/config.js             URL e chave PÚBLICA do Supabase, fotos do topo
  js/                      projetos, rotas, painel, mídia, brincadeiras
  _headers, _redirects     cabeçalhos de segurança e redirecionamentos
src/worker.js              código no Cloudflare: prévia de link de cada projeto
wrangler.jsonc             configuração do Worker `portfolio`
supabase/                  SQL: tabelas, permissões e projetos iniciais
scripts/                   conferir a segurança e manter o Supabase acordado
tests/                     testes e um Supabase de mentira para usar localmente
```

## Passo a passo para colocar no ar

Faça nesta ordem. Os nomes de botões são os dos painéis na data em que isto foi escrito;
se algum tiver mudado, procure o equivalente.

### 1. Criar o projeto no Supabase

1. Entre em <https://supabase.com> e crie a conta (o plano **Free** basta).
2. **New project**. Nome: `portfolio`. Região: **South America (São Paulo)**.
3. Em **Database password**, gere uma senha e guarde no seu gerenciador de senhas.
   O site não usa essa senha: ela nunca vai para o código.
4. Espere o projeto terminar de ser criado.

### 2. Rodar o SQL

No menu lateral, abra **SQL Editor** → **New query**. Para cada arquivo, nesta ordem,
copie o conteúdo inteiro, cole e clique em **Run**:

1. `supabase/01_schema.sql` (tabelas e funções)
2. `supabase/02_rls_storage.sql` (quem pode ler e escrever, e o bucket de arquivos)
3. `supabase/03_seed.sql` (Sokra e Vigília)

Cada um deve terminar com **Success**. Rodar de novo não duplica nada.

### 3. Criar o usuário admin

1. **Authentication** → **Sign In / Providers**: desligue **Allow new users to sign up** e salve.
   Sem isso, qualquer pessoa pode criar uma conta (ela não conseguiria escrever nada, mas não há motivo para deixar).
2. **Authentication** → **Users** → **Add user** → **Create new user**.
   - E-mail **diferente** do de contato que aparece no site.
   - Senha longa (20 caracteres ou mais), gerada pelo gerenciador de senhas.
   - Marque **Auto Confirm User**.
3. Clique no usuário criado e copie o **User UID**.
4. Volte ao **SQL Editor** e rode, trocando o valor:

   ```sql
   insert into public.admins (user_id) values ('COLE-O-UID-AQUI');
   ```

Esse e-mail **não** vai para o código: você o digita na tela de login.

### 4. Conferir o Cloudflare

O Worker `portfolio` já existe e está ligado ao GitHub. Não crie um projeto Pages.
Em **Workers & Pages** → **portfolio** → **Settings** → **Build**, confira:

| Campo | Valor |
|---|---|
| Build command | vazio |
| Deploy command | `npx wrangler deploy` |
| Root directory | `/` |
| Production branch (em **Branch control**) | `main` |

O deploy command não pode ter `--assets`: isso ignoraria o `wrangler.jsonc` e poderia publicar
o repositório inteiro. O nome `portfolio` do `wrangler.jsonc` precisa ser igual ao do Worker.

### 5. Colocar a URL e a chave pública no código

1. No Supabase, botão **Connect** (ou **Settings** → **API Keys**): copie a **Project URL**
   e a chave **publishable** (começa com `sb_publishable_`).
2. Na branch do pull request, edite `public/js/config.js` (pode ser pelo próprio GitHub, no lápis):

   ```js
   SUPABASE_URL: 'https://SEU-PROJETO.supabase.co',
   SUPABASE_CHAVE_PUBLICA: 'sb_publishable_...',
   ```

3. Faça o commit **na branch**, não na `main`.

> **Nunca** coloque no código a chave `sb_secret_...` / `service_role`: ela ignora todas as regras
> de segurança. A *publishable* é pública de propósito; quem protege os dados é o RLS.

### 6. Conferir antes do merge

1. Segurança no seu Supabase (precisa de Node 22 ou mais novo). Se editou o `public/js/config.js`
   pelo GitHub, rode `git pull` antes:

   ```bash
   node scripts/testar-seguranca.mjs
   ```

   Todas as linhas devem dizer `OK`.
2. O Cloudflare cria uma **prévia** da branch a cada commit (algo como
   `https://feat-redesign-admin-portfolio.SEU-SUBDOMINIO.workers.dev`; veja o endereço em
   **portfolio** → **Previews**). A prévia é pública e usa o mesmo banco do site.
   Nela:
   - os projetos aparecem e o detalhe abre;
   - em `/admin`, entre, crie um projeto de teste, envie uma foto e um vídeo curto, publique e exclua;
   - feche a aba, abra `/admin` de novo: deve pedir login.

### 7. Enviar seus arquivos

| Arquivo | Onde | Depois |
|---|---|---|
| Você recortado, fundo transparente, 1200 px de altura ou mais | `public/assets/pedro-recorte.png` | `FOTO_RECORTE: '/assets/pedro-recorte.png'` em `public/js/config.js` |
| Foto grande para o fundo do topo, 1600 px de largura ou mais, de preferência abaixo de 300 KB | `public/assets/fundo-topo.jpg` | `FOTO_FUNDO: '/assets/fundo-topo.jpg'` |
| Currículo | `public/curriculo.pdf` | nada: o link já aponta para ele |
| Fotos e vídeos dos projetos | pelo `/admin` | escolha a capa e escreva o texto alternativo |
| Datas do Sokra e do Vigília | pelo `/admin` | campo **Início**; **Fim** vazio = em andamento |

### 8. Publicar

Quando a prévia estiver certa, **você** faz o merge do pull request. O Cloudflare publica sozinho.

Depois do merge:

1. GitHub → aba **Actions** → **Manter o Supabase acordado** → **Run workflow**. Deve ficar verde.
2. Desligue o deploy antigo, se houver (GitHub: **Settings** → **Pages**; Vercel: apague o projeto).
3. Abra `https://SEU-SITE/supabase/01_schema.sql`: deve aparecer a página 404 (só `public/` é publicado).
4. Teste a prévia de link: mande `https://SEU-SITE/projetos/sokra` para você mesmo no WhatsApp.
   No LinkedIn, o [Post Inspector](https://www.linkedin.com/post-inspector/) atualiza a prévia guardada.

## Usar o painel (`/admin`)

- Entre com o e-mail e a senha do passo 3. A sessão acaba ao fechar a aba ou após 30 minutos sem uso.
  Alguns navegadores restauram a sessão se você reabrir a aba fechada (Ctrl+Shift+T) dentro desse prazo:
  em computador que não é seu, use o botão **Sair**.
- Textos longos: **uma linha por item**; o que estiver entre `` `crases` `` vira código.
  HTML é mostrado como texto, de propósito.
- Para fotos e vídeos, salve o projeto primeiro. Imagens são comprimidas no navegador.
- Vídeo no Storage: até 15 MB. Maior que isso, suba no YouTube e cole o link.
- Mídia de rascunho não aparece no site, mas quem tiver o endereço exato do arquivo consegue abri-lo.

## Editar os textos fixos

Todo texto traduzível tem `data-i18n="chave"` no HTML e a mesma chave em `public/script.js`,
nos objetos `pt` e `en` (o painel usa `public/js/textos-admin.js`). Mude os três lugares:
os testes avisam se faltar um.

## Rodar e testar no seu computador

```bash
cd tests
npm ci
npm test          # regras do banco, formatos, idiomas, contraste
npm run servidor  # site completo em http://localhost:8788, sem Supabase
```

O servidor de mentira roda o mesmo SQL num Postgres em memória.
Login de teste: `admin@teste.local` / `senha-de-teste-123` (só existe nele).

Para testar também o Worker (prévia de link), na raiz do repositório e com o servidor de mentira ligado:

```bash
npm ci
npm run dev -- --var SUPABASE_URL:http://localhost:8788 --var SUPABASE_CHAVE_PUBLICA:chave-publica-de-teste
```

## Manutenção

- **Plano gratuito do Supabase**: pausa após 1 semana sem uso. O workflow `manter-supabase.yml`
  faz uma leitura às segundas e quintas. O GitHub desativa workflows agendados em repositório
  público após 60 dias sem atividade: se receber o aviso, reative na aba **Actions**.
- **Cota**: cerca de 1 GB de arquivos e 5 GB de tráfego por mês. Vídeo é o que mais gasta.
- **Atualizar o supabase-js**: troque a versão **e** o `integrity` nas duas páginas
  (`public/index.html` e `public/admin.html`). Gerar o hash:

  ```bash
  curl -sL URL_DO_ARQUIVO | openssl dgst -sha384 -binary | openssl base64 -A
  ```
