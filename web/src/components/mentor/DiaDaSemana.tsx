import { formatarDiaCurto, formatarDiaMes } from '../../lib/datas.js';
import { formatarDuracao } from '../../lib/formatar.js';
import { minutosPlanejados } from '../../lib/plano.js';
import { ROTULO_PERIODO, ROTULO_STATUS_CARD, type DiaDoPlano } from '../../types/mentor.js';
import './semana.css';

type Props = {
  readonly dia: DiaDoPlano;
  readonly ehHoje: boolean;
};

export function DiaDaSemana({ dia, ehHoje }: Props) {
  const idTitulo = `dia-${dia.data}`;
  const minutos = minutosPlanejados(dia.cards);

  return (
    <li className="dia" data-hoje={ehHoje || undefined} data-vazio={dia.cards.length === 0 || undefined}>
      <article aria-labelledby={idTitulo}>
        <header className="dia__cabecalho">
          <h2 id={idTitulo} className="dia__titulo">
            <span className="dia__semana">{formatarDiaCurto(dia.data)}</span>{' '}
            <span className="dia__data">{formatarDiaMes(dia.data)}</span>
          </h2>
          {ehHoje && <span className="dia__hoje">hoje</span>}
          {minutos > 0 && <span className="dia__minutos">{formatarDuracao(minutos)}</span>}
        </header>

        {dia.cards.length === 0 ? (
          <p className="dia__vazio">Sem plano</p>
        ) : (
          <ol className="dia__cards">
            {dia.cards.map((card) => (
              <li key={card.id} className="dia__card" data-status={card.status}>
                <span className="dia__marca" aria-hidden="true" />
                <span className="dia__card-corpo">
                  <span className="dia__card-titulo">{card.titulo}</span>
                  <span className="dia__card-meta">
                    {ROTULO_PERIODO[card.periodo]} · {formatarDuracao(card.minutos)}
                    <span className="visualmente-oculto"> · {ROTULO_STATUS_CARD[card.status]}</span>
                  </span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </article>
    </li>
  );
}
