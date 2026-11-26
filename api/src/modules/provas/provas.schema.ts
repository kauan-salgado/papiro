import { z } from 'zod';
import { dataISOSchema } from '../../lib/datas.js';

export const STATUS_DE_PROVA = ['agendada', 'inscrito', 'realizada', 'desistiu'] as const;
export const TIPOS_DE_PRAZO = [
  'inscricao',
  'isencao',
  'pagamento',
  'documentos',
  'local',
  'resultado',
  'outro',
] as const;

const camposDaProva = {
  nome: z.string().trim().min(1, 'Informe o nome da prova.').max(150),
  banca: z.string().trim().max(80).nullish(),
  /** Opcional: edital ainda nao publicado nao tem data. */
  dataProva: dataISOSchema.nullish(),
  status: z.enum(STATUS_DE_PROVA).optional(),
  local: z.string().trim().max(200).nullish(),
  observacoes: z.string().trim().max(5000).nullish(),
};

export const criarProvaSchema = z.object(camposDaProva);
export type CriarProva = z.infer<typeof criarProvaSchema>;

export const atualizarProvaSchema = z
  .object(camposDaProva)
  .partial()
  .refine((d) => Object.keys(d).length > 0, 'Informe ao menos um campo.');
export type AtualizarProva = z.infer<typeof atualizarProvaSchema>;

const camposDoPrazo = {
  tipo: z.enum(TIPOS_DE_PRAZO),
  descricao: z.string().trim().max(200).nullish(),
  data: dataISOSchema,
  feito: z.boolean().optional(),
};

export const criarPrazoSchema = z.object(camposDoPrazo);
export type CriarPrazo = z.infer<typeof criarPrazoSchema>;

export const atualizarPrazoSchema = z
  .object(camposDoPrazo)
  .partial()
  .refine((d) => Object.keys(d).length > 0, 'Informe ao menos um campo.');
export type AtualizarPrazo = z.infer<typeof atualizarPrazoSchema>;
