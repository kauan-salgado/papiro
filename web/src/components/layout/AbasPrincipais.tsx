import { Link, useLocation, useMatch } from 'react-router-dom';
import { useEhVisitante } from '../../hooks/useAmbiente.js';
import { useCargos } from '../../hooks/useEdital.js';
import { useUsuario } from '../../hooks/useUsuario.js';
import './abas-principais.css';

type Aba = {
  readonly rotulo: string;
  readonly destino: string;
  readonly ativa: boolean;
  readonly icone: string;
};

/** Icones de traco unico, desenhados no proprio SVG: sem biblioteca. */
const ICONES = {
  hoje: 'M12 4v2M12 18v2M4 12h2M18 12h2M7 7l1.4 1.4M15.6 15.6 17 17M7 17l1.4-1.4M15.6 8.4 17 7M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  semana: 'M5 6h14v13H5zM5 10h14M9 4v4M15 4v4',
  edital: 'M7 4h7l4 4v12H7zM14 4v4h4M10 12h5M10 15h5',
  desempenho: 'M5 19V11M10 19V6M15 19v-5M20 19V9M4 19h17',
  provas: 'M6 4h12v16H6zM9 8h6M9 12h6M9 16h3',
} as const;

function useAbas(): Aba[] {
  const { pathname } = useLocation();
  const cargoNaRota = useMatch('/cargos/:cargoId/*');
  const { data: cargos = [] } = useCargos();

  const cargoId = Number(cargoNaRota?.params.cargoId ?? 0) || cargos[0]?.id;
  const secao = cargoNaRota?.params['*']?.split('/')[0];

  return [
    { rotulo: 'Hoje', destino: '/', ativa: pathname === '/', icone: ICONES.hoje },
    { rotulo: 'Semana', destino: '/semana', ativa: pathname === '/semana', icone: ICONES.semana },
    {
      rotulo: 'Edital',
      destino: cargoNaRota ? `/cargos/${cargoId}/edital` : '/editais',
      ativa: pathname === '/editais' || pathname === '/novo' || secao === 'edital' || secao === 'importar',
      icone: ICONES.edital,
    },
    {
      rotulo: 'Desempenho',
      destino: cargoId ? `/cargos/${cargoId}/dashboard` : '/editais',
      ativa: secao === 'dashboard',
      icone: ICONES.desempenho,
    },
    { rotulo: 'Provas', destino: '/provas', ativa: pathname === '/provas', icone: ICONES.provas },
  ];
}

/**
 * Navegacao principal. No celular vira barra fixa no rodape (o polegar
 * alcanca); no desktop, faixa logo abaixo do cabecalho. O visitante da vitrine
 * tambem navega por ela, em modo leitura, pela conta de demonstracao.
 */
export function AbasPrincipais() {
  const { usuario } = useUsuario();
  const ehVisitante = useEhVisitante();
  const abas = useAbas();

  if (!usuario && !ehVisitante) {
    return null;
  }

  return (
    <nav className="abas-principais" aria-label="Seções">
      <ul className="abas-principais__lista">
        {abas.map((aba) => (
          <li key={aba.rotulo}>
            <Link
              to={aba.destino}
              className="abas-principais__aba"
              aria-current={aba.ativa ? 'page' : undefined}
            >
              <svg className="abas-principais__icone" viewBox="0 0 24 24" aria-hidden="true">
                <path d={aba.icone} />
              </svg>
              <span>{aba.rotulo}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
