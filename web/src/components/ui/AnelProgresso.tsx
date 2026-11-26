import type { CSSProperties, ReactNode } from 'react';
import './ponto.css';

export type CorDoAnel = 'acento' | 'positivo' | 'atencao' | 'negativo' | 'sem-dado';

type Props = {
  /** 0 a 100; acima disso o anel fecha e para. `null` = sem dado (anel vazio). */
  readonly percentual: number | null;
  /** Diametro em px. "proximo" e o do card principal: 88 no celular, 120 no desktop. */
  readonly tamanho?: 56 | 64 | 88 | 96 | 120 | 'proximo';
  readonly cor?: CorDoAnel;
  /** O anel e um desenho: quem nao ve precisa do que ele diz, por extenso. */
  readonly rotulo: string;
  /** Sobre o card elevado, o miolo usa a cor dessa superficie. */
  readonly elevado?: boolean;
  readonly children?: ReactNode;
};

/** Progresso desenhado: conic-gradient por fora, um disco da cor da superficie por dentro. */
export function AnelProgresso({ percentual, tamanho = 56, cor = 'acento', rotulo, elevado = false, children }: Props) {
  const preenchido = percentual === null ? 0 : Math.min(Math.max(percentual, 0), 100);

  return (
    <div
      className="anel"
      role="img"
      aria-label={rotulo}
      data-tamanho={tamanho}
      data-cor={percentual === null ? 'sem-dado' : cor}
      data-elevado={elevado || undefined}
      style={{ '--anel-pct': `${preenchido}%` } as CSSProperties}
    >
      <div className="anel__miolo">{children}</div>
    </div>
  );
}
