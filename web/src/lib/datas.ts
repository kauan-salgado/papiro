/**
 * Datas de calendario (YYYY-MM-DD) tratadas como dia, nao como instante.
 *
 * Toda conta passa por "numero do dia" em UTC: `new Date('2026-11-26')` e
 * meia-noite UTC, que no Brasil ainda e dia 25 — o classico erro de um dia.
 * Aqui o fuso nunca entra na conta; so `hojeLocal` le o relogio, e le no fuso
 * de quem esta segurando o celular.
 */
const MS_POR_DIA = 86_400_000;

const DIAS_DA_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

const DATA_ISO = /^(\d{4})-(\d{2})-(\d{2})/;

function partes(iso: string): [number, number, number] {
  const encontrado = DATA_ISO.exec(iso);

  if (!encontrado) {
    throw new Error(`Data invalida: ${iso}`);
  }

  return [Number(encontrado[1]), Number(encontrado[2]), Number(encontrado[3])];
}

function numeroDoDia(iso: string): number {
  const [ano, mes, dia] = partes(iso);
  return Date.UTC(ano, mes - 1, dia) / MS_POR_DIA;
}

function deNumeroDoDia(numero: number): string {
  return new Date(numero * MS_POR_DIA).toISOString().slice(0, 10);
}

/** Corta a hora de um ISO completo: '2026-11-26T12:00:00Z' -> '2026-11-26'. */
export function apenasData(iso: string): string {
  return deNumeroDoDia(numeroDoDia(iso));
}

/** Hoje no fuso do aparelho. */
export function hojeLocal(agora: Date = new Date()): string {
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${agora.getFullYear()}-${mes}-${dia}`;
}

export function somarDias(iso: string, dias: number): string {
  return deNumeroDoDia(numeroDoDia(iso) + dias);
}

/** Dias de `de` ate `ate`: positivo se `ate` esta no futuro. */
export function diasEntre(de: string, ate: string): number {
  return numeroDoDia(ate) - numeroDoDia(de);
}

function diaDaSemana(iso: string): number {
  // 1970-01-01 foi quinta-feira (4).
  return (((numeroDoDia(iso) + 4) % 7) + 7) % 7;
}

/** Segunda-feira da semana que contem `iso`. */
export function inicioDaSemana(iso: string): string {
  const deslocamento = (diaDaSemana(iso) + 6) % 7;
  return somarDias(iso, -deslocamento);
}

/** "quinta, 26 de novembro" */
export function formatarDiaPorExtenso(iso: string): string {
  const [, mes, dia] = partes(iso);
  return `${DIAS_DA_SEMANA[diaDaSemana(iso)]}, ${dia} de ${MESES[mes - 1]}`;
}

/** "qui" */
export function formatarDiaCurto(iso: string): string {
  return DIAS_CURTOS[diaDaSemana(iso)] as string;
}

/** "26/11" */
export function formatarDiaMes(iso: string): string {
  const [, mes, dia] = partes(iso);
  return `${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}`;
}

/** "hoje", "amanhã", "em 5 dias", "ontem", "há 3 dias". */
export function formatarDistancia(dias: number): string {
  if (dias === 0) return 'hoje';
  if (dias === 1) return 'amanhã';
  if (dias === -1) return 'ontem';
  return dias > 0 ? `em ${dias} dias` : `há ${-dias} dias`;
}
