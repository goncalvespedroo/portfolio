// Troca de idioma PT/EN. Os textos em português ficam no HTML;
// o dicionário guarda as duas versões para ir e voltar sem recarregar.
export const textos = {
  pt: {
    skip: 'Pular para o conteúdo',
    'menu.abrir': 'Menu',
    'nav.secoes': 'Seções',
    'nav.sobre': 'Sobre', 'nav.projetos': 'Projetos', 'nav.experiencia': 'Experiência',
    'nav.ferramentas': 'Ferramentas', 'nav.contato': 'Contato',
    'foto.alt': 'Foto de Pedro Gonçalves',
    'hero.palavra': 'BUILDER',
    'hero.titulo': 'Criando de tudo um pouco: IA, Games, Web, Mobile',
    'hero.lead': 'Construo APIs, integrações com modelos de linguagem e automações que tiram trabalho repetitivo das pessoas. Estudo Ciência da Computação na UEPB, em Patos (PB).',
    'hero.cta1': 'Ver projetos', 'hero.cta2': 'Falar comigo',
    'sobre.t': 'Sobre',
    'sobre.p1': 'Sou estagiário de suporte técnico e desenvolvimento na Siqueira Tecnologia. Atender usuário de perto me ensinou a olhar para o que quebra, por que quebra e como evitar que quebre de novo, e é isso que levo para o código.',
    'sobre.p2': 'Meu foco é backend e integração com LLMs: contratos claros, falhas tratadas com cuidado e testes que não dependem de rede. No TCC, construo o Sokra, um tutor de programação que ensina por perguntas em vez de entregar respostas.',
    'sobre.p3': 'Fora do código, lidero a equipe de comunicação de um projeto de extensão da UEPB.',
    'fatos.curso': 'Formação', 'fatos.cursoV': 'Ciência da Computação na UEPB, com conclusão prevista para jun/2028',
    'fatos.base': 'Onde estou',
    'fatos.idiomas': 'Idiomas', 'fatos.idiomasV': 'Português (nativo), inglês (avançado), italiano (fluente)',

    'proj.t': 'Projetos',
    'proj.carregando': 'Abrindo o caderno de projetos…',
    'proj.erro': 'Não consegui buscar os projetos agora. Eles continuam no meu GitHub.',
    'proj.erroLink': 'Ver meu GitHub',
    'proj.tentar': 'Tentar de novo',
    'proj.vazio': 'Nenhum projeto publicado ainda.',
    'proj.detalhes': 'Ver detalhes', 'proj.destaque': 'Destaque', 'proj.status': 'Situação',
    'proj.periodo': 'Período', 'proj.voltar': 'Voltar aos projetos',
    'proj.naoAchado': 'Esse projeto não existe ou ainda não foi publicado.',
    'proj.galeria': 'Galeria', 'proj.video': 'Vídeo do projeto',
    'rot.problema': 'O problema', 'rot.construi': 'O que construí', 'rot.tecnologias': 'Tecnologias',
    'rot.decisoes': 'Decisões técnicas', 'rot.repo': 'Ver repositório', 'rot.demo': 'Ver demonstração',

    'exp.t': 'Experiência',
    'exp.siq.q': 'mai/2026 até hoje', 'exp.siq.p': 'Estagiário de Suporte Técnico & Desenvolvimento',
    'exp.pro.p': 'Estágio em desenvolvimento: automações com n8n e integrações entre sistemas',
    'exp.bew.p': 'QA freelance',
    'exp.knex.p': 'PMO, gestão de projetos',
    'exp.ext.t': 'Projeto de extensão na UEPB', 'exp.ext.p': 'Líder da equipe de comunicação',
    'sk.t': 'Ferramentas', 'sk.ia': 'IA e automação', 'sk.llm': 'Integração com LLMs',
    'sk.qa': 'Testes e qualidade', 'sk.infra': 'Infra e dados',
    'ct.t': 'Vamos conversar',
    'ct.p': 'Estou aberto a estágios e projetos em backend, LLMs e automação.',
    'ct.cv': 'Baixar currículo (PDF)',

    'd20.rotulo': 'Rolar o dado de 20 lados',
    'd20.normal': 'Você tirou {n}.',
    'd20.critico': '20! Acerto crítico!',
    'd20.falha': '1. Falha crítica. O dado pediu pra não contar pra ninguém.',
    'estrelas.titulo': 'Céu em binário',
    'estrelas.dica': 'o que se ganha ao vencer um monstro? (2 letras, 1 estrela = 1 bit)',
    'estrelas.grupo': 'Estrelas da letra {n}',
    'estrelas.bit': 'Bit de valor {v}',
    'estrelas.leitura': 'Lendo: {p}',
    'estrelas.venceu': 'XP! Você subiu de nível.',
    'bau.titulo': 'Um baú suspeito',
    'bau.rotulo': 'Abrir o baú',
    'bau.item': 'Item lendário: {item}!',
    'bau.mimico': 'Era um mímico!',
    'bau.fechado': 'Fechado. Por enquanto.',
    'espada.titulo': 'Uma espada na pedra',
    'espada.rotulo': 'Puxar a espada da pedra',
    'espada.parada': 'Cravada até a metade.',
    'espada.presa': 'Nem se mexeu direito… (puxão {n})',
    'espada.solta': 'Saiu! Você é a pessoa escolhida… para revisar o próximo PR.',
    'fogueira.rotulo': 'Descansar na fogueira',
    'fogueira.salvo': 'Jogo salvo. Segredos: {x}/{total}. Descanse um pouco.',
    'segredos.contador': 'segredos encontrados: {x}/{total}',
    'segredos.novo': 'Segredo encontrado! {x}/{total}',
    'segredos.todos': 'Todos os segredos! Platina de verdade.',
    'term.abrir': 'Abrir o terminal',
    'term.titulo': 'terminal',
    'term.fechar': 'Fechar',
    'term.comando': 'Comando',
    'term.oi': 'Terminal da masmorra. Digite "help".',
    'term.help': 'help · ls · cat curriculo · roll d20 · whoami · segredos · resposta <n> · clear · exit',
    'term.naoAchado': 'comando não encontrado: {c}',
    'term.semProjetos': '(não consegui listar os projetos agora)',
    'term.roll': 'o dado do topo mostrou {n}',
    'term.whoami': 'visitante (sem sudo de verdade, boa tentativa)',
    'term.segredos': '{x}/{total} encontrados: {lista}',
    'term.certo': 'Resposta certa. O monstro caiu no sétimo golpe.',
    'term.errado': 'O monstro riu. Tente outro número.',
    'term.cv.pdf': 'PDF completo: /curriculo.pdf',
    'console.desafio': 'Um monstro tem 0x2A de vida. Cada golpe seu tira 0b110. Quantos golpes para derrubar? Abra o terminal (digite sudo na página) e mande: resposta <número>',

    '404.titulo': 'Você se perdeu na masmorra',
    '404.texto': 'Essa página não existe (ou virou outro corredor).',
    '404.teste': 'Teste de sorte, DT 11',
    '404.rolar': 'Rolar o d20',
    '404.denovo': 'Rolar de novo',
    '404.passou': '{n}! Passou. Achando a saída…',
    '404.voltar': 'Voltar para a página inicial',
    '404.falha1': '{n}. Você bateu na mesma parede de antes.',
    '404.falha2': '{n}. O mapa estava de cabeça para baixo.',
    '404.falha3': '{n}. Um goblin anotou seu erro para rir depois.',
    '404.falha4': '{n}. Seu senso de direção pediu demissão.',
  },
  en: {
    skip: 'Skip to content',
    'menu.abrir': 'Menu',
    'nav.secoes': 'Sections',
    'nav.sobre': 'About', 'nav.projetos': 'Projects', 'nav.experiencia': 'Experience',
    'nav.ferramentas': 'Tools', 'nav.contato': 'Contact',
    'foto.alt': 'Photo of Pedro Gonçalves',
    'hero.palavra': 'BUILDER',
    'hero.titulo': 'Building a bit of everything: AI, Games, Web, Mobile',
    'hero.lead': 'I build APIs, integrations with language models and automations that take repetitive work off people’s plates. I study Computer Science at UEPB, in Patos, Brazil.',
    'hero.cta1': 'See projects', 'hero.cta2': 'Get in touch',
    'sobre.t': 'About',
    'sobre.p1': 'I’m a technical support and development intern at Siqueira Tecnologia. Working close to users taught me to look at what breaks, why it breaks and how to keep it from breaking again, and that’s what I bring to code.',
    'sobre.p2': 'My focus is backend and LLM integration: clear contracts, carefully handled failures and tests that don’t depend on the network. For my thesis I’m building Sokra, a programming tutor that teaches through questions instead of handing out answers.',
    'sobre.p3': 'Outside code, I lead the communications team of a university outreach project at UEPB.',
    'fatos.curso': 'Education', 'fatos.cursoV': 'Computer Science at UEPB, expected to graduate in June 2028',
    'fatos.base': 'Based in',
    'fatos.idiomas': 'Languages', 'fatos.idiomasV': 'Portuguese (native), English (advanced), Italian (fluent)',

    'proj.t': 'Projects',
    'proj.carregando': 'Opening the project notebook…',
    'proj.erro': 'I couldn’t fetch the projects right now. They’re still on my GitHub.',
    'proj.erroLink': 'See my GitHub',
    'proj.tentar': 'Try again',
    'proj.vazio': 'No published projects yet.',
    'proj.detalhes': 'See details', 'proj.destaque': 'Featured', 'proj.status': 'Status',
    'proj.periodo': 'Period', 'proj.voltar': 'Back to projects',
    'proj.naoAchado': 'This project doesn’t exist or isn’t published yet.',
    'proj.galeria': 'Gallery', 'proj.video': 'Project video',
    'rot.problema': 'The problem', 'rot.construi': 'What I built', 'rot.tecnologias': 'Technologies',
    'rot.decisoes': 'Technical decisions', 'rot.repo': 'View repository', 'rot.demo': 'View demo',

    'exp.t': 'Experience',
    'exp.siq.q': 'May 2026 to present', 'exp.siq.p': 'Technical Support & Development Intern',
    'exp.pro.p': 'Development intern: n8n automations and system integrations',
    'exp.bew.p': 'Freelance QA',
    'exp.knex.p': 'PMO, project management',
    'exp.ext.t': 'Outreach project at UEPB', 'exp.ext.p': 'Communications team lead',
    'sk.t': 'Tools', 'sk.ia': 'AI and automation', 'sk.llm': 'LLM integration',
    'sk.qa': 'Testing and quality', 'sk.infra': 'Infra and data',
    'ct.t': 'Let’s talk',
    'ct.p': 'I’m open to internships and projects in backend, LLMs and automation.',
    'ct.cv': 'Download résumé (PDF)',

    'd20.rotulo': 'Roll the twenty-sided die',
    'd20.normal': 'You rolled {n}.',
    'd20.critico': '20! Critical hit!',
    'd20.falha': '1. Critical fail. The die asks you not to tell anyone.',
    'estrelas.titulo': 'Binary sky',
    'estrelas.dica': 'what do you earn for beating a monster? (2 letters, 1 star = 1 bit)',
    'estrelas.grupo': 'Stars of letter {n}',
    'estrelas.bit': 'Bit worth {v}',
    'estrelas.leitura': 'Reading: {p}',
    'estrelas.venceu': 'XP! You leveled up.',
    'bau.titulo': 'A suspicious chest',
    'bau.rotulo': 'Open the chest',
    'bau.item': 'Legendary item: {item}!',
    'bau.mimico': 'It was a mimic!',
    'bau.fechado': 'Closed. For now.',
    'espada.titulo': 'A sword in the stone',
    'espada.rotulo': 'Pull the sword from the stone',
    'espada.parada': 'Stuck halfway in.',
    'espada.presa': 'It barely moved… (pull {n})',
    'espada.solta': 'Out it comes! You are the chosen one… to review the next PR.',
    'fogueira.rotulo': 'Rest at the campfire',
    'fogueira.salvo': 'Game saved. Secrets: {x}/{total}. Rest a while.',
    'segredos.contador': 'secrets found: {x}/{total}',
    'segredos.novo': 'Secret found! {x}/{total}',
    'segredos.todos': 'Every secret! A real platinum run.',
    'term.abrir': 'Open the terminal',
    'term.titulo': 'terminal',
    'term.fechar': 'Close',
    'term.comando': 'Command',
    'term.oi': 'Dungeon terminal. Type "help".',
    'term.help': 'help · ls · cat resume · roll d20 · whoami · secrets · answer <n> · clear · exit',
    'term.naoAchado': 'command not found: {c}',
    'term.semProjetos': '(couldn’t list the projects right now)',
    'term.roll': 'the die at the top shows {n}',
    'term.whoami': 'visitor (no real sudo, nice try)',
    'term.segredos': '{x}/{total} found: {lista}',
    'term.certo': 'Correct. The monster fell on the seventh hit.',
    'term.errado': 'The monster laughed. Try another number.',
    'term.cv.pdf': 'Full PDF: /curriculo.pdf',
    'console.desafio': 'A monster has 0x2A HP. Each of your hits deals 0b110. How many hits to take it down? Open the terminal (type sudo on the page) and send: answer <number>',

    '404.titulo': 'You got lost in the dungeon',
    '404.texto': 'This page doesn’t exist (or turned into another corridor).',
    '404.teste': 'Luck check, DC 11',
    '404.rolar': 'Roll the d20',
    '404.denovo': 'Roll again',
    '404.passou': '{n}! You pass. Finding the way out…',
    '404.voltar': 'Back to the home page',
    '404.falha1': '{n}. You walked into the same wall again.',
    '404.falha2': '{n}. The map was upside down.',
    '404.falha3': '{n}. A goblin wrote down your mistake to laugh later.',
    '404.falha4': '{n}. Your sense of direction just quit.',
  },
};

