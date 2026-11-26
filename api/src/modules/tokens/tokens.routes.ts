import { Router, type NextFunction, type Request, type Response } from 'express';
import { falha, sucesso } from '../../http/envelope.js';
import { idParamSchema } from '../../http/params.js';
import { idDoUsuario } from '../../middlewares/autenticacao.js';
import { criarTokenSchema } from './tokens.schema.js';
import { criarTokenApi, listarTokensApi, revogarTokenApi } from './tokens.service.js';

export const tokensRoutes = Router();

/**
 * Nem para ler: a lista de tokens da conta de demonstracao nao e vitrine.
 */
function exigirContaPropria(req: Request, res: Response, next: NextFunction): void {
  if (req.visitante) {
    res.status(401).json(falha('Entre com o GitHub para gerenciar tokens.'));
    return;
  }

  next();
}

tokensRoutes.use(exigirContaPropria);

tokensRoutes.get('/', async (req, res) => {
  res.json(sucesso(await listarTokensApi(idDoUsuario(req))));
});

tokensRoutes.post('/', async (req, res) => {
  const { nome } = criarTokenSchema.parse(req.body);

  res.status(201).json(sucesso(await criarTokenApi(idDoUsuario(req), nome)));
});

tokensRoutes.delete('/:id', async (req, res) => {
  const { id } = idParamSchema.parse(req.params);

  await revogarTokenApi(id, idDoUsuario(req));

  res.status(204).send();
});
