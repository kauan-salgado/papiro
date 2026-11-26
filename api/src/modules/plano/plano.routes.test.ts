import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { createApp } from '../../app.js';
import { hojeNoFuso, segundaDaSemana } from '../../lib/datas.js';
import { prisma } from '../../lib/prisma.js';
import { como, criarUsuarioDeTeste, removerUsuarioDeTeste } from '../../test/apoio.js';

/** O plano do dia: a IA substitui o dia inteiro; quem estuda so muda o status. */
const app = createApp();

let eu: Awaited<ReturnType<typeof criarUsuarioDeTeste>>;
let comoEu: ReturnType<typeof como>;

const card = { periodo: 'manha', titulo: 'Card inventado', minutos: 60 };

beforeAll(async () => {
  eu = await criarUsuarioDeTeste('plano');
  comoEu = como(app, eu.cookie);
});

afterAll(async () => {
  await removerUsuarioDeTeste(eu.usuario.id);
  await prisma.$disconnect();
});

describe('PUT /api/plano/:data', () => {
  test('grava os cards em ordem de periodo', async () => {
    const resposta = await comoEu
      .put('/api/plano/2030-01-07')
      .send({
        cards: [
          { ...card, periodo: 'tarde', titulo: 'Tarde' },
          { ...card, titulo: 'Manha', blocoCodigo: 'bd', link: 'https://exemplo.invalid/aula' },
        ],
      })
      .expect(200);

    expect(resposta.body.data.map((c: { titulo: string }) => c.titulo)).toEqual(['Manha', 'Tarde']);
    expect(resposta.body.data[0]).toMatchObject({ blocoCodigo: 'BD', status: 'pendente', data: '2030-01-07' });
  });

  test('substitui o dia, em vez de acumular', async () => {
    const resposta = await comoEu
      .put('/api/plano/2030-01-07')
      .send({ cards: [{ ...card, titulo: 'Unico' }] })
      .expect(200);

    expect(resposta.body.data.map((c: { titulo: string }) => c.titulo)).toEqual(['Unico']);
  });

  test('recusa data invalida, link sem protocolo e periodo inexistente', async () => {
    await comoEu.put('/api/plano/07-01-2030').send({ cards: [] }).expect(400);
    await comoEu.put('/api/plano/2030-01-07').send({ cards: [{ ...card, link: 'javascript:alert(1)' }] }).expect(400);
    await comoEu.put('/api/plano/2030-01-07').send({ cards: [{ ...card, periodo: 'madrugada' }] }).expect(400);
  });
});

describe('GET /api/plano', () => {
  test('traz todos os dias do intervalo, inclusive os vazios', async () => {
    const resposta = await comoEu.get('/api/plano?de=2030-01-07&ate=2030-01-13').expect(200);

    expect(resposta.body.data).toHaveLength(7);
    expect(resposta.body.data[0].cards).toHaveLength(1);
    expect(resposta.body.data[1]).toEqual({ data: '2030-01-08', cards: [] });
  });

  test('sem parametros, a semana corrente comeca na segunda', async () => {
    const resposta = await comoEu.get('/api/plano').expect(200);

    expect(resposta.body.data).toHaveLength(7);
    expect(resposta.body.data[0].data).toBe(segundaDaSemana(hojeNoFuso()));
  });

  test('recusa intervalo invertido ou longo demais', async () => {
    await comoEu.get('/api/plano?de=2030-01-13&ate=2030-01-07').expect(400);
    await comoEu.get('/api/plano?de=2030-01-01&ate=2030-12-31').expect(400);
  });
});

describe('PATCH /api/plano/cards/:id', () => {
  test('muda o status do card', async () => {
    const dia = await comoEu.get('/api/plano?de=2030-01-07&ate=2030-01-07').expect(200);
    const id = dia.body.data[0].cards[0].id;

    const resposta = await comoEu.patch(`/api/plano/cards/${id}`).send({ status: 'feito' }).expect(200);
    expect(resposta.body.data.status).toBe('feito');

    await comoEu.patch(`/api/plano/cards/${id}`).send({ status: 'quase' }).expect(400);
    await comoEu.patch('/api/plano/cards/999999').send({ status: 'feito' }).expect(404);
  });
});
