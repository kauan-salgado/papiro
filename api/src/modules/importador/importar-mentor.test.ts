import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { createApp } from '../../app.js';
import { prisma } from '../../lib/prisma.js';
import { como, criarUsuarioDeTeste, removerUsuarioDeTeste } from '../../test/apoio.js';
import { executar, exigirBancoLocal, lerArgumentos } from './cli.js';
import {
  conferirNoBanco,
  conferirNosArquivos,
  importarMentor,
  lerDadosDoMentor,
  statusDaProva,
  type ResultadoDaImportacao,
} from './importar-mentor.js';

/**
 * Importador do Mentor contra fixtures INVENTADAS (nenhum dado real de estudo
 * entra no repositorio). O que importa: a contagem fecha com os JSON, os
 * codigos e as revisoes sobrevivem, e rodar de novo nao duplica nada.
 */
const PASTA = fileURLToPath(new URL('./__fixtures__/mentor', import.meta.url));
const app = createApp();

let eu: Awaited<ReturnType<typeof criarUsuarioDeTeste>>;
let primeira: ResultadoDaImportacao;
let segunda: ResultadoDaImportacao;

beforeAll(async () => {
  eu = await criarUsuarioDeTeste('importador');
  const dados = lerDadosDoMentor(PASTA);
  primeira = await importarMentor(dados, eu.usuario.id);
  segunda = await importarMentor(dados, eu.usuario.id);
});

afterAll(async () => {
  await prisma.concurso.deleteMany({ where: { usuarioId: eu.usuario.id } });
  await removerUsuarioDeTeste(eu.usuario.id);
  await prisma.$disconnect();
});

describe('primeira importacao', () => {
  test('cria o edital e as disciplinas que faltam, sem as pseudo-disciplinas', async () => {
    expect(primeira.topicos.criados).toBe(3);

    const nomes = (
      await prisma.disciplina.findMany({ where: { cargoId: primeira.cargoId }, orderBy: { id: 'asc' } })
    ).map((d) => d.nome);
    expect(nomes).toEqual(['Materia Alfa', 'Materia Beta', 'Materia Gama', 'Materia Delta']);

    const concurso = await prisma.concurso.findUniqueOrThrow({ where: { id: primeira.concursoId } });
    expect(concurso.banca).toBe('Banca Inventada');
  });

  test('sessoes: ignora a de 0 minuto e mantem duas identicas como duas', () => {
    expect(primeira.sessoes).toEqual({ criados: 6, existentes: 0, ignoradas: 1 });
  });

  test('a sessao com item do edital cai no topico; Revisao vira tipo Revisao', async () => {
    const sessoes = await prisma.sessaoEstudo.findMany({
      where: { cargoId: primeira.cargoId },
      include: { topico: true },
      orderBy: { id: 'asc' },
    });

    expect(sessoes.filter((s) => s.topico?.codigoEdital === '1.2')).toHaveLength(2);
    expect(sessoes.find((s) => s.tipoEstudo === 'Revisao')?.disciplinaId).toBeNull();
    expect(sessoes.find((s) => s.chaveImportacao === 'toggl:111')?.observacoes).toBe('[Daily study]');
  });

  test('erros preservam o codigo, as datas e os resultados das revisoes', async () => {
    const erro = await como(app, eu.cookie).get('/api/erros/E0001').expect(200);
    const revisoes = erro.body.data.revisoes;

    expect(erro.body.data.topico.codigoEdital).toBe('1.1');
    expect(revisoes).toHaveLength(7);
    expect(revisoes[0]).toMatchObject({ dataPrevista: '2099-01-06', resultado: 'acertou', feitaEm: '2099-01-06' });
    expect(revisoes[1]).toMatchObject({ resultado: 'errou', feitaEm: '2099-01-09' });
    expect(revisoes[2]).toMatchObject({ dataPrevista: '2099-01-10', resultado: null, feitaEm: null });

    const fragil = await como(app, eu.cookie).get('/api/erros/E0007').expect(200);
    expect(fragil.body.data).toMatchObject({ tipoErro: 'acerto_fragil', itemEdital: '3.7-3.8', topicoId: null });
  });

  test('o proximo erro criado pela API continua a numeracao', async () => {
    const novo = await como(app, eu.cookie)
      .post('/api/erros')
      .send({ tema: 'Depois da importacao', tipoErro: 'leitura', confianca: 'chute', fonte: 'f', banca: 'b' })
      .expect(201);

    expect(novo.body.data.codigo).toBe('E0008');
    await prisma.erro.deleteMany({ where: { usuarioId: eu.usuario.id, codigo: 'E0008' } });
  });

  test('ciclo: duas voltas, a primeira fechada no inicio da segunda, progresso por SUM', async () => {
    expect(primeira.voltas.criados).toBe(2);

    const ciclo = await como(app, eu.cookie).get('/api/ciclo').expect(200);
    const porCodigo = Object.fromEntries(
      ciclo.body.data.blocos.map((b: { codigo: string }) => [b.codigo, b]),
    );

    expect(ciclo.body.data.volta).toMatchObject({ numero: 2, inicio: '2099-01-10', concluidaEm: null });
    expect(porCodigo['ALF']).toMatchObject({ metaMin: 150, feitoMin: 120 });
    expect(porCodigo['GAM']).toMatchObject({ metaMin: 60, feitoMin: 45 });
    expect(porCodigo['SIM']).toMatchObject({ metaMin: 90, feitoMin: 50 });
    expect(ciclo.body.data.foraDoCicloMin).toBe(20); // a revisao

    const volta1 = await prisma.cicloVolta.findFirstOrThrow({ where: { usuarioId: eu.usuario.id, numero: 1 } });
    expect(volta1.concluidaEm?.toISOString().slice(0, 10)).toBe('2099-01-10');
  });

  test('lotes, calibracao, simulado e provas', async () => {
    expect(primeira.lotes).toEqual({ criados: 2, existentes: 0, linhasCriadas: 3 });

    const calibracao = await como(app, eu.cookie).get('/api/calibracao').expect(200);
    expect(calibracao.body.data.certeza).toEqual({ acertos: 7, total: 8, pct: 87.5 });

    expect(primeira.simulados.criados).toBe(1);

    const provas = await como(app, eu.cookie).get('/api/provas').expect(200);
    expect(provas.body.data.map((p: { status: string }) => p.status)).toEqual(['realizada', 'agendada']);
    expect(provas.body.data[0].observacoes).toContain('aguardando_gabarito');
  });

  test('a conferencia do banco fecha com os arquivos', async () => {
    const banco = await conferirNoBanco(eu.usuario.id, primeira.cargoId);
    const arquivos = conferirNosArquivos(lerDadosDoMentor(PASTA));

    expect(banco).toEqual(arquivos);
    expect(arquivos).toMatchObject({ erros: 2, revisoesPendentes: 10, sessoes: 6, minutos: 265, lotes: 2 });
  });
});

