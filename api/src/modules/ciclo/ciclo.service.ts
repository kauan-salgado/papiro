import { NaoEncontradoError, RequisicaoInvalidaError } from '../../http/erros.js';
import { garantirDisciplinas } from '../../http/garantias.js';
import { filtroSessao } from '../../http/posse.js';
import { formatarDataISO, hojeNoFuso, paraDataDoBanco } from '../../lib/datas.js';
import { prisma } from '../../lib/prisma.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type { AbrirVolta } from './ciclo.schema.js';
import { calcularProgresso, type SomaDeSessoes } from './ciclo.regras.js';

/** Fora do `as const`: o Prisma nao aceita array readonly em orderBy. */
const ORDEM_DOS_BLOCOS: Prisma.CicloBlocoOrderByWithRelationInput[] = [
  { ordem: 'asc' },
  { id: 'asc' },
];

const SELECAO_DA_VOLTA = {
  id: true,
  numero: true,
  inicio: true,
  motivoAjuste: true,
  concluidaEm: true,
  blocos: {
    orderBy: ORDEM_DOS_BLOCOS,
    select: {
      id: true,
      codigo: true,
      nome: true,
      tipo: true,
      metaMinutos: true,
      foco: true,
      ordem: true,
      disciplinas: { select: { disciplina: { select: { id: true, nome: true } } } },
    },
  },
} as const;

/** SUM de minutos desde o inicio da volta, agrupado pelo que decide o bloco. */
async function somarSessoesDesde(usuarioId: number, inicio: Date): Promise<SomaDeSessoes[]> {
  const grupos = await prisma.sessaoEstudo.groupBy({
    by: ['disciplinaId', 'tipoEstudo', 'simuladoId'],
    where: { ...filtroSessao(usuarioId), data: { gte: inicio } },
    _sum: { tempoMinutos: true },
  });

  return grupos.map((g) => ({
    disciplinaId: g.disciplinaId,
    ehRevisao: g.tipoEstudo === 'Revisao',
    temSimulado: g.simuladoId !== null,
    minutos: g._sum.tempoMinutos ?? 0,
  }));
}

/** Volta atual (a de maior numero) com o progresso de cada bloco, ou null. */
export async function progressoDoCiclo(usuarioId: number) {
  const volta = await prisma.cicloVolta.findFirst({
    where: { usuarioId },
    orderBy: { numero: 'desc' },
    select: SELECAO_DA_VOLTA,
  });

  if (!volta) {
    return null;
  }

  const blocos = volta.blocos.map((b) => ({
    ...b,
    disciplinas: b.disciplinas.map((d) => d.disciplina),
    disciplinaIds: b.disciplinas.map((d) => d.disciplina.id),
  }));
  const calculo = calcularProgresso(blocos, await somarSessoesDesde(usuarioId, volta.inicio));

  return {
    volta: {
      id: volta.id,
      numero: volta.numero,
      inicio: formatarDataISO(volta.inicio),
      motivoAjuste: volta.motivoAjuste,
      concluidaEm: volta.concluidaEm ? formatarDataISO(volta.concluidaEm) : null,
    },
    blocos: blocos.map((b, i) => ({
      id: b.id,
      codigo: b.codigo,
      nome: b.nome,
      tipo: b.tipo,
      foco: b.foco,
      ordem: b.ordem,
      disciplinas: b.disciplinas,
      metaMin: calculo.blocos[i]?.metaMin ?? b.metaMinutos,
      feitoMin: calculo.blocos[i]?.feitoMin ?? 0,
      restanteMin: calculo.blocos[i]?.restanteMin ?? b.metaMinutos,
    })),
    proximo: calculo.proximo,
    voltaConcluida: calculo.voltaConcluida,
    foraDoCicloMin: calculo.foraDoCicloMin,
  };
}

/** Abre a proxima volta e fecha a anterior no dia em que a nova comeca. */
export async function abrirVolta(dados: AbrirVolta, usuarioId: number) {
  await garantirDisciplinas(
    dados.blocos.flatMap((b) => b.disciplinaIds),
    usuarioId,
  );

  const inicio = dados.inicio ?? hojeNoFuso();

  await prisma.$transaction(async (tx) => {
    const anterior = await tx.cicloVolta.findFirst({
      where: { usuarioId },
      orderBy: { numero: 'desc' },
      select: { id: true, numero: true, inicio: true, concluidaEm: true },
    });

    if (anterior && formatarDataISO(anterior.inicio) > inicio) {
      throw new RequisicaoInvalidaError(
        `A volta nova nao pode comecar antes da volta ${anterior.numero} (${formatarDataISO(anterior.inicio)}).`,
      );
    }

    if (anterior && !anterior.concluidaEm) {
      await tx.cicloVolta.update({
        where: { id: anterior.id },
        data: { concluidaEm: paraDataDoBanco(inicio) },
      });
    }

    await tx.cicloVolta.create({
      data: {
        usuarioId,
        numero: (anterior?.numero ?? 0) + 1,
        inicio: paraDataDoBanco(inicio),
        motivoAjuste: dados.motivoAjuste ?? null,
        blocos: {
          create: dados.blocos.map((b, ordem) => ({
            codigo: b.codigo,
            nome: b.nome,
            tipo: b.tipo,
            metaMinutos: b.metaMinutos,
            foco: b.foco ?? null,
            ordem,
            disciplinas: { create: b.disciplinaIds.map((disciplinaId) => ({ disciplinaId })) },
          })),
        },
      },
    });
  });

  const progresso = await progressoDoCiclo(usuarioId);

  if (!progresso) {
    throw new NaoEncontradoError('Volta do ciclo', 'recem-criada');
  }

  return progresso;
}
