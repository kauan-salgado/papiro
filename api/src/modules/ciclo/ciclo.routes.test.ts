import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { createApp } from '../../app.js';
import { prisma } from '../../lib/prisma.js';
import { como, criarUsuarioDeTeste, montarEdital, removerUsuarioDeTeste } from '../../test/apoio.js';

/**
 * Ciclo por horas: o feito de cada bloco e SUM das sessoes desde o inicio da
 * volta, como `cycle_progress` no mentor.py. Nada de contador guardado.
 */
const app = createApp();

let eu: Awaited<ReturnType<typeof criarUsuarioDeTeste>>;
let comoEu: ReturnType<typeof como>;
let edital: Awaited<ReturnType<typeof montarEdital>>;

function blocos() {
  return [
    { codigo: 'red', nome: 'Redes', tipo: 'especifico', metaMinutos: 120, disciplinaIds: [edital.disciplina['Redes']] },
    { codigo: 'PT', nome: 'Portugues', tipo: 'basico', metaMinutos: 60, disciplinaIds: [edital.disciplina['Portugues']] },
    { codigo: 'SIM', nome: 'Simulado', tipo: 'simulado', metaMinutos: 60, foco: 'Calibrar' },
  ];
}

async function sessao(corpo: Record<string, unknown>) {
  await comoEu.post('/api/sessoes').send({ tipoEstudo: 'Teoria', ...corpo }).expect(201);
}

beforeAll(async () => {
  eu = await criarUsuarioDeTeste('ciclo');
  comoEu = como(app, eu.cookie);
  edital = await montarEdital(comoEu, '__teste_ciclo__', [
    { disciplina: 'Redes', codigoEdital: '1.1', descricao: 'Item A.' },
    { disciplina: 'Portugues', codigoEdital: '2.1', descricao: 'Item B.' },
    { disciplina: 'Seguranca', codigoEdital: '3.1', descricao: 'Item C.' },
  ]);
});

afterAll(async () => {
  await removerUsuarioDeTeste(eu.usuario.id);
  await prisma.$disconnect();
});

describe('GET /api/ciclo', () => {
  test('sem volta, devolve null', async () => {
    const resposta = await comoEu.get('/api/ciclo').expect(200);
    expect(resposta.body.data).toBeNull();
  });
});

describe('POST /api/ciclo/voltas', () => {
  test('valida os blocos antes de gravar', async () => {
    const [red, pt] = blocos();

    await comoEu.post('/api/ciclo/voltas').send({ blocos: [] }).expect(400);
    await comoEu
      .post('/api/ciclo/voltas')
      .send({ blocos: [red, { ...pt, codigo: 'RED' }] })
      .expect(400); // codigo repetido
    await comoEu
      .post('/api/ciclo/voltas')
      .send({ blocos: [red, { ...pt, disciplinaIds: red?.disciplinaIds }] })
      .expect(400); // disciplina em dois blocos
    await comoEu
      .post('/api/ciclo/voltas')
      .send({ blocos: [{ ...pt, disciplinaIds: [] }] })
      .expect(400); // basico sem disciplina
  });

  test('abre a volta 1 com os blocos na ordem dada', async () => {
    const resposta = await comoEu
      .post('/api/ciclo/voltas')
      .send({ inicio: '2030-02-01', motivoAjuste: 'Volta inventada', blocos: blocos() })
      .expect(201);

    expect(resposta.body.data.volta).toMatchObject({ numero: 1, inicio: '2030-02-01', concluidaEm: null });
    expect(resposta.body.data.blocos.map((b: { codigo: string }) => b.codigo)).toEqual(['RED', 'PT', 'SIM']);
    expect(resposta.body.data.blocos[0].disciplinas[0].nome).toBe('Redes');
  });
});

