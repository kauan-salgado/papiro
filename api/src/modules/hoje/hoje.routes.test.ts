import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { createApp } from '../../app.js';
import { prisma } from '../../lib/prisma.js';
import { como, criarUsuarioDeTeste, montarEdital, removerUsuarioDeTeste } from '../../test/apoio.js';

/** A tela inicial numa resposta so. Dia de referencia: quinta, 14/02/2030. */
const app = createApp();
const DIA = '2030-02-14';

let eu: Awaited<ReturnType<typeof criarUsuarioDeTeste>>;
let comoEu: ReturnType<typeof como>;

beforeAll(async () => {
  eu = await criarUsuarioDeTeste('hoje');
  comoEu = como(app, eu.cookie);
  const edital = await montarEdital(comoEu, '__teste_hoje__', [
    { disciplina: 'Redes', codigoEdital: '1.1', descricao: 'Item A.' },
  ]);

  await comoEu
    .put(`/api/plano/${DIA}`)
    .send({ cards: [{ periodo: 'manha', titulo: 'Card do dia', minutos: 120, blocoCodigo: 'RED' }] })
    .expect(200);

  await comoEu
    .post('/api/ciclo/voltas')
    .send({
      inicio: '2030-02-01',
      blocos: [
        { codigo: 'RED', nome: 'Redes', tipo: 'especifico', metaMinutos: 300, disciplinaIds: [edital.disciplina['Redes']] },
      ],
    })
    .expect(201);

  // Semana de 11 a 17/02: 45 + 30 contam; 10/02 (domingo anterior) nao.
  for (const [data, tempoMinutos] of [['2030-02-11', 45], ['2030-02-14', 30], ['2030-02-10', 100]] as const) {
    await comoEu
      .post('/api/sessoes')
      .send({ disciplinaId: edital.disciplina['Redes'], data, tempoMinutos, tipoEstudo: 'Teoria' })
      .expect(201);
  }

  const erroBase = { tema: 'Tema inventado', tipoErro: 'conceito', confianca: 'duvida', fonte: 'f', banca: 'b' };
  await comoEu.post('/api/erros').send({ ...erroBase, data: '2030-02-10' }).expect(201); // vence 11/02
  await comoEu.post('/api/erros').send({ ...erroBase, data: '2030-02-14' }).expect(201); // vence 15/02

  for (const prova of [
    { nome: 'Prova D', dataProva: '2030-06-01' },
    { nome: 'Prova B', dataProva: '2030-03-01' },
    { nome: 'Prova C', dataProva: '2030-04-01', status: 'inscrito' },
    { nome: 'Prova A', dataProva: '2030-02-20', status: 'desistiu' },
    { nome: 'Prova passada', dataProva: '2030-01-01' },
    { nome: 'Prova E', dataProva: '2030-07-01' },
  ]) {
    await comoEu.post('/api/provas').send(prova).expect(201);
  }
});

afterAll(async () => {
  await removerUsuarioDeTeste(eu.usuario.id);
  await prisma.$disconnect();
});

describe('GET /api/hoje', () => {
  test('junta cards, ciclo, revisoes, semana e proximas provas', async () => {
    const resposta = await comoEu.get(`/api/hoje?data=${DIA}`).expect(200);
    const painel = resposta.body.data;

    expect(painel.data).toBe(DIA);
    expect(painel.cards.map((c: { titulo: string }) => c.titulo)).toEqual(['Card do dia']);
    expect(painel.ciclo).toMatchObject({
      volta: 1,
      blocos: [{ codigo: 'RED', nome: 'Redes', tipo: 'especifico', metaMin: 300, feitoMin: 175 }],
      proximo: { especifico: 'RED', basico: null, simulado: null },
    });
    expect(painel.revisoesVencidas).toBe(1);
    expect(painel.semana).toEqual({ de: '2030-02-11', minutos: 75, metaMinutos: 1680 });
    expect(painel.proximasProvas.map((p: { nome: string }) => p.nome)).toEqual(['Prova B', 'Prova C', 'Prova D']);
    expect(painel.proximasProvas[0].diasRestantes).toBe(15);
  });

  test('sem ciclo nem nada, responde com o painel vazio', async () => {
    const vazio = await criarUsuarioDeTeste('hoje-vazio');

    const resposta = await como(app, vazio.cookie).get('/api/hoje').expect(200);

    expect(resposta.body.data).toMatchObject({
      cards: [],
      ciclo: null,
      revisoesVencidas: 0,
      semana: { minutos: 0, metaMinutos: 1680 },
      proximasProvas: [],
    });

    await removerUsuarioDeTeste(vazio.usuario.id);
  });

  test('data invalida devolve 400', async () => {
    await comoEu.get('/api/hoje?data=amanha').expect(400);
  });
});
