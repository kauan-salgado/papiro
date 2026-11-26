# Plano: Mentor dentro do Papiro

Objetivo: o Papiro deixa de ser so edital + sessoes e passa a ser o painel
completo de quem estuda: o que estudar hoje, ciclo por horas, erros com revisao
espacada, provas e prazos. Os dados entram por conversa com uma IA (que grava
pela API com token pessoal), nao por formulario.

Origem dos dados: `~/Mentor/data/*.json` (edital, erros, questoes, sessoes,
ciclo, simulados, provas) e `~/Mentor/scripts/mentor.py` (regras de negocio:
revisoes 1/3/7/14/30, ciclo por horas, calibracao por confianca). Leia os dois
antes de modelar; as regras do `mentor.py` sao a especificacao.

## Regras que nao mudam

- Padrao do repo: fact tables + SUM, nenhum contador mutavel; CHECK no Postgres,
  Zod na API, Zod no form; testes contra Postgres real; cobertura nos limites do
  `vitest.config.ts`. `npm run verificar` tem de passar.
- Tudo pertence a um `Usuario` (isolamento testado, como em
  `api/src/modules/isolamento.routes.test.ts`). Modo vitrine/demo continua
  funcionando: visitante le dados de exemplo e nao escreve.
- Nenhum dado real de estudo entra no repositorio (nem em seed, fixture ou
  teste). Seed de demonstracao usa dados inventados.
- Nada de push, deploy ou migration em banco hospedado. So banco local (Docker).
- Nao fazer commit: o maestro revisa o diff e commita.

## Fatia 1 (esta entrega)

### Modelo (Prisma + migration + CHECKs)

| Modelo | Campos principais |
|---|---|
| `TokenApi` | usuarioId, nome, hash (sha256 do token; o token so aparece na criacao), ultimoUso, revogadoEm |
| `CicloVolta` | usuarioId, numero, inicio, motivoAjuste, concluidaEm |
| `CicloBloco` | voltaId, codigo ("BD"), nome, tipo (especifico/basico/simulado), metaMinutos, foco, ordem; N:N com `Disciplina` |
| `Erro` | usuarioId, codigo ("E0001", unico por usuario), disciplinaId?, topicoId?, tema, tipoErro (conceito/pegadinha/leitura/chute/esquecimento/acerto_fragil), confianca (certeza/duvida/chute), fonte, banca, concurso, enunciado, respostaDada, gabarito, explicacao, data |
| `Revisao` | erroId, dataPrevista, resultado (null/acertou/errou), feitaEm. Regras iguais a `mark_review` do mentor.py |
| `LoteQuestoes` | usuarioId, data, disciplinaId?, banca, fonte, tema, confianca, acertos, total (uma linha por nivel de confianca) |
| `Prova` | usuarioId, nome, banca, dataProva, status (agendada/inscrito/realizada/desistiu), local, observacoes |
| `PrazoProva` | provaId, tipo (inscricao/isencao/pagamento/documentos/local/resultado/outro), descricao, data, feito |
| `PlanoCard` | usuarioId, data, ordem, periodo (manha/tarde/noite), blocoCodigo?, titulo, detalhe, minutos, status (pendente/parcial/feito), link? |

Progresso do ciclo = SUM de `SessaoEstudo.tempoMinutos` desde `CicloVolta.inicio`
nas disciplinas do bloco (bloco `simulado`: sessoes sem disciplina ou com
simulado). `acerto_fragil` so com confianca duvida/chute (CHECK).

### API (contrato; respostas no envelope que o repo ja usa)

| Rota | O que faz |
|---|---|
| `POST /tokens`, `GET /tokens`, `DELETE /tokens/:id` | token pessoal; `Authorization: Bearer` passa a autenticar em `carregarUsuario` (cookie continua valendo) |
| `GET /hoje` | `{ data, cards[], ciclo: { volta, blocos[{codigo,nome,tipo,metaMin,feitoMin}], proximo }, revisoesVencidas, semana: { minutos, metaMinutos }, proximasProvas[3] }` |
| `GET /plano?de=&ate=` | cards agrupados por dia |
| `PUT /plano/:data` | substitui os cards do dia (a IA monta a semana) |
| `PATCH /plano/cards/:id` | muda status |
| `GET /ciclo`, `POST /ciclo/voltas` | volta atual com progresso; abre nova volta |
| `GET /erros`, `POST /erros` | lista (filtros disciplina, tipo, tema) e cria ja com as 5 revisoes |
| `GET /revisoes?vencidas=1`, `POST /erros/:codigo/revisar` | fila e resultado |
| `POST /lotes`, `GET /calibracao` | lotes e % por confianca |
| `GET /provas`, `POST /provas`, `PATCH /provas/:id`, `POST /provas/:id/prazos`, `PATCH /prazos/:id` | provas e prazos, ordenados por data |

### Importador

`api/scripts/importar-mentor.ts --dir <pasta data do Mentor> --usuario <login>`:
cria (idempotente) o concurso base a partir de `edital.json`, disciplinas que
faltarem, sessoes, erros + revisoes (preservando codigo e datas), lotes, ciclo,
simulados e provas. Roda so contra o `DATABASE_URL` local. Imprime contagens
para conferencia com os JSON.

### Web (mobile primeiro: o uso principal e no celular, fora de casa)

| Pagina | Conteudo |
|---|---|
| `Hoje` (nova inicial de quem esta logado) | cards do dia com status tocavel; barra do ciclo; revisoes vencidas; horas da semana; proxima prova com contagem regressiva |
| `Semana` | 7 dias em cards, dia atual em destaque |
| `Provas` | linha do tempo: prova, prazos (inscricao, isencao, boleto, documentos), o que vence primeiro no topo, marcar prazo como feito |

Navegacao por abas (Hoje, Semana, Edital, Desempenho, Provas). Manter a
identidade visual do Papiro (`web/src/styles`), contraste AA, estados de
carregando/vazio/erro, TanStack Query, testes no padrao das paginas atuais.

## Fatias seguintes

2. Quizzes e simulados dentro do app (hoje sao HTML gerados por
   `~/Mentor/scripts/gera_quiz.py`), resultado gravado direto.
3. Servidor MCP sobre a API (memoria compartilhada entre IAs) e painel de
   desempenho (calibracao, erros por tipo, evolucao de simulados).
