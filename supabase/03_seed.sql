-- 03 · Sokra e Vigília com os textos que já estavam no site (PT e EN).
-- Rode depois do 02. Rodar de novo não duplica nem sobrescreve o que você editou.
-- data_inicio/data_fim ficam vazias: preencha no /admin.

insert into public.projetos (
  slug, titulo_pt, titulo_en, resumo_pt, resumo_en, status_pt, status_en, problema_pt, problema_en, construi_pt, construi_en, decisoes_pt, decisoes_en, tecnologias, repo_url, data_inicio, data_fim, destaque, ordem, publicado
) values (
  'sokra',
  $t$Sokra$t$,
  $t$Sokra$t$,
  $t$Tutor de estudos baseado no método socrático. Em vez de entregar a resposta pronta, conduz o estudante por perguntas para que ele desenvolva o próprio raciocínio.$t$,
  $t$A study tutor based on the Socratic method. Instead of handing over the answer, it guides students through questions so they build their own reasoning.$t$,
  $t$MVP em desenvolvimento, projeto do TCC$t$,
  $t$MVP in progress, thesis project$t$,
  $t$Ferramentas de IA costumam transformar o estudo em algo passivo: o aluno pergunta e recebe a resposta. Isso atrapalha justamente quem está aprendendo a programar.$t$,
  $t$AI tools tend to make studying passive: the student asks and gets the answer. That hurts exactly the people who are learning to program.$t$,
  $t$Landing page e lista de espera.
API em FastAPI com uma camada de provedores de LLM definida por contrato (`Protocol`): streaming, avaliação e embeddings.
Adaptador para o OpenRouter com streaming SSE, avaliação com saída estruturada em JSON Schema e embeddings.
Pipeline de CI no GitHub Actions com Ruff, Pyright e Pytest.$t$,
  $t$Landing page and waitlist.
FastAPI service with an LLM provider layer defined by contract (`Protocol`): streaming, evaluation and embeddings.
OpenRouter adapter with SSE streaming, evaluation through JSON Schema structured output, and embeddings.
CI pipeline on GitHub Actions running Ruff, Pyright and Pytest.$t$,
  $t$Erros separados em transitórios (408, 429, 5xx recuperáveis, falhas de rede) e permanentes; só os transitórios são repetidos, com backoff limitado e respeito ao `Retry-After`.
Nenhuma nova tentativa depois que o primeiro trecho do stream chega ao usuário, para não duplicar resposta.
Mensagens de erro públicas nunca repetem corpo da resposta, prompt ou credenciais do provedor.
Testes com `MockTransport` do HTTPX e uma trava que bloqueia rede e DNS: a suíte roda sem chave, sem internet e sem custo.$t$,
  $t$Errors split into transient (408, 429, recoverable 5xx, network failures) and permanent; only transient ones are retried, with bounded backoff that honors `Retry-After`.
No retry once the first stream chunk has reached the user, so answers are never duplicated.
Public error messages never echo the provider’s response body, prompts or credentials.
Tests use HTTPX `MockTransport` and a guard that blocks network and DNS: the suite runs with no key, no internet and no cost.$t$,
  array['Python 3.14', 'FastAPI', 'Pydantic Settings', 'HTTPX', 'OpenRouter', 'Pytest', 'Ruff', 'Pyright', 'uv', 'GitHub Actions'],
  'https://github.com/goncalvespedroo/sokra-tutor',
  null,
  null,
  true,
  1,
  true
) on conflict (slug) do nothing;

insert into public.projetos (
  slug, titulo_pt, titulo_en, resumo_pt, resumo_en, status_pt, status_en, problema_pt, problema_en, construi_pt, construi_en, decisoes_pt, decisoes_en, tecnologias, repo_url, data_inicio, data_fim, destaque, ordem, publicado
) values (
  'vigilia',
  $t$Vigília$t$,
  $t$Vigília$t$,
  $t$Gerenciador de tarefas pessoal instalável (PWA), com identidade de “organização secreta”. Reúne faculdade, a equipe que lidero e a vida pessoal num só lugar, com lembretes no computador e no celular.$t$,
  $t$An installable personal task manager (PWA) styled as a “secret organization”. It brings college, the team I lead and personal life into one place, with reminders on desktop and phone.$t$,
  $t$Em desenvolvimento, uso pessoal$t$,
  $t$In progress, personal use$t$,
  null,
  null,
  $t$Kanban e checklist, tela Hoje, calendário e reuniões com pauta e ata.
Captura rápida com marcações no próprio texto: `#área`, `@amanhã 14h`, `!!` para prioridade, `/prova`, `+pessoa`.
Equipe com mensagem de cobrança pronta para enviar pelo WhatsApp.$t$,
  $t$Kanban and checklist views, a Today screen, calendar, and meetings with agenda and minutes.
Quick capture with inline markers: `#area`, `@tomorrow 2pm`, `!!` for priority, `/exam`, `+person`.
Team view with a ready-to-send WhatsApp follow-up message.$t$,
  $t$Supabase com Row Level Security por usuário em todas as tabelas e sincronização em tempo real entre dispositivos.
Edge Function em Deno, disparada pelo `pg_cron` a cada 5 minutos, envia Web Push com deduplicação dos lembretes.
Service worker com Workbox: o app abre offline e guarda uma cópia local dos dados.$t$,
  $t$Supabase with per-user Row Level Security on every table and real-time sync across devices.
A Deno Edge Function, triggered by `pg_cron` every 5 minutes, sends Web Push with reminder deduplication.
Workbox service worker: the app opens offline and keeps a local copy of the data.$t$,
  array['React 19', 'TypeScript', 'Vite', 'Supabase', 'PostgreSQL', 'Deno', 'Web Push', 'Workbox', 'Cloudflare Pages'],
  'https://github.com/goncalvespedroo/vigilia',
  null,
  null,
  false,
  2,
  true
) on conflict (slug) do nothing;
