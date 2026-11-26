/**
 * Importa os dados do Mentor para um usuario do banco LOCAL.
 *
 *   npx tsx scripts/importar-mentor.ts --dir ~/Mentor/data --usuario <login> [--criar-usuario]
 *
 * Idempotente; imprime as contagens e a conferencia com os JSON.
 */
import 'dotenv/config';
import { executar } from '../src/modules/importador/cli.js';
import { prisma } from '../src/lib/prisma.js';

try {
  await executar(process.argv.slice(2));
} catch (erro) {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
