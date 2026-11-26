import { z } from 'zod';
import { idNumerico } from '../../http/params.js';
import { dataISOSchema } from '../../lib/datas.js';

export const TIPOS_DE_ERRO = [
  'conceito',
  'pegadinha',
  'leitura',
  'chute',
  'esquecimento',
  'acerto_fragil',
] as const;

export const NIVEIS_DE_CONFIANCA = ['certeza', 'duvida', 'chute', 'nao_informado'] as const;

/** Acertar com duvida ou chute e fragil; acertar com certeza nao e. */
export const CONFIANCAS_DE_ACERTO_FRAGIL = ['duvida', 'chute'] as const;

const textoOpcional = z.string().trim().max(20000).nullish();

export const criarErroSchema = z
  .object({
    disciplinaId: idNumerico.nullish(),
    topicoId: idNumerico.nullish(),
    tema: z.string().trim().min(1, 'Informe o tema.').max(200),
    tipoErro: z.enum(TIPOS_DE_ERRO),
    confianca: z.enum(NIVEIS_DE_CONFIANCA),
    fonte: z.string().trim().min(1, 'Informe a fonte.').max(80),
    banca: z.string().trim().min(1, 'Informe a banca.').max(80),
    concurso: z.string().trim().max(150).nullish(),
    itemEdital: z.string().trim().max(40).nullish(),
    enunciado: textoOpcional,
    respostaDada: textoOpcional,
    gabarito: textoOpcional,
    explicacao: textoOpcional,
    /** Dia da questao; as revisoes contam a partir dele. Padrao: hoje. */
    data: dataISOSchema.optional(),
  })
  .refine(
    (erro) =>
      erro.tipoErro !== 'acerto_fragil' ||
      (CONFIANCAS_DE_ACERTO_FRAGIL as readonly string[]).includes(erro.confianca),
    { path: ['confianca'], message: 'acerto_fragil exige confianca "duvida" ou "chute".' },
  );

export type CriarErro = z.infer<typeof criarErroSchema>;

export const filtrosDeErroSchema = z.object({
  disciplinaId: idNumerico.optional(),
  tipoErro: z.enum(TIPOS_DE_ERRO).optional(),
  tema: z.string().trim().min(1).max(200).optional(),
});

export const codigoDoErroSchema = z.object({
  codigo: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^E\d{4,}$/, 'Codigo de erro no formato E0001.'),
});

export const revisarSchema = z.object({
  resultado: z.enum(['acertou', 'errou']),
  /** Dia em que a revisao foi feita. Padrao: hoje. */
  data: dataISOSchema.optional(),
});

export const filaDeRevisoesSchema = z.object({
  vencidas: z.enum(['0', '1', 'true', 'false']).optional(),
  /** Referencia de "hoje" para a fila; padrao: hoje em Brasilia. */
  data: dataISOSchema.optional(),
});
