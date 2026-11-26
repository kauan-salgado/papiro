import { Router } from 'express';
import { z } from 'zod';
import { sucesso } from '../../http/envelope.js';
import { dataISOSchema, hojeNoFuso } from '../../lib/datas.js';
import { idDoUsuario } from '../../middlewares/autenticacao.js';
import { painelDeHoje } from './hoje.service.js';

export const hojeRoutes = Router();

/** `?data=` permite ver (ou testar) outro dia; o padrao e hoje em Brasilia. */
const consultaSchema = z.object({ data: dataISOSchema.optional() });

hojeRoutes.get('/', async (req, res) => {
  const { data } = consultaSchema.parse(req.query);

  res.json(sucesso(await painelDeHoje(idDoUsuario(req), data ?? hojeNoFuso())));
});
