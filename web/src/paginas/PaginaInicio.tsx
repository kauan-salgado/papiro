import { useUsuario } from '../hooks/useUsuario.js';
import { PaginaHoje } from './PaginaHoje.js';
import { PaginaInicial } from './PaginaInicial.js';

/** Quem tem conta abre no "Hoje"; o visitante da vitrine continua na lista de editais. */
export function PaginaInicio() {
  const { usuario } = useUsuario();
  return usuario ? <PaginaHoje /> : <PaginaInicial />;
}
