import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { z } from 'zod';
import { formatarDataISO, hojeNoFuso, paraDataDoBanco } from '../../lib/datas.js';
import { prisma } from '../../lib/prisma.js';
import type { StatusProva } from '../../generated/prisma/client.js';
import {
  cicloSchema,
  editalSchema,
  errosSchema,
  provasSchema,
  questoesSchema,
  sessoesSchema,
  simuladosSchema,
  type DadosDoMentor,
} from './mentor.formato.js';

/**
 * Importador dos dados do Mentor (`~/Mentor/data`) para um usuario do Papiro.
 *
 * Idempotente: cada registro tem uma chave natural (codigo do erro, toggl_id,
 * hash do conteudo, numero da volta...) e o que ja existe e pulado, nunca
 * duplicado nem sobrescrito. Rodar duas vezes da o mesmo banco.
 */

/** "Disciplinas" do Toggl/Mentor que nao sao materia: viram sessao do cargo. */
export const PSEUDO_DISCIPLINAS = new Set(['Daily study', 'My projects', 'Revisão', 'Simulado', 'sem_item']);

const LIMITE_TEMA = 200;
const LIMITE_NOME = 150;

function lerJson<T extends z.ZodType>(dir: string, arquivo: string, schema: T, vazio: unknown): z.infer<T> {
  const caminho = join(dir, arquivo);
  const bruto: unknown = existsSync(caminho) ? JSON.parse(readFileSync(caminho, 'utf8')) : vazio;
  const lido = schema.safeParse(bruto);

  if (!lido.success) {
    const primeiro = lido.error.issues[0];
    throw new Error(`${arquivo} fora do formato esperado: ${primeiro?.path.join('.')} ${primeiro?.message}`);
  }

  return lido.data;
}

export function lerDadosDoMentor(dir: string): DadosDoMentor {
  if (!existsSync(join(dir, 'edital.json'))) {
    throw new Error(`edital.json nao encontrado em ${dir}.`);
  }

  return {
    edital: lerJson(dir, 'edital.json', editalSchema, null),
    sessoes: lerJson(dir, 'sessoes.json', sessoesSchema, { sessoes: [] }).sessoes,
    erros: lerJson(dir, 'erros.json', errosSchema, { erros: [] }).erros,
    lotes: lerJson(dir, 'questoes.json', questoesSchema, { lotes: [] }).lotes,
    voltas: lerJson(dir, 'ciclo.json', cicloSchema, { voltas: [] }).voltas,
    simulados: lerJson(dir, 'simulados.json', simuladosSchema, { simulados: [] }).simulados,
    provas: lerJson(dir, 'provas.json', provasSchema, { provas: [] }).provas,
  };
}

function cortar(valor: string | null | undefined, limite: number): string | null {
  return valor ? valor.slice(0, limite) : null;
}

function hash(valor: unknown): string {
  return createHash('sha1').update(JSON.stringify(valor)).digest('hex');
}

/** UUID estavel a partir do conteudo: o mesmo lote gera sempre o mesmo grupo. */
function uuidDoConteudo(chave: string): string {
  const h = createHash('sha256').update(chave).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/**
 * Chave de conteudo com contador de ocorrencia: dois registros identicos no
 * JSON (duas sessoes iguais no mesmo dia) continuam sendo dois.
 */
function chavesPorConteudo<T>(prefixo: string, registros: readonly T[]): string[] {
  const vistos = new Map<string, number>();

  return registros.map((registro) => {
    const h = hash(registro);
    const n = vistos.get(h) ?? 0;
    vistos.set(h, n + 1);
    return `${prefixo}:${h}:${n}`;
  });
}

function bancaDoEdital(nome: string): string | null {
  return /,\s*([^,()]+)\)\s*$/.exec(nome)?.[1]?.trim() ?? null;
}

export type Contagem = { readonly criados: number; readonly existentes: number };

