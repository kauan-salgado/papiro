import request from 'supertest';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { createApp } from '../app.js';
import { prisma } from '../lib/prisma.js';
import { como, criarUsuarioDeTeste, montarEdital, removerUsuarioDeTeste } from '../test/apoio.js';

/**
 * O mesmo teste de IDOR de `isolamento.routes.test.ts`, para as rotas do
 * Mentor: Bob recebe ids validos que pertencem a Alice e nao pode ler, mudar
 * nem usar nenhum deles. Resposta certa: 404 (ou lista sem o dado dela).
 */
const app = createApp();
const DIA = '2030-03-04';

let alice: Awaited<ReturnType<typeof criarUsuarioDeTeste>>;
let bob: Awaited<ReturnType<typeof criarUsuarioDeTeste>>;
let comoAlice: ReturnType<typeof como>;
let comoBob: ReturnType<typeof como>;

const deAlice = { disciplina: 0, prova: 0, prazo: 0, card: 0, token: 0 };

beforeAll(async () => {
  alice = await criarUsuarioDeTeste('mentor-alice');
  bob = await criarUsuarioDeTeste('mentor-bob');
  comoAlice = como(app, alice.cookie);
  comoBob = como(app, bob.cookie);

  const edital = await montarEdital(comoAlice, '__teste_mentor_isolamento__', [
    { disciplina: 'Redes', codigoEdital: '1.1', descricao: 'Item da Alice.' },
  ]);
  deAlice.disciplina = edital.disciplina['Redes'] ?? 0;

  await comoAlice
    .post('/api/erros')
    .send({ tema: 'Erro da Alice', tipoErro: 'conceito', confianca: 'certeza', fonte: 'f', banca: 'b', data: '2030-03-01' })
    .expect(201);
  await comoAlice
    .post('/api/lotes')
    .send({ banca: 'b', fonte: 'f', porConfianca: { certeza: { acertos: 3, total: 4 } } })
    .expect(201);
  await comoAlice
    .post('/api/ciclo/voltas')
    .send({ inicio: '2030-03-01', blocos: [{ codigo: 'RED', nome: 'Redes', tipo: 'especifico', metaMinutos: 60, disciplinaIds: [deAlice.disciplina] }] })
    .expect(201);

  const prova = await comoAlice.post('/api/provas').send({ nome: 'Prova da Alice', dataProva: '2030-05-01' }).expect(201);
  deAlice.prova = prova.body.data.id;
  const prazo = await comoAlice
    .post(`/api/provas/${deAlice.prova}/prazos`)
    .send({ tipo: 'inscricao', data: '2030-04-01' })
    .expect(201);
  deAlice.prazo = prazo.body.data.id;

  const cards = await comoAlice
    .put(`/api/plano/${DIA}`)
    .send({ cards: [{ periodo: 'manha', titulo: 'Card da Alice', minutos: 60 }] })
    .expect(200);
  deAlice.card = cards.body.data[0].id;

  const token = await comoAlice.post('/api/tokens').send({ nome: 'IA da Alice' }).expect(201);
  deAlice.token = token.body.data.id;
});

afterAll(async () => {
  await removerUsuarioDeTeste(alice.usuario.id);
  await removerUsuarioDeTeste(bob.usuario.id);
  await prisma.$disconnect();
});

describe('sem sessao', () => {
  test.each([
    ['GET', '/api/hoje'],
    ['GET', '/api/plano'],
    ['GET', '/api/ciclo'],
    ['GET', '/api/erros'],
    ['GET', '/api/revisoes'],
    ['GET', '/api/calibracao'],
    ['GET', '/api/provas'],
    ['GET', '/api/tokens'],
    ['POST', '/api/erros'],
    ['POST', '/api/lotes'],
  ])('%s %s responde 401', async (metodo, caminho) => {
    const resposta =
      metodo === 'GET' ? await request(app).get(caminho) : await request(app).post(caminho).send({});

    expect(resposta.status).toBe(401);
  });
});

