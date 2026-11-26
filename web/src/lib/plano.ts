import type { DiaDoPlano, Hoje, Periodo, PlanoCard, StatusCard } from '../types/mentor.js';
import { apenasData, somarDias } from './datas.js';

export const DIAS_NA_SEMANA = 7;

const CICLO_DE_STATUS: Readonly<Record<StatusCard, StatusCard>> = {
  pendente: 'parcial',
  parcial: 'feito',
  feito: 'pendente',
};

/** Um toque avanca o card: pendente -> parcial -> feito -> pendente. */
export function proximoStatus(status: StatusCard): StatusCard {
  return CICLO_DE_STATUS[status];
}

const ORDEM_DO_PERIODO: Readonly<Record<Periodo, number>> = { manha: 0, tarde: 1, noite: 2 };

/** Mesma ordem da API: periodo, depois a ordem dada dentro dele. */
export function ordenarCards(cards: readonly PlanoCard[]): PlanoCard[] {
  return [...cards].sort(
    (a, b) => ORDEM_DO_PERIODO[a.periodo] - ORDEM_DO_PERIODO[b.periodo] || a.ordem - b.ordem || a.id - b.id,
  );
}

/**
 * Os 7 dias a partir de `inicio`, cada um com seus cards em ordem. A API pode
 * omitir dia sem plano: aqui ele volta como lista vazia, para a tela mostrar
 * o buraco em vez de esconde-lo.
 */
export function montarSemana(inicio: string, dias: readonly DiaDoPlano[]): DiaDoPlano[] {
  const porData = new Map(dias.map((dia) => [apenasData(dia.data), dia.cards]));

  return Array.from({ length: DIAS_NA_SEMANA }, (_, indice) => {
    const data = somarDias(inicio, indice);
    return { data, cards: ordenarCards(porData.get(data) ?? []) };
  });
}

export function minutosPlanejados(cards: readonly PlanoCard[]): number {
  return cards.reduce((soma, card) => soma + card.minutos, 0);
}

/** O card que responde "o que estudo agora?": o primeiro que nao esta feito. */
export function cardDaVez(cards: readonly PlanoCard[]): PlanoCard | null {
  return ordenarCards(cards).find((card) => card.status !== 'feito') ?? null;
}

function trocarStatus(cards: readonly PlanoCard[], id: number, status: StatusCard): PlanoCard[] {
  return cards.map((card) => (card.id === id ? { ...card, status } : card));
}

/** Copia de /hoje com o status de um card trocado (para a atualizacao otimista). */
export function hojeComStatus(hoje: Hoje, id: number, status: StatusCard): Hoje {
  return { ...hoje, cards: trocarStatus(hoje.cards, id, status) };
}

/** Copia de /plano com o status de um card trocado. */
export function planoComStatus(
  dias: readonly DiaDoPlano[],
  id: number,
  status: StatusCard,
): DiaDoPlano[] {
  return dias.map((dia) => ({ ...dia, cards: trocarStatus(dia.cards, id, status) }));
}
