import { randomUUID } from 'node:crypto';
import { hojeNoFuso, paraDataDoBanco } from '../../lib/datas.js';
import { prisma } from '../../lib/prisma.js';
import { BANCA_DEMO, FONTE_DEMO, gerarMentorDemo } from './dados/mentor-demo.js';

export type ContagemDaDemo = {
  readonly blocos: number;
  readonly erros: number;
  readonly lotes: number;
  readonly provas: number;
  readonly cards: number;
};

/**
 * Grava a demonstracao do Mentor (ciclo, erros, lotes, provas, plano) na conta
 * informada, ligando os blocos e os erros as disciplinas do cargo de exemplo.
 *
 * Idempotente: apaga o que a conta tinha nessas tabelas antes de recriar. Por
 * isso so pode ser chamada para a conta de demonstracao — nunca para a conta
 * de alguem.
 */
export async function semearMentorDemo(
  usuarioId: number,
  cargoId: number,
  hoje: string = hojeNoFuso(),
): Promise<ContagemDaDemo> {
  const demo = gerarMentorDemo(hoje);

  const disciplinas = await prisma.disciplina.findMany({
    where: { cargoId, cargo: { concurso: { usuarioId } } },
    select: { id: true, nome: true },
  });
  const idDaDisciplina = new Map(disciplinas.map((d) => [d.nome, d.id]));

  await prisma.$transaction(async (tx) => {
    await tx.cicloVolta.deleteMany({ where: { usuarioId } });
    await tx.erro.deleteMany({ where: { usuarioId } });
    await tx.loteQuestoes.deleteMany({ where: { usuarioId } });
    await tx.prova.deleteMany({ where: { usuarioId } });
    await tx.planoCard.deleteMany({ where: { usuarioId } });

    await tx.cicloVolta.create({
      data: {
        usuarioId,
        numero: 1,
        inicio: paraDataDoBanco(demo.inicioDaVolta),
        blocos: {
          create: demo.blocos.map((bloco, ordem) => ({
            codigo: bloco.codigo,
            nome: bloco.nome,
            tipo: bloco.tipo,
            metaMinutos: bloco.metaMinutos,
            foco: bloco.foco,
            ordem,
            disciplinas: {
              create: bloco.disciplinas.flatMap((nome) => {
                const disciplinaId = idDaDisciplina.get(nome);
                return disciplinaId === undefined ? [] : [{ disciplinaId }];
              }),
            },
          })),
        },
      },
    });

    for (const erro of demo.erros) {
      await tx.erro.create({
        data: {
          usuarioId,
          codigo: erro.codigo,
          disciplinaId: idDaDisciplina.get(erro.disciplina) ?? null,
          tema: erro.tema,
          tipoErro: erro.tipoErro,
          confianca: erro.confianca,
          fonte: FONTE_DEMO,
          banca: BANCA_DEMO,
          explicacao: erro.explicacao,
          data: paraDataDoBanco(erro.data),
          revisoes: {
            create: erro.revisoes.map((revisao) => ({
              dataPrevista: paraDataDoBanco(revisao.dataPrevista),
              resultado: revisao.resultado,
              feitaEm: revisao.resultado ? paraDataDoBanco(revisao.dataPrevista) : null,
            })),
          },
        },
      });
    }

    await tx.loteQuestoes.createMany({
      data: demo.lotes.flatMap((lote) => {
        const grupo = randomUUID();

        return lote.linhas.map((linha) => ({
          usuarioId,
          grupo,
          data: paraDataDoBanco(lote.data),
          disciplinaId: idDaDisciplina.get(lote.disciplina) ?? null,
          banca: BANCA_DEMO,
          fonte: FONTE_DEMO,
          tema: lote.tema,
          confianca: linha.confianca,
          acertos: linha.acertos,
          total: linha.total,
        }));
      }),
    });

    for (const prova of demo.provas) {
      await tx.prova.create({
        data: {
          usuarioId,
          nome: prova.nome,
          banca: prova.banca,
          dataProva: paraDataDoBanco(prova.dataProva),
          status: prova.status,
          local: prova.local,
          prazos: {
            create: prova.prazos.map((prazo) => ({ ...prazo, data: paraDataDoBanco(prazo.data) })),
          },
        },
      });
    }

    await tx.planoCard.createMany({
      data: demo.cards.map((card) => ({ ...card, usuarioId, data: paraDataDoBanco(card.data) })),
    });
  });

  return {
    blocos: demo.blocos.length,
    erros: demo.erros.length,
    lotes: demo.lotes.length,
    provas: demo.provas.length,
    cards: demo.cards.length,
  };
}
