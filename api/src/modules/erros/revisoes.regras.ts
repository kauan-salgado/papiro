import { somarDias } from '../../lib/datas.js';

/**
 * Regras da revisao espacada, transcritas de `mentor.py` (a especificacao).
 *
 *   - todo erro nasce com 5 revisoes: +1, +3, +7, +14 e +30 dias;
 *   - acertar a revisao pendente mais antiga so a fecha;
 *   - errar fecha a revisao como "errou" e RECOMECA a escada a partir do dia
 *     em que ela foi feita: as pendentes restantes saem, entram 5 novas.
 */
export const INTERVALOS_DE_REVISAO_EM_DIAS = [1, 3, 7, 14, 30] as const;

export function datasDeRevisao(base: string): string[] {
  return INTERVALOS_DE_REVISAO_EM_DIAS.map((dias) => somarDias(base, dias));
}

export type RevisaoPendente = { readonly id: number; readonly dataPrevista: string };

export type PlanoDaRevisao = {
  /** A revisao que recebe o resultado. */
  readonly fechar: number;
  /** Pendentes que deixam de existir (so quando errou). */
  readonly descartar: readonly number[];
  /** Datas das revisoes novas (so quando errou). */
  readonly criar: readonly string[];
};

/**
 * Decide o que muda, sem tocar no banco. `pendentes` chega em ordem de data.
 * Devolve null quando nao ha nada pendente: o erro ja concluiu a escada.
 */
export function planejarRevisao(
  pendentes: readonly RevisaoPendente[],
  acertou: boolean,
  feitaEm: string,
): PlanoDaRevisao | null {
  const [primeira, ...resto] = pendentes;

  if (!primeira) {
    return null;
  }

  if (acertou) {
    return { fechar: primeira.id, descartar: [], criar: [] };
  }

  return { fechar: primeira.id, descartar: resto.map((r) => r.id), criar: datasDeRevisao(feitaEm) };
}
