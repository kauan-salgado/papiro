import { diasEntre, formatarDiaMes } from '../../lib/datas.js';
import { formatarDuracao } from '../../lib/formatar.js';
import type { Hoje, ProvaResumo } from '../../types/mentor.js';
import { BarraProgresso } from './BarraProgresso.js';
import './painel.css';

function contagem(prova: ProvaResumo, hoje: string): { numero: string; legenda: string } {
  if (!prova.dataProva) return { numero: '—', legenda: 'sem data marcada' };

  const dias = diasEntre(hoje, prova.dataProva);
  if (dias === 0) return { numero: 'hoje', legenda: formatarDiaMes(prova.dataProva) };

  return {
    numero: String(dias),
    legenda: `${dias === 1 ? 'dia' : 'dias'} · ${formatarDiaMes(prova.dataProva)}`,
  };
}

function ProximaProva({ provas, hoje }: { readonly provas: Hoje['proximasProvas']; readonly hoje: string }) {
  const [primeira, ...demais] = provas;

  if (!primeira) {
    return (
      <div className="indicador">
        <p className="indicador__rotulo">Próxima prova</p>
        <p className="indicador__numero indicador__numero--vazio">—</p>
        <p className="indicador__legenda">nenhuma agendada</p>
      </div>
    );
  }

  const { numero, legenda } = contagem(primeira, hoje);

  return (
    <div className="indicador indicador--prova">
      <p className="indicador__rotulo">Próxima prova</p>
      <p className="indicador__numero">{numero}</p>
      <p className="indicador__legenda">{legenda}</p>
      <p className="indicador__nome">{primeira.nome}</p>
      {demais.length > 0 && (
        <ul className="indicador__demais">
          {demais.map((prova) => (
            <li key={prova.id}>
              {prova.nome}
              {prova.dataProva && ` · ${formatarDiaMes(prova.dataProva)}`}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Indicadores({ hoje }: { readonly hoje: Hoje }) {
  const { minutos, metaMinutos } = hoje.semana;
  const vencidas = hoje.revisoesVencidas;

  return (
    <section className="indicadores" aria-label="Resumo">
      <div className="indicador" data-alerta={vencidas > 0 || undefined}>
        <p className="indicador__rotulo">Revisões vencidas</p>
        <p className="indicador__numero">{vencidas}</p>
        <p className="indicador__legenda">{vencidas > 0 ? 'para hoje' : 'em dia'}</p>
      </div>

      <div className="indicador">
        <p className="indicador__rotulo">Semana</p>
        <p className="indicador__numero">{minutos > 0 ? formatarDuracao(minutos) : '0h'}</p>
        <p className="indicador__legenda">de {metaMinutos > 0 ? formatarDuracao(metaMinutos) : '—'}</p>
        <BarraProgresso feito={minutos} meta={metaMinutos} rotulo="Horas da semana" />
      </div>

      <ProximaProva provas={hoje.proximasProvas} hoje={hoje.data} />
    </section>
  );
}