export type ResultadoDaImportacao = {
  readonly concursoId: number;
  readonly cargoId: number;
  readonly disciplinas: Contagem;
  readonly topicos: Contagem;
  readonly sessoes: Contagem & { readonly ignoradas: number };
  readonly erros: Contagem;
  readonly revisoes: { readonly criadas: number; readonly errosRessincronizados: number };
  readonly lotes: Contagem & { readonly linhasCriadas: number };
  readonly voltas: Contagem;
  readonly simulados: Contagem;
  readonly provas: Contagem;
};

async function garantirEdital(dados: DadosDoMentor, usuarioId: number) {
  const nomeDoConcurso = dados.edital.edital.slice(0, LIMITE_NOME);
  const nomeDoCargo = (dados.edital.edital.split(' (')[0] ?? nomeDoConcurso).slice(0, LIMITE_NOME);

  const concurso =
    (await prisma.concurso.findFirst({ where: { usuarioId, nome: nomeDoConcurso } })) ??
    (await prisma.concurso.create({
      data: { usuarioId, nome: nomeDoConcurso, banca: bancaDoEdital(dados.edital.edital) },
    }));

  const cargo =
    (await prisma.cargo.findFirst({ where: { concursoId: concurso.id, nome: nomeDoCargo } })) ??
    (await prisma.cargo.create({ data: { concursoId: concurso.id, nome: nomeDoCargo } }));

  return { concursoId: concurso.id, cargoId: cargo.id };
}

/** Disciplinas do edital primeiro (na ordem dele), depois as que so aparecem no historico. */
function nomesDeDisciplinas(dados: DadosDoMentor): string[] {
  const nomes = [
    ...dados.edital.itens.map((i) => i.disciplina),
    ...dados.voltas.flatMap((v) => v.blocos.flatMap((b) => b.disciplinas)),
    ...dados.erros.map((e) => e.disciplina),
    ...dados.lotes.map((l) => l.disciplina),
    ...dados.sessoes.map((s) => s.disciplina),
  ];

  return [...new Set(nomes.filter((n): n is string => !!n && !PSEUDO_DISCIPLINAS.has(n)))];
}

async function garantirDisciplinasETopicos(dados: DadosDoMentor, cargoId: number) {
  const nomes = nomesDeDisciplinas(dados);
  const antes = await prisma.disciplina.count({ where: { cargoId, nome: { in: nomes } } });

  await prisma.disciplina.createMany({
    data: nomes.map((nome) => ({ cargoId, nome: nome.slice(0, 120) })),
    skipDuplicates: true,
  });

  const disciplinas = await prisma.disciplina.findMany({ where: { cargoId }, select: { id: true, nome: true } });
  const idDaDisciplina = new Map(disciplinas.map((d) => [d.nome, d.id]));

  const topicosAntes = await prisma.topico.count({ where: { disciplina: { cargoId } } });
  const topicos = await prisma.topico.createMany({
    data: dados.edital.itens.flatMap((item, ordem) => {
      const disciplinaId = idDaDisciplina.get(item.disciplina);
      return disciplinaId ? [{ disciplinaId, codigoEdital: item.id, descricao: item.titulo, ordem }] : [];
    }),
    skipDuplicates: true,
  });

  const todosOsTopicos = await prisma.topico.findMany({
    where: { disciplina: { cargoId } },
    select: { id: true, disciplinaId: true, codigoEdital: true },
  });
  const idDoTopico = new Map(todosOsTopicos.map((t) => [`${t.disciplinaId}|${t.codigoEdital}`, t.id]));

  return {
    idDaDisciplina,
    /** Topico do item na disciplina dada, ou null (item de outra materia ou fora do edital). */
    topicoDe: (disciplinaId: number | null, item: string | null | undefined) =>
      disciplinaId && item ? (idDoTopico.get(`${disciplinaId}|${item}`) ?? null) : null,
    disciplinas: { criados: nomes.length - antes, existentes: antes },
    topicos: { criados: topicos.count, existentes: topicosAntes },
  };
}

