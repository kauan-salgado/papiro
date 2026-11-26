import { Router } from 'express';
import { z } from 'zod';
import { sucesso } from '../../http/envelope.js';
import { idDoUsuario } from '../../middlewares/autenticacao.js';
import { importarMentor } from './importar-mentor.js';
import { dadosDoMentorSchema } from './mentor.formato.js';

export const importadorRoutes = Router();

const opcoesSchema = z.object({
  /** "substituir": o arquivo manda nas revisoes de erros ja importados. */
  revisoes: z.enum(['manter', 'substituir']).default('manter'),
});

/**
 * Sincroniza os arquivos do Mentor com a conta de quem chama.
 *
 * E a mesma importacao idempotente da linha de comando, atras da API: o
 * `mentor.py` grava o JSON local e reenvia tudo; o que ja existe e reconhecido
 * e pulado. Assim a IA nao precisa da string de conexao do banco, so do token
 * pessoal — e so alcanca a propria conta.
 */
importadorRoutes.post('/mentor', async (req, res) => {
  const { revisoes } = opcoesSchema.parse(req.query);
  const dados = dadosDoMentorSchema.parse(req.body);

  const resultado = await importarMentor(dados, idDoUsuario(req), {
    ressincronizarRevisoes: revisoes === 'substituir',
  });

  res.json(sucesso(resultado));
});
