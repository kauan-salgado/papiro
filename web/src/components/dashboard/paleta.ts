/**
 * Paleta dos graficos: os proprios tokens de styles/tokens.css. O SVG resolve
 * var(--...) em fill e stroke, entao os graficos acompanham o tema claro e o
 * escuro sem repetir valor aqui.
 */
export const CORES = {
  tinta: 'var(--texto)',
  tintaSuave: 'var(--texto-suave)',
  regua: 'var(--linha)',
  papelFundo: 'var(--superficie-elev)',
  acento: 'var(--acento)',
  positivo: 'var(--positivo)',
  atencao: 'var(--atencao)',
  negativo: 'var(--negativo)',
  semDados: 'var(--sem-dado)',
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