type Mapas = Awaited<ReturnType<typeof garantirDisciplinasETopicos>>;

function disciplinaDe(mapas: Mapas, nome: string | null | undefined): number | null {
  return nome && !PSEUDO_DISCIPLINAS.has(nome) ? (mapas.idDaDisciplina.get(nome) ?? null) : null;
}

async function importarSessoes(dados: DadosDoMentor, cargoId: number, mapas: Mapas) {
  const validas = dados.sessoes.filter((s) => s.minutos > 0);
  const chavesDeConteudo = chavesPorConteudo('manual', validas);

  const linhas = validas.map((s, i) => {
    const disciplinaId = disciplinaDe(mapas, s.disciplina);
    const topicoId = s.itens.map((item) => mapas.topicoDe(disciplinaId, item)).find((t) => t !== null) ?? null;

    return {
      cargoId,
      disciplinaId,
      topicoId,
      data: paraDataDoBanco(s.data),
      tempoMinutos: Math.min(s.minutos, 1440),
      tipoEstudo: s.disciplina === 'Revisão' ? ('Revisao' as const) : ('Teoria' as const),
      observacoes: [s.disciplina && disciplinaId === null ? `[${s.disciplina}]` : null, s.nota || null]
        .filter(Boolean)
        .join(' ') || null,
      chaveImportacao: s.toggl_id ? `toggl:${s.toggl_id}` : (chavesDeConteudo[i] ?? null),
    };
  });

  const { count } = await prisma.sessaoEstudo.createMany({ data: linhas, skipDuplicates: true });

  return { criados: count, existentes: linhas.length - count, ignoradas: dados.sessoes.length - validas.length };
}

async function importarErros(dados: DadosDoMentor, usuarioId: number, mapas: Mapas) {
  const existentes = new Set(
    (await prisma.erro.findMany({ where: { usuarioId }, select: { codigo: true } })).map((e) => e.codigo),
  );
  const novos = dados.erros.filter((e) => !existentes.has(e.id));

  const revisoesCriadas = await prisma.$transaction(async (tx) => {
    await tx.erro.createMany({
      data: novos.map((e) => {
        const disciplinaId = disciplinaDe(mapas, e.disciplina);
        return {
          usuarioId,
          codigo: e.id,
          disciplinaId,
          topicoId: mapas.topicoDe(disciplinaId, e.item_edital),
          tema: e.tema.slice(0, LIMITE_TEMA),
          tipoErro: e.tipo_erro,
          confianca: e.confianca,
          fonte: e.fonte.slice(0, 80),
          banca: e.banca.slice(0, 80),
          concurso: cortar(e.concurso, LIMITE_NOME),
          itemEdital: cortar(e.item_edital, 40),
          enunciado: e.enunciado ?? null,
          respostaDada: e.resposta_dada ?? null,
          gabarito: e.gabarito ?? null,
          explicacao: e.explicacao ?? null,
          data: paraDataDoBanco(e.data),
        };
      }),
    });

    const ids = new Map(
      (
        await tx.erro.findMany({
          where: { usuarioId, codigo: { in: novos.map((e) => e.id) } },
          select: { id: true, codigo: true },
        })
      ).map((e) => [e.codigo, e.id]),
    );

    // O Mentor guarda na revisao feita a data em que foi feita (a prevista
    // original se perde); as duas colunas recebem essa data.
    const { count } = await tx.revisao.createMany({
      data: novos.flatMap((e) =>
        e.revisoes.map((r) => ({
          erroId: ids.get(e.id) ?? 0,
          dataPrevista: paraDataDoBanco(r.data),
          resultado: r.resultado,
          feitaEm: r.resultado ? paraDataDoBanco(r.data) : null,
        })),
      ),
    });

    return count;
  });

  return { erros: { criados: novos.length, existentes: dados.erros.length - novos.length }, revisoes: revisoesCriadas };
}

