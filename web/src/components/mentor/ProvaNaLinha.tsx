import { diasEntre, formatarDiaMes, formatarDistancia } from '../../lib/datas.js';
import { ordenarPrazos, urgenciaDoPrazo } from '../../lib/provas.js';
import { ROTULO_PRAZO, ROTULO_STATUS_PROVA, type Prova } from '../../types/mentor.js';
import { PrazoLinha } from './PrazoLinha.js';
import './provas.css';

type Props = {
  readonly prova: Prova;
  readonly hoje: string;
  readonly somenteLeitura: boolean;
  readonly aoMarcarPrazo: (id: number, feito: boolean) => void;
};

/** O estado mais grave entre os prazos pinta o anel de dias. */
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

/** O que vai dentro do anel: os dias que faltam, ou um travessao quando nao ha o que contar. */
function contagem(prova: Prova, hoje: string, encerrada: boolean): { numero: string; legenda: string } {
  if (encerrada) return { numero: '—', legenda: prova.status === 'realizada' ? 'feita' : 'saiu' };
  if (!prova.dataProva) return { numero: '—', legenda: 'sem data' };

  const dias = diasEntre(hoje, prova.dataProva);
  if (dias === 0) return { numero: 'hoje', legenda: 'é o dia' };
  if (dias < 0) return { numero: '—', legenda: 'passou' };

  return { numero: String(dias), legenda: dias === 1 ? 'dia' : 'dias' };
}

/** A proxima coisa a fazer nesta prova, numa linha. */
function alerta(prova: Prova, hoje: string): string | null {
  const pendente = ordenarPrazos(prova.prazos).find((prazo) => !prazo.feito);

  if (!pendente) return null;

  const dias = diasEntre(hoje, pendente.data);
  const verbo = dias < 0 ? 'venceu' : 'vence';
  return `Próximo passo: ${ROTULO_PRAZO[pendente.tipo].toLowerCase()}, ${verbo} ${formatarDistancia(dias)}.`;
}

export function ProvaNaLinha({ prova, hoje, somenteLeitura, aoMarcarPrazo }: Props) {
  const idTitulo = `prova-${prova.id}`;
  const encerrada = prova.status === 'desistiu' || prova.status === 'realizada';
  const anel = contagem(prova, hoje, encerrada);
  const proximoPasso = encerrada ? null : alerta(prova, hoje);

  return (
    <li
      className="concurso"
      data-status={prova.status}
      data-marco={encerrada ? 'encerrada' : marcoDaProva(prova, hoje)}
    >
      <article aria-labelledby={idTitulo} className="concurso__corpo">
        <header className="concurso__topo">
          {/* Decorativo: a mesma contagem esta por extenso em "concurso__quando". */}
          <div className="anel-dias" aria-hidden="true">
            <span className="anel-dias__numero">{anel.numero}</span>
            <span className="anel-dias__legenda">{anel.legenda}</span>
          </div>

          <div className="concurso__texto">
            <h2 id={idTitulo} className="concurso__nome">{prova.nome}</h2>
            <p className="concurso__banca">
              {prova.banca ?? 'banca não informada'}
              <span className="concurso__status">{ROTULO_STATUS_PROVA[prova.status]}</span>
            </p>
            <p className="concurso__quando">
              {quandoEaProva(prova, hoje)}
              {prova.local && <span> · {prova.local}</span>}
            </p>
          </div>
        </header>

        {prova.prazos.length === 0 ? (
          <p className="concurso__sem-prazos">Nenhum prazo cadastrado.</p>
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

        {proximoPasso && <p className="concurso__alerta">{proximoPasso}</p>}
        {prova.observacoes && <p className="concurso__observacoes">{prova.observacoes}</p>}
      </article>
    </li>
  );
}
