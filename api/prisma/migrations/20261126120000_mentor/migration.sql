-- ---------------------------------------------------------------------------
-- Mentor dentro do Papiro (Fatia 1).
--
-- Token pessoal para a IA gravar pela API, ciclo por horas, erros com revisao
-- espacada, lotes de questoes por confianca, provas com prazos e o plano do
-- dia. Tudo pende de "usuarios".
--
-- A parte gerada pelo Prisma vem primeiro; as regras que o schema.prisma nao
-- representa (CHECK constraints) ficam no fim, escritas a mao.
-- ---------------------------------------------------------------------------


-- CreateEnum
CREATE TYPE "tipo_bloco_enum" AS ENUM ('especifico', 'basico', 'simulado');

-- CreateEnum
CREATE TYPE "tipo_erro_enum" AS ENUM ('conceito', 'pegadinha', 'leitura', 'chute', 'esquecimento', 'acerto_fragil');

-- CreateEnum
CREATE TYPE "confianca_enum" AS ENUM ('certeza', 'duvida', 'chute', 'nao_informado');

-- CreateEnum
CREATE TYPE "resultado_revisao_enum" AS ENUM ('acertou', 'errou');

-- CreateEnum
CREATE TYPE "status_prova_enum" AS ENUM ('agendada', 'inscrito', 'realizada', 'desistiu');

-- CreateEnum
CREATE TYPE "tipo_prazo_enum" AS ENUM ('inscricao', 'isencao', 'pagamento', 'documentos', 'local', 'resultado', 'outro');

-- CreateEnum
CREATE TYPE "periodo_card_enum" AS ENUM ('manha', 'tarde', 'noite');

-- CreateEnum
CREATE TYPE "status_card_enum" AS ENUM ('pendente', 'parcial', 'feito');


-- AlterTable
ALTER TABLE "sessoes_estudo" ADD COLUMN     "chave_importacao" VARCHAR(80);

-- CreateTable
CREATE TABLE "tokens_api" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "nome" VARCHAR(80) NOT NULL,
    "hash" CHAR(64) NOT NULL,
    "ultimo_uso" TIMESTAMPTZ(6),
    "revogado_em" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tokens_api_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ciclo_voltas" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "numero" INTEGER NOT NULL,
    "inicio" DATE NOT NULL,
    "motivo_ajuste" TEXT,
    "concluida_em" DATE,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ciclo_voltas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ciclo_blocos" (
    "id" SERIAL NOT NULL,
    "volta_id" INTEGER NOT NULL,
    "codigo" VARCHAR(10) NOT NULL,
    "nome" VARCHAR(120) NOT NULL,
    "tipo" "tipo_bloco_enum" NOT NULL,
    "meta_minutos" INTEGER NOT NULL,
    "foco" TEXT,
    "ordem" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ciclo_blocos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ciclo_bloco_disciplinas" (
    "bloco_id" INTEGER NOT NULL,
    "disciplina_id" INTEGER NOT NULL,

    CONSTRAINT "ciclo_bloco_disciplinas_pkey" PRIMARY KEY ("bloco_id","disciplina_id")
);

