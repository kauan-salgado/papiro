/**
 * Paleta dos graficos: os proprios tokens de styles/tokens.css. O SVG resolve
 * var(--...) em fill e stroke, entao os graficos acompanham o tema claro e o
 * escuro sem repetir valor aqui.
 */
export const CORES = {
  tinta: 'var(--color-ink)',
  tintaSuave: 'var(--color-ink-soft)',
  regua: 'var(--color-rule)',
  papelFundo: 'var(--color-paper-raised)',
  acento: 'var(--color-accent)',
  positivo: 'var(--color-positive)',
  atencao: 'var(--color-attention)',
  negativo: 'var(--color-negative)',
  semDados: 'var(--color-no-data)',
} as const;

export function corPorDesempenho(percentual: number | null): string {
  if (percentual === null) {
    return CORES.semDados;
  }

  if (percentual < 60) {
    return CORES.negativo;
  }

  return percentual < 75 ? CORES.atencao : CORES.positivo;
}
