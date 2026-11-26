import { diasEntre, formatarDiaMes, formatarDistancia } from '../../lib/datas.js';
import { ordenarPrazos, urgenciaDoPrazo } from '../../lib/provas.js';
import { ROTULO_STATUS_PROVA, type Prova } from '../../types/mentor.js';
import { PrazoLinha } from './PrazoLinha.js';
import './provas.css';

type Props = {
  readonly prova: Prova;
  readonly hoje: string;
  readonly somenteLeitura: boolean;
  readonly aoMarcarPrazo: (id: number, feito: boolean) => void;
};

/** O estado mais grave entre os prazos pinta o marco da linha do tempo. */
function marcoDaProva(prova: Prova, hoje: string): 'vencido' | 'urgente' | 'normal' {
  const urgencias = prova.prazos.map((prazo) => urgenciaDoPrazo(prazo, hoje));
  if (urgencias.includes('vencido')) return 'vencido';
  return urgencias.includes('urgente') ? 'urgente' : 'normal';
}

function quandoEaProva(prova: Prova, hoje: string): string {
  if (!prova.dataProva) return 'sem data';
  if (prova.status === 'realizada' || prova.status === 'desistiu') return formatarDiaMes(prova.dataProva);

  const dias = diasEntre(hoje, prova.dataProva);
  return `${formatarDiaMes(prova.dataProva)} · ${dias < 0 ? 'foi' : 'prova'} ${formatarDistancia(dias)}`;
}

export function ProvaNaLinha({ prova, hoje, somenteLeitura, aoMarcarPrazo }: Props) {
  const idTitulo = `prova-${prova.id}`;
  const encerrada = prova.status === 'desistiu' || prova.status === 'realizada';

  return (
    <li
      className="prova"
      data-status={prova.status}
      data-marco={encerrada ? 'encerrada' : marcoDaProva(prova, hoje)}
    >
      <article aria-labelledby={idTitulo} className="prova__corpo">
        <header className="prova__cabecalho">
          <p className="prova__banca">
            {prova.banca ?? 'banca não informada'}
            <span className="prova__status">{ROTULO_STATUS_PROVA[prova.status]}</span>
          </p>
          <h2 id={idTitulo} className="prova__nome">{prova.nome}</h2>
          <p className="prova__quando">
            {quandoEaProva(prova, hoje)}
            {prova.local && <span> · {prova.local}</span>}
          </p>
        </header>

        {prova.prazos.length === 0 ? (
          <p className="prova__sem-prazos">Nenhum prazo cadastrado.</p>
        ) : (
          <ul className="prazos" aria-label={`Prazos de ${prova.nome}`}>
            {ordenarPrazos(prova.prazos).map((prazo) => (
              <PrazoLinha
                key={prazo.id}
                prazo={prazo}
                hoje={hoje}
                somenteLeitura={somenteLeitura || prova.status === 'desistiu'}
                aoMarcar={aoMarcarPrazo}
              />
            ))}
          </ul>
        )}

        {prova.observacoes && <p className="prova__observacoes">{prova.observacoes}</p>}
      </article>
    </li>
  );
}
