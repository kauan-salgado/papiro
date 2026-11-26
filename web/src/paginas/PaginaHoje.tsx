import { CardDoPlano } from '../components/mentor/CardDoPlano.js';
import { AvisoErro } from '../components/mentor/AvisoErro.js';
import { FalhaAoCarregar } from '../components/mentor/FalhaAoCarregar.js';
import { Indicadores } from '../components/mentor/Indicadores.js';
import { ProgressoCiclo } from '../components/mentor/ProgressoCiclo.js';
import { Carregando } from '../components/ui/Carregando.js';
import { EstadoVazio } from '../components/ui/EstadoVazio.js';
import { useEhVisitante } from '../hooks/useAmbiente.js';
import { useAlternarStatusCard, useHoje } from '../hooks/usePlano.js';
import { formatarDiaPorExtenso } from '../lib/datas.js';
import { formatarDuracao } from '../lib/formatar.js';
import { cardDaVez, minutosPlanejados, ordenarCards } from '../lib/plano.js';
import './mentor.css';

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

  return (
    <div className="hoje">
      <header className="mentor-cabecalho">
        <p className="mentor-cabecalho__sobrenome">Hoje</p>
        <h1 className="mentor-cabecalho__titulo">{formatarDiaPorExtenso(hoje.data)}</h1>
        {cards.length > 0 && (
          <p className="mentor-cabecalho__resumo">
            {feitos} de {cards.length} feitos · {formatarDuracao(minutosPlanejados(cards))} planejados
          </p>
        )}
      </header>

      <Indicadores hoje={hoje} />

      {alternar.isError && (
        <AvisoErro
          mensagem="Não foi possível salvar o status. O card voltou ao que era; tente de novo."
          aoFechar={() => alternar.reset()}
        />
      )}

      <div className="hoje__grade">
        <section className="hoje__plano" aria-labelledby="plano-titulo">
          <h2 id="plano-titulo" className="visualmente-oculto">Plano do dia</h2>
          {cards.length === 0 ? (
            <EstadoVazio
              titulo="Nada planejado para hoje"
              descricao="Peça à IA para montar o plano do dia, ou aproveite para revisar o que venceu."
            />
          ) : (
            <ol className="cards-plano">
              {cards.map((card) => (
                <CardDoPlano
                  key={card.id}
                  card={card}
                  daVez={card.id === daVez?.id}
                  somenteLeitura={ehVisitante}
                  aoAlternar={(id, status) => alternar.mutate({ id, status })}
                />
              ))}
            </ol>
          )}
        </section>

        <ProgressoCiclo ciclo={hoje.ciclo} />
      </div>
    </div>
  );
}
