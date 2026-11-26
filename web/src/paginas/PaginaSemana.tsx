import { Link, useSearchParams } from 'react-router-dom';
import { DiaDaSemana } from '../components/mentor/DiaDaSemana.js';
import { FalhaAoCarregar } from '../components/mentor/FalhaAoCarregar.js';
import { Carregando } from '../components/ui/Carregando.js';
import { usePlanoDaSemana } from '../hooks/usePlano.js';
import { formatarDiaMes, hojeLocal, inicioDaSemana, somarDias } from '../lib/datas.js';
import { formatarDuracao } from '../lib/formatar.js';
import { DIAS_NA_SEMANA, minutosPlanejados, montarSemana } from '../lib/plano.js';
import './mentor.css';

const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/** A semana vive na URL (?de=), para dar para voltar e compartilhar. */
function useInicioDaSemana(hoje: string): string {
  const [parametros] = useSearchParams();
  const de = parametros.get('de');
  return inicioDaSemana(de && DATA_ISO.test(de) ? de : hoje);
}

export function PaginaSemana() {
  const hoje = hojeLocal();
  const inicio = useInicioDaSemana(hoje);
  const fim = somarDias(inicio, DIAS_NA_SEMANA - 1);
  const { data, isPending, isError, refetch } = usePlanoDaSemana(inicio, fim);
  const ehEstaSemana = inicio === inicioDaSemana(hoje);

  return (
    <div className="semana">
      <header className="mentor-cabecalho mentor-cabecalho--com-acoes">
        <div>
          <p className="mentor-cabecalho__sobrenome">Semana</p>
          <h1 className="mentor-cabecalho__titulo">
            {formatarDiaMes(inicio)} a {formatarDiaMes(fim)}
          </h1>
          {data && (
            <p className="mentor-cabecalho__resumo">
              {formatarDuracao(minutosPlanejados(data.flatMap((dia) => dia.cards)))} planejados
            </p>
          )}
        </div>

        <nav className="paginador" aria-label="Trocar de semana">
          <Link className="paginador__link" to={`?de=${somarDias(inicio, -DIAS_NA_SEMANA)}`}>
            <span aria-hidden="true">←</span> anterior
          </Link>
          {!ehEstaSemana && (
            <Link className="paginador__link paginador__link--atual" to="/semana">
              esta semana
            </Link>
          )}
          <Link className="paginador__link" to={`?de=${somarDias(inicio, DIAS_NA_SEMANA)}`}>
            próxima <span aria-hidden="true">→</span>
          </Link>
        </nav>
      </header>

      {isPending && <Carregando linhas={7} rotulo="Carregando a semana" />}
      {isError && <FalhaAoCarregar oQue="a semana" aoTentarDeNovo={() => void refetch()} />}
      {data && (
        <ol className="dias">
          {montarSemana(inicio, data).map((dia) => (
            <DiaDaSemana key={dia.data} dia={dia} ehHoje={dia.data === hoje} />
          ))}
        </ol>
      )}
    </div>
  );
}
