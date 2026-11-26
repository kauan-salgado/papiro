import type { PrazoProva, Prova } from '../types/mentor.js';
import { diasEntre } from './datas.js';

/** Prazo com ate 3 dias pela frente ja pede acao. */
export const DIAS_DE_URGENCIA = 3;

export type Urgencia = 'feito' | 'vencido' | 'urgente' | 'normal';

export function urgenciaDoPrazo(prazo: Pick<PrazoProva, 'data' | 'feito'>, hoje: string): Urgencia {
  if (prazo.feito) return 'feito';

  const dias = diasEntre(hoje, prazo.data);

  if (dias < 0) return 'vencido';
  return dias <= DIAS_DE_URGENCIA ? 'urgente' : 'normal';
}

const ENCERRADA = new Set<Prova['status']>(['realizada', 'desistiu']);

/**
 * A data que decide a posicao da prova na linha do tempo: o prazo pendente
 * mais cedo (vencido conta — e o mais urgente de todos) ou a propria prova.
 * Prova encerrada nao disputa o topo.
 */
export function dataDecisiva(prova: Prova): string | null {
  if (ENCERRADA.has(prova.status)) return null;

  const datas = prova.prazos.filter((prazo) => !prazo.feito).map((prazo) => prazo.data);

  if (prova.dataProva) datas.push(prova.dataProva.slice(0, 10));

  return datas.sort()[0] ?? null;
}

/** O que vence primeiro no topo; sem data depois; encerradas por ultimo. */
export function ordenarProvas(provas: readonly Prova[]): Prova[] {
  const peso = (prova: Prova) => (ENCERRADA.has(prova.status) ? 2 : dataDecisiva(prova) ? 0 : 1);

  return [...provas].sort((a, b) => {
    const diferenca = peso(a) - peso(b);
    if (diferenca !== 0) return diferenca;

    const chaveA = dataDecisiva(a) ?? a.dataProva ?? '9999';
    const chaveB = dataDecisiva(b) ?? b.dataProva ?? '9999';
    return chaveA.localeCompare(chaveB);
  });
}

export function ordenarPrazos(prazos: readonly PrazoProva[]): PrazoProva[] {
  return [...prazos].sort((a, b) => a.data.localeCompare(b.data));
}
