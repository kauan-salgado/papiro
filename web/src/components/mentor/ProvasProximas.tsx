import { Link } from 'react-router-dom';
import { diasEntre, formatarDiaMes } from '../../lib/datas.js';
import type { ProvaResumo } from '../../types/mentor.js';
import { PontoUrgencia } from '../ui/PontoUrgencia.js';
import './painel.css';

function falta(prova: ProvaResumo, hoje: string): string {
  if (!prova.dataProva) return '—';

  const dias = diasEntre(hoje, prova.dataProva);
  return dias === 0 ? 'hoje' : `${dias} d`;
}

/** As proximas provas, na lateral do Hoje. Os prazos de cada uma moram em /provas. */
export function ProvasProximas({ provas, hoje }: { readonly provas: readonly ProvaResumo[]; readonly hoje: string }) {
  if (provas.length === 0) {
    return null;
  }

  return (
    <section className="painel" aria-labelledby="provas-proximas-titulo">
      <header className="painel__cabecalho">
        <h2 id="provas-proximas-titulo" className="painel__titulo">Provas</h2>
        <Link className="painel__link" to="/provas">ver prazos</Link>
      </header>

      <ul className="provas-proximas">
        {provas.map((prova) => (
          <li key={prova.id} className="provas-proximas__item">
            <PontoUrgencia urgencia={prova.dataProva ? 'normal' : 'sem-dado'} />
            <div className="provas-proximas__texto">
              <p className="provas-proximas__nome">{prova.nome}</p>
              <p className="provas-proximas__quando">
                {prova.dataProva ? formatarDiaMes(prova.dataProva) : 'data a definir'}
              </p>
            </div>
            <span className="provas-proximas__falta">{falta(prova, hoje)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
