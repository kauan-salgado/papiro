import { Link, useLocation, useMatch } from 'react-router-dom';
import { useEhVisitante } from '../../hooks/useAmbiente.js';
import { useCargos } from '../../hooks/useEdital.js';
import { useUsuario } from '../../hooks/useUsuario.js';
import './abas-principais.css';

type Aba = {
  readonly rotulo: string;
  /** No celular sao cinco abas em 320px: rotulo comprido nao cabe. */
  readonly curto?: string;
  readonly destino: string;
  readonly ativa: boolean;
};

function useAbas(): Aba[] {
  const { pathname } = useLocation();
  const cargoNaRota = useMatch('/cargos/:cargoId/*');
  const { data: cargos = [] } = useCargos();

  const cargoId = Number(cargoNaRota?.params.cargoId ?? 0) || cargos[0]?.id;
  const secao = cargoNaRota?.params['*']?.split('/')[0];

  return [
    { rotulo: 'Hoje', destino: '/', ativa: pathname === '/' },
    { rotulo: 'Semana', destino: '/semana', ativa: pathname === '/semana' },
    {
      rotulo: 'Edital',
      destino: cargoNaRota ? `/cargos/${cargoId}/edital` : '/editais',
      ativa: pathname === '/editais' || pathname === '/novo' || secao === 'edital' || secao === 'importar',
    },
    {
      rotulo: 'Desempenho',
      curto: 'Desemp.',
      destino: cargoId ? `/cargos/${cargoId}/dashboard` : '/editais',
      ativa: secao === 'dashboard',
    },
    { rotulo: 'Provas', destino: '/provas', ativa: pathname === '/provas' },
  ];
}

/**
 * Navegacao principal. No celular e uma barra flutuante no rodape (o polegar
 * alcanca); no desktop, uma fileira de pilulas logo abaixo do cabecalho. O visitante da vitrine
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
              aria-label={aba.rotulo}
              aria-current={aba.ativa ? 'page' : undefined}
            >
              <span className="abas-principais__longo">{aba.rotulo}</span>
              <span className="abas-principais__curto" aria-hidden="true">{aba.curto ?? aba.rotulo}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
