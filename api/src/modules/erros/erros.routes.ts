import { Router } from 'express';
import { sucesso } from '../../http/envelope.js';
import { hojeNoFuso } from '../../lib/datas.js';
import { idDoUsuario } from '../../middlewares/autenticacao.js';
import {
  codigoDoErroSchema,
  criarErroSchema,
  filaDeRevisoesSchema,
  filtrosDeErroSchema,
  revisarSchema,
} from './erros.schema.js';
import {
  buscarErro,
  criarErro,
  filaDeRevisoes,
  listarErros,
  revisarErro,
} from './erros.service.js';

export const errosRoutes = Router();

errosRoutes.get('/', async (req, res) => {
  const filtros = filtrosDeErroSchema.parse(req.query);

  res.json(sucesso(await listarErros(filtros, idDoUsuario(req))));
});

errosRoutes.post('/', async (req, res) => {
  const dados = criarErroSchema.parse(req.body);

  res.status(201).json(sucesso(await criarErro(dados, idDoUsuario(req))));
});

errosRoutes.get('/:codigo', async (req, res) => {
  const { codigo } = codigoDoErroSchema.parse(req.params);

  res.json(sucesso(await buscarErro(codigo, idDoUsuario(req))));
});

errosRoutes.post('/:codigo/revisar', async (req, res) => {
  const { codigo } = codigoDoErroSchema.parse(req.params);
  const { resultado, data } = revisarSchema.parse(req.body);

  res.json(
    sucesso(
      await revisarErro(codigo, resultado === 'acertou', data ?? hojeNoFuso(), idDoUsuario(req)),
    ),
  );
});

export const revisoesRoutes = Router();

revisoesRoutes.get('/', async (req, res) => {
  const { vencidas, data } = filaDeRevisoesSchema.parse(req.query);
  const somenteVencidas = vencidas === '1' || vencidas === 'true';

  res.json(sucesso(await filaDeRevisoes(idDoUsuario(req), data ?? hojeNoFuso(), somenteVencidas)));
});
