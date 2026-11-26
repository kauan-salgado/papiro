import { Suspense, lazy } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnelProgresso, type CorDoAnel } from '../components/ui/AnelProgresso.js';
import { Carregando } from '../components/ui/Carregando.js';
import { EstadoVazio } from '../components/ui/EstadoVazio.js';
import { useDesempenhoPorDisciplina, useDesempenhoPorTopico } from '../hooks/useDashboard.js';
import {
  faixaDeDesempenho,
  formatarDataCurta,
  formatarDuracao,
  formatarPercentual,
  horasCompactas,
  totalDeQuestoes,
} from '../lib/formatar.js';
import './paginas.css';

// Recharts entra em um chunk separado: quem so registra sessao nunca o baixa.
const Graficos = {
  Tempo: lazy(async () => ({
    default: (await import('../components/dashboard/Graficos.js')).GraficoTempoPorDisciplina,
  })),
  Ranking: lazy(async () => ({
    default: (await import('../components/dashboard/Graficos.js')).GraficoRankingTopicos,
  })),
};

/** >= 75% verde, 60-74% ambar, < 60% vermelho; sem questao resolvida, sem cor. */
const COR_DA_FAIXA: Readonly<Record<ReturnType<typeof faixaDeDesempenho>, CorDoAnel>> = {
  bom: 'positivo',
  atencao: 'atencao',
  critico: 'negativo',
  'sem-dados': 'sem-dado',
};

function inteiro(percentual: number | null): string {
  return percentual === null ? '—' : `${Math.round(percentual)}%`;
}

const milhar = new Intl.NumberFormat('pt-BR');

export function PaginaDesempenho() {
  const { cargoId = '0', disciplinaId } = useParams();
  const cargo = Number(cargoId);

  const { data: disciplinas, isPending } = useDesempenhoPorDisciplina(cargo);
  const { data: topicos } = useDesempenhoPorTopico(disciplinaId ? Number(disciplinaId) : null);

  if (isPending) {
    return <Carregando linhas={5} rotulo="Carregando desempenho" />;
  }

  if (!disciplinas || disciplinas.length === 0) {
    return (
      <EstadoVazio
        titulo="Ainda não há o que medir"
        descricao="Registre sessões no edital verticalizado e os números aparecem aqui."
      />
    );
  }

  const disciplinaSelecionada = disciplinas.find(
    (linha) => linha.disciplinaId === Number(disciplinaId),
  );

  const questoes = disciplinas.reduce((soma, linha) => soma + totalDeQuestoes(linha), 0);
  const acertos = disciplinas.reduce((soma, linha) => soma + linha.acertos, 0);
  const minutos = disciplinas.reduce((soma, linha) => soma + linha.totalMinutos, 0);
  const acertoGeral = questoes > 0 ? (acertos / questoes) * 100 : null;

  return (
    <div className="desempenho">
      <section className="geral" aria-label="Resumo geral">
        <AnelProgresso
          percentual={acertoGeral}
          tamanho={96}
          elevado
          rotulo={acertoGeral === null ? 'Acerto geral: sem questões resolvidas' : `Acerto geral: ${formatarPercentual(acertoGeral)}`}
        >
          {inteiro(acertoGeral)}
        </AnelProgresso>
        <dl className="geral__numeros">
          <div>
            <dd>{milhar.format(questoes)}</dd>
            <dt>{questoes === 1 ? 'questão' : 'questões'}</dt>
          </div>
          <div>
            <dd>{horasCompactas(minutos)}</dd>
            <dt>estudadas</dt>
          </div>
        </dl>
      </section>

      <section className="cartao-secao" aria-labelledby="macro-titulo">
        <header className="cartao-secao__cabecalho">
          <h2 id="macro-titulo" className="cartao-secao__titulo">Por disciplina</h2>
          <p className="cartao-secao__nota">do pior para o melhor acerto</p>
        </header>

        <ol className="disciplinas">
          {disciplinas.map((linha) => {
            const selecionada = linha.disciplinaId === disciplinaSelecionada?.disciplinaId;

            return (
              <li key={linha.disciplinaId} className="disciplinas__item" data-selecionada={selecionada || undefined}>
                <AnelProgresso
                  percentual={linha.percentualAcerto}
                  cor={COR_DA_FAIXA[faixaDeDesempenho(linha.percentualAcerto)]}
                  rotulo={`${linha.disciplina}: ${linha.percentualAcerto === null ? 'sem questões resolvidas' : `${formatarPercentual(linha.percentualAcerto)} de acerto`}, ${totalDeQuestoes(linha)} questões, ${formatarDuracao(linha.totalMinutos)}`}
                >
                  {inteiro(linha.percentualAcerto)}
                </AnelProgresso>
                <Link
                  to={`/cargos/${cargo}/dashboard/${linha.disciplinaId}`}
                  className="disciplinas__nome"
                  aria-current={selecionada ? 'true' : undefined}
                >
                  {linha.disciplina}
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="cartao-secao" aria-labelledby="tempo-titulo">
        <header className="cartao-secao__cabecalho">
          <h2 id="tempo-titulo" className="cartao-secao__titulo">Tempo por disciplina</h2>
        </header>
        <Suspense fallback={<Carregando linhas={4} rotulo="Carregando gráfico" />}>
          <Graficos.Tempo disciplinas={disciplinas} />
        </Suspense>
      </section>

      <section className="cartao-secao" aria-labelledby="micro-titulo">
        <header className="cartao-secao__cabecalho">
          <h2 id="micro-titulo" className="cartao-secao__titulo">Pontos fracos</h2>
          <p className="cartao-secao__nota">
            {disciplinaSelecionada ? disciplinaSelecionada.disciplina : 'por tópico'}
          </p>
        </header>

        {!disciplinaSelecionada && (
          <EstadoVazio
            titulo="Nenhuma disciplina selecionada"
            descricao="Toque em uma disciplina acima para ver os tópicos dela, do pior para o melhor."
          />
        )}

        {disciplinaSelecionada && topicos && (
          <>
            <Suspense fallback={<Carregando linhas={5} rotulo="Carregando gráfico" />}>
              <Graficos.Ranking topicos={topicos} />
            </Suspense>

            <ol className="fracos">
              {topicos.map((topico) => (
                <li key={topico.topicoId} className="fracos__item">
                  <div className="fracos__texto">
                    <Link
                      to={`/cargos/${cargo}/edital?topico=${topico.topicoId}`}
                      className="fracos__nome"
                    >
                      {topico.topico}
                    </Link>
                    <p className="fracos__detalhe">
                      {topico.codigoEdital ? `${topico.codigoEdital} · ` : ''}
                      {formatarDuracao(topico.totalMinutos)} · {totalDeQuestoes(topico)} questões ·
                      último estudo {formatarDataCurta(topico.ultimoEstudo)}
                    </p>
                  </div>
                  <span className="fracos__percentual" data-faixa={faixaDeDesempenho(topico.percentualAcerto)}>
                    {formatarPercentual(topico.percentualAcerto)}
                  </span>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </div>
  );
}
