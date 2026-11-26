import { diasEntre, somarDias } from '../../../lib/datas.js';

/**
 * DADOS DE EXEMPLO das telas do Mentor (Hoje, Semana, Provas): ciclo, erros,
 * lotes, provas e plano. Tudo inventado — nenhuma linha vem do estudo de
 * alguem. As datas sao relativas ao dia em que o seed roda, para a vitrine
 * abrir com "hoje" preenchido.
 */

type TipoBloco = 'especifico' | 'basico' | 'simulado';
type Confianca = 'certeza' | 'duvida' | 'chute';
type TipoErro = 'conceito' | 'pegadinha' | 'leitura' | 'chute' | 'esquecimento' | 'acerto_fragil';
type Periodo = 'manha' | 'tarde' | 'noite';
type StatusCard = 'pendente' | 'parcial' | 'feito';

export type BlocoDemo = {
  readonly codigo: string;
  readonly nome: string;
  readonly tipo: TipoBloco;
  readonly metaMinutos: number;
  readonly foco: string;
  /** Nomes de disciplina do edital de exemplo de pericia. */
  readonly disciplinas: readonly string[];
};

export type RevisaoDemo = {
  readonly dataPrevista: string;
  readonly resultado: 'acertou' | null;
};

export type ErroDemo = {
  readonly codigo: string;
  readonly disciplina: string;
  readonly tema: string;
  readonly tipoErro: TipoErro;
  readonly confianca: Confianca;
  readonly explicacao: string;
  readonly data: string;
  readonly revisoes: readonly RevisaoDemo[];
};

export type LoteDemo = {
  readonly data: string;
  readonly disciplina: string;
  readonly tema: string;
  readonly linhas: readonly { readonly confianca: Confianca; readonly acertos: number; readonly total: number }[];
};

export type ProvaDemo = {
  readonly nome: string;
  readonly banca: string;
  readonly dataProva: string;
  readonly status: 'agendada' | 'inscrito' | 'realizada';
  readonly local: string | null;
  readonly prazos: readonly {
    readonly tipo: 'inscricao' | 'isencao' | 'pagamento' | 'local' | 'resultado';
    readonly descricao: string;
    readonly data: string;
    readonly feito: boolean;
  }[];
};

export type CardDemo = {
  readonly data: string;
  readonly ordem: number;
  readonly periodo: Periodo;
  readonly blocoCodigo: string | null;
  readonly titulo: string;
  readonly detalhe: string;
  readonly minutos: number;
  readonly status: StatusCard;
};

export type MentorDemo = {
  readonly inicioDaVolta: string;
  readonly blocos: readonly BlocoDemo[];
  readonly erros: readonly ErroDemo[];
  readonly lotes: readonly LoteDemo[];
  readonly provas: readonly ProvaDemo[];
  readonly cards: readonly CardDemo[];
};

export const FONTE_DEMO = 'Caderno de exemplo';
export const BANCA_DEMO = 'Banca Alfa';

const DIAS_DA_VOLTA = 9;
const DIAS_DE_PLANO_PARA_TRAS = 7;
/** A vitrine nao e semeada todo dia: o plano precisa durar meses. */
const DIAS_DE_PLANO_PARA_FRENTE = 180;
const ESCADA_DE_REVISAO = [1, 3, 7, 14, 30] as const;

const BLOCOS: readonly BlocoDemo[] = [
  {
    codigo: 'SEG',
    nome: 'Segurança e Forense',
    tipo: 'especifico',
    metaMinutos: 480,
    foco: 'Criptografia e cadeia de custódia',
    disciplinas: ['Segurança da Informação', 'Forense Computacional'],
  },
  {
    codigo: 'RED',
    nome: 'Redes e Sistemas',
    tipo: 'especifico',
    metaMinutos: 360,
    foco: 'Camadas OSI e permissões',
    disciplinas: ['Redes de Computadores', 'Sistemas Operacionais'],
  },
  {
    codigo: 'BD',
    nome: 'Dados e Programação',
    tipo: 'especifico',
    metaMinutos: 300,
    foco: 'Índices e complexidade',
    disciplinas: ['Banco de Dados', 'Linguagens de Programação', 'Algoritmos e Estruturas de Dados'],
  },
  {
    codigo: 'FUN',
    nome: 'Fundamentos',
    tipo: 'basico',
    metaMinutos: 180,
    foco: 'Representação de dados',
    disciplinas: ['Fundamentos de Computação'],
  },
  { codigo: 'SIM', nome: 'Simulado', tipo: 'simulado', metaMinutos: 120, foco: 'Prova cronometrada', disciplinas: [] },
];

