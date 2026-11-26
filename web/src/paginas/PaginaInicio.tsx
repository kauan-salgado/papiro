import { useEhVisitante } from '../hooks/useAmbiente.js';
import { useUsuario } from '../hooks/useUsuario.js';
import { PaginaHoje } from './PaginaHoje.js';
import { PaginaInicial } from './PaginaInicial.js';

/**
 * Abre no "Hoje": o de quem tem conta, ou o da conta de demonstracao para o
 * visitante da vitrine. Sem conta e sem vitrine, sobra a lista de editais.
 */
export function PaginaInicio() {
  const { usuario } = useUsuario();
  const ehVisitante = useEhVisitante();
  return usuario || ehVisitante ? <PaginaHoje /> : <PaginaInicial />;
}
