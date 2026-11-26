import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { createApp } from '../../app.js';
import { prisma } from '../../lib/prisma.js';
import { como, criarUsuarioDeTeste, removerUsuarioDeTeste } from '../../test/apoio.js';

/** Provas e prazos (inscricao, isencao, boleto...), sempre em ordem de data. */
const app = createApp();

let eu: Awaited<ReturnType<typeof criarUsuarioDeTeste>>;
let comoEu: ReturnType<typeof como>;
let provaId = 0;

beforeAll(async () => {
  eu = await criarUsuarioDeTeste('provas');
  comoEu = como(app, eu.cookie);
});

afterAll(async () => {
  await removerUsuarioDeTeste(eu.usuario.id);
  await prisma.$disconnect();
});

describe('provas', () => {
  test('cria com status padrao agendada', async () => {
    const resposta = await comoEu
      .post('/api/provas')
      .send({ nome: 'Prova Ficticia B', banca: 'banca-x', dataProva: '2031-03-10' })
      .expect(201);

    provaId = resposta.body.data.id;
    expect(resposta.body.data).toMatchObject({ status: 'agendada', dataProva: '2031-03-10', prazos: [] });
  });

  test('lista em ordem de data, sem data no fim', async () => {
    await comoEu.post('/api/provas').send({ nome: 'Sem data ainda' }).expect(201);
    await comoEu.post('/api/provas').send({ nome: 'Prova Ficticia A', dataProva: '2031-01-05' }).expect(201);

    const resposta = await comoEu.get('/api/provas').expect(200);

    expect(resposta.body.data.map((p: { nome: string }) => p.nome)).toEqual([
      'Prova Ficticia A',
      'Prova Ficticia B',
      'Sem data ainda',
    ]);
  });

  test('atualiza parcialmente e valida o status', async () => {
    const resposta = await comoEu
      .patch(`/api/provas/${provaId}`)
      .send({ status: 'inscrito', local: 'Local inventado' })
      .expect(200);
    expect(resposta.body.data).toMatchObject({ status: 'inscrito', local: 'Local inventado' });

    await comoEu.patch(`/api/provas/${provaId}`).send({ status: 'sei_la' }).expect(400);
    await comoEu.patch(`/api/provas/${provaId}`).send({}).expect(400);

    const semData = await comoEu.patch(`/api/provas/${provaId}`).send({ dataProva: null }).expect(200);
    expect(semData.body.data.dataProva).toBeNull();
    await comoEu.patch(`/api/provas/${provaId}`).send({ dataProva: '2031-03-10' }).expect(200);
  });
});

describe('prazos', () => {
  test('o que vence primeiro vem primeiro', async () => {
    await comoEu
      .post(`/api/provas/${provaId}/prazos`)
      .send({ tipo: 'pagamento', descricao: 'Boleto', data: '2031-02-01' })
      .expect(201);
    const isencao = await comoEu
      .post(`/api/provas/${provaId}/prazos`)
      .send({ tipo: 'isencao', data: '2031-01-15' })
      .expect(201);
    expect(isencao.body.data.feito).toBe(false);

    const resposta = await comoEu.get('/api/provas').expect(200);
    const prova = resposta.body.data.find((p: { id: number }) => p.id === provaId);

    expect(prova.prazos.map((p: { tipo: string }) => p.tipo)).toEqual(['isencao', 'pagamento']);
  });

  test('marca prazo como feito e muda a data', async () => {
    const criado = await comoEu
      .post(`/api/provas/${provaId}/prazos`)
      .send({ tipo: 'documentos', data: '2031-02-20' })
      .expect(201);

    const resposta = await comoEu
      .patch(`/api/prazos/${criado.body.data.id}`)
      .send({ feito: true, data: '2031-02-21' })
      .expect(200);

    expect(resposta.body.data).toMatchObject({ feito: true, data: '2031-02-21' });
  });

  test('prazo em prova inexistente devolve 404, e tipo invalido 400', async () => {
    await comoEu.post('/api/provas/999999/prazos').send({ tipo: 'outro', data: '2031-01-01' }).expect(404);
    await comoEu.post(`/api/provas/${provaId}/prazos`).send({ tipo: 'x', data: '2031-01-01' }).expect(400);
    await comoEu.patch('/api/prazos/999999').send({ feito: true }).expect(404);
  });
});
