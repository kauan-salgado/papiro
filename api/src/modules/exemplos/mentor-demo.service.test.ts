import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { createApp } from '../../app.js';
import { prisma } from '../../lib/prisma.js';
import { como, criarUsuarioDeTeste, montarEdital, removerUsuarioDeTeste } from '../../test/apoio.js';
import { gerarMentorDemo } from './dados/mentor-demo.js';
import { semearMentorDemo } from './mentor-demo.service.js';

/** Dia de referencia: quinta, 14/02/2030. */
const DIA = '2030-02-14';
const app = createApp();

let eu: Awaited<ReturnType<typeof criarUsuarioDeTeste>>;
let comoEu: ReturnType<typeof como>;
let cargoId = 0;

beforeAll(async () => {
  eu = await criarUsuarioDeTeste('mentor-demo');
  comoEu = como(app, eu.cookie);
  const edital = await montarEdital(comoEu, '__teste_mentor_demo__', [
    { disciplina: 'Segurança da Informação', codigoEdital: '7.1', descricao: 'Item A.' },
    { disciplina: 'Redes de Computadores', codigoEdital: '6.1', descricao: 'Item B.' },
  ]);
  cargoId = edital.cargoId;
});

afterAll(async () => {
  await removerUsuarioDeTeste(eu.usuario.id);
  await prisma.$disconnect();
});

describe('gerarMentorDemo', () => {
  const demo = gerarMentorDemo(DIA);

  test('o plano cobre de uma semana atras a seis meses a frente, sem domingo', () => {
    const datas = demo.cards.map((card) => card.data);

    expect(datas[0]).toBe('2030-02-07');
    expect(datas.at(-1)).toBe('2030-08-13');
    expect(datas.every((data) => new Date(`${data}T12:00:00Z`).getUTCDay() !== 0)).toBe(true);
  });

  test('hoje tem um card feito e o resto pendente; o futuro e todo pendente', () => {
    const deHoje = demo.cards.filter((card) => card.data === DIA);
    const futuros = demo.cards.filter((card) => card.data > DIA);

    expect(deHoje.map((card) => card.status)).toEqual(['feito', 'pendente']);
    expect(futuros.every((card) => card.status === 'pendente')).toBe(true);
  });

  test('acerto fragil nunca vem com certeza, e todo erro tem a escada inteira', () => {
    const frageis = demo.erros.filter((erro) => erro.tipoErro === 'acerto_fragil');

    expect(frageis.length).toBeGreaterThan(0);
    expect(frageis.every((erro) => erro.confianca !== 'certeza')).toBe(true);
    expect(demo.erros.every((erro) => erro.revisoes.length === 5)).toBe(true);
  });

  test('lotes respeitam acertos <= total', () => {
    const linhas = demo.lotes.flatMap((lote) => lote.linhas);

    expect(linhas.every((linha) => linha.total > 0 && linha.acertos <= linha.total)).toBe(true);
  });
});

describe('semearMentorDemo', () => {
  test('preenche as telas do Mentor e rodar de novo nao duplica', async () => {
    const primeira = await semearMentorDemo(eu.usuario.id, cargoId, DIA);
    const segunda = await semearMentorDemo(eu.usuario.id, cargoId, DIA);

    expect(segunda).toEqual(primeira);
    expect(await prisma.erro.count({ where: { usuarioId: eu.usuario.id } })).toBe(primeira.erros);
    expect(await prisma.planoCard.count({ where: { usuarioId: eu.usuario.id } })).toBe(primeira.cards);
    expect(await prisma.cicloVolta.count({ where: { usuarioId: eu.usuario.id } })).toBe(1);

    const painel = (await comoEu.get(`/api/hoje?data=${DIA}`).expect(200)).body.data;

    expect(painel.cards).toHaveLength(2);
    expect(painel.ciclo.blocos.map((b: { codigo: string }) => b.codigo)).toEqual(['SEG', 'RED', 'BD', 'FUN', 'SIM']);
    expect(painel.revisoesVencidas).toBeGreaterThan(0);
    expect(painel.proximasProvas).toHaveLength(2);

    const provas = (await comoEu.get('/api/provas').expect(200)).body.data;
    expect(provas).toHaveLength(3);
  });

  test('disciplina que o cargo nao tem fica sem vinculo, em vez de quebrar', async () => {
    const semVinculo = await prisma.erro.count({ where: { usuarioId: eu.usuario.id, disciplinaId: null } });
    const comVinculo = await prisma.erro.count({ where: { usuarioId: eu.usuario.id, disciplinaId: { not: null } } });

    expect(semVinculo).toBeGreaterThan(0);
    expect(comVinculo).toBeGreaterThan(0);
  });
});
