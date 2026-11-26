import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { prisma } from '../../lib/prisma.js';
import { conferirNoBanco, conferirNosArquivos, importarMentor, lerDadosDoMentor } from './importar-mentor.js';

/**
 * Linha de comando do importador. A logica fica aqui, em src/, para os testes
 * cobrirem; `api/scripts/importar-mentor.ts` so chama `executar`.
 */
export type Argumentos = {
  readonly dir: string;
  readonly usuario: string;
  readonly criarUsuario: boolean;
  /** Banco hospedado so com pedido explicito: e a migracao dos dados de quem estuda para o ar. */
  readonly bancoRemoto: boolean;
};

const USO = 'Uso: importar-mentor --dir <pasta data do Mentor> --usuario <login> [--criar-usuario] [--banco-remoto]';

function expandirHome(caminho: string): string {
  return caminho.startsWith('~/') ? resolve(homedir(), caminho.slice(2)) : resolve(caminho);
}

export function lerArgumentos(argv: readonly string[]): Argumentos {
  const valorDe = (nome: string) => {
    const i = argv.indexOf(nome);
    const valor = i >= 0 ? argv[i + 1] : undefined;
    return valor && !valor.startsWith('--') ? valor : undefined;
  };

  const dir = valorDe('--dir');
  const usuario = valorDe('--usuario');

  if (!dir || !usuario) {
    throw new Error(USO);
  }

  const bancoRemoto = argv.includes('--banco-remoto');
  const criarUsuario = argv.includes('--criar-usuario');

  // No ar, a conta nasce do login com o GitHub. Criar uma aqui deixaria os
  // dados numa conta em que ninguem consegue entrar.
  if (bancoRemoto && criarUsuario) {
    throw new Error('--criar-usuario nao vale com --banco-remoto: entre com o GitHub no site antes de importar.');
  }

  return { dir: expandirHome(dir), usuario, criarUsuario, bancoRemoto };
}

const HOSTS_LOCAIS = new Set(['localhost', '127.0.0.1', '::1', '[::1]', 'db']);

/** Sem `--banco-remoto`, o importador so grava em banco local (Docker). */
export function exigirBancoLocal(url: string | undefined): void {
  let host = '';

  try {
    host = new URL(url ?? '').hostname;
  } catch {
    throw new Error('DATABASE_URL ausente ou invalida.');
  }

  if (!HOSTS_LOCAIS.has(host)) {
    throw new Error(`Recusado: DATABASE_URL aponta para "${host}". Para importar em banco hospedado, passe --banco-remoto.`);
  }
}

async function resolverUsuario(login: string, criar: boolean): Promise<number> {
  const encontrados = await prisma.usuario.findMany({ where: { login }, select: { id: true } });

  if (encontrados.length > 1) {
    throw new Error(`Ha ${encontrados.length} usuarios com o login "${login}"; resolva antes de importar.`);
  }

  if (encontrados[0]) {
    return encontrados[0].id;
  }

  if (!criar) {
    throw new Error(`Usuario "${login}" nao existe. Use --criar-usuario para criar um local.`);
  }

  const criado = await prisma.usuario.create({
    data: { githubId: `local-${login}`, login, nome: login },
    select: { id: true },
  });
  return criado.id;
}

export async function executar(
  argv: readonly string[],
  escrever: (linha: string) => void = console.log,
): Promise<void> {
  const args = lerArgumentos(argv);
  if (!args.bancoRemoto) {
    exigirBancoLocal(process.env['DATABASE_URL']);
  }

  const dados = lerDadosDoMentor(args.dir);
  const usuarioId = await resolverUsuario(args.usuario, args.criarUsuario);
  const resultado = await importarMentor(dados, usuarioId);

  escrever(`Importacao para "${args.usuario}" (usuario ${usuarioId}), cargo ${resultado.cargoId}:`);
  for (const [nome, contagem] of Object.entries(resultado)) {
    if (typeof contagem === 'object') {
      escrever(`  ${nome.padEnd(12)} ${JSON.stringify(contagem)}`);
    }
  }

  const banco = await conferirNoBanco(usuarioId, resultado.cargoId);
  const arquivos = conferirNosArquivos(dados);

  escrever('Conferencia (JSON -> banco):');
  for (const chave of Object.keys(arquivos) as (keyof typeof arquivos)[]) {
    const marca = arquivos[chave] === banco[chave] ? 'ok' : 'DIFERENTE';
    escrever(`  ${chave.padEnd(18)} ${String(arquivos[chave]).padStart(7)} -> ${String(banco[chave]).padStart(7)}  ${marca}`);
  }
}
