import { Router } from 'express';
import { sucesso } from '../../http/envelope.js';
import { idParamSchema } from '../../http/params.js';
import { hojeNoFuso, segundaDaSemana, somarDias } from '../../lib/datas.js';
import { idDoUsuario } from '../../middlewares/autenticacao.js';
import {
  atualizarCardSchema,
  dataParamSchema,
  intervaloSchema,
  substituirDiaSchema,
} from './plano.schema.js';
import { mudarStatusDoCard, planoDoIntervalo, substituirDia } from './plano.service.js';

export const planoRoutes = Router();

/** Sem parametros: a semana corrente, de segunda a domingo. */
planoRoutes.get('/', async (req, res) => {
  const { de, ate } = intervaloSchema.parse(req.query);
  const inicio = de ?? segundaDaSemana(hojeNoFuso());
  const fim = ate ?? somarDias(inicio, 6);

  res.json(sucesso(await planoDoIntervalo(idDoUsuario(req), inicio, fim)));
});

planoRoutes.patch('/cards/:id', async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const { status } = atualizarCardSchema.parse(req.body);

  res.json(sucesso(await mudarStatusDoCard(id, status, idDoUsuario(req))));
});

planoRoutes.put('/:data', async (req, res) => {
  const { data } = dataParamSchema.parse(req.params);
  const dados = substituirDiaSchema.parse(req.body);

  res.json(sucesso(await substituirDia(idDoUsuario(req), data, dados)));
});
