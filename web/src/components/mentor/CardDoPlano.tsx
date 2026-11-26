import { formatarDuracao } from '../../lib/formatar.js';
import { ROTULO_PERIODO, type PlanoCard, type StatusCard } from '../../types/mentor.js';
import { Selo } from '../ui/Selo.js';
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

export function CardDoPlano({ card, daVez = false, somenteLeitura = false, aoAlternar }: Props) {
  const link = linkSeguro(card.link);

  return (
    <li className="card-plano" data-status={card.status} data-da-vez={daVez || undefined}>
      <p className="card-plano__meta">
        {daVez && <span className="card-plano__agora">Agora</span>}
        <span>{ROTULO_PERIODO[card.periodo]}</span>
        <span aria-hidden="true">·</span>
        <span className="card-plano__minutos">{formatarDuracao(card.minutos)}</span>
        {card.blocoCodigo && <Selo titulo="Bloco do ciclo">{card.blocoCodigo}</Selo>}
      </p>

      <h3 className="card-plano__titulo">{card.titulo}</h3>
      {card.detalhe && <p className="card-plano__detalhe">{card.detalhe}</p>}
      {link && (
        <a className="card-plano__link" href={link} target="_blank" rel="noreferrer">
          abrir material
        </a>
      )}

      <div className="card-plano__status">
        <BotaoStatus
          status={card.status}
          titulo={card.titulo}
          desabilitado={somenteLeitura}
          aoAlternar={(novo) => aoAlternar(card.id, novo)}
        />
      </div>
    </li>
  );
}
