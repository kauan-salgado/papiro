import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { createApp } from '../../app.js';
import { paraDataDoBanco } from '../../lib/datas.js';
import { prisma } from '../../lib/prisma.js';
import { como, criarUsuarioDeTeste, montarEdital, removerUsuarioDeTeste } from '../../test/apoio.js';

/**
 * Erro com revisao espacada: as regras sao as do mentor.py (1/3/7/14/30 dias,
 * errar recomeca a escada). Dados inventados.
 */
const app = createApp();

let eu: Awaited<ReturnType<typeof criarUsuarioDeTeste>>;
let comoEu: ReturnType<typeof como>;
let edital: Awaited<ReturnType<typeof montarEdital>>;

const erroBase = {
  tema: 'Tema inventado A',
  tipoErro: 'conceito',
  confianca: 'certeza',
  fonte: 'banco-ficticio',
  banca: 'banca-x',
};

beforeAll(async () => {
  eu = await criarUsuarioDeTeste('erros');
  comoEu = como(app, eu.cookie);
  edital = await montarEdital(comoEu, '__teste_erros__', [
    { disciplina: 'Redes', codigoEdital: '1.1', descricao: 'Item A.' },
    { disciplina: 'Seguranca', codigoEdital: '2.1', descricao: 'Item B.' },
  ]);
});

afterAll(async () => {
  await removerUsuarioDeTeste(eu.usuario.id);
  await prisma.$disconnect();
});

describe('POST /api/erros', () => {
  test('cria com codigo sequencial e as 5 revisoes a partir da data', async () => {
    const resposta = await comoEu
      .post('/api/erros')
      .send({ ...erroBase, data: '2020-01-10', disciplinaId: edital.disciplina['Redes'] })
      .expect(201);
    const erro = resposta.body.data;

    expect(erro.codigo).toBe('E0001');
    expect(erro.disciplina.nome).toBe('Redes');
    expect(erro.revisoes.map((r: { dataPrevista: string }) => r.dataPrevista)).toEqual([
      '2020-01-11',
      '2020-01-13',
      '2020-01-17',
      '2020-01-24',
      '2020-02-09',
    ]);
    expect(erro.revisoes.every((r: { resultado: null }) => r.resultado === null)).toBe(true);

    const segundo = await comoEu.post('/api/erros').send({ ...erroBase, data: '2020-01-12' }).expect(201);
    expect(segundo.body.data.codigo).toBe('E0002');
  });

  test('deriva a disciplina do topico', async () => {
    const resposta = await comoEu
      .post('/api/erros')
      .send({ ...erroBase, topicoId: edital.topico['2.1'] })
      .expect(201);

    expect(resposta.body.data.disciplinaId).toBe(edital.disciplina['Seguranca']);
    expect(resposta.body.data.topico.codigoEdital).toBe('2.1');
  });

  test('recusa topico de outra disciplina', async () => {
    await comoEu
      .post('/api/erros')
      .send({ ...erroBase, topicoId: edital.topico['2.1'], disciplinaId: edital.disciplina['Redes'] })
      .expect(400);
  });

  test('acerto fragil com certeza e recusado pela API', async () => {
    const resposta = await comoEu
      .post('/api/erros')
      .send({ ...erroBase, tipoErro: 'acerto_fragil', confianca: 'certeza' })
      .expect(400);

    expect(resposta.body.detalhes.fieldErrors).toHaveProperty('confianca');
  });

  test('e pelo CHECK do banco, mesmo contornando a API', async () => {
    const gravar = prisma.erro.create({
      data: {
        usuarioId: eu.usuario.id,
        codigo: 'E9999',
        tema: 'x',
        tipoErro: 'acerto_fragil',
        confianca: 'certeza',
        fonte: 'x',
        banca: 'x',
        data: paraDataDoBanco('2020-01-01'),
      },
    });

    await expect(gravar).rejects.toMatchObject({
      meta: { driverAdapterError: { cause: { code: '23514' } } },
    });
  });

  test('CHECK da revisao: resultado sem data feita e recusado', async () => {
    const erro = await prisma.erro.findFirstOrThrow({ where: { usuarioId: eu.usuario.id } });
    const gravar = prisma.revisao.create({
      data: { erroId: erro.id, dataPrevista: paraDataDoBanco('2020-01-01'), resultado: 'acertou' },
    });

    await expect(gravar).rejects.toMatchObject({
      meta: { driverAdapterError: { cause: { code: '23514' } } },
    });
  });

  test('aceita acerto fragil com duvida', async () => {
    await comoEu
      .post('/api/erros')
      .send({ ...erroBase, tipoErro: 'acerto_fragil', confianca: 'duvida', data: '2020-03-01' })
      .expect(201);
  });
});

