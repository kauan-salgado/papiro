import { NaoEncontradoError, RequisicaoInvalidaError } from '../../http/erros.js';
import { diasEntre, formatarDataISO, paraDataDoBanco, somarDias } from '../../lib/datas.js';
import { prisma } from '../../lib/prisma.js';
import type { StatusCard } from '../../generated/prisma/client.js';
import { DIAS_MAXIMOS_NO_INTERVALO, type SubstituirDia } from './plano.schema.js';

const SELECAO_DO_CARD = {
  id: true,
  data: true,
  ordem: true,
  periodo: true,
  blocoCodigo: true,
  titulo: true,
  detalhe: true,
  minutos: true,
  status: true,
  link: true,
} as const;

/** Manha, tarde, noite (ordem do enum no banco) e, dentro do periodo, a ordem dada. */
const ORDEM_DOS_CARDS = [{ periodo: 'asc' }, { ordem: 'asc' }, { id: 'asc' }] as const;

function paraDTO<T extends { data: Date }>(card: T) {
  return { ...card, data: formatarDataISO(card.data) };
}

export async function cardsDoDia(usuarioId: number, data: string) {
  const cards = await prisma.planoCard.findMany({
    where: { usuarioId, data: paraDataDoBanco(data) },
    orderBy: [...ORDEM_DOS_CARDS],
    select: SELECAO_DO_CARD,
  });

  return cards.map(paraDTO);
}

/** Todos os dias do intervalo, inclusive os vazios: a semana tem 7 colunas. */
export async function planoDoIntervalo(usuarioId: number, de: string, ate: string) {
  const dias = diasEntre(de, ate);

  if (dias < 0) {
    throw new RequisicaoInvalidaError('"de" precisa vir antes de "ate".');
  }

  if (dias >= DIAS_MAXIMOS_NO_INTERVALO) {
    throw new RequisicaoInvalidaError(`Intervalo de no maximo ${DIAS_MAXIMOS_NO_INTERVALO} dias.`);
  }

  const cards = await prisma.planoCard.findMany({
    where: { usuarioId, data: { gte: paraDataDoBanco(de), lte: paraDataDoBanco(ate) } },
    orderBy: [{ data: 'asc' }, ...ORDEM_DOS_CARDS],
    select: SELECAO_DO_CARD,
  });
  const dtos = cards.map(paraDTO);

  return Array.from({ length: dias + 1 }, (_, i) => {
    const data = somarDias(de, i);
    return { data, cards: dtos.filter((c) => c.data === data) };
  });
}

/** Troca o plano do dia inteiro de uma vez: a IA remonta, nao remenda. */
export async function substituirDia(usuarioId: number, data: string, dados: SubstituirDia) {
  const dia = paraDataDoBanco(data);

  await prisma.$transaction([
    prisma.planoCard.deleteMany({ where: { usuarioId, data: dia } }),
    prisma.planoCard.createMany({
      data: dados.cards.map((card, indice) => ({
        usuarioId,
        data: dia,
        ordem: card.ordem ?? indice,
        periodo: card.periodo,
        blocoCodigo: card.blocoCodigo ?? null,
        titulo: card.titulo,
        detalhe: card.detalhe ?? null,
        minutos: card.minutos,
        ...(card.status && { status: card.status }),
        link: card.link ?? null,
      })),
    }),
  ]);

  return cardsDoDia(usuarioId, data);
}

export async function mudarStatusDoCard(id: number, status: StatusCard, usuarioId: number) {
  const { count } = await prisma.planoCard.updateMany({ where: { id, usuarioId }, data: { status } });

  if (count === 0) {
    throw new NaoEncontradoError('Card', id);
  }

  const card = await prisma.planoCard.findUniqueOrThrow({ where: { id }, select: SELECAO_DO_CARD });
  return paraDTO(card);
}