describe('segunda importacao', () => {
  test('nao cria nada de novo', () => {
    expect(segunda.disciplinas.criados).toBe(0);
    expect(segunda.topicos.criados).toBe(0);
    expect(segunda.sessoes.criados).toBe(0);
    expect(segunda.erros).toEqual({ criados: 0, existentes: 2 });
    expect(segunda.revisoes.criadas).toBe(0);
    expect(segunda.lotes).toEqual({ criados: 0, existentes: 2, linhasCriadas: 0 });
    expect(segunda.voltas.criados).toBe(0);
    expect(segunda.simulados.criados).toBe(0);
    expect(segunda.provas.criados).toBe(0);
    expect(segunda.cargoId).toBe(primeira.cargoId);
  });

  test('nao desfaz o que foi revisado pela API depois da importacao', async () => {
    await como(app, eu.cookie).post('/api/erros/E0007/revisar').send({ resultado: 'acertou' }).expect(200);

    await importarMentor(lerDadosDoMentor(PASTA), eu.usuario.id);

    const erro = await como(app, eu.cookie).get('/api/erros/E0007').expect(200);
    expect(erro.body.data.revisoes[0].resultado).toBe('acertou');
  });
});

describe('bordas', () => {
  test('pasta sem edital.json e recusada', () => {
    expect(() => lerDadosDoMentor(tmpdir())).toThrow('edital.json');
  });

  test('arquivo fora do formato para antes de gravar', () => {
    const pasta = mkdtempSync(join(tmpdir(), 'mentor-'));
    writeFileSync(join(pasta, 'edital.json'), JSON.stringify({ edital: 'x', itens: [] }));
    writeFileSync(join(pasta, 'erros.json'), JSON.stringify({ erros: [{ id: 'X1' }] }));

    expect(() => lerDadosDoMentor(pasta)).toThrow('erros.json fora do formato');
  });

  test('status sem equivalente vira realizada ou agendada pela data', () => {
    expect(statusDaProva('inscrito', '2099-01-01', '2026-01-01')).toBe('inscrito');
    expect(statusDaProva('sem_caderno', '2025-01-01', '2026-01-01')).toBe('realizada');
    expect(statusDaProva(null, null, '2026-01-01')).toBe('agendada');
  });

  test('so aceita banco local', () => {
    expect(() => exigirBancoLocal('postgresql://u:p@localhost:5433/x')).not.toThrow();
    expect(() => exigirBancoLocal('postgresql://u:p@db:5432/x')).not.toThrow();
    expect(() => exigirBancoLocal('postgresql://u:p@ep-x.sa-east-1.aws.neon.tech/x')).toThrow('Recusado');
    expect(() => exigirBancoLocal(undefined)).toThrow('invalida');
  });

  test('argumentos obrigatorios e ~ expandido', () => {
    expect(() => lerArgumentos(['--dir', '/tmp'])).toThrow('Uso');
    expect(lerArgumentos(['--dir', '~/x', '--usuario', 'fulano']).dir).not.toContain('~');
    expect(lerArgumentos(['--dir', '/tmp', '--usuario', 'fulano']).bancoRemoto).toBe(false);
    expect(lerArgumentos(['--dir', '/tmp', '--usuario', 'fulano', '--banco-remoto']).bancoRemoto).toBe(true);
    // No ar a conta nasce do login: criar uma pelo importador deixaria os dados orfaos.
    expect(() =>
      lerArgumentos(['--dir', '/tmp', '--usuario', 'fulano', '--banco-remoto', '--criar-usuario']),
    ).toThrow('entre com o GitHub');
  });
});

describe('linha de comando', () => {
  test('cria o usuario local quando pedido e imprime a conferencia', async () => {
    const login = `__teste_cli_${Date.now()}`;
    const linhas: string[] = [];

    try {
      await expect(executar(['--dir', PASTA, '--usuario', login], () => undefined)).rejects.toThrow(
        '--criar-usuario',
      );
      await executar(['--dir', PASTA, '--usuario', login, '--criar-usuario'], (l) => linhas.push(l));

      expect(linhas.join('\n')).toContain('Conferencia');
      expect(linhas.filter((l) => l.includes('DIFERENTE'))).toEqual([]);

      const criado = await prisma.usuario.findFirstOrThrow({ where: { login } });
      expect(criado.githubId).toBe(`local-${login}`);
    } finally {
      await prisma.usuario.deleteMany({ where: { login } });
    }
  });
});
