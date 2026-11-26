import { z } from 'zod';
import { dataISOSchema } from '../../lib/datas.js';
import { NIVEIS_DE_CONFIANCA, TIPOS_DE_ERRO } from '../erros/erros.schema.js';
import { TIPOS_DE_BLOCO } from '../ciclo/ciclo.schema.js';

/**
 * Formato dos arquivos de `~/Mentor/data/*.json`, validado na borda: arquivo
 * fora do formato para a importacao antes de gravar qualquer coisa. Campos
 * extras sao ignorados (o Mentor guarda mais do que o Papiro usa).
 */
const texto = z.string();
const textoOpcional = z.string().nullish();

export const editalSchema = z.object({
  edital: texto.min(1),
  itens: z.array(
    z.object({
      id: texto.min(1).max(20),
      disciplina: texto.min(1),
      titulo: texto.min(1),
    }),
  ),
});

export const sessoesSchema = z.object({
  sessoes: z.array(
    z.object({
      toggl_id: z.number().int().nullish(),
      data: dataISOSchema,
      minutos: z.number().int(),
      disciplina: textoOpcional,
      itens: z.array(texto).default([]),
      nota: textoOpcional,
      fonte: textoOpcional,
    }),
  ),
});

export const errosSchema = z.object({
  erros: z.array(
    z.object({
      id: texto.regex(/^E\d{4,}$/),
      data: dataISOSchema,
      fonte: texto.min(1),
      banca: texto.min(1),
      disciplina: textoOpcional,
      item_edital: textoOpcional,
      confianca: z.enum(NIVEIS_DE_CONFIANCA),
      concurso: textoOpcional,
      tema: texto.min(1),
      tipo_erro: z.enum(TIPOS_DE_ERRO),
      enunciado: textoOpcional,
      resposta_dada: textoOpcional,
      gabarito: textoOpcional,
      explicacao: textoOpcional,
      revisoes: z.array(
        z.object({ data: dataISOSchema, resultado: z.enum(['acertou', 'errou']).nullable() }),
      ),
    }),
  ),
});

const nivelSchema = z.object({ acertos: z.number().int().min(0), total: z.number().int().positive() });

export const questoesSchema = z.object({
  lotes: z.array(
    z.object({
      data: dataISOSchema,
      fonte: texto.min(1),
      banca: texto.min(1),
      disciplina: textoOpcional,
      item_edital: textoOpcional,
      tema: textoOpcional,
      por_confianca: z.partialRecord(z.enum(NIVEIS_DE_CONFIANCA), nivelSchema),
    }),
  ),
});

export const cicloSchema = z.object({
  voltas: z.array(
    z.object({
      n: z.number().int().positive(),
      inicio: dataISOSchema,
      motivo_ajuste: textoOpcional,
      blocos: z.array(
        z.object({
          id: texto.min(1).max(10),
          nome: texto.min(1),
          tipo: z.enum(TIPOS_DE_BLOCO),
          disciplinas: z.array(texto),
          horas: z.number().positive(),
          foco: textoOpcional,
        }),
      ),
    }),
  ),
});

export const simuladosSchema = z.object({
  simulados: z.array(z.object({ data: dataISOSchema, tipo: texto.min(1) })),
});

export const provasSchema = z.object({
  provas: z.array(
    z.object({
      concurso: texto.min(1),
      banca: textoOpcional,
      data: dataISOSchema.nullish(),
      tipo: textoOpcional,
      status: textoOpcional,
      pasta: textoOpcional,
      nota: textoOpcional,
    }),
  ),
});

export type DadosDoMentor = {
  edital: z.infer<typeof editalSchema>;
  sessoes: z.infer<typeof sessoesSchema>['sessoes'];
  erros: z.infer<typeof errosSchema>['erros'];
  lotes: z.infer<typeof questoesSchema>['lotes'];
  voltas: z.infer<typeof cicloSchema>['voltas'];
  simulados: z.infer<typeof simuladosSchema>['simulados'];
  provas: z.infer<typeof provasSchema>['provas'];
};

/**
 * Os mesmos dados, num corpo de requisicao so: e o que o `mentor.py sync`
 * envia para `POST /importar/mentor`. So o edital e obrigatorio.
 */
export const dadosDoMentorSchema = z.object({
  edital: editalSchema,
  sessoes: sessoesSchema.shape.sessoes.default([]),
  erros: errosSchema.shape.erros.default([]),
  lotes: questoesSchema.shape.lotes.default([]),
  voltas: cicloSchema.shape.voltas.default([]),
  simulados: simuladosSchema.shape.simulados.default([]),
  provas: provasSchema.shape.provas.default([]),
});
