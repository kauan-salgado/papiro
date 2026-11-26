import { formatarDuracao } from '../../lib/formatar.js';
import type { CicloResumo } from '../../types/mentor.js';
import { EstadoVazio } from '../ui/EstadoVazio.js';
import { BarraProgresso } from './BarraProgresso.js';
import './painel.css';

const ROTULO_TIPO = { especifico: 'específico', basico: 'básico', simulado: 'simulado' } as const;

function horas(minutos: number): string {
  return minutos > 0 ? formatarDuracao(minutos) : '0h';
}

export function ProgressoCiclo({ ciclo }: { readonly ciclo: CicloResumo | null }) {
  if (!ciclo || ciclo.blocos.length === 0) {
    return (
      <section className="painel" aria-labelledby="ciclo-titulo">
        <h2 id="ciclo-titulo" className="painel__titulo">Ciclo</h2>
        <EstadoVazio titulo="Nenhuma volta aberta" descricao="Quando a volta do ciclo for aberta, o progresso por bloco aparece aqui." />
      </section>
    );
  }

  const feito = ciclo.blocos.reduce((soma, bloco) => soma + bloco.feitoMin, 0);
  const meta = ciclo.blocos.reduce((soma, bloco) => soma + bloco.metaMin, 0);
  const proximos = new Set(Object.values(ciclo.proximo).filter(Boolean));

  return (
    <section className="painel" aria-labelledby="ciclo-titulo">
      <header className="painel__cabecalho">
        <h2 id="ciclo-titulo" className="painel__titulo">
          Ciclo <span className="painel__volta">volta {ciclo.volta}</span>
        </h2>
        <p className="painel__total">
          {horas(feito)} <span>de {horas(meta)}</span>
        </p>
      </header>

      <ol className="blocos">
        {ciclo.blocos.map((bloco) => {
          const ehProximo = proximos.has(bloco.codigo);

          return (
            <li key={bloco.codigo} className="bloco" data-proximo={ehProximo || undefined}>
              <span className="bloco__codigo">{bloco.codigo}</span>
              <div className="bloco__corpo">
                <p className="bloco__nome">
                  {bloco.nome}
                  {ehProximo && <span className="bloco__selo">próximo</span>}
                </p>
                <BarraProgresso feito={bloco.feitoMin} meta={bloco.metaMin} rotulo={`${bloco.nome}: progresso`} />
              </div>
              <p className="bloco__numeros">
                {horas(bloco.feitoMin)}
                <span>/{horas(bloco.metaMin)}</span>
                <span className="bloco__tipo">{ROTULO_TIPO[bloco.tipo]}</span>
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