/** [dias atras, disciplina, tema, tipo, confianca, explicacao]. */
const ERROS: readonly (readonly [number, string, string, TipoErro, Confianca, string])[] = [
  [26, 'Segurança da Informação', 'Assinatura digital usa a chave privada de quem assina', 'conceito', 'certeza', 'Troquei o papel das chaves: cifrar para sigilo usa a pública do destinatário.'],
  [24, 'Redes de Computadores', 'Função da camada de transporte', 'conceito', 'duvida', 'Atribuí o roteamento à camada 4; ele é da camada de rede.'],
  [21, 'Forense Computacional', 'Hash confere integridade, não autoria', 'pegadinha', 'certeza', 'O item dizia "garante a autoria": linguagem absoluta.'],
  [19, 'Banco de Dados', 'Índice composto e prefixo mais à esquerda', 'esquecimento', 'duvida', 'A consulta filtrava só a segunda coluna do índice.'],
  [16, 'Sistemas Operacionais', 'Bit SUID em executáveis', 'conceito', 'certeza', 'Confundi SUID com sticky bit.'],
  [13, 'Segurança da Informação', 'IDS detecta, IPS bloqueia', 'leitura', 'duvida', 'Li "IPS" como "IDS" no enunciado.'],
  [11, 'Redes de Computadores', 'Faixas de endereços privados IPv4', 'chute', 'chute', 'Não sabia a faixa 172.16.0.0/12.'],
  [9, 'Forense Computacional', 'Ordem de volatilidade na coleta', 'acerto_fragil', 'duvida', 'Acertei por eliminação; memória vem antes de disco.'],
  [6, 'Algoritmos e Estruturas de Dados', 'Pior caso do quicksort', 'esquecimento', 'duvida', 'O pior caso é quadrático com pivô ruim.'],
  [4, 'Banco de Dados', 'Isolamento e leitura fantasma', 'conceito', 'certeza', 'Leitura fantasma só some no nível serializável.'],
  [2, 'Segurança da Informação', 'Certificado raiz é autoassinado', 'acerto_fragil', 'chute', 'Chutei certo; revisar cadeia de confiança.'],
  [1, 'Fundamentos de Computação', 'Complemento de dois', 'conceito', 'duvida', 'Errei o sinal ao converter o número negativo.'],
];

/** [dias atras, disciplina, tema, [certeza], [duvida], [chute]] com [acertos, total]. */
type Par = readonly [number, number];
const LOTES: readonly (readonly [number, string, string, Par, Par, Par])[] = [
  [25, 'Segurança da Informação', 'Criptografia', [14, 16], [5, 9], [1, 5]],
  [22, 'Redes de Computadores', 'Modelo OSI', [11, 14], [6, 10], [2, 6]],
  [18, 'Forense Computacional', 'Aquisição de dados', [17, 18], [4, 6], [1, 2]],
  [15, 'Banco de Dados', 'Índices e transações', [12, 15], [7, 11], [1, 4]],
  [12, 'Sistemas Operacionais', 'Permissões e processos', [15, 16], [5, 7], [2, 3]],
  [8, 'Segurança da Informação', 'Detecção de intrusão', [13, 15], [8, 11], [1, 4]],
  [5, 'Redes de Computadores', 'Endereçamento', [16, 18], [6, 8], [2, 4]],
  [2, 'Forense Computacional', 'Memória volátil', [18, 19], [7, 9], [1, 2]],
];

type ModeloDeCard = readonly [Periodo, string | null, string, string, number];

/** Segunda a sabado; domingo e descanso. Indice = dia da semana (0 = domingo). */
const SEMANA: readonly (readonly ModeloDeCard[])[] = [
  [],
  [
    ['manha', 'SEG', 'Criptografia: questões comentadas', '30 questões de chaves, hash e assinatura.', 120],
    ['tarde', 'FUN', 'Representação de dados', 'Teoria curta e 15 questões.', 60],
    ['noite', null, 'Revisão dos erros vencidos', 'Refazer os itens da fila, sem olhar a explicação.', 30],
  ],
  [
    ['manha', 'RED', 'Modelo OSI e TCP/IP', 'Mapa das camadas e 25 questões.', 120],
    ['tarde', 'BD', 'Índices e planos de consulta', 'Resumo de uma página e 20 questões.', 90],
  ],
  [
    ['manha', 'SEG', 'Cadeia de custódia', 'Leitura dirigida e 20 questões.', 120],
    ['tarde', 'RED', 'Permissões no Linux', 'SUID, SGID e sticky bit com exemplos.', 60],
    ['noite', null, 'Revisão dos erros vencidos', 'Refazer os itens da fila.', 30],
  ],
  [
    ['manha', 'BD', 'Transações e isolamento', 'Tabela de anomalias por nível.', 120],
    ['tarde', 'SEG', 'IDS, IPS e SIEM', '25 questões.', 90],
  ],
  [
    ['manha', 'RED', 'Endereçamento e sub-redes', 'Exercícios de máscara e 20 questões.', 120],
    ['tarde', 'FUN', 'Aritmética binária', '15 questões.', 60],
    ['noite', null, 'Revisão dos erros vencidos', 'Refazer os itens da fila.', 30],
  ],
  [
    ['manha', 'SIM', 'Simulado cronometrado', '60 itens em 2 horas, com marcação de confiança.', 120],
    ['tarde', null, 'Correção do simulado', 'Registrar erros e acertos frágeis.', 60],
  ],
];

