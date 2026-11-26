import { z } from 'zod';
import { dataISOSchema } from '../../lib/datas.js';

export const PERIODOS = ['manha', 'tarde', 'noite'] as const;
export const STATUS_DE_CARD = ['pendente', 'parcial', 'feito'] as const;

/** Uma semana com folga; o plano e montado dia a dia. */
export const DIAS_MAXIMOS_NO_INTERVALO = 62;
const CARDS_MAXIMOS_POR_DIA = 30;

export const cardSchema = z.object({
  ordem: z.number().int().min(0).optional(),
  periodo: z.enum(PERIODOS),
  blocoCodigo: z.string().trim().toUpperCase().max(10).nullish(),
  titulo: z.string().trim().min(1, 'Informe o titulo do card.').max(150),
  detalhe: z.string().trim().max(5000).nullish(),
  minutos: z.number().int().min(0).max(1440),
  status: z.enum(STATUS_DE_CARD).optional(),
  link: z
    .string()
    .trim()
    .max(500)
    .regex(/^https?:\/\//, 'O link precisa comecar com http:// ou https://.')
    .nullish(),
});

export const substituirDiaSchema = z.object({
  cards: z.array(cardSchema).max(CARDS_MAXIMOS_POR_DIA),
});
export type SubstituirDia = z.infer<typeof substituirDiaSchema>;

export const dataParamSchema = z.object({ data: dataISOSchema });

export const intervaloSchema = z.object({
  de: dataISOSchema.optional(),
  ate: dataISOSchema.optional(),
});

export const atualizarCardSchema = z.object({ status: z.enum(STATUS_DE_CARD) });
