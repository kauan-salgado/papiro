import { NaoEncontradoError, RequisicaoInvalidaError } from './erros.js';
import { filtroDisciplina, filtroTopico } from './posse.js';
import { prisma } from '../lib/prisma.js';

/**
 * Disciplina e topico informados pelo cliente precisam ser do proprio usuario.
 * Sem isto, um erro ou lote poderia apontar para a disciplina de outra pessoa
 * — e a lista dela passaria a mostrar o nome alheio.
 *
 * Quando so o topico vem, a disciplina e derivada dele; quando os dois vem,
 * precisam concordar.
 */
export async function resolverDisciplinaETopico(
  disciplinaId: number | null | undefined,
  topicoId: number | null | undefined,
  usuarioId: number,
): Promise<{ disciplinaId: number | null; topicoId: number | null }> {
  if (topicoId) {
    const topico = await prisma.topico.findFirst({
      where: { id: topicoId, ...filtroTopico(usuarioId) },
      select: { id: true, disciplinaId: true },
    });

    if (!topico) {
      throw new NaoEncontradoError('Topico', topicoId);
    }

    if (disciplinaId && disciplinaId !== topico.disciplinaId) {
      throw new RequisicaoInvalidaError('O topico informado e de outra disciplina.');
    }

    return { disciplinaId: topico.disciplinaId, topicoId: topico.id };
  }

  if (disciplinaId) {
    await garantirDisciplinas([disciplinaId], usuarioId);
    return { disciplinaId, topicoId: null };
  }

  return { disciplinaId: null, topicoId: null };
}

/** Todas as disciplinas da lista pertencem ao usuario, ou 404 na primeira que nao. */
export async function garantirDisciplinas(ids: readonly number[], usuarioId: number): Promise<void> {
  const unicos = [...new Set(ids)];

  if (unicos.length === 0) {
    return;
  }

  const encontradas = await prisma.disciplina.findMany({
    where: { id: { in: unicos }, ...filtroDisciplina(usuarioId) },
    select: { id: true },
  });
  const deles = new Set(encontradas.map((d) => d.id));
  const faltando = unicos.find((id) => !deles.has(id));

  if (faltando !== undefined) {
    throw new NaoEncontradoError('Disciplina', faltando);
  }
}