describe('GET /api/erros', () => {
  test('filtra por disciplina, tipo e tema', async () => {
    const porDisciplina = await comoEu
      .get(`/api/erros?disciplinaId=${edital.disciplina['Redes']}`)
      .expect(200);
    expect(porDisciplina.body.data.map((e: { codigo: string }) => e.codigo)).toEqual(['E0001']);

    const porTipo = await comoEu.get('/api/erros?tipoErro=acerto_fragil').expect(200);
    expect(porTipo.body.data).toHaveLength(1);

    const porTema = await comoEu.get('/api/erros?tema=inventado').expect(200);
    expect(porTema.body.data.length).toBeGreaterThanOrEqual(4);
  });

  test('busca pelo codigo, sem diferenciar caixa', async () => {
    const resposta = await comoEu.get('/api/erros/e0001').expect(200);
    expect(resposta.body.data.codigo).toBe('E0001');

    await comoEu.get('/api/erros/E0777').expect(404);
    await comoEu.get('/api/erros/xyz').expect(400);
  });
});

describe('POST /api/erros/:codigo/revisar', () => {
  test('acertar fecha a revisao mais antiga e mantem as outras', async () => {
    const resposta = await comoEu
      .post('/api/erros/E0001/revisar')
      .send({ resultado: 'acertou', data: '2020-01-11' })
      .expect(200);
    const revisoes = resposta.body.data.revisoes;

    expect(revisoes).toHaveLength(5);
    expect(revisoes[0]).toMatchObject({ resultado: 'acertou', feitaEm: '2020-01-11' });
    expect(revisoes.slice(1).every((r: { resultado: null }) => r.resultado === null)).toBe(true);
  });

  test('errar fecha como errou e recomeca a escada a partir do dia', async () => {
    const resposta = await comoEu
      .post('/api/erros/E0001/revisar')
      .send({ resultado: 'errou', data: '2020-01-20' })
      .expect(200);
    const revisoes = resposta.body.data.revisoes;

    // 1 acertou + 1 errou + 5 novas
    expect(revisoes).toHaveLength(7);
    expect(revisoes[1]).toMatchObject({
      resultado: 'errou',
      dataPrevista: '2020-01-13',
      feitaEm: '2020-01-20',
    });
    expect(revisoes.slice(2).map((r: { dataPrevista: string }) => r.dataPrevista)).toEqual([
      '2020-01-21',
      '2020-01-23',
      '2020-01-27',
      '2020-02-03',
      '2020-02-19',
    ]);
  });

  test('depois de concluir as 5, nao ha mais o que revisar', async () => {
    for (let i = 0; i < 5; i += 1) {
      await comoEu.post('/api/erros/E0002/revisar').send({ resultado: 'acertou' }).expect(200);
    }

    const resposta = await comoEu
      .post('/api/erros/E0002/revisar')
      .send({ resultado: 'acertou' })
      .expect(409);
    expect(resposta.body.error).toContain('concluiu');
  });

  test('erro inexistente devolve 404 e resultado invalido 400', async () => {
    await comoEu.post('/api/erros/E0777/revisar').send({ resultado: 'acertou' }).expect(404);
    await comoEu.post('/api/erros/E0001/revisar').send({ resultado: 'talvez' }).expect(400);
  });
});

describe('GET /api/revisoes', () => {
  test('a fila traz uma revisao por erro, a mais antiga, com o atraso', async () => {
    const resposta = await comoEu.get('/api/revisoes?vencidas=1&data=2020-01-25').expect(200);
    const fila = resposta.body.data;

    // E0001 (proxima 2020-01-21). E0002 concluiu; os demais sao de hoje ou de marco.
    expect(fila.map((r: { codigo: string }) => r.codigo)).toEqual(['E0001']);
    expect(fila[0]).toMatchObject({ dataPrevista: '2020-01-21', atrasoDias: 4 });
  });

  test('sem o filtro de vencidas, traz a fila inteira', async () => {
    const resposta = await comoEu.get('/api/revisoes?data=2020-01-25').expect(200);
    const codigos = resposta.body.data.map((r: { codigo: string }) => r.codigo);

    expect(codigos).toContain('E0001');
    expect(codigos).not.toContain('E0002');
    expect(resposta.body.data.find((r: { codigo: string }) => r.codigo !== 'E0001').atrasoDias).toBe(0);
  });
});