function diaDaSemana(iso: string): number {
  return new Date(`${iso}T12:00:00Z`).getUTCDay();
}

function statusDoCard(data: string, hoje: string, ordem: number): StatusCard {
  const distancia = diasEntre(hoje, data);

  if (distancia > 0) return 'pendente';
  if (distancia === 0) return ordem === 0 ? 'feito' : 'pendente';
  // No passado, o ultimo card de alguns dias ficou pela metade: plano real falha.
  return ordem > 0 && diaDaSemana(data) % 3 === 0 ? 'parcial' : 'feito';
}

function gerarCards(hoje: string): CardDemo[] {
  const total = DIAS_DE_PLANO_PARA_TRAS + DIAS_DE_PLANO_PARA_FRENTE + 1;

  return Array.from({ length: total }, (_, i) => somarDias(hoje, i - DIAS_DE_PLANO_PARA_TRAS)).flatMap(
    (data) =>
      (SEMANA[diaDaSemana(data)] ?? []).map(
        ([periodo, blocoCodigo, titulo, detalhe, minutos], ordem): CardDemo => ({
          data,
          ordem,
          periodo,
          blocoCodigo,
          titulo,
          detalhe,
          minutos,
          status: statusDoCard(data, hoje, ordem),
        }),
      ),
  );
}

/** Um erro a cada tres fica com a revisao parada: a fila precisa ter o que mostrar. */
function gerarRevisoes(data: string, hoje: string, indice: number): RevisaoDemo[] {
  const parada = indice % 3 === 0;

  return ESCADA_DE_REVISAO.map((dias, degrau) => {
    const dataPrevista = somarDias(data, dias);
    const venceu = diasEntre(dataPrevista, hoje) > 0;
    const feita = venceu && !(parada && degrau >= 1);

    return { dataPrevista, resultado: feita ? 'acertou' : null };
  });
}

function gerarProvas(hoje: string): ProvaDemo[] {
  const em = (dias: number) => somarDias(hoje, dias);

  return [
    {
      nome: 'Perícia Criminal — Computação (exemplo)',
      banca: BANCA_DEMO,
      dataProva: em(45),
      status: 'inscrito',
      local: 'A divulgar',
      prazos: [
        { tipo: 'inscricao', descricao: 'Inscrição pelo site da banca', data: em(-20), feito: true },
        { tipo: 'pagamento', descricao: 'Boleto da taxa', data: em(-12), feito: true },
        { tipo: 'local', descricao: 'Consulta ao local de prova', data: em(38), feito: false },
      ],
    },
    {
      nome: 'Analista de Segurança da Informação (exemplo)',
      banca: 'Banca Beta',
      dataProva: em(80),
      status: 'agendada',
      local: null,
      prazos: [
        { tipo: 'isencao', descricao: 'Pedido de isenção da taxa', data: em(2), feito: false },
        { tipo: 'inscricao', descricao: 'Fim das inscrições', data: em(6), feito: false },
        { tipo: 'pagamento', descricao: 'Vencimento do boleto', data: em(9), feito: false },
      ],
    },
    {
      nome: 'Prova de treino (exemplo)',
      banca: 'Banca Gama',
      dataProva: em(-15),
      status: 'realizada',
      local: null,
      prazos: [{ tipo: 'resultado', descricao: 'Gabarito definitivo', data: em(4), feito: false }],
    },
  ];
}

/** Tudo que o seed de demonstracao grava nas tabelas do Mentor. */
export function gerarMentorDemo(hoje: string): MentorDemo {
  const erros = ERROS.map(([diasAtras, disciplina, tema, tipoErro, confianca, explicacao], indice): ErroDemo => {
    const data = somarDias(hoje, -diasAtras);

    return {
      codigo: `E${String(indice + 1).padStart(4, '0')}`,
      disciplina,
      tema,
      tipoErro,
      confianca,
      explicacao,
      data,
      revisoes: gerarRevisoes(data, hoje, indice),
    };
  });

  const lotes = LOTES.map(([diasAtras, disciplina, tema, certeza, duvida, chute]): LoteDemo => ({
    data: somarDias(hoje, -diasAtras),
    disciplina,
    tema,
    linhas: (
      [
        ['certeza', certeza],
        ['duvida', duvida],
        ['chute', chute],
      ] as const
    ).map(([confianca, [acertos, total]]) => ({ confianca, acertos, total })),
  }));

  return {
    inicioDaVolta: somarDias(hoje, -DIAS_DA_VOLTA),
    blocos: BLOCOS,
    erros,
    lotes,
    provas: gerarProvas(hoje),
    cards: gerarCards(hoje),
  };
}
