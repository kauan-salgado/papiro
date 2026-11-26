import { proximoStatus } from '../../lib/plano.js';
import { ROTULO_STATUS_CARD, type StatusCard } from '../../types/mentor.js';
import './plano.css';

type Props = {
  readonly status: StatusCard;
  readonly titulo: string;
  readonly aoAlternar: (novo: StatusCard) => void;
  readonly desabilitado?: boolean;
};

/**
 * Um toque avanca o status. O nome acessivel comeca pelo rotulo visivel
 * ("Pendente") e diz o que o toque faz — leitor de tela nao adivinha ciclo.
 */
export function BotaoStatus({ status, titulo, aoAlternar, desabilitado = false }: Props) {
  const seguinte = proximoStatus(status);
  const rotulo = ROTULO_STATUS_CARD[status];

  return (
    <button
      type="button"
      className="status"
      data-status={status}
      disabled={desabilitado}
      aria-label={`${rotulo}: ${titulo}. Marcar como ${ROTULO_STATUS_CARD[seguinte].toLowerCase()}`}
      onClick={() => aoAlternar(seguinte)}
    >
      <span className="status__marca" aria-hidden="true" />
      <span className="status__rotulo">{rotulo}</span>
    </button>
  );
}