-- CreateTable
CREATE TABLE "erros" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "codigo" VARCHAR(12) NOT NULL,
    "disciplina_id" INTEGER,
    "topico_id" INTEGER,
    "tema" VARCHAR(200) NOT NULL,
    "tipo_erro" "tipo_erro_enum" NOT NULL,
    "confianca" "confianca_enum" NOT NULL,
    "fonte" VARCHAR(80) NOT NULL,
    "banca" VARCHAR(80) NOT NULL,
    "concurso" VARCHAR(150),
    "item_edital" VARCHAR(40),
    "enunciado" TEXT,
    "resposta_dada" TEXT,
    "gabarito" TEXT,
    "explicacao" TEXT,
    "data" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "erros_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "revisoes" (
    "id" SERIAL NOT NULL,
    "erro_id" INTEGER NOT NULL,
    "data_prevista" DATE NOT NULL,
    "resultado" "resultado_revisao_enum",
    "feita_em" DATE,

    CONSTRAINT "revisoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lotes_questoes" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "grupo" UUID NOT NULL,
    "data" DATE NOT NULL,
    "disciplina_id" INTEGER,
    "banca" VARCHAR(80) NOT NULL,
    "fonte" VARCHAR(80) NOT NULL,
    "tema" VARCHAR(200),
    "item_edital" VARCHAR(40),
    "confianca" "confianca_enum" NOT NULL,
    "acertos" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "chave_importacao" VARCHAR(80),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lotes_questoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "provas" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "nome" VARCHAR(150) NOT NULL,
    "banca" VARCHAR(80),
    "data_prova" DATE,
    "status" "status_prova_enum" NOT NULL DEFAULT 'agendada',
    "local" VARCHAR(200),
    "observacoes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "provas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prazos_prova" (
    "id" SERIAL NOT NULL,
    "prova_id" INTEGER NOT NULL,
    "tipo" "tipo_prazo_enum" NOT NULL,
    "descricao" VARCHAR(200),
    "data" DATE NOT NULL,
    "feito" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "prazos_prova_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plano_cards" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "data" DATE NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "periodo" "periodo_card_enum" NOT NULL,
    "bloco_codigo" VARCHAR(10),
    "titulo" VARCHAR(150) NOT NULL,
    "detalhe" TEXT,
    "minutos" INTEGER NOT NULL,
    "status" "status_card_enum" NOT NULL DEFAULT 'pendente',
    "link" VARCHAR(500),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "plano_cards_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tokens_api_hash_key" ON "tokens_api"("hash");