describe('Bob nao enxerga o que e da Alice', () => {
  test('listas e paineis dele vem sem nada dela', async () => {
    const erros = await comoBob.get('/api/erros').expect(200);
    expect(erros.body.data).toEqual([]);

    const fila = await comoBob.get('/api/revisoes?data=2030-12-31').expect(200);
    expect(fila.body.data).toEqual([]);

    const lotes = await comoBob.get('/api/lotes').expect(200);
    expect(lotes.body.data).toEqual([]);

    const calibracao = await comoBob.get('/api/calibracao').expect(200);
    expect(calibracao.body.data.certeza.total).toBe(0);

    const ciclo = await comoBob.get('/api/ciclo').expect(200);
    expect(ciclo.body.data).toBeNull();

    const provas = await comoBob.get('/api/provas').expect(200);
    expect(provas.body.data).toEqual([]);

    const tokens = await comoBob.get('/api/tokens').expect(200);
    expect(tokens.body.data).toEqual([]);

    const plano = await comoBob.get(`/api/plano?de=${DIA}&ate=${DIA}`).expect(200);
    expect(plano.body.data[0].cards).toEqual([]);

    const hoje = await comoBob.get(`/api/hoje?data=${DIA}`).expect(200);
    expect(hoje.body.data).toMatchObject({ cards: [], ciclo: null, revisoesVencidas: 0, proximasProvas: [] });
  });

  test('o erro dela, pelo codigo, devolve 404', async () => {
    await comoBob.get('/api/erros/E0001').expect(404);
  });
});

describe('Bob nao altera nem usa o que e da Alice', () => {
  test.each([
    ['revisar o erro dela', () => comoBob.post('/api/erros/E0001/revisar').send({ resultado: 'errou' })],
    ['mudar a prova dela', () => comoBob.patch(`/api/provas/${deAlice.prova}`).send({ nome: 'invadida' })],
    ['pendurar prazo na prova dela', () => comoBob.post(`/api/provas/${deAlice.prova}/prazos`).send({ tipo: 'outro', data: '2030-04-02' })],
    ['marcar o prazo dela', () => comoBob.patch(`/api/prazos/${deAlice.prazo}`).send({ feito: true })],
    ['mudar o card dela', () => comoBob.patch(`/api/plano/cards/${deAlice.card}`).send({ status: 'feito' })],
    ['revogar o token dela', () => comoBob.delete(`/api/tokens/${deAlice.token}`)],
    [
      'usar a disciplina dela num erro',
      () => comoBob.post('/api/erros').send({ disciplinaId: deAlice.disciplina, tema: 't', tipoErro: 'conceito', confianca: 'certeza', fonte: 'f', banca: 'b' }),
    ],
    [
      'usar a disciplina dela no ciclo',
      () => comoBob.post('/api/ciclo/voltas').send({ blocos: [{ codigo: 'X', nome: 'x', tipo: 'especifico', metaMinutos: 60, disciplinaIds: [deAlice.disciplina] }] }),
    ],
  ])('%s devolve 404', async (_rotulo, pedir) => {
    await pedir().expect(404);
  });

  test('montar o plano dele no mesmo dia nao apaga o dela', async () => {
    await comoBob
      .put(`/api/plano/${DIA}`)
      .send({ cards: [{ periodo: 'tarde', titulo: 'Card do Bob', minutos: 30 }] })
      .expect(200);
  });
});

describe('depois das tentativas, os dados da Alice seguem intactos', () => {
  test('erro sem revisao feita, prova, prazo, card e token como estavam', async () => {
    const erro = await comoAlice.get('/api/erros/E0001').expect(200);
    expect(erro.body.data.revisoes.every((r: { resultado: null }) => r.resultado === null)).toBe(true);

    const provas = await comoAlice.get('/api/provas').expect(200);
    expect(provas.body.data[0]).toMatchObject({ nome: 'Prova da Alice' });
    expect(provas.body.data[0].prazos).toHaveLength(1);
    expect(provas.body.data[0].prazos[0].feito).toBe(false);

    const plano = await comoAlice.get(`/api/plano?de=${DIA}&ate=${DIA}`).expect(200);
    expect(plano.body.data[0].cards.map((c: { titulo: string; status: string }) => [c.titulo, c.status])).toEqual([
      ['Card da Alice', 'pendente'],
    ]);

    const tokens = await comoAlice.get('/api/tokens').expect(200);
    expect(tokens.body.data[0].revogadoEm).toBeNull();
  });
});
