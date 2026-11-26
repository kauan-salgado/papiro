import { Router } from 'express';
import { sucesso } from '../../http/envelope.js';
import { idDoUsuario } from '../../middlewares/autenticacao.js';
import { criarLoteSchema, filtrosDeCalibracaoSchema } from './lotes.schema.js';
import { calibracao, listarLotes, registrarLote } from './lotes.service.js';

export const lotesRoutes = Router();

lotesRoutes.get('/', async (req, res) => {
  res.json(sucesso(await listarLotes(idDoUsuario(req))));
});

lotesRoutes.post('/', async (req, res) => {
  const dados = criarLoteSchema.parse(req.body);

  res.status(201).json(sucesso(await registrarLote(dados, idDoUsuario(req))));
});

export const calibracaoRoutes = Router();

calibracaoRoutes.get('/', async (req, res) => {
  const filtros = filtrosDeCalibracaoSchema.parse(req.query);

  res.json(sucesso(await calibracao(idDoUsuario(req), filtros)));
});