type RevisaoDoArquivo = DadosDoMentor['erros'][number]['revisoes'][number];

function assinaturaDasRevisoes(revisoes: readonly { data: string; resultado: string | null }[]): string {
  return revisoes
    .map((r) => `${r.data}:${r.resultado ?? ''}`)
    .sort()
    .join('|');
}

function revisaoParaOBanco(erroId: number, r: RevisaoDoArquivo) {
  return {
    erroId,
    dataPrevista: paraDataDoBanco(r.data),
    resultado: r.resultado,
    feitaEm: r.resultado ? paraDataDoBanco(r.data) : null,
  };
}

/**
 * Faz as revisoes de erros JA importados voltarem a ser as do arquivo.
 *
 * O `revisar` do Mentor muda o resultado de uma revisao e, ao errar, refaz a
 * escada inteira; sem isto, esse trabalho nunca chegaria ao banco, porque o
 * erro "ja existe". E opcional de proposito: liga-lo declara que o arquivo
 * manda, e o que foi revisado direto pela API e sobrescrito.
 */
async function ressincronizarRevisoes(dados: DadosDoMentor, usuarioId: number): Promise<number> {
  const noBanco = await prisma.erro.findMany({
    where: { usuarioId },
    select: { id: true, codigo: true, revisoes: { select: { dataPrevista: true, resultado: true } } },
  });
  const porCodigo = new Map(noBanco.map((e) => [e.codigo, e]));

  const mudados = dados.erros.flatMap((doArquivo) => {
    const doBanco = porCodigo.get(doArquivo.id);

    if (!doBanco) {
      return [];
    }

    const atual = assinaturaDasRevisoes(
      doBanco.revisoes.map((r) => ({ data: formatarDataISO(r.dataPrevista), resultado: r.resultado })),
    );
    return atual === assinaturaDasRevisoes(doArquivo.revisoes) ? [] : [{ erroId: doBanco.id, revisoes: doArquivo.revisoes }];
  });

  if (mudados.length === 0) {
    return 0;
  }

  await prisma.$transaction([
    prisma.revisao.deleteMany({ where: { erroId: { in: mudados.map((m) => m.erroId) } } }),
    prisma.revisao.createMany({
      data: mudados.flatMap((m) => m.revisoes.map((r) => revisaoParaOBanco(m.erroId, r))),
    }),
  ]);

  return mudados.length;
}

async function importarLotes(dados: DadosDoMentor, usuarioId: number, mapas: Mapas) {
  const chaves = chavesPorConteudo('lote', dados.lotes);
  const existentes = new Set(
    (
      await prisma.loteQuestoes.findMany({
        where: { usuarioId, chaveImportacao: { startsWith: 'lote:' } },
        select: { chaveImportacao: true },
      })
    ).map((l) => l.chaveImportacao?.replace(/:[a-z_]+$/, '')),
  );

  const novos = dados.lotes.flatMap((lote, i) => {
    const chave = chaves[i] ?? `lote:${i}`;
    return existentes.has(chave) ? [] : [{ lote, chave }];
  });

  const { count } = await prisma.loteQuestoes.createMany({
    data: novos.flatMap(({ lote, chave }) =>
      Object.entries(lote.por_confianca).map(([confianca, nivel]) => ({
        usuarioId,
        // O usuario entra na semente: o mesmo JSON importado em duas contas
        // nao pode gerar o mesmo grupo (o indice unico engoliria o segundo).
        grupo: uuidDoConteudo(`${usuarioId}:${chave}`),
        data: paraDataDoBanco(lote.data),
        disciplinaId: disciplinaDe(mapas, lote.disciplina),
        banca: lote.banca.slice(0, 80),
        fonte: lote.fonte.slice(0, 80),
        tema: cortar(lote.tema, LIMITE_TEMA),
        itemEdital: cortar(lote.item_edital, 40),
        confianca: confianca as keyof typeof lote.por_confianca,
        acertos: nivel?.acertos ?? 0,
        total: nivel?.total ?? 1,
        chaveImportacao: `${chave}:${confianca}`,
      })),
    ),
    skipDuplicates: true,
  });

  return { criados: novos.length, existentes: dados.lotes.length - novos.length, linhasCriadas: count };
}

