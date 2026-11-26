import { ConflitoError, NaoEncontradoError } from '../../http/erros.js';
import { resolverDisciplinaETopico } from '../../http/garantias.js';
import { diasEntre, formatarDataISO, hojeNoFuso, paraDataDoBanco } from '../../lib/datas.js';
import { prisma } from '../../lib/prisma.js';
import type { CriarErro } from './erros.schema.js';
import { datasDeRevisao, planejarRevisao } from './revisoes.regras.js';

const SELECAO_DO_ERRO = {
  id: true,
  codigo: true,
  disciplinaId: true,
  topicoId: true,
  tema: true,
  tipoErro: true,
  confianca: true,
  fonte: true,
  banca: true,
  concurso: true,
  itemEdital: true,
  enunciado: true,
  respostaDada: true,
  gabarito: true,
  explicacao: true,
  data: true,
  disciplina: { select: { id: true, nome: true } },
  topico: { select: { id: true, codigoEdital: true, descricao: true } },
  revisoes: {
    orderBy: { id: 'asc' },
    select: { id: true, dataPrevista: true, resultado: true, feitaEm: true },
  },
} as const;

type ErroDoBanco = {
  data: Date;
  revisoes: { id: number; dataPrevista: Date; resultado: string | null; feitaEm: Date | null }[];
};

function paraDTO<T extends ErroDoBanco>(erro: T) {
  return {
    ...erro,
    data: formatarDataISO(erro.data),
    revisoes: erro.revisoes.map((r) => ({
      ...r,
      dataPrevista: formatarDataISO(r.dataPrevista),
      feitaEm: r.feitaEm ? formatarDataISO(r.feitaEm) : null,
    })),
  };
}

export function formatarCodigoDeErro(numero: number): string {
  return `E${String(numero).padStart(4, '0')}`;
}

/** Proximo codigo sequencial do usuario. Comparar como texto quebraria em E10000. */
async function proximoCodigo(usuarioId: number): Promise<string> {
  const [linha] = await prisma.$queryRaw<{ maior: number | null }[]>`
    SELECT MAX(CAST(SUBSTRING(codigo FROM 2) AS INTEGER)) AS maior
      FROM erros WHERE usuario_id = ${usuarioId}`;

  return formatarCodigoDeErro((linha?.maior ?? 0) + 1);
}

function ehConflitoDeCodigo(erro: unknown): boolean {
  return typeof erro === 'object' && erro !== null && (erro as { code?: string }).code === 'P2002';
}

const TENTATIVAS_DE_CODIGO = 3;

/**
 * Registra o erro ja com as 5 revisoes. Duas gravacoes simultaneas podem
 * sortear o mesmo codigo; o indice unico barra a segunda, que tenta de novo.
 */
export async function criarErro(dados: CriarErro, usuarioId: number) {
  const alvo = await resolverDisciplinaETopico(dados.disciplinaId, dados.topicoId, usuarioId);
  const data = dados.data ?? hojeNoFuso();

  for (let tentativa = 1; ; tentativa += 1) {
    try {
      const erro = await prisma.erro.create({
        data: {
          usuarioId,
          codigo: await proximoCodigo(usuarioId),
          ...alvo,
          tema: dados.tema,
          tipoErro: dados.tipoErro,
          confianca: dados.confianca,
          fonte: dados.fonte,
          banca: dados.banca,
          concurso: dados.concurso ?? null,
          itemEdital: dados.itemEdital ?? null,
          enunciado: dados.enunciado ?? null,
          respostaDada: dados.respostaDada ?? null,
          gabarito: dados.gabarito ?? null,
          explicacao: dados.explicacao ?? null,
          data: paraDataDoBanco(data),
          revisoes: {
            create: datasDeRevisao(data).map((d) => ({ dataPrevista: paraDataDoBanco(d) })),
          },
        },
        select: SELECAO_DO_ERRO,
      });

      return paraDTO(erro);
    } catch (erro) {
      if (!ehConflitoDeCodigo(erro) || tentativa >= TENTATIVAS_DE_CODIGO) {
        throw erro;
      }
    }
  }
}

export type FiltrosDeErro = {
  disciplinaId?: number | undefined;
  tipoErro?: CriarErro['tipoErro'] | undefined;
  tema?: string | undefined;
};

