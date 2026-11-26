import { diasEntre, formatarDiaMes, formatarDistancia } from '../../lib/datas.js';
import { urgenciaDoPrazo, type Urgencia } from '../../lib/provas.js';
import { ROTULO_PRAZO, type PrazoProva } from '../../types/mentor.js';
import './provas.css';

type Props = {
  readonly prazo: PrazoProva;
  readonly hoje: string;
  readonly somenteLeitura: boolean;
  readonly aoMarcar: (id: number, feito: boolean) => void;
};

function situacao(urgencia: Urgencia, dias: number): string {
  if (urgencia === 'feito') return 'feito';
  if (urgencia === 'vencido') return `venceu ${formatarDistancia(dias)}`;
  return `vence ${formatarDistancia(dias)}`;
}

/**
 * Um prazo: o ponto de urgencia e a propria caixa de marcar (toque = feito),
 * com o tipo e a data embaixo.
 */
export function PrazoLinha({ prazo, hoje, somenteLeitura, aoMarcar }: Props) {
  const urgencia = urgenciaDoPrazo(prazo, hoje);
  const dias = diasEntre(hoje, prazo.data);
  const idCampo = `prazo-${prazo.id}`;

  return (
    <li className="prazo" data-urgencia={urgencia}>
      <input
        id={idCampo}
        className="prazo__ponto"
        type="checkbox"
        checked={prazo.feito}
        disabled={somenteLeitura}
        onChange={(evento) => aoMarcar(prazo.id, evento.target.checked)}
      />
      <label htmlFor={idCampo} className="prazo__rotulo">
        <span className="prazo__tipo">{ROTULO_PRAZO[prazo.tipo]}</span>{' '}
        {prazo.descricao && <span className="prazo__descricao">{prazo.descricao}</span>}
      </label>
      <p className="prazo__quando">
        <span className="prazo__data">{formatarDiaMes(prazo.data)}</span>
        <span className="prazo__situacao">{situacao(urgencia, dias)}</span>
      </p>
    </li>
  );
}