async function importarCiclo(dados: DadosDoMentor, usuarioId: number, mapas: Mapas) {
  const ordenadas = [...dados.voltas].sort((a, b) => a.n - b.n);
  let criados = 0;

  for (const [i, volta] of ordenadas.entries()) {
    const existe = await prisma.cicloVolta.count({ where: { usuarioId, numero: volta.n } });
    if (existe > 0) {
      continue;
    }

    const seguinte = ordenadas[i + 1];
    await prisma.cicloVolta.create({
      data: {
        usuarioId,
        numero: volta.n,
        inicio: paraDataDoBanco(volta.inicio),
        motivoAjuste: volta.motivo_ajuste ?? null,
        concluidaEm: seguinte ? paraDataDoBanco(seguinte.inicio) : null,
        blocos: {
          create: volta.blocos.map((b, ordem) => ({
            codigo: b.id.toUpperCase(),
            nome: b.nome.slice(0, 120),
            tipo: b.tipo,
            metaMinutos: Math.round(b.horas * 60),
            foco: b.foco ?? null,
            ordem,
            disciplinas: {
              create: [...new Set(b.disciplinas.map((d) => disciplinaDe(mapas, d)))]
                .filter((id): id is number => id !== null)
                .map((disciplinaId) => ({ disciplinaId })),
            },
          })),
        },
      },
    });
    criados += 1;
  }

  return { criados, existentes: ordenadas.length - criados };
}

async function importarSimulados(dados: DadosDoMentor, cargoId: number) {
  let criados = 0;

  for (const s of dados.simulados) {
    const nome = `${s.tipo} (${s.data})`.slice(0, LIMITE_NOME);
    const data = paraDataDoBanco(s.data);
    const existe = await prisma.simulado.count({ where: { cargoId, nome, data } });

    if (existe === 0) {
      await prisma.simulado.create({ data: { cargoId, nome, data } });
      criados += 1;
    }
  }

  return { criados, existentes: dados.simulados.length - criados };
}

const STATUS_DIRETOS = new Set<string>(['agendada', 'inscrito', 'realizada', 'desistiu']);

/** Status do Mentor que o Papiro nao tem ("aguardando_gabarito") viram realizada ou agendada pela data. */
export function statusDaProva(status: string | null | undefined, data: string | null | undefined, hoje: string): StatusProva {
  if (status && STATUS_DIRETOS.has(status)) {
    return status as StatusProva;
  }

  return data && data < hoje ? 'realizada' : 'agendada';
}

async function importarProvas(dados: DadosDoMentor, usuarioId: number) {
  const hoje = hojeNoFuso();
  let criados = 0;

  for (const p of dados.provas) {
    const nome = p.concurso.slice(0, LIMITE_NOME);
    const dataProva = p.data ? paraDataDoBanco(p.data) : null;
    const existe = await prisma.prova.count({ where: { usuarioId, nome, dataProva } });

    if (existe > 0) {
      continue;
    }

    const observacoes = [
      p.nota || null,
      p.status && !STATUS_DIRETOS.has(p.status) ? `Status no Mentor: ${p.status}.` : null,
      p.tipo ? `Tipo: ${p.tipo}.` : null,
      p.pasta ? `Pasta: ${p.pasta}` : null,
    ].filter(Boolean);

    await prisma.prova.create({
      data: {
        usuarioId,
        nome,
        banca: cortar(p.banca, 80),
        dataProva,
        status: statusDaProva(p.status, p.data, hoje),
        observacoes: observacoes.length > 0 ? observacoes.join(' ') : null,
      },
    });
    criados += 1;
  }

  return { criados, existentes: dados.provas.length - criados };
}

