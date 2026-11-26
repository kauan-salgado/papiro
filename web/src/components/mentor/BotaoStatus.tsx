import { proximoStatus } from '../../lib/plano.js';
import { ROTULO_STATUS_CARD, type StatusCard } from '../../types/mentor.js';
import './plano.css';

type Props = {
  readonly status: StatusCard;
  readonly titulo: string;
  readonly aoAlternar: (novo: StatusCard) => void;
  readonly desabilitado?: boolean;
};

/** Vazio, meio, cheio: o glifo repete em forma o que a cor diz. */
const GLIFO: Readonly<Record<StatusCard, string>> = { pendente: '○', parcial: '◐', feito: '●' };

/**
 * Um toque avanca o status. O nome acessivel comeca pelo estado atual
 * ("Pendente") e diz o que o toque faz — leitor de tela nao adivinha ciclo.
 */
export function BotaoStatus({ status, titulo, aoAlternar, desabilitado = false }: Props) {
  const seguinte = proximoStatus(status);

  return (
    <button
      type="button"
      className="status"
      data-status={status}
      disabled={desabilitado}
      aria-label={`${ROTULO_STATUS_CARD[status]}: ${titulo}. Marcar como ${ROTULO_STATUS_CARD[seguinte].toLowerCase()}`}
      onClick={() => aoAlternar(seguinte)}
    >
      <span aria-hidden="true">{GLIFO[status]}</span>
    </button>
  );
}
