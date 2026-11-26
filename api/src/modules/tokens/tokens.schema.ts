import { z } from 'zod';

export const criarTokenSchema = z.object({
  nome: z.string().trim().min(1, 'Dê um nome ao token (ex.: "Claude").').max(80),
});
