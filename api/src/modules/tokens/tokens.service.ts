import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { NaoEncontradoError } from '../../http/erros.js';
import { prisma } from '../../lib/prisma.js';
import type { UsuarioAutenticado } from '../auth/auth.service.js';

/**
 * Token pessoal para a IA gravar pela API.
 *
 * O banco guarda so o sha256: um vazamento da tabela nao entrega token
 * utilizavel. O token em claro aparece uma unica vez, na resposta da criacao.
 * O prefixo deixa o token reconhecivel em um scanner de segredos.
 */
export const PREFIXO_DO_TOKEN = 'papiro_';

const BYTES_DO_TOKEN = 32;

export function sortearTokenApi(): string {
  return `${PREFIXO_DO_TOKEN}${randomBytes(BYTES_DO_TOKEN).toString('base64url')}`;
}

export function hashDoToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

/** Comparacao em tempo constante entre dois hashes hexadecimais. */
function mesmoHash(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

const SELECAO_PUBLICA = {
  id: true,
  nome: true,
  ultimoUso: true,
  revogadoEm: true,
  createdAt: true,
} as const;

export async function criarTokenApi(usuarioId: number, nome: string) {
  const token = sortearTokenApi();
  const criado = await prisma.tokenApi.create({
    data: { usuarioId, nome, hash: hashDoToken(token) },
    select: SELECAO_PUBLICA,
  });

  return { ...criado, token };
}

export async function listarTokensApi(usuarioId: number) {
  return prisma.tokenApi.findMany({
    where: { usuarioId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: SELECAO_PUBLICA,
  });
}

/** Revogar e marcar, nao apagar: o historico de uso continua consultavel. */
export async function revogarTokenApi(id: number, usuarioId: number): Promise<void> {
  const { count } = await prisma.tokenApi.updateMany({
    where: { id, usuarioId, revogadoEm: null },
    data: { revogadoEm: new Date() },
  });

  if (count === 0) {
    const existe = await prisma.tokenApi.count({ where: { id, usuarioId } });
    if (existe === 0) {
      throw new NaoEncontradoError('Token', id);
    }
  }
}

/**
 * Dono do token, ou null se ele nao existe ou foi revogado. Registra o uso.
 *
 * A busca e pelo hash (indice unico); a comparacao final em tempo constante
 * fecha a porta para quem tentasse medir diferencas de tempo na resposta.
 */
export async function usuarioDoTokenApi(token: string): Promise<UsuarioAutenticado | null> {
  if (!token.startsWith(PREFIXO_DO_TOKEN)) {
    return null;
  }

  const hash = hashDoToken(token);
  const registro = await prisma.tokenApi.findUnique({
    where: { hash },
    select: {
      id: true,
      hash: true,
      revogadoEm: true,
      usuario: { select: { id: true, login: true, nome: true, avatarUrl: true } },
    },
  });

  if (!registro || !mesmoHash(registro.hash, hash) || registro.revogadoEm) {
    return null;
  }

  await prisma.tokenApi.update({ where: { id: registro.id }, data: { ultimoUso: new Date() } });

  return registro.usuario;
}
