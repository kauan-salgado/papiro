/**
 * Contrato das rotas do Mentor (Fatia 1), como o front as consome. Datas
 * chegam como YYYY-MM-DD (ou ISO com hora, de que so os 10 primeiros
 * caracteres importam): o front nunca passa uma data de calendario por `new
 * Date(iso)`, que deslocaria um dia em fuso negativo.
 */
export type Periodo = 'manha' | 'tarde' | 'noite';
export type StatusCard = 'pendente' | 'parcial' | 'feito';
export type TipoBloco = 'especifico' | 'basico' | 'simulado';

export type PlanoCard = {
  readonly id: number;
  readonly data: string;
  readonly ordem: number;
  readonly periodo: Periodo;
  readonly blocoCodigo: string | null;
  readonly titulo: string;
  readonly detalhe: string | null;
  readonly minutos: number;
  readonly status: StatusCard;
  readonly link: string | null;
};

export type BlocoProgresso = {
  readonly codigo: string;
  readonly nome: string;
  readonly tipo: TipoBloco;
  readonly metaMin: number;
  readonly feitoMin: number;
};

export type CicloResumo = {
  /** Numero da volta atual. */
  readonly volta: number;
  readonly blocos: readonly BlocoProgresso[];
  /** Proximo bloco aberto de cada tipo (manha = especifico, tarde = basico), ou null se fechou. */
  readonly proximo: Readonly<Record<TipoBloco, string | null>>;
};

export type StatusProva = 'agendada' | 'inscrito' | 'realizada' | 'desistiu';

export type ProvaResumo = {
  readonly id: number;
  readonly nome: string;
  readonly banca: string | null;
  readonly dataProva: string | null;
  readonly status: StatusProva;
};

/** GET /hoje */
export type Hoje = {
  readonly data: string;
  readonly cards: readonly PlanoCard[];
  /** Null quando ainda nao ha volta de ciclo aberta. */
  readonly ciclo: CicloResumo | null;
  /** Quantidade de revisoes com dataPrevista <= hoje e sem resultado. */
  readonly revisoesVencidas: number;
  readonly semana: { readonly minutos: number; readonly metaMinutos: number };
  readonly proximasProvas: readonly ProvaResumo[];
};

/** Um item de GET /plano?de=&ate= (dias sem card podem vir ausentes). */
export type DiaDoPlano = {
  readonly data: string;
  readonly cards: readonly PlanoCard[];
};

export type TipoPrazo =
  | 'inscricao'
  | 'isencao'
  | 'pagamento'
  | 'documentos'
  | 'local'
  | 'resultado'
  | 'outro';

export type PrazoProva = {
  readonly id: number;
  readonly provaId: number;
  readonly tipo: TipoPrazo;
  readonly descricao: string | null;
  readonly data: string;
  readonly feito: boolean;
};

/** Um item de GET /provas. */
export type Prova = ProvaResumo & {
  readonly local: string | null;
  readonly observacoes: string | null;
  readonly prazos: readonly PrazoProva[];
};

export const ROTULO_PERIODO: Readonly<Record<Periodo, string>> = {
  manha: 'Manhã',
  tarde: 'Tarde',
  noite: 'Noite',
};

export const ROTULO_STATUS_CARD: Readonly<Record<StatusCard, string>> = {
  pendente: 'Pendente',
  parcial: 'Parcial',
  feito: 'Feito',
};

export const ROTULO_STATUS_PROVA: Readonly<Record<StatusProva, string>> = {
  agendada: 'agendada',
  inscrito: 'inscrito',
  realizada: 'realizada',
  desistiu: 'desistiu',
};

export const ROTULO_PRAZO: Readonly<Record<TipoPrazo, string>> = {
  inscricao: 'Inscrição',
  isencao: 'Isenção',
  pagamento: 'Pagamento',
  documentos: 'Documentos',
  local: 'Local de prova',
  resultado: 'Resultado',
  outro: 'Outro',
};
