import { describe, expect, test } from 'vitest';
import { datasDeRevisao, planejarRevisao } from './revisoes.regras.js';

describe('datasDeRevisao', () => {
  test('agenda +1, +3, +7, +14 e +30 dias', () => {
    expect(datasDeRevisao('2026-11-20')).toEqual([
      '2026-11-21',
      '2026-11-23',
      '2026-11-27',
      '2026-12-04',
      '2026-12-20',
    ]);
  });
});

describe('planejarRevisao', () => {
  const pendentes = [
    { id: 10, dataPrevista: '2026-11-21' },
    { id: 11, dataPrevista: '2026-11-23' },
  ];

  test('acertar fecha so a primeira pendente', () => {
    expect(planejarRevisao(pendentes, true, '2026-11-22')).toEqual({
      fechar: 10,
      descartar: [],
      criar: [],
    });
  });

  test('errar fecha a primeira, descarta o resto e recomeca a partir de hoje', () => {
    expect(planejarRevisao(pendentes, false, '2026-11-22')).toEqual({
      fechar: 10,
      descartar: [11],
      criar: datasDeRevisao('2026-11-22'),
    });
  });

  test('sem pendente nao ha o que revisar', () => {
    expect(planejarRevisao([], true, '2026-11-22')).toBeNull();
  });
});
