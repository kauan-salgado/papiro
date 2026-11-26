import { Router } from 'express';
import { sucesso } from '../../http/envelope.js';
import { idDoUsuario } from '../../middlewares/autenticacao.js';
import { abrirVoltaSchema } from './ciclo.schema.js';
import { abrirVolta, progressoDoCiclo } from './ciclo.service.js';

export const cicloRoutes = Router();

/** Sem volta cadastrada, `data` vem null: o front mostra o estado vazio. */
cicloRoutes.get('/', async (req, res) => {
  res.json(sucesso(await progressoDoCiclo(idDoUsuario(req))));
});

cicloRoutes.post('/voltas', async (req, res) => {
  const dados = abrirVoltaSchema.parse(req.body);

  res.status(201).json(sucesso(await abrirVolta(dados, idDoUsuario(req))));
});
