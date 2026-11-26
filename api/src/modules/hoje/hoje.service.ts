import { filtroSessao } from '../../http/posse.js';
import { paraDataDoBanco, segundaDaSemana } from '../../lib/datas.js';
import { prisma } from '../../lib/prisma.js';
import { progressoDoCiclo } from '../ciclo/ciclo.service.js';
import { contarRevisoesVencidas } from '../erros/erros.service.js';
import { cardsDoDia } from '../plano/plano.service.js';
import { proximasProvas } from '../provas/provas.service.js';

/** 28 horas por semana (4h/dia, domingo livre), a meta do mentor.py. */
export const META_SEMANAL_EM_MINUTOS = 28 * 60;

const PROVAS_NA_TELA_INICIAL = 3;

async function minutosDaSemana(usuarioId: number, hoje: string): Promise<number> {
  const { _sum } = await prisma.sessaoEstudo.aggregate({
    where: {
      ...filtroSessao(usuarioId),
      data: { gte: paraDataDoBanco(segundaDaSemana(hoje)), lte: paraDataDoBanco(hoje) },
    },
    _sum: { tempoMinutos: true },
  });

  return _sum.tempoMinutos ?? 0;
}

/** Tudo que a tela inicial precisa, numa ida so ao servidor. */
export async function painelDeHoje(usuarioId: number, hoje: string) {
  const [cards, ciclo, revisoesVencidas, minutos, provas] = await Promise.all([
    cardsDoDia(usuarioId, hoje),
    progressoDoCiclo(usuarioId),
    contarRevisoesVencidas(usuarioId, hoje),
    minutosDaSemana(usuarioId, hoje),
    proximasProvas(usuarioId, hoje, PROVAS_NA_TELA_INICIAL),
  ]);

  return {
    data: hoje,
    cards,
    ciclo: ciclo && {
      volta: ciclo.volta.numero,
      inicio: ciclo.volta.inicio,
      blocos: ciclo.blocos.map(({ codigo, nome, tipo, metaMin, feitoMin }) => ({
        codigo,
        nome,
        tipo,
        metaMin,
        feitoMin,
      })),
      proximo: ciclo.proximo,
    },
    revisoesVencidas,
    semana: { de: segundaDaSemana(hoje), minutos, metaMinutos: META_SEMANAL_EM_MINUTOS },
    proximasProvas: provas,
  };
}
