import { useCallback, useSyncExternalStore } from 'react';

export type Tema = 'light' | 'dark';

export const CHAVE_DO_TEMA = 'papiro-tema';
const CONSULTA_ESCURO = '(prefers-color-scheme: dark)';
const EVENTO = 'papiro:tema';

function temaFixado(): Tema | null {
  const valor = document.documentElement.dataset.theme;
  return valor === 'dark' || valor === 'light' ? valor : null;
}

function temaAtual(): Tema {
  return temaFixado() ?? (window.matchMedia(CONSULTA_ESCURO).matches ? 'dark' : 'light');
}

function assinar(aoMudar: () => void) {
  const sistema = window.matchMedia(CONSULTA_ESCURO);
  sistema.addEventListener('change', aoMudar);
  window.addEventListener(EVENTO, aoMudar);
  return () => {
    sistema.removeEventListener('change', aoMudar);
    window.removeEventListener(EVENTO, aoMudar);
  };
}

/**
 * Tema em uso e a troca. Sem escolha, vale o do sistema; o botao fixa a
 * escolha em `data-theme` e a guarda no navegador. Se o armazenamento estiver
 * bloqueado, a troca vale so ate recarregar.
 */
export function useTema() {
  const tema = useSyncExternalStore(assinar, temaAtual, (): Tema => 'light');

  const alternar = useCallback(() => {
    const novo: Tema = temaAtual() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = novo;

    try {
      localStorage.setItem(CHAVE_DO_TEMA, novo);
    } catch {
      // Navegacao privada ou armazenamento bloqueado: segue sem persistir.
    }

    window.dispatchEvent(new Event(EVENTO));
  }, []);

  return { tema, alternar };
}
