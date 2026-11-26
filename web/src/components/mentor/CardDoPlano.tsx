import { formatarDuracao } from '../../lib/formatar.js';
import { ROTULO_PERIODO, type PlanoCard, type StatusCard } from '../../types/mentor.js';
import { BotaoStatus } from './BotaoStatus.js';
import './plano.css';

type Props = {
  readonly card: PlanoCard;
  readonly daVez?: boolean;
  readonly somenteLeitura?: boolean;
  readonly aoAlternar: (id: number, status: StatusCard) => void;
};

/** Link so sai se for http(s): o valor vem de uma IA, nao de um formulario. */
function linkSeguro(link: string | null): string | null {
  return link && /^https?:\/\//i.test(link) ? link : null;
}

/** Um passo da trilha: o botao de status a esquerda, o cartao a direita. */
export function CardDoPlano({ card, daVez = false, somenteLeitura = false, aoAlternar }: Props) {
  const link = linkSeguro(card.link);

  return (
    <li className="passo" data-status={card.status} data-da-vez={daVez || undefined}>
      <BotaoStatus
        status={card.status}
        titulo={card.titulo}
        desabilitado={somenteLeitura}
        aoAlternar={(novo) => aoAlternar(card.id, novo)}
      />

      <div className="passo__cartao">
        <p className="passo__meta">
          <span>{ROTULO_PERIODO[card.periodo]}</span>
          <span aria-hidden="true"> · </span>
          <span>{formatarDuracao(card.minutos)}</span>
          {card.blocoCodigo && (
            <>
              <span aria-hidden="true"> · </span>
              <span title="Bloco do ciclo">{card.blocoCodigo}</span>
            </>
          )}
        </p>
        <h3 className="passo__titulo">{card.titulo}</h3>
        {card.detalhe && <p className="passo__detalhe">{card.detalhe}</p>}
        {link && (
          <a className="passo__link" href={link} target="_blank" rel="noreferrer">
            abrir material
          </a>
        )}
      </div>
    </li>
  );
}
