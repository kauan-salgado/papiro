import { z } from 'zod';
import { idNumerico } from '../../http/params.js';
import { dataISOSchema } from '../../lib/datas.js';
import { NIVEIS_DE_CONFIANCA } from '../erros/erros.schema.js';

const MAXIMO_DE_QUESTOES = 10000;

export const resultadoDoNivelSchema = z
  .object({
    acertos: z.number().int().min(0),
    total: z.number().int().positive('O total precisa ser maior que zero.').max(MAXIMO_DE_QUESTOES),
  })
  .refine((v) => v.acertos <= v.total, {
    path: ['acertos'],
    message: 'Acertos nao podem passar do total.',
  });

export const criarLoteSchema = z.object({
  data: dataISOSchema.optional(),
  disciplinaId: idNumerico.nullish(),
  banca: z.string().trim().min(1, 'Informe a banca.').max(80),
  fonte: z.string().trim().min(1, 'Informe a fonte.').max(80),
  tema: z.string().trim().max(200).nullish(),
  itemEdital: z.string().trim().max(40).nullish(),
  /** Uma entrada por nivel de confianca: { certeza: { acertos, total }, ... }. */
  porConfianca: z
    .partialRecord(z.enum(NIVEIS_DE_CONFIANCA), resultadoDoNivelSchema)
    .refine((r) => Object.keys(r).length > 0, 'Informe ao menos um nivel de confianca.'),
});

export type CriarLote = z.infer<typeof criarLoteSchema>;

export const filtrosDeCalibracaoSchema = z.object({
  de: dataISOSchema.optional(),
  ate: dataISOSchema.optional(),
  disciplinaId: idNumerico.optional(),
});

export type FiltrosDeCalibracao = z.infer<typeof filtrosDeCalibracaoSchema>;