describe('progresso da volta', () => {
  test('soma as sessoes desde o inicio nas disciplinas de cada bloco', async () => {
    await sessao({ topicoId: edital.topico['1.1'], data: '2030-02-02', tempoMinutos: 50 });
    await sessao({ disciplinaId: edital.disciplina['Redes'], data: '2030-01-31', tempoMinutos: 30 }); // antes
    await sessao({
      cargoId: edital.cargoId,
      data: '2030-02-03',
      tempoMinutos: 40,
      tipoEstudo: 'Questoes',
      questoesAcertadas: 5,
      questoesErradas: 3,
      questoesBrancas: 2,
    }); // simulado
    await sessao({ cargoId: edital.cargoId, data: '2030-02-03', tempoMinutos: 20, tipoEstudo: 'Revisao' }); // fora
    await sessao({ disciplinaId: edital.disciplina['Seguranca'], data: '2030-02-04', tempoMinutos: 15 }); // fora

    const resposta = await comoEu.get('/api/ciclo').expect(200);
    const porCodigo = Object.fromEntries(
      resposta.body.data.blocos.map((b: { codigo: string }) => [b.codigo, b]),
    );

    expect(porCodigo['RED']).toMatchObject({ metaMin: 120, feitoMin: 50, restanteMin: 70 });
    expect(porCodigo['PT']).toMatchObject({ feitoMin: 0, restanteMin: 60 });
    expect(porCodigo['SIM']).toMatchObject({ feitoMin: 40, restanteMin: 20 });
    expect(resposta.body.data.foraDoCicloMin).toBe(35);
    expect(resposta.body.data.proximo).toEqual({ especifico: 'RED', basico: 'PT', simulado: 'SIM' });
    expect(resposta.body.data.voltaConcluida).toBe(false);
  });

  test('bloco cumprido sai da fila, e a volta conclui quando todos fecham', async () => {
    await sessao({ disciplinaId: edital.disciplina['Redes'], data: '2030-02-05', tempoMinutos: 90 });
    await sessao({ topicoId: edital.topico['2.1'], data: '2030-02-05', tempoMinutos: 60 });
    await sessao({ cargoId: edital.cargoId, data: '2030-02-06', tempoMinutos: 20 });

    const resposta = await comoEu.get('/api/ciclo').expect(200);

    expect(resposta.body.data.blocos[0]).toMatchObject({ feitoMin: 140, restanteMin: 0 });
    expect(resposta.body.data.proximo).toEqual({ especifico: null, basico: null, simulado: null });
    expect(resposta.body.data.voltaConcluida).toBe(true);
  });
});

describe('nova volta', () => {
  test('fecha a anterior no dia em que a nova comeca e zera o progresso', async () => {
    const resposta = await comoEu
      .post('/api/ciclo/voltas')
      .send({ inicio: '2030-02-10', blocos: blocos() })
      .expect(201);

    expect(resposta.body.data.volta.numero).toBe(2);
    expect(resposta.body.data.blocos.every((b: { feitoMin: number }) => b.feitoMin === 0)).toBe(true);

    const primeira = await prisma.cicloVolta.findFirstOrThrow({
      where: { usuarioId: eu.usuario.id, numero: 1 },
    });
    expect(primeira.concluidaEm?.toISOString().slice(0, 10)).toBe('2030-02-10');
  });

  test('nao comeca antes da volta anterior', async () => {
    await comoEu.post('/api/ciclo/voltas').send({ inicio: '2030-02-01', blocos: blocos() }).expect(400);
  });

  test('disciplina de outra pessoa devolve 404', async () => {
    const outro = await criarUsuarioDeTeste('ciclo-vizinho');

    await como(app, outro.cookie).post('/api/ciclo/voltas').send({ blocos: blocos() }).expect(404);

    await removerUsuarioDeTeste(outro.usuario.id);
  });

  test('o CHECK do banco barra meta zero', async () => {
    const volta = await prisma.cicloVolta.findFirstOrThrow({ where: { usuarioId: eu.usuario.id } });
    const gravar = prisma.cicloBloco.create({
      data: { voltaId: volta.id, codigo: 'ZERO', nome: 'x', tipo: 'basico', metaMinutos: 0 },
    });

    await expect(gravar).rejects.toMatchObject({
      meta: { driverAdapterError: { cause: { code: '23514' } } },
    });
  });
});
