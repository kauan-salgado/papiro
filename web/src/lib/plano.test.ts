import { describe, expect, test } from 'vitest';
import type { Hoje, PlanoCard } from '../types/mentor.js';
import {
  cardDaVez,
  hojeComStatus,
  minutosPlanejados,
  percentualDoDia,
  montarSemana,
  planoComStatus,
  proximoStatus,
} from './plano.js';

function card(parcial: Partial<PlanoCard>): PlanoCard {
  return {
    id: 1,
    data: '2026-11-26',
    ordem: 1,
    periodo: 'manha',
    blocoCodigo: null,
    titulo: 'Card',
    detalhe: null,
    minutos: 60,
    status: 'pendente',
    link: null,
    ...parcial,
  };
}

test('proximoStatus gira pendente -> parcial -> feito -> pendente', () => {
  expect(proximoStatus('pendente')).toBe('parcial');
  expect(proximoStatus('parcial')).toBe('feito');
  expect(proximoStatus('feito')).toBe('pendente');
});

describe('montarSemana', () => {
  test('preenche os 7 dias e ordena os cards de cada um', () => {
    const semana = montarSemana('2026-11-23', [
      {
        data: '2026-11-25T12:00:00.000Z',
        cards: [card({ id: 2, ordem: 2 }), card({ id: 1, ordem: 1 })],
      },
    ]);

    expect(semana.map((dia) => dia.data)).toEqual([
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
      '2026-11-27',
      '2026-11-28',
      '2026-11-29',
    ]);
    expect(semana[2]?.cards.map((c) => c.id)).toEqual([1, 2]);
    expect(semana[0]?.cards).toEqual([]);
  });
});

test('minutosPlanejados soma os cards', () => {
  expect(minutosPlanejados([card({ minutos: 50 }), card({ minutos: 70 })])).toBe(120);
});

test('cardDaVez e o primeiro nao feito na ordem do dia', () => {
  const cards = [card({ id: 3, ordem: 3 }), card({ id: 1, ordem: 1, status: 'feito' }), card({ id: 2, ordem: 2, status: 'parcial' })];
  expect(cardDaVez(cards)?.id).toBe(2);
  expect(cardDaVez([card({ status: 'feito' })])).toBeNull();
});

test('trocas de status devolvem copia e nao mutam o original', () => {
  const original: Hoje = {
    data: '2026-11-26',
    cards: [card({ id: 1 }), card({ id: 2 })],
    ciclo: null,
    revisoesVencidas: 0,
    semana: { minutos: 0, metaMinutos: 0 },
    proximasProvas: [],
  };

  const novo = hojeComStatus(original, 2, 'feito');
  expect(novo.cards.map((c) => c.status)).toEqual(['pendente', 'feito']);
  expect(original.cards[1]?.status).toBe('pendente');

  const plano = planoComStatus([{ data: '2026-11-26', cards: original.cards }], 1, 'parcial');
  expect(plano[0]?.cards[0]?.status).toBe('parcial');
});

test('ordenarCards segue periodo e depois ordem, como a API', () => {
  const ordenados = montarSemana('2026-11-26', [
    {
      data: '2026-11-26',
      cards: [
        card({ id: 1, periodo: 'tarde', ordem: 1 }),
        card({ id: 2, periodo: 'manha', ordem: 2 }),
        card({ id: 3, periodo: 'manha', ordem: 1 }),
      ],
    },
  ]);
  expect(ordenados[0]?.cards.map((c) => c.id)).toEqual([3, 2, 1]);
});

describe('percentualDoDia', () => {
  test('feito vale um, parcial vale meio, pendente nao vale', () => {
    const cards = [card({ id: 1, status: 'feito' }), card({ id: 2, status: 'parcial' }), card({ id: 3 }), card({ id: 4 })];

    expect(percentualDoDia(cards)).toBe(38);
  });

  test('dia sem card e 0%, e nao divisao por zero', () => {
    expect(percentualDoDia([])).toBe(0);
  });

  test('tudo feito fecha em 100%', () => {
    expect(percentualDoDia([card({ status: 'feito' })])).toBe(100);
  });
});
