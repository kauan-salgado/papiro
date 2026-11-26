import { AvisoErro } from '../components/mentor/AvisoErro.js';
import { CardDoPlano } from '../components/mentor/CardDoPlano.js';
import { CardProximo } from '../components/mentor/CardProximo.js';
import { FalhaAoCarregar } from '../components/mentor/FalhaAoCarregar.js';
import { Indicadores } from '../components/mentor/Indicadores.js';
import { ProgressoCiclo } from '../components/mentor/ProgressoCiclo.js';
import { ProvasProximas } from '../components/mentor/ProvasProximas.js';
import { Carregando } from '../components/ui/Carregando.js';
import { EstadoVazio } from '../components/ui/EstadoVazio.js';
import { useEhVisitante } from '../hooks/useAmbiente.js';
import { useAlternarStatusCard, useHoje } from '../hooks/usePlano.js';
import { formatarDiaPorExtenso } from '../lib/datas.js';
import { formatarDuracao } from '../lib/formatar.js';
import { cardDaVez, minutosPlanejados, ordenarCards } from '../lib/plano.js';
import { ROTULO_PERIODO, type Periodo } from '../types/mentor.js';
import './mentor.css';

const PERIODOS: readonly Periodo[] = ['manha', 'tarde', 'noite'];

/** "O que estudo agora?" — a tela que abre no celular. */
export function PaginaHoje() {
  const { data: hoje, isPending, isError, refetch } = useHoje();
  const alternar = useAlternarStatusCard();
  const ehVisitante = useEhVisitante();

  if (isPending) {
    return <Carregando linhas={6} rotulo="Carregando o plano de hoje" />;
  }

  if (isError || !hoje) {
    return <FalhaAoCarregar oQue="o plano de hoje" aoTentarDeNovo={() => void refetch()} />;
  }

  const cards = ordenarCards(hoje.cards);
  const daVez = cardDaVez(cards);
  const feitos = cards.filter((card) => card.status === 'feito').length;
  const aoAlternar = (id: number, status: (typeof cards)[number]['status']) => alternar.mutate({ id, status });

  return (
    <div className="hoje">
      <header className="tela-cabecalho">
        <p className="tela-cabecalho__contexto">{formatarDiaPorExtenso(hoje.data)}</p>
        <h1 className="tela-cabecalho__titulo">Um passo de cada vez.</h1>
      </header>

      {alternar.isError && (
        <AvisoErro
          mensagem="Não foi possível salvar o status. O card voltou ao que era; tente de novo."
          aoFechar={() => alternar.reset()}
        />
      )}

      <div className="hoje__grade">
        <div className="hoje__principal">
          {cards.length === 0 ? (
            <div className="hoje__vazio">
              <EstadoVazio
                titulo="Nada planejado para hoje"
                descricao="Peça à IA para montar o plano do dia, ou aproveite para revisar o que venceu."
              />
            </div>
          ) : (
            <>
              <CardProximo cards={cards} somenteLeitura={ehVisitante} aoAlternar={aoAlternar} />

              <section className="trilha" aria-labelledby="trilha-titulo">
                <header className="trilha__cabecalho">
                  <h2 id="trilha-titulo" className="trilha__titulo">Trilha de hoje</h2>
                  <p className="trilha__resumo">
                    {feitos} de {cards.length} feitos · {formatarDuracao(minutosPlanejados(cards))} planejados
                  </p>
                </header>

                <div className="trilha__periodos">
                  {PERIODOS.map((periodo) => {
                    const doPeriodo = cards.filter((card) => card.periodo === periodo);

                    if (doPeriodo.length === 0) {
                      return null;
                    }

                    return (
                      <div key={periodo} className="trilha__periodo">
                        <p className="trilha__periodo-nome" aria-hidden="true">
                          <span>{ROTULO_PERIODO[periodo]}</span>
                          <span>{formatarDuracao(minutosPlanejados(doPeriodo))}</span>
                        </p>
                        <ol className="trilha__lista" aria-label={ROTULO_PERIODO[periodo]}>
                          {doPeriodo.map((card) => (
                            <CardDoPlano
                              key={card.id}
                              card={card}
                              daVez={card.id === daVez?.id}
                              somenteLeitura={ehVisitante}
                              aoAlternar={aoAlternar}
                            />
                          ))}
                        </ol>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </div>

        <aside className="hoje__lateral" aria-label="Resumo do estudo">
          <Indicadores hoje={hoje} />
          <ProgressoCiclo ciclo={hoje.ciclo} />
          <ProvasProximas provas={hoje.proximasProvas} hoje={hoje.data} />
        </aside>
      </div>
    </div>
  );
}
