import { Router } from 'express';
import { sucesso } from '../../http/envelope.js';
import { idParamSchema } from '../../http/params.js';
import { idDoUsuario } from '../../middlewares/autenticacao.js';
import {
  atualizarPrazoSchema,
  atualizarProvaSchema,
  criarPrazoSchema,
  criarProvaSchema,
} from './provas.schema.js';
import {
  atualizarPrazo,
  atualizarProva,
  criarPrazo,
  criarProva,
  listarProvas,
} from './provas.service.js';

export const provasRoutes = Router();

provasRoutes.get('/', async (req, res) => {
  res.json(sucesso(await listarProvas(idDoUsuario(req))));
});

provasRoutes.post('/', async (req, res) => {
  const dados = criarProvaSchema.parse(req.body);

  res.status(201).json(sucesso(await criarProva(dados, idDoUsuario(req))));
});

provasRoutes.patch('/:id', async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const dados = atualizarProvaSchema.parse(req.body);

  res.json(sucesso(await atualizarProva(id, dados, idDoUsuario(req))));
});

provasRoutes.post('/:id/prazos', async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const dados = criarPrazoSchema.parse(req.body);

  res.status(201).json(sucesso(await criarPrazo(id, dados, idDoUsuario(req))));
});

export const prazosRoutes = Router();

prazosRoutes.patch('/:id', async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const dados = atualizarPrazoSchema.parse(req.body);

  res.json(sucesso(await atualizarPrazo(id, dados, idDoUsuario(req))));
});
