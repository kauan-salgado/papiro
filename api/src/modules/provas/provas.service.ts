import { NaoEncontradoError } from '../../http/erros.js';
import { diasEntre, formatarDataISO, paraDataDoBanco } from '../../lib/datas.js';
import { prisma } from '../../lib/prisma.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type { AtualizarPrazo, AtualizarProva, CriarPrazo, CriarProva } from './provas.schema.js';

/** Fora do `as const`: o Prisma nao aceita array readonly em orderBy. */
const ORDEM_DOS_PRAZOS: Prisma.PrazoProvaOrderByWithRelationInput[] = [
  { data: 'asc' },
  { id: 'asc' },
];

const SELECAO_DA_PROVA = {
  id: true,
  nome: true,
  banca: true,
  dataProva: true,
  status: true,
  local: true,
  observacoes: true,
  prazos: {
    orderBy: ORDEM_DOS_PRAZOS,
    select: { id: true, provaId: true, tipo: true, descricao: true, data: true, feito: true },
  },
} as const;

type PrazoDoBanco = { data: Date };
type ProvaDoBanco = { dataProva: Date | null; prazos: PrazoDoBanco[] };

function prazoParaDTO<T extends PrazoDoBanco>(prazo: T) {
  return { ...prazo, data: formatarDataISO(prazo.data) };
}

function provaParaDTO<T extends ProvaDoBanco>(prova: T) {
  return {
    ...prova,
    dataProva: prova.dataProva ? formatarDataISO(prova.dataProva) : null,
    prazos: prova.prazos.map(prazoParaDTO),
  };
}

function dataOpcional(valor: string | null | undefined) {
  if (valor === undefined) {
    return undefined;
  }

  return valor === null ? null : paraDataDoBanco(valor);
}

/** Ordenadas por data da prova; sem data vao para o fim. */
export async function listarProvas(usuarioId: number) {
  const provas = await prisma.prova.findMany({
    where: { usuarioId },
    orderBy: [{ dataProva: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }],
    select: SELECAO_DA_PROVA,
  });

  return provas.map(provaParaDTO);
}

/** As proximas provas ainda em jogo, com a contagem regressiva. */
export async function proximasProvas(usuarioId: number, hoje: string, quantidade: number) {
  const provas = await prisma.prova.findMany({
    where: {
      usuarioId,
      status: { in: ['agendada', 'inscrito'] },
      dataProva: { gte: paraDataDoBanco(hoje) },
    },
    orderBy: [{ dataProva: 'asc' }, { id: 'asc' }],
    take: quantidade,
    select: SELECAO_DA_PROVA,
  });

  return provas.map((prova) => {
    const dto = provaParaDTO(prova);
    return { ...dto, diasRestantes: dto.dataProva ? diasEntre(hoje, dto.dataProva) : null };
  });
}

export async function criarProva(dados: CriarProva, usuarioId: number) {
  const prova = await prisma.prova.create({
    data: {
      usuarioId,
      nome: dados.nome,
      banca: dados.banca ?? null,
      dataProva: dataOpcional(dados.dataProva) ?? null,
      ...(dados.status && { status: dados.status }),
      local: dados.local ?? null,
      observacoes: dados.observacoes ?? null,
    },
    select: SELECAO_DA_PROVA,
  });

  return provaParaDTO(prova);
}

async function garantirProva(id: number, usuarioId: number): Promise<void> {
  const existe = await prisma.prova.count({ where: { id, usuarioId } });

  if (existe === 0) {
    throw new NaoEncontradoError('Prova', id);
  }
}

export async function atualizarProva(id: number, dados: AtualizarProva, usuarioId: number) {
  await garantirProva(id, usuarioId);

  const prova = await prisma.prova.update({
    where: { id },
    data: { ...dados, dataProva: dataOpcional(dados.dataProva) },
    select: SELECAO_DA_PROVA,
  });

  return provaParaDTO(prova);
}

const SELECAO_DO_PRAZO = SELECAO_DA_PROVA.prazos.select;

export async function criarPrazo(provaId: number, dados: CriarPrazo, usuarioId: number) {
  await garantirProva(provaId, usuarioId);

  const prazo = await prisma.prazoProva.create({
    data: {
      provaId,
      tipo: dados.tipo,
      descricao: dados.descricao ?? null,
      data: paraDataDoBanco(dados.data),
      feito: dados.feito ?? false,
    },
    select: SELECAO_DO_PRAZO,
  });

  return prazoParaDTO(prazo);
}

export async function atualizarPrazo(id: number, dados: AtualizarPrazo, usuarioId: number) {
  const existe = await prisma.prazoProva.count({ where: { id, prova: { usuarioId } } });

  if (existe === 0) {
    throw new NaoEncontradoError('Prazo', id);
  }

  const prazo = await prisma.prazoProva.update({
    where: { id },
    data: { ...dados, ...(dados.data && { data: paraDataDoBanco(dados.data) }) },
    select: SELECAO_DO_PRAZO,
  });

  return prazoParaDTO(prazo);
}
