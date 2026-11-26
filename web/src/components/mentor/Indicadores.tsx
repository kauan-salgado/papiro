import { diasEntre } from '../../lib/datas.js';
import { horasCompactas } from '../../lib/formatar.js';
import type { Hoje, ProvaResumo } from '../../types/mentor.js';
import './painel.css';

function contagem(prova: ProvaResumo | undefined, hoje: string): { numero: string; legenda: string } {
  if (!prova) return { numero: '—', legenda: 'nenhuma agendada' };
  if (!prova.dataProva) return { numero: '—', legenda: 'sem data marcada' };

  const dias = diasEntre(hoje, prova.dataProva);
  if (dias === 0) return { numero: 'hoje', legenda: 'é o dia da prova' };

  return { numero: String(dias), legenda: dias === 1 ? 'dia para a prova' : 'dias para a prova' };
}

/** Tres numeros separados por fios: o que venceu, o quanto ja foi, o quanto falta. */
export function Indicadores({ hoje }: { readonly hoje: Hoje }) {
  const { minutos, metaMinutos } = hoje.semana;
  const vencidas = hoje.revisoesVencidas;
  const prova = contagem(hoje.proximasProvas[0], hoje.data);

  return (
    <section className="numeros" aria-label="Resumo">
      <div className="numero" data-tom={vencidas > 0 ? 'negativo' : undefined}>
        <p className="numero__valor">{vencidas}</p>
        <p className="numero__legenda">
          {vencidas === 0 ? 'revisões em dia' : vencidas === 1 ? 'revisão vencida' : 'revisões vencidas'}
        </p>
      </div>

      <div className="numero">
        <p className="numero__valor">{horasCompactas(minutos)}</p>
        <p className="numero__legenda">
          {metaMinutos > 0 ? `de ${horasCompactas(metaMinutos)} na semana` : 'na semana'}
        </p>
      </div>

      <div className="numero" data-tom="acento">
        <p className="numero__valor">{prova.numero}</p>
        <p className="numero__legenda">{prova.legenda}</p>
      </div>
    </section>
  );
}
