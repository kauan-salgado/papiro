import { z } from 'zod';
import { idNumerico } from '../../http/params.js';
import { dataISOSchema } from '../../lib/datas.js';

export const TIPOS_DE_BLOCO = ['especifico', 'basico', 'simulado'] as const;

/** Teto generoso para uma volta: 100 horas num unico bloco ja e erro de digitacao. */
const META_MAXIMA_EM_MINUTOS = 100 * 60;

export const blocoSchema = z.object({
  codigo: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_]{1,10}$/, 'Codigo do bloco: ate 10 letras, numeros ou _ (ex.: "BD").'),
  nome: z.string().trim().min(1).max(120),
  tipo: z.enum(TIPOS_DE_BLOCO),
  metaMinutos: z.number().int().positive('A meta do bloco precisa ser maior que zero.').max(META_MAXIMA_EM_MINUTOS),
  foco: z.string().trim().max(2000).nullish(),
  /** Bloco de simulado pode nao ter disciplina: conta as sessoes sem disciplina. */
  disciplinaIds: z.array(idNumerico).max(30).default([]),
});

export const abrirVoltaSchema = z
  .object({
    inicio: dataISOSchema.optional(),
    motivoAjuste: z.string().trim().max(5000).nullish(),
    blocos: z.array(blocoSchema).min(1, 'A volta precisa de ao menos um bloco.').max(40),
  })
  .superRefine((volta, ctx) => {
    const codigos = volta.blocos.map((b) => b.codigo);
    if (new Set(codigos).size !== codigos.length) {
      ctx.addIssue({ code: 'custom', path: ['blocos'], message: 'Codigos de bloco repetidos.' });
    }

    volta.blocos.forEach((bloco, indice) => {
      if (bloco.tipo !== 'simulado' && bloco.disciplinaIds.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['blocos', indice, 'disciplinaIds'],
          message: `${bloco.codigo}: bloco ${bloco.tipo} precisa de ao menos uma disciplina.`,
        });
      }
    });

    // Disciplina em dois blocos contaria as mesmas horas duas vezes.
    const todas = volta.blocos.flatMap((b) => b.disciplinaIds);
    if (new Set(todas).size !== todas.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['blocos'],
        message: 'Uma disciplina so pode estar em um bloco da volta.',
      });
    }
  });

export type AbrirVolta = z.infer<typeof abrirVoltaSchema>;
