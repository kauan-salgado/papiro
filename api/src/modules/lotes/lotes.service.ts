import { randomUUID } from 'node:crypto';
import { garantirDisciplinas } from '../../http/garantias.js';
import { formatarDataISO, hojeNoFuso, paraDataDoBanco } from '../../lib/datas.js';
import { prisma } from '../../lib/prisma.js';
import type { Confianca } from '../../generated/prisma/client.js';
import type { CriarLote, FiltrosDeCalibracao } from './lotes.schema.js';

/** Niveis que entram na calibracao; `nao_informado` fica de fora, como no mentor.py. */
const NIVEIS_CALIBRADOS = ['certeza', 'duvida', 'chute'] as const;

export function percentual(acertos: number, total: number): number {
  return total > 0 ? Math.round((1000 * acertos) / total) / 10 : 0;
}

/** Um lote vira uma linha por nivel de confianca, todas com o mesmo `grupo`. */
export async function registrarLote(dados: CriarLote, usuarioId: number) {
  if (dados.disciplinaId) {
    await garantirDisciplinas([dados.disciplinaId], usuarioId);
  }

  const grupo = randomUUID();
  const data = paraDataDoBanco(dados.data ?? hojeNoFuso());
  const niveis = Object.entries(dados.porConfianca) as [Confianca, { acertos: number; total: number }][];

  await prisma.loteQuestoes.createMany({
    data: niveis.map(([confianca, { acertos, total }]) => ({
      usuarioId,
      grupo,
      data,
      disciplinaId: dados.disciplinaId ?? null,
      banca: dados.banca,
      fonte: dados.fonte,
      tema: dados.tema ?? null,
      itemEdital: dados.itemEdital ?? null,
      confianca,
      acertos,
      total,
    })),
  });

  const linhas = await prisma.loteQuestoes.findMany({
    where: { grupo, usuarioId },
    orderBy: { id: 'asc' },
    select: { id: true, confianca: true, acertos: true, total: true },
  });

  return {
    grupo,
    data: formatarDataISO(data),
    disciplinaId: dados.disciplinaId ?? null,
    banca: dados.banca,
    fonte: dados.fonte,
    tema: dados.tema ?? null,
    itemEdital: dados.itemEdital ?? null,
    linhas,
  };
}

/** Lotes do usuario, mais recentes primeiro, com as linhas agrupadas. */
export async function listarLotes(usuarioId: number) {
  const linhas = await prisma.loteQuestoes.findMany({
    where: { usuarioId },
    orderBy: [{ data: 'desc' }, { id: 'asc' }],
    select: {
      id: true,
      grupo: true,
      data: true,
      disciplinaId: true,
      banca: true,
      fonte: true,
      tema: true,
      itemEdital: true,
      confianca: true,
      acertos: true,
      total: true,
    },
  });

  const porGrupo = new Map<string, ReturnType<typeof cabecalho>>();

  function cabecalho(linha: (typeof linhas)[number]) {
    return {
      grupo: linha.grupo,
      data: formatarDataISO(linha.data),
      disciplinaId: linha.disciplinaId,
      banca: linha.banca,
      fonte: linha.fonte,
      tema: linha.tema,
      itemEdital: linha.itemEdital,
      linhas: [] as { id: number; confianca: Confianca; acertos: number; total: number }[],
    };
  }

  for (const linha of linhas) {
    const lote = porGrupo.get(linha.grupo) ?? cabecalho(linha);
    lote.linhas.push({
      id: linha.id,
      confianca: linha.confianca,
      acertos: linha.acertos,
      total: linha.total,
    });
    porGrupo.set(linha.grupo, lote);
  }

  return [...porGrupo.values()];
}

/** % de acerto por nivel de confianca: SUM sobre a fact table, nada guardado. */
export async function calibracao(usuarioId: number, filtros: FiltrosDeCalibracao = {}) {
  const somas = await prisma.loteQuestoes.groupBy({
    by: ['confianca'],
    where: {
      usuarioId,
      ...(filtros.disciplinaId && { disciplinaId: filtros.disciplinaId }),
      ...((filtros.de || filtros.ate) && {
        data: {
          ...(filtros.de && { gte: paraDataDoBanco(filtros.de) }),
          ...(filtros.ate && { lte: paraDataDoBanco(filtros.ate) }),
        },
      }),
    },
    _sum: { acertos: true, total: true },
  });

  return Object.fromEntries(
    NIVEIS_CALIBRADOS.map((nivel) => {
      const soma = somas.find((s) => s.confianca === nivel)?._sum;
      const acertos = soma?.acertos ?? 0;
      const total = soma?.total ?? 0;
      return [nivel, { acertos, total, pct: percentual(acertos, total) }];
    }),
  ) as Record<(typeof NIVEIS_CALIBRADOS)[number], { acertos: number; total: number; pct: number }>;
}