export type OpcoesDaImportacao = {
  /** O arquivo manda nas revisoes de erros ja importados (ver `ressincronizarRevisoes`). */
  readonly ressincronizarRevisoes?: boolean;
};

export async function importarMentor(
  dados: DadosDoMentor,
  usuarioId: number,
  opcoes: OpcoesDaImportacao = {},
): Promise<ResultadoDaImportacao> {
  const { concursoId, cargoId } = await garantirEdital(dados, usuarioId);
  const mapas = await garantirDisciplinasETopicos(dados, cargoId);
  const sessoes = await importarSessoes(dados, cargoId, mapas);
  const { erros, revisoes } = await importarErros(dados, usuarioId, mapas);
  const errosRessincronizados = opcoes.ressincronizarRevisoes
    ? await ressincronizarRevisoes(dados, usuarioId)
    : 0;
  const lotes = await importarLotes(dados, usuarioId, mapas);
  const voltas = await importarCiclo(dados, usuarioId, mapas);
  const simulados = await importarSimulados(dados, cargoId);
  const provas = await importarProvas(dados, usuarioId);

  return {
    concursoId,
    cargoId,
    disciplinas: mapas.disciplinas,
    topicos: mapas.topicos,
    sessoes,
    erros,
    revisoes: { criadas: revisoes, errosRessincronizados },
    lotes,
    voltas,
    simulados,
    provas,
  };
}

/** O que esta no banco para o usuario, para conferir com os JSON. */
export async function conferirNoBanco(usuarioId: number, cargoId: number) {
  const [erros, pendentes, feitas, sessoes, minutos, linhas, grupos, voltas, provas] = await Promise.all([
    prisma.erro.count({ where: { usuarioId } }),
    prisma.revisao.count({ where: { erro: { usuarioId }, resultado: null } }),
    prisma.revisao.count({ where: { erro: { usuarioId }, resultado: { not: null } } }),
    prisma.sessaoEstudo.count({ where: { cargoId, chaveImportacao: { not: null } } }),
    prisma.sessaoEstudo.aggregate({ where: { cargoId, chaveImportacao: { not: null } }, _sum: { tempoMinutos: true } }),
    prisma.loteQuestoes.count({ where: { usuarioId } }),
    prisma.loteQuestoes.groupBy({ by: ['grupo'], where: { usuarioId } }),
    prisma.cicloVolta.count({ where: { usuarioId } }),
    prisma.prova.count({ where: { usuarioId } }),
  ]);

  return {
    erros,
    revisoesPendentes: pendentes,
    revisoesFeitas: feitas,
    sessoes,
    minutos: minutos._sum.tempoMinutos ?? 0,
    lotes: grupos.length,
    linhasDeLote: linhas,
    voltas,
    provas,
  };
}

/** As mesmas contagens, calculadas direto dos JSON. */
export function conferirNosArquivos(dados: DadosDoMentor) {
  const revisoes = dados.erros.flatMap((e) => e.revisoes);
  const sessoesValidas = dados.sessoes.filter((s) => s.minutos > 0);

  return {
    erros: dados.erros.length,
    revisoesPendentes: revisoes.filter((r) => r.resultado === null).length,
    revisoesFeitas: revisoes.filter((r) => r.resultado !== null).length,
    sessoes: sessoesValidas.length,
    minutos: sessoesValidas.reduce((soma, s) => soma + s.minutos, 0),
    lotes: dados.lotes.length,
    linhasDeLote: dados.lotes.reduce((soma, l) => soma + Object.keys(l.por_confianca).length, 0),
    voltas: dados.voltas.length,
    provas: dados.provas.length,
  };
}
