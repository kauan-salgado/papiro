import './painel.css';

type Props = {
  readonly feito: number;
  readonly meta: number;
  readonly rotulo: string;
};

/** Feito x meta. Preenchimento em scaleX para animar so no compositor. */
export function BarraProgresso({ feito, meta, rotulo }: Props) {
  const fracao = meta > 0 ? Math.min(feito / meta, 1) : 0;
  const percentual = Math.round(fracao * 100);

  return (
    <div
      className="barra-progresso"
      data-completo={fracao >= 1 || undefined}
      role="progressbar"
      aria-label={rotulo}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percentual}
      aria-valuetext={`${percentual}%`}
    >
      <span className="barra-progresso__preenchimento" style={{ transform: `scaleX(${fracao})` }} />
    </div>
  );
}
