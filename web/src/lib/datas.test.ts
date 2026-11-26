import { describe, expect, test } from 'vitest';
import {
  apenasData,
  diasEntre,
  formatarDiaCurto,
  formatarDiaMes,
  formatarDiaPorExtenso,
  formatarDistancia,
  hojeLocal,
  inicioDaSemana,
  somarDias,
} from './datas.js';

describe('datas de calendario', () => {
  test('hojeLocal le o dia no fuso do aparelho, nao em UTC', () => {
    // 23h de 25/11 no horario local: em UTC ja pode ser dia 26.
    expect(hojeLocal(new Date(2026, 10, 25, 23, 30))).toBe('2026-11-25');
  });

  test('apenasData descarta a hora sem deslocar o dia', () => {
    expect(apenasData('2026-11-26T12:00:00.000Z')).toBe('2026-11-26');
    expect(apenasData('2026-01-01')).toBe('2026-01-01');
  });

  test('data fora do formato e erro explicito', () => {
    expect(() => apenasData('26/11/2026')).toThrow('Data invalida');
  });

  test('somarDias atravessa mes e ano', () => {
    expect(somarDias('2026-12-30', 3)).toBe('2027-01-02');
    expect(somarDias('2026-03-01', -1)).toBe('2026-02-28');
  });

  test('diasEntre conta dias de calendario', () => {
    expect(diasEntre('2026-11-26', '2026-12-13')).toBe(17);
    expect(diasEntre('2026-11-26', '2026-11-20')).toBe(-6);
  });

  test('inicioDaSemana devolve a segunda-feira', () => {
    expect(inicioDaSemana('2026-11-26')).toBe('2026-11-23');
    expect(inicioDaSemana('2026-11-23')).toBe('2026-11-23');
    expect(inicioDaSemana('2026-11-29')).toBe('2026-11-23');
  });

  test('formatos de exibicao', () => {
    expect(formatarDiaPorExtenso('2026-11-26')).toBe('quinta, 26 de novembro');
    expect(formatarDiaCurto('2026-11-29')).toBe('dom');
    expect(formatarDiaMes('2026-03-05')).toBe('05/03');
  });

  test('distancia relativa em portugues', () => {
    expect(formatarDistancia(0)).toBe('hoje');
    expect(formatarDistancia(1)).toBe('amanhã');
    expect(formatarDistancia(-1)).toBe('ontem');
    expect(formatarDistancia(5)).toBe('em 5 dias');
    expect(formatarDistancia(-3)).toBe('há 3 dias');
  });
});
