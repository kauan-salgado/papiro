import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { createApp } from '../../app.js';
import { paraDataDoBanco } from '../../lib/datas.js';
import { prisma } from '../../lib/prisma.js';
import { como, criarUsuarioDeTeste, montarEdital, removerUsuarioDeTeste } from '../../test/apoio.js';

/** Calibracao: % de acerto por nivel de confianca, SUM sobre os lotes. */
const app = createApp();

let eu: Awaited<ReturnType<typeof criarUsuarioDeTeste>>;
let comoEu: ReturnType<typeof como>;
let edital: Awaited<ReturnType<typeof montarEdital>>;

beforeAll(async () => {
  eu = await criarUsuarioDeTeste('lotes');
  comoEu = como(app, eu.cookie);
  edital = await montarEdital(comoEu, '__teste_lotes__', [
    { disciplina: 'Redes', codigoEdital: '1.1', descricao: 'Item A.' },
  ]);
});

afterAll(async () => {
  await removerUsuarioDeTeste(eu.usuario.id);
  await prisma.$disconnect();
});

describe('POST /api/lotes', () => {
  test('grava uma linha por nivel de confianca, no mesmo grupo', async () => {
    const resposta = await comoEu
      .post('/api/lotes')
      .send({
        data: '2020-05-01',
        disciplinaId: edital.disciplina['Redes'],
        banca: 'banca-x',
        fonte: 'banco-ficticio',
        tema: 'Tema inventado',
        porConfianca: { certeza: { acertos: 8, total: 10 }, duvida: { acertos: 1, total: 4 } },
      })
      .expect(201);

    expect(resposta.body.data.linhas).toHaveLength(2);
    expect(resposta.body.data.grupo).toMatch(/^[0-9a-f-]{36}$/);
  });

  test('recusa acertos acima do total e lote vazio', async () => {
    await comoEu
      .post('/api/lotes')
      .send({ banca: 'b', fonte: 'f', porConfianca: { certeza: { acertos: 5, total: 4 } } })
      .expect(400);
    await comoEu.post('/api/lotes').send({ banca: 'b', fonte: 'f', porConfianca: {} }).expect(400);
    await comoEu
      .post('/api/lotes')
      .send({ banca: 'b', fonte: 'f', porConfianca: { talvez: { acertos: 1, total: 1 } } })
      .expect(400);
  });

  test('o CHECK do banco barra acertos acima do total', async () => {
    const gravar = prisma.loteQuestoes.create({
      data: {
        usuarioId: eu.usuario.id,
        grupo: '00000000-0000-4000-8000-000000000000',
        data: paraDataDoBanco('2020-01-01'),
        banca: 'b',
        fonte: 'f',
        confianca: 'certeza',
        acertos: 3,
        total: 2,
      },
    });

    await expect(gravar).rejects.toMatchObject({
      meta: { driverAdapterError: { cause: { code: '23514' } } },
    });
  });

  test('a lista agrupa as linhas do lote', async () => {
    const resposta = await comoEu.get('/api/lotes').expect(200);

    expect(resposta.body.data).toHaveLength(1);
    expect(resposta.body.data[0].linhas).toHaveLength(2);
  });
});

describe('GET /api/calibracao', () => {
  test('soma por confianca e deixa nao_informado de fora', async () => {
    await comoEu
      .post('/api/lotes')
      .send({
        data: '2020-06-01',
        banca: 'banca-x',
        fonte: 'outra',
        porConfianca: { certeza: { acertos: 2, total: 2 }, nao_informado: { acertos: 0, total: 9 } },
      })
      .expect(201);

    const resposta = await comoEu.get('/api/calibracao').expect(200);

    expect(resposta.body.data).toEqual({
      certeza: { acertos: 10, total: 12, pct: 83.3 },
      duvida: { acertos: 1, total: 4, pct: 25 },
      chute: { acertos: 0, total: 0, pct: 0 },
    });
  });

  test('filtra por periodo e disciplina', async () => {
    const maio = await comoEu.get('/api/calibracao?de=2020-05-01&ate=2020-05-31').expect(200);
    expect(maio.body.data.certeza.total).toBe(10);

    const daDisciplina = await comoEu
      .get(`/api/calibracao?disciplinaId=${edital.disciplina['Redes']}`)
      .expect(200);
    expect(daDisciplina.body.data.certeza.total).toBe(10);
  });

  test('disciplina alheia no lote devolve 404', async () => {
    const outro = await criarUsuarioDeTeste('lotes-vizinho');

    await como(app, outro.cookie)
      .post('/api/lotes')
      .send({
        disciplinaId: edital.disciplina['Redes'],
        banca: 'b',
        fonte: 'f',
        porConfianca: { certeza: { acertos: 1, total: 1 } },
      })
      .expect(404);

    await removerUsuarioDeTeste(outro.usuario.id);
  });
});
