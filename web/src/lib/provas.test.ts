import { describe, expect, test } from 'vitest';
import type { PrazoProva, Prova } from '../types/mentor.js';
import { dataDecisiva, ordenarPrazos, ordenarProvas, urgenciaDoPrazo } from './provas.js';

const HOJE = '2026-11-26';

function prazo(parcial: Partial<PrazoProva>): PrazoProva {
  return { id: 1, provaId: 1, tipo: 'inscricao', descricao: null, data: HOJE, feito: false, ...parcial };
}

function prova(parcial: Partial<Prova>): Prova {
  return {
    id: 1,
    nome: 'Prova',
    banca: null,
    dataProva: null,
    status: 'agendada',
    local: null,
    observacoes: null,
    prazos: [],
    ...parcial,
  };
}

describe('urgenciaDoPrazo', () => {
  test('feito vence qualquer data', () => {
    expect(urgenciaDoPrazo(prazo({ data: '2026-11-01', feito: true }), HOJE)).toBe('feito');
  });

  test('pendente no passado esta vencido', () => {
    expect(urgenciaDoPrazo(prazo({ data: '2026-11-25' }), HOJE)).toBe('vencido');
  });

  test('de hoje ate 3 dias e urgente; depois disso, normal', () => {
    expect(urgenciaDoPrazo(prazo({ data: HOJE }), HOJE)).toBe('urgente');
    expect(urgenciaDoPrazo(prazo({ data: '2026-11-29' }), HOJE)).toBe('urgente');
    expect(urgenciaDoPrazo(prazo({ data: '2026-11-30' }), HOJE)).toBe('normal');
  });
});

describe('ordenarProvas', () => {
  test('prazo pendente mais cedo decide a posicao, nao a data da prova', () => {
    const longe = prova({ id: 1, dataProva: '2026-12-13' });
    const comBoleto = prova({
      id: 2,
      dataProva: '2027-03-01',
      prazos: [prazo({ data: '2026-11-28' }), prazo({ data: '2026-11-20', feito: true })],
    });

    expect(dataDecisiva(comBoleto)).toBe('2026-11-28');
    expect(ordenarProvas([longe, comBoleto]).map((p) => p.id)).toEqual([2, 1]);
  });

  test('sem data vem depois das datadas; encerradas por ultimo', () => {
    const desistiu = prova({ id: 1, status: 'desistiu', dataProva: '2026-11-27' });
    const semData = prova({ id: 2 });
    const datada = prova({ id: 3, dataProva: '2027-01-10T12:00:00.000Z' });
    const realizada = prova({ id: 4, status: 'realizada', dataProva: '2026-10-11' });

    expect(ordenarProvas([desistiu, semData, datada, realizada]).map((p) => p.id)).toEqual([
      3, 2, 4, 1,
    ]);
  });

  test('nao muta a lista recebida', () => {
    const lista = [prova({ id: 1, dataProva: '2027-01-01' }), prova({ id: 2, dataProva: '2026-12-01' })];
    ordenarProvas(lista);
    expect(lista.map((p) => p.id)).toEqual([1, 2]);
  });
});

test('ordenarPrazos poe o mais cedo primeiro', () => {
  const ordenados = ordenarPrazos([prazo({ id: 1, data: '2026-12-01' }), prazo({ id: 2, data: '2026-11-27' })]);
  expect(ordenados.map((p) => p.id)).toEqual([2, 1]);
});
