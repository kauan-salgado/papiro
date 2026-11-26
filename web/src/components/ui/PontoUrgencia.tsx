import './ponto.css';

export type UrgenciaDoPonto = 'vencido' | 'urgente' | 'normal' | 'feito' | 'sem-dado';

/** Ponto de cor. Sempre decorativo: o texto ao lado diz a mesma coisa por extenso. */
export function PontoUrgencia({ urgencia, grande = false }: { readonly urgencia: UrgenciaDoPonto; readonly grande?: boolean }) {
  return <span className="ponto" data-urgencia={urgencia} data-grande={grande || undefined} aria-hidden="true" />;
}
