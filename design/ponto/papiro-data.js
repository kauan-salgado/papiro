(function () {
  var D = {
    date: 'Quinta-feira, 26 de novembro de 2026', dateShort: '26.11.2026', weekday: 'Quinta-feira', dayNum: '26', monthYear: 'novembro de 2026', now: '14:12', edition: '331',
    rev: 7, revDetail: 'SEG 3 · RED 2 · BD 2', hours: 15.5, goal: 28, days: 17,
    cards: [
      { id: 'c1', per: 'Manhã', time: '07:30', dur: 90, code: 'SEG-04', title: 'Criptografia simétrica e assimétrica', det: 'AES, RSA e Diffie-Hellman · 40 questões', st: 'feito' },
      { id: 'c2', per: 'Manhã', time: '09:30', dur: 60, code: 'RED-07', title: 'Roteamento OSPF e BGP', det: 'Revisão D+7 · refazer mapa de atributos', st: 'parcial' },
      { id: 'c3', per: 'Tarde', time: '14:00', dur: 120, code: 'FOR-02', title: 'Cadeia de custódia e integridade', det: 'CPP art. 158-A a 158-F · hashes SHA-256 · 30 questões', st: 'pendente', cur: true },
      { id: 'c4', per: 'Tarde', time: '16:30', dur: 45, code: 'BD-05', title: 'Normalização até a 3FN', det: 'Dependências funcionais · 15 exercícios', st: 'pendente' },
      { id: 'c5', per: 'Noite', time: '20:00', dur: 60, code: 'REV', title: 'Revisões vencidas', det: '7 cartões: SEG ×3, RED ×2, BD ×2', st: 'pendente' }
    ],
    blocks: [
      { code: 'SEG', name: 'Segurança da Informação', done: 310, goal: 360 },
      { code: 'RED', name: 'Redes', done: 240, goal: 300 },
      { code: 'FOR', name: 'Forense Computacional', done: 410, goal: 360 },
      { code: 'BD', name: 'Banco de Dados', done: 95, goal: 240 },
      { code: 'SO', name: 'Sistemas Operacionais', done: 60, goal: 180 },
      { code: 'LEG', name: 'Legislação', done: 0, goal: 120 }
    ],
    provas: [
      { id: 'p1', name: 'Perícia Federal Alfa', role: 'Perito Criminal — TI', banca: 'Instituto Cebrax', date: '13 dez 2026', dow: 'dom', days: 17, dl: [
        { k: 'Inscrição', d: 'confirmada em 30.10', u: 'feito' }, { k: 'Isenção', d: 'deferida em 12.10', u: 'feito' },
        { k: 'Boleto', d: 'pago em 02.11', u: 'feito' }, { k: 'Local', d: 'sai em 04.12 · 8 dias', u: 'emdia' }] },
      { id: 'p2', name: 'TRF da 9ª Região', role: 'Analista Judiciário — TI', banca: 'Fundação Veritas', date: '31 jan 2027', dow: 'dom', days: 66, dl: [
        { k: 'Isenção', d: 'pedido até 20.11 · perdido', u: 'vencido' }, { k: 'Inscrição', d: 'até 30.11 · faltam 4 dias', u: 'breve' },
        { k: 'Boleto', d: 'até 01.12 · faltam 5 dias', u: 'breve' }, { k: 'Local', d: 'previsto para 20.01', u: 'emdia' }] },
      { id: 'p3', name: 'Banco Meridiano', role: 'Analista de Segurança da Informação', banca: 'Instituto Cebrax', date: '14 mar 2027', dow: 'dom', days: 108, dl: [
        { k: 'Inscrição', d: 'de 01.12 a 18.12', u: 'emdia' }, { k: 'Isenção', d: 'até 05.12 · faltam 9 dias', u: 'emdia' },
        { k: 'Boleto', d: 'até 19.12', u: 'emdia' }, { k: 'Local', d: 'sem data no edital', u: 'semdado' }] },
      { id: 'p4', name: 'Prefeitura de Vale Alto', role: 'Analista de Sistemas', banca: 'banca a definir', date: 'abr 2027', dow: 'previsão', days: null, dl: [
        { k: 'Inscrição', d: 'edital não publicado', u: 'semdado' }, { k: 'Isenção', d: 'edital não publicado', u: 'semdado' },
        { k: 'Boleto', d: '—', u: 'semdado' }, { k: 'Local', d: '—', u: 'semdado' }] }
    ],
    discs: [
      { code: 'LEG', name: 'Legislação', p: 83, q: 52, h: '3h22' },
      { code: 'SEG', name: 'Segurança da Informação', p: 78, q: 412, h: '16h40' },
      { code: 'BD', name: 'Banco de Dados', p: 71, q: 221, h: '9h30' },
      { code: 'SO', name: 'Sistemas Operacionais', p: 69, q: 97, h: '4h15' },
      { code: 'RED', name: 'Redes', p: 64, q: 338, h: '13h05' },
      { code: 'FOR', name: 'Forense Computacional', p: 58, q: 164, h: '11h20' },
      { code: 'DEV', name: 'Programação', p: null, q: 0, h: '0h' }
    ],
    weeks: [['S40', 22], ['S41', 26.5], ['S42', 31], ['S43', 18], ['S44', 29], ['S45', 24], ['S46', 30.5], ['S47', 15.5]],
    topics: [
      { t: 'IPv6 — endereçamento e sub-redes', d: 'Redes', p: 38, q: 26 },
      { t: 'Análise de memória volátil', d: 'Forense', p: 41, q: 22 },
      { t: 'Árvores B+ e índices', d: 'Banco de Dados', p: 44, q: 18 },
      { t: 'BGP — atributos de caminho', d: 'Redes', p: 47, q: 30 },
      { t: 'Escalonamento de processos', d: 'Sist. Operacionais', p: 52, q: 21 }
    ],
    totals: { q: '1.284', acc: '71%', h: '58h12' }
  };

  var NEXT = { pendente: 'parcial', parcial: 'feito', feito: 'pendente' };
  var SC = { pendente: 'var(--texto-suave)', parcial: 'var(--atencao)', feito: 'var(--positivo)' };
  var UC = { vencido: 'var(--negativo)', breve: 'var(--atencao)', emdia: 'var(--acento)', feito: 'var(--positivo)', semdado: 'var(--sem-dado)' };
  var UL = { vencido: 'Vencido', breve: 'Vence em breve', emdia: 'Em dia', feito: 'Feito', semdado: 'Sem data' };
  var SEV = ['vencido', 'breve', 'emdia', 'semdado', 'feito'];
  var BC = { bom: 'var(--positivo)', medio: 'var(--atencao)', ruim: 'var(--negativo)', semdado: 'var(--sem-dado)' };
  var BL = { bom: 'bom', medio: 'atenção', ruim: 'crítico', semdado: 'sem dado' };
  function mix(c, p) { return 'color-mix(in srgb, ' + c + ' ' + p + '%, transparent)'; }
  function hm(m) { var h = Math.floor(m / 60), r = m % 60; return h ? h + 'h' + (r ? (r < 10 ? '0' : '') + r : '') : r + 'min'; }
  function band(p) { return p == null ? 'semdado' : p >= 75 ? 'bom' : p >= 60 ? 'medio' : 'ruim'; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  var TOKENS = [
    ['fundo', 'Fundo'], ['superficie', 'Superfície'], ['superficie-elev', 'Superfície elevada'], ['texto', 'Texto'], ['texto-suave', 'Texto suave'],
    ['linha', 'Linha'], ['acento', 'Acento'], ['acento-forte', 'Acento forte'], ['positivo', 'Positivo'], ['atencao', 'Atenção'],
    ['negativo', 'Negativo'], ['sem-dado', 'Sem dado'], ['sobre-acento', 'Sobre acento (extra)']
  ];

  var dirs = {
    a: {
      id: '1a', name: 'Laudo', idea: 'O estudo como perícia em andamento: cada bloco é evidência numerada, cada prazo tem carimbo de hora.',
      defTheme: 'dark', fd: "'IBM Plex Mono', ui-monospace, monospace", fb: "'IBM Plex Sans Condensed', 'Arial Narrow', sans-serif",
      fonts: 'IBM Plex Mono (dados, rótulos, números) + IBM Plex Sans Condensed (títulos e texto)',
      radius: '0 / 2px / 2px — cantos de terminal', spacing: 'base 4px · ritmo 4–8–12–16', shadowNote: 'Claro: “cópia carbono” (offset 2px, sem desfoque). Escuro: anel de 1px + brilho de fósforo no card da vez.',
      themeNote: { light: 'Claro = relatório impresso: papel verde-acinzentado, tinta quase preta, ciano escuro.', dark: 'Escuro = monitor de fósforo: preto esverdeado, ciano luminoso, varredura sutil.' },
      glyphs: { pendente: '[ ]', parcial: '[~]', feito: '[x]' }, labels: { pendente: 'PEND', parcial: 'PARC', feito: 'FEITO' },
      tabShort: ['HOJE', 'SEM', 'EDT', 'DESEMP', 'PROVAS'],
      type: [['Display', 40, 1, 600, 'd', '26.11'], ['Número', 28, 1, 600, 'd', 'D-17'], ['Título', 17, 1.25, 600, 'b', 'Cadeia de custódia'], ['Texto', 14, 1.4, 400, 'b', 'Hashes SHA-256 · 30 questões'], ['Detalhe', 12, 1.35, 400, 'b', 'Revisão D+7'], ['Rótulo', 11, 1.2, 500, 'd', 'PLANO_DO_DIA']],
      tokens: {
        light: { fundo: '#E9ECE6', superficie: '#F5F7F2', 'superficie-elev': '#FFFFFF', texto: '#141A14', 'texto-suave': '#4C574C', linha: '#B9C2B6', acento: '#00687A', 'acento-forte': '#00495A', positivo: '#1D6B34', atencao: '#8A5A00', negativo: '#B0261B', 'sem-dado': '#636B61', 'sobre-acento': '#F2FBFC',
          sombra: '2px 2px 0 #B9C2B6', sombraElev: '0 0 0 1px #00687A, 4px 4px 0 rgba(0,104,122,.25)' },
        dark: { fundo: '#0A0E0B', superficie: '#111813', 'superficie-elev': '#17211A', texto: '#D8E6D6', 'texto-suave': '#93A792', linha: '#2A3A2E', acento: '#5CE1E6', 'acento-forte': '#A5F3F5', positivo: '#5BE38A', atencao: '#F5B83D', negativo: '#FF6B5E', 'sem-dado': '#7E8E7F', 'sobre-acento': '#041314',
          sombra: '0 0 0 1px #1E2B22', sombraElev: '0 0 0 1px #5CE1E6, 0 0 28px rgba(92,225,230,.22)' }
      }
    },
    b: {
      id: '1b', name: 'Manchete', idea: 'O dia como capa de jornal: a matéria da vez é a manchete, o resto vira sumário, e os números falam alto.',
      defTheme: 'light', fd: "'Archivo', 'Arial Narrow', sans-serif", fb: "'Newsreader', Georgia, serif",
      fonts: 'Archivo variável (largura 62–125, peso 100–900) para títulos/números + Newsreader para linhas finas e detalhes',
      radius: '0 em blocos · 999px só em selos de status', spacing: 'base 8px · colunas com fios de 1px e 3px', shadowNote: 'A manchete é sempre a inversão do tema (tinta sobre papel ↔ papel sobre tinta) com sombra longa; o número fantasma do código fica atrás do título.',
      themeNote: { light: 'Claro = papel-jornal frio, tinta preta, cobalto como cor de edição.', dark: 'Escuro = edição da noite: azul-tinta, papel claro só na manchete, cobalto vira lavanda.' },
      glyphs: { pendente: '○', parcial: '◐', feito: '●' }, labels: { pendente: 'Pendente', parcial: 'Parcial', feito: 'Feito' },
      tabShort: ['Hoje', 'Semana', 'Edital', 'Desempenho', 'Provas'],
      type: [['Manchete', 112, 0.82, 800, 'd', '26'], ['Título XL', 44, 0.92, 800, 'd', 'Cadeia de custódia'], ['Número', 30, 1, 700, 'd', '15,5 h'], ['Título', 19, 1.15, 700, 'd', 'Normalização até a 3FN'], ['Linha fina', 16, 1.35, 400, 'b', 'Hashes SHA-256 e 30 questões'], ['Rubrica', 11, 1.2, 700, 'd', 'TAMBÉM HOJE']],
      tokens: {
        light: { fundo: '#F2F1EC', superficie: '#FAF9F5', 'superficie-elev': '#FFFFFF', texto: '#0E0E10', 'texto-suave': '#56565D', linha: '#C9C6BC', acento: '#1F3FD1', 'acento-forte': '#0B1F8F', positivo: '#17703A', atencao: '#8F5200', negativo: '#C1121F', 'sem-dado': '#6C6C70', 'sobre-acento': '#FFFFFF',
          sombra: '0 1px 0 #0E0E10', sombraElev: '0 30px 50px -28px rgba(14,14,16,.55)' },
        dark: { fundo: '#121318', superficie: '#1A1B22', 'superficie-elev': '#23252E', texto: '#F1EFE8', 'texto-suave': '#A6A5AC', linha: '#363843', acento: '#93A4FF', 'acento-forte': '#C6CFFF', positivo: '#5FD08A', atencao: '#F2B544', negativo: '#FF7A70', 'sem-dado': '#8A8A92', 'sobre-acento': '#0D1033',
          sombra: '0 1px 0 #F1EFE8', sombraElev: '0 30px 60px -24px rgba(0,0,0,.9)' }
      }
    },
    c: {
      id: '1c', name: 'Bloco', idea: 'Cada tarefa é um bloco que você empurra: a cor chapada diz o estado, a sombra dura diz o que dá para tocar.',
      defTheme: 'light', fd: "'Bricolage Grotesque', system-ui, sans-serif", fb: "'DM Mono', ui-monospace, monospace",
      fonts: 'Bricolage Grotesque (títulos e texto, 800 nos números) + DM Mono (códigos, horários, rótulos)',
      radius: '6 / 12 / 18px — blocos arredondados, bordas de 2,5px', spacing: 'base 8px · blocos com 12–16px de respiro', shadowNote: 'Sombra dura sem desfoque. Claro: preta 4px. Escuro: preta 4px + sombra rosa de 6px no bloco da vez.',
      themeNote: { light: 'Claro = lilás acinzentado com blocos brancos; cores semânticas como preenchimento, texto sempre preto.', dark: 'Escuro = berinjela com bordas de giz; os preenchimentos ficam, a sombra vira cor.' },
      glyphs: { pendente: '—', parcial: '½', feito: '✓' }, labels: { pendente: 'Pendente', parcial: 'Parcial', feito: 'Feito' },
      tabShort: ['Hoje', 'Semana', 'Edital', 'Desemp.', 'Provas'],
      type: [['Display', 44, 0.95, 800, 'd', 'Hoje'], ['Número', 32, 1, 800, 'd', '07'], ['Título', 18, 1.15, 700, 'd', 'Cadeia de custódia'], ['Texto', 15, 1.4, 500, 'd', 'Hashes SHA-256 · 30 questões'], ['Código', 12, 1.3, 500, 'b', 'FOR-02 · 14:00'], ['Rótulo', 11, 1.2, 500, 'b', 'DA VEZ']],
      tokens: {
        light: { fundo: '#E6E2F5', superficie: '#F8F7FD', 'superficie-elev': '#FFFFFF', texto: '#111111', 'texto-suave': '#3F3D4A', linha: '#111111', acento: '#FF6FB5', 'acento-forte': '#B0005E', positivo: '#3DDC84', atencao: '#FFC53D', negativo: '#FF5A4E', 'sem-dado': '#C4BFD4', 'sobre-acento': '#111111',
          sombra: '4px 4px 0 #111111', sombraElev: '7px 7px 0 #111111' },
        dark: { fundo: '#14121B', superficie: '#221E2E', 'superficie-elev': '#2D2840', texto: '#F5F2FF', 'texto-suave': '#BDB6D3', linha: '#F5F2FF', acento: '#FF7EBD', 'acento-forte': '#FFB3D8', positivo: '#38D27E', atencao: '#F7BC30', negativo: '#FF6B5E', 'sem-dado': '#8C86A3', 'sobre-acento': '#111111',
          sombra: '4px 4px 0 #000000', sombraElev: '6px 6px 0 #FF7EBD' }
      }
    },
    d: {
      id: '1d', name: 'Órbita', idea: 'Painel noturno em camadas: o que importa agora flutua mais perto de você e acende; o resto recua para o escuro.',
      defTheme: 'dark', fd: "'Geist', system-ui, sans-serif", fb: "'Geist Mono', ui-monospace, monospace",
      fonts: 'Geist (títulos e texto, -0,03em nos grandes) + Geist Mono (números tabulares, códigos)',
      radius: '8 / 14 / 20px — mais raio quanto mais alta a camada', spacing: 'base 4px · 12–16–24 entre camadas', shadowNote: 'Escuro: realce interno de 1px no topo + sombra profunda + halo violeta no card da vez. Claro: sombra dupla e difusa, tingida de violeta.',
      themeNote: { light: 'Claro = porcelana: cinza-azulado frio, camadas brancas, violeta profundo.', dark: 'Escuro = quase-preto azulado, três níveis de superfície, violeta elétrico com halo.' },
      glyphs: { pendente: '○', parcial: '◑', feito: '✓' }, labels: { pendente: 'Pendente', parcial: 'Parcial', feito: 'Feito' },
      tabShort: ['Hoje', 'Semana', 'Edital', 'Desemp.', 'Provas'],
      type: [['Display', 36, 1.05, 600, 'd', 'Boa tarde'], ['Número', 26, 1, 600, 'b', '15,5'], ['Título', 16, 1.3, 600, 'd', 'Cadeia de custódia'], ['Texto', 14, 1.45, 400, 'd', 'Hashes SHA-256 · 30 questões'], ['Detalhe', 12, 1.4, 400, 'd', 'Revisão D+7'], ['Mono', 11, 1.3, 500, 'b', 'FOR-02 · 14:00']],
      tokens: {
        light: { fundo: '#ECEEF4', superficie: '#F7F8FB', 'superficie-elev': '#FFFFFF', texto: '#0C0E16', 'texto-suave': '#4E5468', linha: '#D6DAE4', acento: '#5B3FE0', 'acento-forte': '#3B22B0', positivo: '#0E7A52', atencao: '#8F5A00', negativo: '#C21F4A', 'sem-dado': '#656B80', 'sobre-acento': '#FFFFFF',
          sombra: '0 1px 2px rgba(12,14,22,.06), 0 6px 16px -6px rgba(12,14,22,.10)', sombraElev: '0 2px 4px rgba(12,14,22,.06), 0 22px 44px -14px rgba(59,34,176,.32)' },
        dark: { fundo: '#07080C', superficie: '#0F1118', 'superficie-elev': '#171A24', texto: '#EEF0F7', 'texto-suave': '#9AA0B4', linha: '#252A38', acento: '#8B7CFF', 'acento-forte': '#B9AEFF', positivo: '#46E0A0', atencao: '#FFC15E', negativo: '#FF6B8A', 'sem-dado': '#7C8298', 'sobre-acento': '#0B0820',
          sombra: 'inset 0 1px 0 rgba(255,255,255,.05), 0 10px 28px -12px rgba(0,0,0,.8)', sombraElev: 'inset 0 1px 0 rgba(255,255,255,.09), 0 0 0 1px rgba(139,124,255,.45), 0 24px 60px -16px rgba(139,124,255,.35)' }
      }
    },
    e: {"id": "2e", "name": "Lousa", "idea": "Inspirada na Seneca: fundo claro, um azul amigável e uma única ação principal por bloco. Leve, direta e encorajadora.", "defTheme": "light", "fd": "'Plus Jakarta Sans', system-ui, sans-serif", "fb": "'Plus Jakarta Sans', system-ui, sans-serif", "fonts": "Plus Jakarta Sans (tudo, 800 nos títulos, números tabulares)", "radius": "12 / 18 / 999px — cards macios, botões em pílula", "spacing": "base 8px · 16–24 entre blocos", "shadowNote": "Sombra suave e curta; o bloco principal é azul chapado, sem sombra.", "themeNote": {"light": "Claro = branco azulado, azul vivo, tons pastel por disciplina.", "dark": "Escuro = azul-noite, azul claro como acento."}, "glyphs": {"pendente": "○", "parcial": "◐", "feito": "✓"}, "labels": {"pendente": "Pendente", "parcial": "Parcial", "feito": "Feito"}, "tabShort": ["Hoje", "Semana", "Edital", "Desemp.", "Provas"], "type": [], "tokens": {"light": {"fundo": "#F3F6FC", "superficie": "#FFFFFF", "superficie-elev": "#FFFFFF", "texto": "#0F1E3D", "texto-suave": "#4B5A75", "linha": "#DDE4F0", "acento": "#2459E0", "acento-forte": "#1A3FA8", "positivo": "#157A3B", "atencao": "#985B00", "negativo": "#C9262C", "sem-dado": "#5F6B82", "sobre-acento": "#FFFFFF", "sombra": "0 1px 2px rgba(15,30,61,.05), 0 4px 14px rgba(15,30,61,.06)", "sombraElev": "0 10px 30px -10px rgba(36,89,224,.45)"}, "dark": {"fundo": "#0B1220", "superficie": "#111A2E", "superficie-elev": "#17223A", "texto": "#EAF0FB", "texto-suave": "#A3B2CC", "linha": "#26334F", "acento": "#7AA7FF", "acento-forte": "#B4CDFF", "positivo": "#4ADE80", "atencao": "#FBBF24", "negativo": "#FF8A8A", "sem-dado": "#8D9AB3", "sobre-acento": "#0B1220", "sombra": "0 1px 0 rgba(255,255,255,.04)", "sombraElev": "0 10px 30px -10px rgba(0,0,0,.7)"}}},
    f: {"id": "2f", "name": "Folha", "idea": "Inspirada no Things 3: quase sem cards, só espaço em branco, fios finos e círculos de marcar. A hierarquia vem do texto.", "defTheme": "light", "fd": "'Inter', system-ui, sans-serif", "fb": "'Inter', system-ui, sans-serif", "fonts": "Inter (títulos 700, texto 400, números tabulares)", "radius": "8px só em destaques · círculos de 22px para marcar", "spacing": "base 4px · grupos separados por 28px de vazio", "shadowNote": "Nenhuma sombra na lista. Só a linha da vez ganha um fundo azul bem claro.", "themeNote": {"light": "Claro = papel branco, cinzas neutros, azul de sistema e estrela amarela para Hoje.", "dark": "Escuro = grafite do sistema, azul mais claro."}, "glyphs": {"pendente": "", "parcial": "–", "feito": "✓"}, "labels": {"pendente": "Pendente", "parcial": "Parcial", "feito": "Feito"}, "tabShort": ["Hoje", "Semana", "Edital", "Desemp.", "Provas"], "type": [], "tokens": {"light": {"fundo": "#FFFFFF", "superficie": "#F6F6F8", "superficie-elev": "#FFFFFF", "texto": "#1C1C1E", "texto-suave": "#5F5F65", "linha": "#E6E6EB", "acento": "#1F63D6", "acento-forte": "#154AA6", "positivo": "#1D7A43", "atencao": "#985B00", "negativo": "#C42B2B", "sem-dado": "#66666C", "sobre-acento": "#FFFFFF", "sombra": "none", "sombraElev": "0 1px 3px rgba(0,0,0,.08)"}, "dark": {"fundo": "#1C1C1E", "superficie": "#232326", "superficie-elev": "#2C2C2F", "texto": "#F2F2F7", "texto-suave": "#AEAEB4", "linha": "#3A3A3D", "acento": "#6AA4FF", "acento-forte": "#A8C9FF", "positivo": "#5ED38A", "atencao": "#F5C04A", "negativo": "#FF8A80", "sem-dado": "#9A9AA0", "sobre-acento": "#111113", "sombra": "none", "sombraElev": "0 1px 3px rgba(0,0,0,.5)"}}},
    g: {"id": "2g", "name": "Ponto", "idea": "Inspirada na Brilliant e na Khan Academy: fundo quente, um coral de destaque e progresso desenhado com pontos e anéis geométricos.", "defTheme": "light", "fd": "'Figtree', system-ui, sans-serif", "fb": "'Figtree', system-ui, sans-serif", "fonts": "Figtree (títulos 700–800, números grandes)", "radius": "16 / 24px — formas geométricas, anéis e pontos", "spacing": "base 8px · respiro generoso", "shadowNote": "Contorno de 1px quente em vez de sombra; o card principal ganha sombra difusa coral.", "themeNote": {"light": "Claro = papel quente, coral como cor de ação.", "dark": "Escuro = marrom quase preto, coral luminoso."}, "glyphs": {"pendente": "○", "parcial": "◐", "feito": "●"}, "labels": {"pendente": "Pendente", "parcial": "Parcial", "feito": "Feito"}, "tabShort": ["Hoje", "Semana", "Edital", "Desemp.", "Provas"], "type": [], "tokens": {"light": {"fundo": "#FBF8F4", "superficie": "#FFFFFF", "superficie-elev": "#FFFFFF", "texto": "#1B1714", "texto-suave": "#5C554D", "linha": "#ECE4DA", "acento": "#C9431D", "acento-forte": "#962F12", "positivo": "#1F7547", "atencao": "#8E5A00", "negativo": "#B8233A", "sem-dado": "#6A635B", "sobre-acento": "#FFFFFF", "sombra": "none", "sombraElev": "0 18px 40px -18px rgba(201,67,29,.45)"}, "dark": {"fundo": "#151311", "superficie": "#1D1A17", "superficie-elev": "#26221E", "texto": "#F5EFE8", "texto-suave": "#B5ACA2", "linha": "#36302A", "acento": "#FF8A63", "acento-forte": "#FFB89E", "positivo": "#5FD394", "atencao": "#F7C15A", "negativo": "#FF8C9C", "sem-dado": "#978E85", "sobre-acento": "#1B1714", "sombra": "none", "sombraElev": "0 18px 40px -18px rgba(255,138,99,.35)"}}},
    h: {"id": "2h", "name": "Vazio", "idea": "Inspirada nos apps de flashcards minimalistas: monocromático, uma coisa por vez em destaque, cor só para estado.", "defTheme": "light", "fd": "'Instrument Sans', system-ui, sans-serif", "fb": "'JetBrains Mono', ui-monospace, monospace", "fonts": "Instrument Sans (texto e títulos) + JetBrains Mono (números e códigos)", "radius": "10px · botões pretos retangulares", "spacing": "base 8px · muito espaço vazio no topo", "shadowNote": "Sem sombras. Preto e branco; verde, âmbar e vermelho só aparecem para estado.", "themeNote": {"light": "Claro = branco e preto puros.", "dark": "Escuro = inversão exata."}, "glyphs": {"pendente": "○", "parcial": "◐", "feito": "✓"}, "labels": {"pendente": "Pendente", "parcial": "Parcial", "feito": "Feito"}, "tabShort": ["Hoje", "Semana", "Edital", "Desemp.", "Provas"], "type": [], "tokens": {"light": {"fundo": "#FAFAFA", "superficie": "#FFFFFF", "superficie-elev": "#FFFFFF", "texto": "#0A0A0A", "texto-suave": "#5E5E5E", "linha": "#EAEAEA", "acento": "#0A0A0A", "acento-forte": "#000000", "positivo": "#24704A", "atencao": "#8A5A00", "negativo": "#B42318", "sem-dado": "#6B6B6B", "sobre-acento": "#FFFFFF", "sombra": "none", "sombraElev": "none"}, "dark": {"fundo": "#0A0A0A", "superficie": "#111111", "superficie-elev": "#181818", "texto": "#F4F4F4", "texto-suave": "#A3A3A3", "linha": "#262626", "acento": "#F4F4F4", "acento-forte": "#FFFFFF", "positivo": "#6EDB9C", "atencao": "#F2C14E", "negativo": "#FF8A7A", "sem-dado": "#8F8F8F", "sobre-acento": "#0A0A0A", "sombra": "none", "sombraElev": "none"}}}
  };

  function vals(key, comp) {
    var dir = dirs[key], props = comp.props || {};
    var theme = props.theme === 'light' || props.theme === 'dark' ? props.theme : dir.defTheme;
    var screen = props.screen || 'hoje', device = props.device || 'mobile';
    var T = dir.tokens[theme], rs = {};
    TOKENS.forEach(function (t) { rs['--' + t[0]] = T[t[0]]; });
    rs['--sombra'] = T.sombra; rs['--sombra-elev'] = T.sombraElev; rs['--f-d'] = dir.fd; rs['--f-b'] = dir.fb;
    rs.background = 'var(--fundo)'; rs.color = 'var(--texto)'; rs.fontFamily = dir.key === 'a' ? dir.fb : dir.fd;
    rs.width = '100%'; rs.minWidth = 0; rs.position = 'relative'; rs.WebkitFontSmoothing = 'antialiased';
    var stMap = (comp.state && comp.state.st) || {};
    var raw = D.cards.map(function (x) { return Object.assign({}, x, { st: stMap[x.id] || x.st }); });
    var curIdx = -1;
    for (var i = 2; i < raw.length; i++) if (raw[i].st !== 'feito') { curIdx = i; break; }
    if (curIdx < 0) for (var j = 0; j < raw.length; j++) if (raw[j].st !== 'feito') { curIdx = j; break; }
    var doneMin = 0, totMin = 0, pend = 0;
    var cards = raw.map(function (x, i) {
      var s = x.st, done = s === 'feito', cur = i === curIdx;
      totMin += x.dur; doneMin += done ? x.dur : s === 'parcial' ? x.dur / 2 : 0; if (!done) pend++;
      var end = x.time.split(':'); var em = (+end[0]) * 60 + (+end[1]) + x.dur;
      return Object.assign({}, x, {
        n: pad(i + 1), label: dir.labels[s], glyph: dir.glyphs[s], color: SC[s], tint: mix(SC[s], 16), solid: SC[s],
        fillBg: done ? 'var(--positivo)' : s === 'parcial' ? 'var(--atencao)' : 'var(--superficie-elev)', fillFg: s === 'pendente' ? 'var(--texto)' : 'var(--sobre-acento)',
        dur: hm(x.dur), end: pad(Math.floor(em / 60)) + ':' + pad(em % 60), isCur: cur, notCur: !cur, isDone: done,
        deco: done ? 'line-through' : 'none', titleColor: done ? 'var(--texto-suave)' : 'var(--texto)',
        bg: cur ? 'var(--superficie-elev)' : 'var(--superficie)', border: cur ? 'var(--acento)' : 'var(--linha)', shadow: cur ? 'var(--sombra-elev)' : 'var(--sombra)',
        next: dir.labels[NEXT[s]], aria: x.code + ' ' + x.title + ': ' + dir.labels[s] + '. Tocar para marcar como ' + dir.labels[NEXT[s]],
        toggle: function () { comp.setState(function (p) { var o = Object.assign({}, p.st || {}); o[x.id] = NEXT[s]; return { st: o }; }); }
      });
    });
    var periods = [];
    cards.forEach(function (c) {
      var p = periods[periods.length - 1];
      if (!p || p.name !== c.per) { p = { name: c.per, cards: [], rest: [], min: 0 }; periods.push(p); }
      p.cards.push(c); if (!c.isCur) p.rest.push(c); p.min += D.cards[+c.n - 1].dur;
    });
    periods.forEach(function (p) { p.total = hm(p.min); p.hasRest = p.rest.length > 0; });
    var cyD = 0, cyG = 0;
    var blocks = D.blocks.map(function (b) {
      var p = Math.round(b.done / b.goal * 100); cyD += b.done; cyG += b.goal;
      var c = p >= 100 ? 'var(--positivo)' : p >= 50 ? 'var(--acento)' : p > 0 ? 'var(--atencao)' : 'var(--sem-dado)';
      return Object.assign({}, b, { pct: p, pctTxt: p + '%', w: Math.min(p, 100) + '%', color: c, tint: mix(c, 18), over: p > 100, overTxt: '+' + (p - 100) + '%', doneTxt: b.done + '/' + b.goal, isZero: p === 0 });
    });
    var provas = D.provas.map(function (p, i) {
      var dl = p.dl.map(function (d) { return Object.assign({}, d, { label: UL[d.u], color: UC[d.u], tint: mix(UC[d.u], 15), isDone: d.u === 'feito', urgent: d.u === 'vencido' || d.u === 'breve', chipBg: (d.u === 'vencido' || d.u === 'breve') ? UC[d.u] : mix(UC[d.u], 22) });  });
      var worst = SEV.filter(function (s) { return p.dl.some(function (d) { return d.u === s; }); })[0];
      var nextAction = dl.filter(function (d) { return d.u === 'vencido' || d.u === 'breve'; });
      return Object.assign({}, p, {
        dl: dl, idx: pad(i + 1), daysTxt: p.days == null ? '—' : String(p.days), dTxt: p.days == null ? 'D-?' : 'D-' + p.days,
        urg: worst, urgLabel: UL[worst], urgColor: UC[worst], urgTint: mix(UC[worst], 15), isNext: i === 0, notNext: i !== 0,
        alert: nextAction.length ? nextAction.length + (nextAction.length > 1 ? ' prazos pedem ação' : ' prazo pede ação') : 'nenhuma ação pendente',
        barW: p.days == null ? '100%' : Math.max(4, Math.round(p.days / 160 * 100)) + '%'
      });
    });
    var discs = D.discs.map(function (d) {
      var b = band(d.p);
      return Object.assign({}, d, { pTxt: d.p == null ? '—' : d.p + '%', w: (d.p || 0) + '%', color: BC[b], tint: mix(BC[b], 18), band: BL[b], qTxt: d.q + ' q', none: d.p == null });
    });
    var weeks = D.weeks.map(function (w, i) {
      var cur = i === D.weeks.length - 1, hit = w[1] >= D.goal;
      var c = cur ? 'var(--acento)' : hit ? 'var(--positivo)' : 'var(--sem-dado)';
      return { k: w[0], h: w[1], hTxt: String(w[1]).replace('.', ','), hgt: Math.round(w[1] / 35 * 100) + '%', color: c, isCur: cur };
    });
    var topics = D.topics.map(function (t, i) { return Object.assign({}, t, { rank: i + 1, rankTxt: '#' + (i + 1), pTxt: t.p + '%', w: t.p + '%', color: BC[band(t.p)] }); });
    var tabsK = ['hoje', 'semana', 'edital', 'desempenho', 'provas'], tabsL = ['Hoje', 'Semana', 'Edital', 'Desempenho', 'Provas'];
    var tabs = tabsK.map(function (k, i) {
      var on = k === screen || (screen === 'estados' && i === 0);
      return { k: k, label: tabsL[i], short: dir.tabShort[i], key: 'F' + (i + 1), on: on, off: !on, aria: on ? 'page' : 'false',
        fg: on ? 'var(--sobre-acento)' : 'var(--texto-suave)', bg: on ? 'var(--acento)' : 'transparent', line: on ? 'var(--acento)' : 'transparent' };
    });
    var hp = Math.round(D.hours / D.goal * 100);
    return {
      rootStyle: rs, isDark: theme === 'dark', isLight: theme === 'light', theme: theme,
      isHoje: screen === 'hoje' && device !== 'desktop', isHojeD: screen === 'hoje' && device === 'desktop', isProvas: screen === 'provas', isPerf: screen === 'desempenho', isEstados: screen === 'estados',
      date: D.date, dateShort: D.dateShort, weekday: D.weekday, dayNum: D.dayNum, monthYear: D.monthYear, now: D.now, edition: D.edition,
      rev: D.rev, revTxt: pad(D.rev), revDetail: D.revDetail, hours: String(D.hours).replace('.', ','), goal: String(D.goal), hoursPct: hp + '%', hoursW: hp + '%', hoursLeft: String(D.goal - D.hours).replace('.', ',') + ' h',
      days: String(D.days), nextExam: provas[0].name, nextExamDate: provas[0].date,
      cards: cards, cur: cards[curIdx] || cards[0], periods: periods, pendCount: String(pend), cardCount: String(cards.length),
      planDoneTxt: hm(Math.round(doneMin)), planTotalTxt: hm(totMin), planW: Math.round(doneMin / totMin * 100) + '%', planPct: Math.round(doneMin / totMin * 100) + '%',
      blocks: blocks, cycleTxt: cyD + '/' + cyG, cyclePct: Math.round(cyD / cyG * 100) + '%', cycleW: Math.round(cyD / cyG * 100) + '%',
      provas: provas, provasNext: provas[0], provasRest: provas.slice(1),
      urgLegend: ['vencido', 'breve', 'emdia', 'feito', 'semdado'].map(function (u) { return { label: UL[u], color: UC[u], tint: mix(UC[u], 15) }; }),
      bandLegend: [['bom', '≥ 75%'], ['medio', '60–74%'], ['ruim', '< 60%'], ['semdado', 'sem dado']].map(function (b) { return { label: b[1], color: BC[b[0]], tint: mix(BC[b[0]], 18) }; }),
      discs: discs, weeks: weeks, topics: topics, totals: D.totals, metaPos: Math.round(D.goal / 35 * 100) + '%', tabs: tabs
    };
  }

  Object.keys(dirs).forEach(function (k) { dirs[k].key = k; });
  window.Papiro = { data: D, dirs: dirs, tokens: TOKENS, vals: vals, mix: mix };
})();
