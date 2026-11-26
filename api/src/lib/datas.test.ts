import { describe, expect, test } from 'vitest';
import {
  diasEntre,
  formatarDataISO,
  hojeNoFuso,
  paraDataDoBanco,
  segundaDaSemana,
  somarDias,
} from './datas.js';

describe('paraDataDoBanco', () => {
  test('ancora a data ao meio-dia UTC para sobreviver a fusos negativos', () => {
    // Arrange / Act
    const data = paraDataDoBanco('2026-09-10');

    // Assert
    expect(data.toISOString()).toBe('2026-09-10T12:00:00.000Z');
  });

  test('mantem o mesmo dia do calendario no fuso de Brasilia', () => {
    const data = paraDataDoBanco('2026-01-01');

    // -03:00 sobre meio-dia UTC ainda cai em 1 de janeiro (09:00 local).
    const diaEmBrasilia = new Date(data.getTime() - 3 * 60 * 60 * 1000).getUTCDate();

    expect(diaEmBrasilia).toBe(1);
  });

  test('preserva a data na ida e na volta', () => {
    expect(formatarDataISO(paraDataDoBanco('2026-12-31'))).toBe('2026-12-31');
  });
});

describe('formatarDataISO', () => {
  test('devolve apenas a parte da data', () => {
    expect(formatarDataISO(new Date('2026-03-05T23:45:00.000Z'))).toBe('2026-03-05');
  });
});

describe('hojeNoFuso', () => {
  test('usa o dia de Brasilia, e nao o de UTC, perto da meia-noite', () => {
    // 01:30 UTC de 27/11 ainda e 22:30 de 26/11 em Brasilia.
    expect(hojeNoFuso(new Date('2026-11-27T01:30:00Z'))).toBe('2026-11-26');
  });
});

describe('somarDias e diasEntre', () => {
  test('atravessa virada de mes e de ano', () => {
    expect(somarDias('2026-12-30', 3)).toBe('2027-01-02');
    expect(somarDias('2026-03-01', -1)).toBe('2026-02-28');
  });

  test('conta dias corridos nos dois sentidos', () => {
    expect(diasEntre('2026-11-01', '2026-11-26')).toBe(25);
    expect(diasEntre('2026-11-26', '2026-11-01')).toBe(-25);
  });
});

describe('segundaDaSemana', () => {
  test.each([
    ['2026-11-23', '2026-11-23'], // segunda
    ['2026-11-26', '2026-11-23'], // quinta
    ['2026-11-29', '2026-11-23'], // domingo fecha a semana
  ])('%s -> %s', (dia, segunda) => {
    expect(segundaDaSemana(dia)).toBe(segunda);
  });
});