let atual = 'pt';
export const idiomaAtual = () => atual;

// Outras páginas (admin) acrescentam as próprias chaves.
export function registrar(extra) {
  Object.assign(textos.pt, extra.pt);
  Object.assign(textos.en, extra.en);
}

export function t(chave, valores = {}) {
  let texto = textos[atual][chave] ?? chave;
  for (const [nome, valor] of Object.entries(valores)) texto = texto.replaceAll(`{${nome}}`, () => String(valor));
  return texto;
}

// textContent, nunca innerHTML: tradução é sempre texto puro.
export function traduzir(raiz = document) {
  const trocar = (atributo, aplicar) => {
    raiz.querySelectorAll(`[${atributo}]`).forEach((el) => {
      const valor = textos[atual][el.getAttribute(atributo)];
      if (valor !== undefined) aplicar(el, valor);
    });
  };
  trocar('data-i18n', (el, v) => { el.textContent = v; });
  trocar('data-i18n-alt', (el, v) => { el.alt = v; });
  trocar('data-i18n-aria', (el, v) => { el.setAttribute('aria-label', v); });
  trocar('data-i18n-placeholder', (el, v) => { el.placeholder = v; });
}

export function aplicarIdioma(lang) {
  atual = lang === 'en' ? 'en' : 'pt';
  document.documentElement.lang = atual === 'en' ? 'en' : 'pt-BR';
  traduzir();
  document.querySelectorAll('.idioma button').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.lang === atual));
  });
  try { localStorage.setItem('idioma', atual); } catch { /* sem armazenamento: segue sem lembrar */ }
  // Se o link veio com ?lang=, atualiza: recarregar não pode desfazer a escolha.
  const endereco = new URL(location.href);
  if (endereco.searchParams.has('lang')) {
    endereco.searchParams.set('lang', atual);
    history.replaceState(history.state, '', endereco);
  }
  document.dispatchEvent(new CustomEvent('idioma', { detail: atual }));
}

// Ordem de preferência: ?lang= no link, escolha anterior, idioma do navegador.
export function iniciarIdioma() {
  let inicial = new URLSearchParams(location.search).get('lang');
  if (inicial !== 'pt' && inicial !== 'en') {
    try { inicial = localStorage.getItem('idioma'); } catch { inicial = null; }
    inicial ||= navigator.language && !navigator.language.toLowerCase().startsWith('pt') ? 'en' : 'pt';
  }
  document.querySelectorAll('.idioma button').forEach((b) => {
    b.addEventListener('click', () => aplicarIdioma(b.dataset.lang));
  });
  aplicarIdioma(inicial);
}
