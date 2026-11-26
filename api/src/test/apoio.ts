import { randomBytes } from 'node:crypto';
import request from 'supertest';
import type { Express } from 'express';
import { prisma } from '../lib/prisma.js';
import { NOME_DO_COOKIE } from '../modules/auth/auth.service.js';

/**
 * Cria um usuario e uma sessao valida direto no banco.
 *
 * O fluxo do GitHub nao roda no teste — depender da rede de terceiros para
 * verificar autorizacao seria trocar um teste determinístico por um flaky. O
 * que importa aqui e o que vem DEPOIS do login: quem enxerga o que.
 */
export async function criarUsuarioDeTeste(apelido: string) {
  const usuario = await prisma.usuario.create({
    data: {
      githubId: `__teste__${apelido}-${randomBytes(6).toString('hex')}`,
      login: `teste-${apelido}`,
      nome: `Usuário ${apelido}`,
    },
  });

  const token = randomBytes(32).toString('hex');

  await prisma.sessaoAuth.create({
    data: {
      token,
      usuarioId: usuario.id,
      expiraEm: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  return { usuario, cookie: `${NOME_DO_COOKIE}=${token}` };
}

/** Apaga o usuario e, em cascata, tudo que ele criou. */
export async function removerUsuarioDeTeste(id: number): Promise<void> {
  await prisma.usuario.delete({ where: { id } }).catch(() => undefined);
}

/** Cliente HTTP que carrega o cookie de sessao em toda requisicao. */
export function como(app: Express, cookie: string) {
  return {
    get: (url: string) => request(app).get(url).set('Cookie', cookie),
    post: (url: string) => request(app).post(url).set('Cookie', cookie),
    put: (url: string) => request(app).put(url).set('Cookie', cookie),
    patch: (url: string) => request(app).patch(url).set('Cookie', cookie),
    delete: (url: string) => request(app).delete(url).set('Cookie', cookie),
  };
}

/** Cliente HTTP que se autentica com token pessoal, como a IA faz. */
export function comToken(app: Express, token: string) {
  const autorizacao = `Bearer ${token}`;
  return {
    get: (url: string) => request(app).get(url).set('Authorization', autorizacao),
    post: (url: string) => request(app).post(url).set('Authorization', autorizacao),
    put: (url: string) => request(app).put(url).set('Authorization', autorizacao),
    patch: (url: string) => request(app).patch(url).set('Authorization', autorizacao),
    delete: (url: string) => request(app).delete(url).set('Authorization', autorizacao),
  };
}

type Cliente = ReturnType<typeof como> | ReturnType<typeof comToken>;

/**
 * Concurso + cargo + edital pela propria API, como os outros testes fazem.
 * Devolve o cargo e um mapa nome da disciplina -> id (e codigo -> topico).
 */
export async function montarEdital(
  cliente: Cliente,
  nome: string,
  itens: readonly { disciplina: string; codigoEdital: string; descricao: string }[],
) {
  const concurso = await cliente.post('/api/concursos').send({ nome }).expect(201);
  const cargo = await cliente
    .post('/api/cargos')
    .send({ concursoId: concurso.body.data.id, nome: 'Cargo' })
    .expect(201);
  const cargoId: number = cargo.body.data.id;

  await cliente.post(`/api/cargos/${cargoId}/edital/importar`).send({ itens }).expect(201);

  const disciplinas = await cliente.get(`/api/disciplinas?cargoId=${cargoId}`).expect(200);
  const disciplina = Object.fromEntries(
    disciplinas.body.data.map((d: { nome: string; id: number }) => [d.nome, d.id]),
  ) as Record<string, number>;

  const topico: Record<string, number> = {};
  for (const id of Object.values(disciplina)) {
    const topicos = await cliente.get(`/api/topicos?disciplinaId=${id}`).expect(200);
    for (const t of topicos.body.data as { codigoEdital: string; id: number }[]) {
      topico[t.codigoEdital] = t.id;
    }
  }

  return { concursoId: concurso.body.data.id as number, cargoId, disciplina, topico };
}
