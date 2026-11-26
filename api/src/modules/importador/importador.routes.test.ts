import request from 'supertest';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { createApp } from '../../app.js';
import { prisma } from '../../lib/prisma.js';
import { como, criarUsuarioDeTeste, removerUsuarioDeTeste } from '../../test/apoio.js';
import { lerDadosDoMentor } from './importar-mentor.js';

/**
 * A sincronizacao que o `mentor.py` chama a cada registro: os arquivos
 * inteiros (fixtures INVENTADAS), reenviados quantas vezes for preciso.
 */
const PASTA = fileURLToPath(new URL('./__fixtures__/mentor', import.meta.url));
const app = createApp({ vitrinePublica: true });

let eu: Awaited<ReturnType<typeof criarUsuarioDeTeste>>;
let comoEu: ReturnType<typeof como>;

beforeAll(async () => {
  eu = await criarUsuarioDeTeste('sincronizar');
  comoEu = como(app, eu.cookie);
});

afterAll(async () => {
  await prisma.concurso.deleteMany({ where: { usuarioId: eu.usuario.id } });
  await removerUsuarioDeTeste(eu.usuario.id);
  await prisma.$disconnect();
});

describe('POST /api/importar/mentor', () => {
  test('importa na conta de quem chama, e reenviar nao duplica', async () => {
    const dados = lerDadosDoMentor(PASTA);

    const primeira = await comoEu.post('/api/importar/mentor').send(dados).expect(200);
    const segunda = await comoEu.post('/api/importar/mentor').send(dados).expect(200);

    expect(primeira.body.data.erros).toEqual({ criados: 2, existentes: 0 });
    expect(segunda.body.data.erros).toEqual({ criados: 0, existentes: 2 });
    expect(segunda.body.data.sessoes.criados).toBe(0);
    expect(await prisma.erro.count({ where: { usuarioId: eu.usuario.id } })).toBe(2);
  });

  test('um registro novo no arquivo entra sozinho, sem mexer no resto', async () => {
    const dados = lerDadosDoMentor(PASTA);
    const comMaisUma = {
      ...dados,
      sessoes: [...dados.sessoes, { data: '2099-03-01', minutos: 45, disciplina: 'Materia Alfa', itens: [], fonte: 'manual' }],
    };

    const resposta = await comoEu.post('/api/importar/mentor').send(comMaisUma).expect(200);

    expect(resposta.body.data.sessoes).toMatchObject({ criados: 1 });
    expect(resposta.body.data.erros.criados).toBe(0);
  });

  test('por padrao, a revisao feita pela API sobrevive; com revisoes=substituir, o arquivo manda', async () => {
    const dados = lerDadosDoMentor(PASTA);
    await comoEu.post('/api/erros/E0007/revisar').send({ resultado: 'acertou' }).expect(200);

    const mantendo = await comoEu.post('/api/importar/mentor').send(dados).expect(200);
    expect(mantendo.body.data.revisoes.errosRessincronizados).toBe(0);
    expect((await comoEu.get('/api/erros/E0007').expect(200)).body.data.revisoes[0].resultado).toBe('acertou');

    const substituindo = await comoEu.post('/api/importar/mentor?revisoes=substituir').send(dados).expect(200);
    expect(substituindo.body.data.revisoes.errosRessincronizados).toBe(1);

    const depois = (await comoEu.get('/api/erros/E0007').expect(200)).body.data.revisoes;
    const doArquivo = dados.erros.find((erro) => erro.id === 'E0007')?.revisoes ?? [];
    expect(depois.map((r: { resultado: string | null }) => r.resultado)).toEqual(doArquivo.map((r) => r.resultado));

    // Ja igual ao arquivo: nao ha o que refazer.
    const denovo = await comoEu.post('/api/importar/mentor?revisoes=substituir').send(dados).expect(200);
    expect(denovo.body.data.revisoes.errosRessincronizados).toBe(0);
  });

  test('arquivo fora do formato e recusado antes de gravar', async () => {
    const resposta = await comoEu.post('/api/importar/mentor').send({ edital: { edital: '', itens: [] } });

    expect(resposta.status).toBe(400);
  });

  test('visitante da vitrine nao importa nada', async () => {
    await request(app).post('/api/importar/mentor').send(lerDadosDoMentor(PASTA)).expect(401);
  });
});