-- CreateIndex
CREATE INDEX "idx_tokens_api_usuario" ON "tokens_api"("usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "ciclo_voltas_usuario_id_numero_key" ON "ciclo_voltas"("usuario_id", "numero");

-- CreateIndex
CREATE UNIQUE INDEX "ciclo_blocos_volta_id_codigo_key" ON "ciclo_blocos"("volta_id", "codigo");

-- CreateIndex
CREATE INDEX "idx_ciclo_bloco_disciplina" ON "ciclo_bloco_disciplinas"("disciplina_id");

-- CreateIndex
CREATE INDEX "idx_erros_disciplina" ON "erros"("disciplina_id");

-- CreateIndex
CREATE UNIQUE INDEX "erros_usuario_id_codigo_key" ON "erros"("usuario_id", "codigo");

-- CreateIndex
CREATE INDEX "idx_revisoes_erro_data" ON "revisoes"("erro_id", "data_prevista");

-- CreateIndex
CREATE INDEX "idx_lotes_usuario_data" ON "lotes_questoes"("usuario_id", "data");

-- CreateIndex
CREATE UNIQUE INDEX "lotes_questoes_grupo_confianca_key" ON "lotes_questoes"("grupo", "confianca");

-- CreateIndex
CREATE UNIQUE INDEX "lotes_questoes_usuario_id_chave_importacao_key" ON "lotes_questoes"("usuario_id", "chave_importacao");

-- CreateIndex
CREATE INDEX "idx_provas_usuario_data" ON "provas"("usuario_id", "data_prova");

-- CreateIndex
CREATE INDEX "idx_prazos_prova_data" ON "prazos_prova"("prova_id", "data");

-- CreateIndex
CREATE INDEX "idx_plano_cards_usuario_data" ON "plano_cards"("usuario_id", "data");

-- CreateIndex
CREATE UNIQUE INDEX "sessoes_estudo_cargo_chave_importacao_key" ON "sessoes_estudo"("cargo_id", "chave_importacao");

-- AddForeignKey

-- AddForeignKey
ALTER TABLE "tokens_api" ADD CONSTRAINT "tokens_api_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ciclo_voltas" ADD CONSTRAINT "ciclo_voltas_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ciclo_blocos" ADD CONSTRAINT "ciclo_blocos_volta_id_fkey" FOREIGN KEY ("volta_id") REFERENCES "ciclo_voltas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ciclo_bloco_disciplinas" ADD CONSTRAINT "ciclo_bloco_disciplinas_bloco_id_fkey" FOREIGN KEY ("bloco_id") REFERENCES "ciclo_blocos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ciclo_bloco_disciplinas" ADD CONSTRAINT "ciclo_bloco_disciplinas_disciplina_id_fkey" FOREIGN KEY ("disciplina_id") REFERENCES "disciplinas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "erros" ADD CONSTRAINT "erros_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "erros" ADD CONSTRAINT "erros_disciplina_id_fkey" FOREIGN KEY ("disciplina_id") REFERENCES "disciplinas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "erros" ADD CONSTRAINT "erros_topico_id_fkey" FOREIGN KEY ("topico_id") REFERENCES "topicos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "revisoes" ADD CONSTRAINT "revisoes_erro_id_fkey" FOREIGN KEY ("erro_id") REFERENCES "erros"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lotes_questoes" ADD CONSTRAINT "lotes_questoes_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lotes_questoes" ADD CONSTRAINT "lotes_questoes_disciplina_id_fkey" FOREIGN KEY ("disciplina_id") REFERENCES "disciplinas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provas" ADD CONSTRAINT "provas_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prazos_prova" ADD CONSTRAINT "prazos_prova_prova_id_fkey" FOREIGN KEY ("prova_id") REFERENCES "provas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plano_cards" ADD CONSTRAINT "plano_cards_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ---------------------------------------------------------------------------
-- Regras de negocio no banco (ultima linha de defesa; o Zod barra antes).
-- ---------------------------------------------------------------------------

-- Ciclo: metas positivas e numeracao a partir de 1.
ALTER TABLE "ciclo_voltas" ADD CONSTRAINT chk_volta_numero_positivo CHECK ("numero" > 0);
ALTER TABLE "ciclo_voltas" ADD CONSTRAINT chk_volta_conclusao_apos_inicio
  CHECK ("concluida_em" IS NULL OR "concluida_em" >= "inicio");
ALTER TABLE "ciclo_blocos" ADD CONSTRAINT chk_bloco_meta_positiva CHECK ("meta_minutos" > 0);
ALTER TABLE "ciclo_blocos" ADD CONSTRAINT chk_bloco_ordem_nao_negativa CHECK ("ordem" >= 0);
ALTER TABLE "ciclo_blocos" ADD CONSTRAINT chk_bloco_codigo_formato
  CHECK ("codigo" ~ '^[A-Z0-9_]{1,10}$');

-- Erro: codigo E0001...; acerto fragil so existe quando houve duvida ou chute
-- (acertar com certeza nao e fragil, e nao entra na revisao).
ALTER TABLE "erros" ADD CONSTRAINT chk_erro_codigo_formato CHECK ("codigo" ~ '^E[0-9]{4,}$');
ALTER TABLE "erros" ADD CONSTRAINT chk_acerto_fragil_confianca CHECK (
  "tipo_erro" <> 'acerto_fragil' OR "confianca" IN ('duvida', 'chute')
);

-- Revisao: resultado e data em que foi feita andam juntos.
ALTER TABLE "revisoes" ADD CONSTRAINT chk_revisao_resultado_e_data CHECK (
  ("resultado" IS NULL) = ("feita_em" IS NULL)
);

-- Lote: acertos entre 0 e o total, total positivo.
ALTER TABLE "lotes_questoes" ADD CONSTRAINT chk_lote_total_positivo CHECK ("total" > 0);
ALTER TABLE "lotes_questoes" ADD CONSTRAINT chk_lote_acertos_no_intervalo
  CHECK ("acertos" >= 0 AND "acertos" <= "total");

-- Plano: minutos nao negativos (card de leitura rapida pode ter 0), ordem >= 0.
ALTER TABLE "plano_cards" ADD CONSTRAINT chk_card_minutos_nao_negativos
  CHECK ("minutos" >= 0 AND "minutos" <= 1440);
ALTER TABLE "plano_cards" ADD CONSTRAINT chk_card_ordem_nao_negativa CHECK ("ordem" >= 0);
