-- ---------------------------------------------------------------------------
-- Papiro — schema em SQL legivel
--
-- Espelho fiel do que as migrations do Prisma criam
-- (api/prisma/migrations/). Este arquivo NAO roda no boot: existe para que o
-- modelo de dados possa ser lido sem passar pelo schema.prisma.
--
-- Hierarquia: concursos -> cargos -> disciplinas -> topicos -> sessoes_estudo
-- ---------------------------------------------------------------------------

CREATE TYPE tipo_estudo_enum AS ENUM ('Teoria', 'Revisão', 'Resumo', 'Questões');

-- Nivel raiz. Um mesmo assunto ("IDS/IPS/SIEM") pode existir em dois editais
-- com redacao e numeracao diferentes — sao registros distintos, de proposito.
CREATE TABLE concursos (
    id         SERIAL PRIMARY KEY,
    nome       VARCHAR(150) NOT NULL,
    banca      VARCHAR(80),
    data_prova DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE cargos (
    id          SERIAL PRIMARY KEY,
    concurso_id INTEGER NOT NULL REFERENCES concursos(id) ON DELETE CASCADE,
    nome        VARCHAR(150) NOT NULL
);

CREATE TABLE disciplinas (
    id       SERIAL PRIMARY KEY,
    cargo_id INTEGER NOT NULL REFERENCES cargos(id) ON DELETE CASCADE,
    nome     VARCHAR(120) NOT NULL,
    peso     NUMERIC(4,2) DEFAULT 1,
    UNIQUE (cargo_id, nome)
);

CREATE TABLE topicos (
    id            SERIAL PRIMARY KEY,
    disciplina_id INTEGER NOT NULL REFERENCES disciplinas(id) ON DELETE CASCADE,
    codigo_edital VARCHAR(20),   -- numeracao literal do edital: "17.1", "7.4.2"
    descricao     TEXT NOT NULL, -- texto literal do item, sem reescrita
    ordem         INTEGER,       -- ordem de exibicao no edital verticalizado
    UNIQUE (disciplina_id, codigo_edital)
);

-- Entidade propria, e nao um valor de tipo_estudo: um simulado agrupa varias
-- sessoes (uma por disciplina coberta), permitindo a visao granular por topico
-- e a consolidada do simulado ao mesmo tempo.
CREATE TABLE simulados (
    id       SERIAL PRIMARY KEY,
    cargo_id INTEGER NOT NULL REFERENCES cargos(id) ON DELETE CASCADE,
    nome     VARCHAR(150) NOT NULL,
    data     DATE NOT NULL DEFAULT CURRENT_DATE
);

-- Fact table: uma linha por sessao realizada, nunca um contador agregado e
-- mutavel. Todo total sai de SUM/GROUP BY daqui (ver views.sql).
CREATE TABLE sessoes_estudo (
    id                 SERIAL PRIMARY KEY,
    topico_id          INTEGER NOT NULL REFERENCES topicos(id) ON DELETE CASCADE,
    simulado_id        INTEGER REFERENCES simulados(id) ON DELETE SET NULL,
    data               DATE NOT NULL DEFAULT CURRENT_DATE,
    tempo_minutos      INTEGER NOT NULL,  -- somente minutos; horas sao formatacao
    tipo_estudo        tipo_estudo_enum NOT NULL,
    questoes_acertadas INTEGER,
    questoes_erradas   INTEGER,
    questoes_brancas   INTEGER,
    observacoes        TEXT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT chk_tempo_minutos_positivo CHECK (tempo_minutos > 0),

    -- Regra condicional nos dois sentidos: sessao de Questoes exige os tres
    -- contadores; qualquer outro tipo exige que os tres sejam nulos.
    CONSTRAINT chk_questoes_obrigatorias CHECK (
        (
            tipo_estudo = 'Questões'
            AND questoes_acertadas IS NOT NULL
            AND questoes_erradas   IS NOT NULL
            AND questoes_brancas   IS NOT NULL
        )
        OR (
            tipo_estudo <> 'Questões'
            AND questoes_acertadas IS NULL
            AND questoes_erradas   IS NULL
            AND questoes_brancas   IS NULL
        )
    ),

    CONSTRAINT chk_questoes_nao_negativas CHECK (
        (questoes_acertadas IS NULL OR questoes_acertadas >= 0) AND
        (questoes_erradas   IS NULL OR questoes_erradas   >= 0) AND
        (questoes_brancas   IS NULL OR questoes_brancas   >= 0)
    )
);

CREATE INDEX idx_sessoes_topico ON sessoes_estudo(topico_id);
CREATE INDEX idx_sessoes_data   ON sessoes_estudo(data);

-- ---------------------------------------------------------------------------
-- Mentor (migration 20261126120000_mentor)
--
-- Tudo pende de usuarios. O progresso do ciclo e as estatisticas nao moram
-- em coluna nenhuma: sao SUM sobre sessoes_estudo e lotes_questoes.
-- ---------------------------------------------------------------------------

-- sessoes_estudo ganha a chave de origem do importador (idempotencia).
ALTER TABLE sessoes_estudo ADD COLUMN chave_importacao VARCHAR(80);
CREATE UNIQUE INDEX sessoes_estudo_cargo_chave_importacao_key
    ON sessoes_estudo (cargo_id, chave_importacao);

CREATE TYPE tipo_bloco_enum        AS ENUM ('especifico', 'basico', 'simulado');
CREATE TYPE tipo_erro_enum         AS ENUM ('conceito', 'pegadinha', 'leitura', 'chute', 'esquecimento', 'acerto_fragil');
CREATE TYPE confianca_enum         AS ENUM ('certeza', 'duvida', 'chute', 'nao_informado');
CREATE TYPE resultado_revisao_enum AS ENUM ('acertou', 'errou');
CREATE TYPE status_prova_enum      AS ENUM ('agendada', 'inscrito', 'realizada', 'desistiu');
CREATE TYPE tipo_prazo_enum        AS ENUM ('inscricao', 'isencao', 'pagamento', 'documentos', 'local', 'resultado', 'outro');
CREATE TYPE periodo_card_enum      AS ENUM ('manha', 'tarde', 'noite');
CREATE TYPE status_card_enum       AS ENUM ('pendente', 'parcial', 'feito');

-- Token pessoal: so o sha256 fica aqui; o token em claro sai uma vez, na criacao.
CREATE TABLE tokens_api (
    id          SERIAL PRIMARY KEY,
    usuario_id  INTEGER NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    nome        VARCHAR(80) NOT NULL,
    hash        CHAR(64) NOT NULL UNIQUE,
    ultimo_uso  TIMESTAMPTZ,
    revogado_em TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE ciclo_voltas (
    id            SERIAL PRIMARY KEY,
    usuario_id    INTEGER NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    numero        INTEGER NOT NULL,
    inicio        DATE NOT NULL,
    motivo_ajuste TEXT,
    concluida_em  DATE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (usuario_id, numero),
    CONSTRAINT chk_volta_numero_positivo CHECK (numero > 0),
    CONSTRAINT chk_volta_conclusao_apos_inicio CHECK (concluida_em IS NULL OR concluida_em >= inicio)
);

-- Meta do bloco; o feito e SUM(tempo_minutos) desde ciclo_voltas.inicio nas
-- disciplinas do bloco (bloco simulado: sessoes sem disciplina, exceto revisao).
CREATE TABLE ciclo_blocos (
    id           SERIAL PRIMARY KEY,
    volta_id     INTEGER NOT NULL REFERENCES ciclo_voltas (id) ON DELETE CASCADE,
    codigo       VARCHAR(10) NOT NULL,
    nome         VARCHAR(120) NOT NULL,
    tipo         tipo_bloco_enum NOT NULL,
    meta_minutos INTEGER NOT NULL,
    foco         TEXT,
    ordem        INTEGER NOT NULL DEFAULT 0,
    UNIQUE (volta_id, codigo),
    CONSTRAINT chk_bloco_meta_positiva CHECK (meta_minutos > 0),
    CONSTRAINT chk_bloco_ordem_nao_negativa CHECK (ordem >= 0),
    CONSTRAINT chk_bloco_codigo_formato CHECK (codigo ~ '^[A-Z0-9_]{1,10}$')
);

CREATE TABLE ciclo_bloco_disciplinas (
    bloco_id      INTEGER NOT NULL REFERENCES ciclo_blocos (id) ON DELETE CASCADE,
    disciplina_id INTEGER NOT NULL REFERENCES disciplinas (id) ON DELETE CASCADE,
    PRIMARY KEY (bloco_id, disciplina_id)
);

CREATE TABLE erros (
    id            SERIAL PRIMARY KEY,
    usuario_id    INTEGER NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    codigo        VARCHAR(12) NOT NULL,
    disciplina_id INTEGER REFERENCES disciplinas (id) ON DELETE SET NULL,
    topico_id     INTEGER REFERENCES topicos (id) ON DELETE SET NULL,
    tema          VARCHAR(200) NOT NULL,
    tipo_erro     tipo_erro_enum NOT NULL,
    confianca     confianca_enum NOT NULL,
    fonte         VARCHAR(80) NOT NULL,
    banca         VARCHAR(80) NOT NULL,
    concurso      VARCHAR(150),
    item_edital   VARCHAR(40),
    enunciado     TEXT,
    resposta_dada TEXT,
    gabarito      TEXT,
    explicacao    TEXT,
    data          DATE NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (usuario_id, codigo),
    CONSTRAINT chk_erro_codigo_formato CHECK (codigo ~ '^E[0-9]{4,}$'),
    -- Acertar com certeza nao e fragil.
    CONSTRAINT chk_acerto_fragil_confianca CHECK (
        tipo_erro <> 'acerto_fragil' OR confianca IN ('duvida', 'chute')
    )
);

-- Revisao espacada (1/3/7/14/30). Errar fecha a pendente e recomeca a escada.
CREATE TABLE revisoes (
    id            SERIAL PRIMARY KEY,
    erro_id       INTEGER NOT NULL REFERENCES erros (id) ON DELETE CASCADE,
    data_prevista DATE NOT NULL,
    resultado     resultado_revisao_enum,
    feita_em      DATE,
    CONSTRAINT chk_revisao_resultado_e_data CHECK ((resultado IS NULL) = (feita_em IS NULL))
);

-- Fact table da calibracao: uma linha por nivel de confianca; `grupo` une o lote.
CREATE TABLE lotes_questoes (
    id               SERIAL PRIMARY KEY,
    usuario_id       INTEGER NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    grupo            UUID NOT NULL,
    data             DATE NOT NULL,
    disciplina_id    INTEGER REFERENCES disciplinas (id) ON DELETE SET NULL,
    banca            VARCHAR(80) NOT NULL,
    fonte            VARCHAR(80) NOT NULL,
    tema             VARCHAR(200),
    item_edital      VARCHAR(40),
    confianca        confianca_enum NOT NULL,
    acertos          INTEGER NOT NULL,
    total            INTEGER NOT NULL,
    chave_importacao VARCHAR(80),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (grupo, confianca),
    UNIQUE (usuario_id, chave_importacao),
    CONSTRAINT chk_lote_total_positivo CHECK (total > 0),
    CONSTRAINT chk_lote_acertos_no_intervalo CHECK (acertos >= 0 AND acertos <= total)
);

CREATE TABLE provas (
    id          SERIAL PRIMARY KEY,
    usuario_id  INTEGER NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    nome        VARCHAR(150) NOT NULL,
    banca       VARCHAR(80),
    data_prova  DATE,
    status      status_prova_enum NOT NULL DEFAULT 'agendada',
    local       VARCHAR(200),
    observacoes TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE prazos_prova (
    id        SERIAL PRIMARY KEY,
    prova_id  INTEGER NOT NULL REFERENCES provas (id) ON DELETE CASCADE,
    tipo      tipo_prazo_enum NOT NULL,
    descricao VARCHAR(200),
    data      DATE NOT NULL,
    feito     BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE plano_cards (
    id           SERIAL PRIMARY KEY,
    usuario_id   INTEGER NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    data         DATE NOT NULL,
    ordem        INTEGER NOT NULL DEFAULT 0,
    periodo      periodo_card_enum NOT NULL,
    bloco_codigo VARCHAR(10),
    titulo       VARCHAR(150) NOT NULL,
    detalhe      TEXT,
    minutos      INTEGER NOT NULL,
    status       status_card_enum NOT NULL DEFAULT 'pendente',
    link         VARCHAR(500),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_card_minutos_nao_negativos CHECK (minutos >= 0 AND minutos <= 1440),
    CONSTRAINT chk_card_ordem_nao_negativa CHECK (ordem >= 0)
);
