import { formatarDuracao } from '../../lib/formatar.js';
import { cardDaVez, percentualDoDia, proximoStatus } from '../../lib/plano.js';
import { ROTULO_PERIODO, ROTULO_STATUS_CARD, type PlanoCard, type StatusCard } from '../../types/mentor.js';
import { AnelProgresso } from '../ui/AnelProgresso.js';
import { BotaoPrincipal } from '../ui/BotaoPrincipal.js';
import './plano.css';

type Props = {
  readonly cards: readonly PlanoCard[];
  readonly somenteLeitura?: boolean;
  readonly aoAlternar: (id: number, status: StatusCard) => void;
};

/**
 * "O que estudo agora?" numa olhada: o anel do dia, o proximo passo e a unica
 * acao principal da tela. E o unico card com sombra.
 */
export function CardProximo({ cards, somenteLeitura = false, aoAlternar }: Props) {
  const daVez = cardDaVez(cards);
  const percentual = percentualDoDia(cards);
  const feitos = cards.filter((card) => card.status === 'feito').length;
  const seguinte = daVez ? proximoStatus(daVez.status) : null;

  return (
    <article className="proximo" aria-labelledby="proximo-titulo">
      <AnelProgresso
        percentual={percentual}
        tamanho="proximo"
        elevado
        rotulo={`Plano do dia: ${percentual}% concluído, ${feitos} de ${cards.length} feitos`}
      >
        <span>{percentual}%</span>
        <span className="anel__legenda">do dia</span>
      </AnelProgresso>

      <div className="proximo__texto">
        <p className="proximo__contexto">
          {daVez ? `Próximo · ${ROTULO_PERIODO[daVez.periodo]} · ${formatarDuracao(daVez.minutos)}` : 'Plano do dia'}
        </p>
        <h2 id="proximo-titulo" className="proximo__titulo">
          {daVez ? daVez.titulo : 'Tudo feito por hoje.'}
        </h2>
      </div>

      <p className="proximo__detalhe">
        {daVez
          ? [daVez.blocoCodigo, daVez.detalhe].filter(Boolean).join(' · ') || 'Sem detalhe para este passo.'
          : 'Sobrou tempo? Revise o que venceu.'}
      </p>

      {daVez && seguinte && (
        <BotaoPrincipal
          className="proximo__botao"
          disabled={somenteLeitura}
          aria-label={`Marcar "${daVez.titulo}" como ${ROTULO_STATUS_CARD[seguinte].toLowerCase()}`}
          onClick={() => aoAlternar(daVez.id, seguinte)}
        >
          Marcar como {ROTULO_STATUS_CARD[seguinte].toLowerCase()}
        </BotaoPrincipal>
      )}
    </article>
  );
}
