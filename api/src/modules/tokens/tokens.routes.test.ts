import request from 'supertest';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { createApp } from '../../app.js';
import { prisma } from '../../lib/prisma.js';
import { como, comToken, criarUsuarioDeTeste, removerUsuarioDeTeste } from '../../test/apoio.js';
import { hashDoToken } from './tokens.service.js';

/**
 * O token pessoal e a porta por onde a IA grava. Ele precisa autenticar como
 * o cookie, morrer quando revogado e nunca ficar em claro no banco.
 */
const app = createApp();

let eu: Awaited<ReturnType<typeof criarUsuarioDeTeste>>;
let comoEu: ReturnType<typeof como>;

beforeAll(async () => {
  eu = await criarUsuarioDeTeste('tokens');
  comoEu = como(app, eu.cookie);
});

afterAll(async () => {
  await removerUsuarioDeTeste(eu.usuario.id);
  await prisma.$disconnect();
});

describe('POST /api/tokens', () => {
  test('devolve o token em claro uma unica vez e guarda so o sha256', async () => {
    const resposta = await comoEu.post('/api/tokens').send({ nome: 'Claude' }).expect(201);
    const { id, token } = resposta.body.data;

    expect(token).toMatch(/^papiro_[A-Za-z0-9_-]{40,}$/);

    const gravado = await prisma.tokenApi.findUniqueOrThrow({ where: { id } });
    expect(gravado.hash).toBe(hashDoToken(token));
    expect(gravado.hash).not.toContain(token);
  });

  test('a lista nao traz token nem hash', async () => {
    const resposta = await comoEu.get('/api/tokens').expect(200);

    expect(resposta.body.data.length).toBeGreaterThan(0);
    for (const item of resposta.body.data) {
      expect(item).not.toHaveProperty('token');
      expect(item).not.toHaveProperty('hash');
    }
  });

  test('recusa nome vazio', async () => {
    await comoEu.post('/api/tokens').send({ nome: '  ' }).expect(400);
  });
});

describe('Authorization: Bearer', () => {
  test('autentica, registra o ultimo uso e nao loga o token', async () => {
    const espiao = vi.spyOn(console, 'log');
    const avisos = vi.spyOn(console, 'warn');
    const criado = await comoEu.post('/api/tokens').send({ nome: 'IA' }).expect(201);
    const { id, token } = criado.body.data;

    const resposta = await comToken(app, token).get('/api/auth/eu').expect(200);
    expect(resposta.body.data.id).toBe(eu.usuario.id);

    const concursos = await comToken(app, token).get('/api/concursos').expect(200);
    expect(concursos.body.success).toBe(true);

    const gravado = await prisma.tokenApi.findUniqueOrThrow({ where: { id } });
    expect(gravado.ultimoUso).not.toBeNull();

    const tudoLogado = [...espiao.mock.calls, ...avisos.mock.calls].flat().join(' ');
    expect(tudoLogado).not.toContain(token);
    espiao.mockRestore();
    avisos.mockRestore();
  });

  test('o token tambem escreve', async () => {
    const { body } = await comoEu.post('/api/tokens').send({ nome: 'escrita' }).expect(201);

    await comToken(app, body.data.token)
      .post('/api/provas')
      .send({ nome: '__teste_token__ Prova' })
      .expect(201);
  });

  test('token revogado nao autentica', async () => {
    const { body } = await comoEu.post('/api/tokens').send({ nome: 'revogar' }).expect(201);

    await comoEu.delete(`/api/tokens/${body.data.id}`).expect(204);
    await comToken(app, body.data.token).get('/api/concursos').expect(401);

    // Revogar de novo e inofensivo.
    await comoEu.delete(`/api/tokens/${body.data.id}`).expect(204);
  });

  test.each([
    ['inventado', 'papiro_naoexiste'],
    ['sem prefixo', 'qualquercoisa'],
  ])('token %s responde 401', async (_rotulo, token) => {
    await comToken(app, token).get('/api/concursos').expect(401);
  });

  test('token invalido nao vira visitante quando a vitrine esta aberta', async () => {
    const comVitrine = createApp({ vitrinePublica: true });

    await request(comVitrine)
      .get('/api/concursos')
      .set('Authorization', 'Bearer papiro_invalido')
      .expect(401);
  });

  test('cabecalho que nao e Bearer e ignorado', async () => {
    await request(app).get('/api/concursos').set('Authorization', 'Basic abc').expect(401);
  });
});

describe('isolamento dos tokens', () => {
  test('ninguem lista nem revoga o token de outra pessoa', async () => {
    const outro = await criarUsuarioDeTeste('tokens-vizinho');
    const dele = como(app, outro.cookie);
    const meu = await comoEu.post('/api/tokens').send({ nome: 'meu' }).expect(201);

    const lista = await dele.get('/api/tokens').expect(200);
    expect(lista.body.data.map((t: { id: number }) => t.id)).not.toContain(meu.body.data.id);

    await dele.delete(`/api/tokens/${meu.body.data.id}`).expect(404);
    await comToken(app, meu.body.data.token).get('/api/concursos').expect(200);

    await removerUsuarioDeTeste(outro.usuario.id);
  });
});