export async function listarErros(filtros: FiltrosDeErro, usuarioId: number) {
  const erros = await prisma.erro.findMany({
    where: {
      usuarioId,
      ...(filtros.disciplinaId && { disciplinaId: filtros.disciplinaId }),
      ...(filtros.tipoErro && { tipoErro: filtros.tipoErro }),
      ...(filtros.tema && { tema: { contains: filtros.tema, mode: 'insensitive' as const } }),
    },
    orderBy: [{ data: 'desc' }, { codigo: 'desc' }],
    select: SELECAO_DO_ERRO,
  });

  return erros.map(paraDTO);
}

export async function buscarErro(codigo: string, usuarioId: number) {
  const erro = await prisma.erro.findUnique({
    where: { usuarioId_codigo: { usuarioId, codigo } },
    select: SELECAO_DO_ERRO,
  });

  if (!erro) {
    throw new NaoEncontradoError('Erro', codigo);
  }

  return paraDTO(erro);
}

/** Aplica o resultado da revisao pendente mais antiga, como `mark_review`. */
export async function revisarErro(
  codigo: string,
  acertou: boolean,
  feitaEm: string,
  usuarioId: number,
) {
  await prisma.$transaction(async (tx) => {
    const erro = await tx.erro.findUnique({
      where: { usuarioId_codigo: { usuarioId, codigo } },
      select: {
        id: true,
        revisoes: {
          where: { resultado: null },
          orderBy: [{ dataPrevista: 'asc' }, { id: 'asc' }],
          select: { id: true, dataPrevista: true },
        },
      },
    });

    if (!erro) {
      throw new NaoEncontradoError('Erro', codigo);
    }

    const plano = planejarRevisao(
      erro.revisoes.map((r) => ({ id: r.id, dataPrevista: formatarDataISO(r.dataPrevista) })),
      acertou,
      feitaEm,
    );

    if (!plano) {
      throw new ConflitoError(`${codigo} ja concluiu todas as revisoes.`);
    }

    await tx.revisao.update({
      where: { id: plano.fechar },
      data: { resultado: acertou ? 'acertou' : 'errou', feitaEm: paraDataDoBanco(feitaEm) },
    });

    if (plano.descartar.length > 0) {
      await tx.revisao.deleteMany({ where: { id: { in: [...plano.descartar] } } });
    }

    if (plano.criar.length > 0) {
      await tx.revisao.createMany({
        data: plano.criar.map((d) => ({ erroId: erro.id, dataPrevista: paraDataDoBanco(d) })),
      });
    }
  });

  return buscarErro(codigo, usuarioId);
}

/**
 * A fila de revisao: a pendente mais antiga de cada erro (as demais esperam a
 * vez). Com `somenteVencidas`, so as que ja chegaram ao dia de referencia.
 */
export async function filaDeRevisoes(usuarioId: number, hoje: string, somenteVencidas: boolean) {
  const revisoes = await prisma.revisao.findMany({
    where: {
      resultado: null,
      erro: { usuarioId },
      ...(somenteVencidas && { dataPrevista: { lte: paraDataDoBanco(hoje) } }),
    },
    distinct: ['erroId'],
    orderBy: [{ erroId: 'asc' }, { dataPrevista: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      dataPrevista: true,
      erro: {
        select: {
          id: true,
          codigo: true,
          tema: true,
          banca: true,
          tipoErro: true,
          disciplina: { select: { id: true, nome: true } },
        },
      },
    },
  });

  return revisoes
    .map((r) => {
      const dataPrevista = formatarDataISO(r.dataPrevista);
      return {
        revisaoId: r.id,
        erroId: r.erro.id,
        codigo: r.erro.codigo,
        tema: r.erro.tema,
        banca: r.erro.banca,
        tipoErro: r.erro.tipoErro,
        disciplina: r.erro.disciplina,
        dataPrevista,
        atrasoDias: Math.max(diasEntre(dataPrevista, hoje), 0),
      };
    })
    .sort((a, b) => a.dataPrevista.localeCompare(b.dataPrevista) || a.codigo.localeCompare(b.codigo));
}

/** Quantas revisoes vencidas ha ate `hoje` (uma por erro). */
export async function contarRevisoesVencidas(usuarioId: number, hoje: string): Promise<number> {
  const linhas = await prisma.revisao.findMany({
    where: { resultado: null, erro: { usuarioId }, dataPrevista: { lte: paraDataDoBanco(hoje) } },
    distinct: ['erroId'],
    select: { erroId: true },
  });

  return linhas.length;
}
