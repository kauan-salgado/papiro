import { horasCompactas } from '../../lib/formatar.js';
import type { BlocoProgresso, CicloResumo } from '../../types/mentor.js';
import { AnelProgresso } from '../ui/AnelProgresso.js';
import { EstadoVazio } from '../ui/EstadoVazio.js';
import './painel.css';

function percentual(feito: number, meta: number): number {
  return meta > 0 ? Math.round((feito / meta) * 100) : 0;
}

function descricao(bloco: BlocoProgresso, ehProximo: boolean): string {
  const base = `${bloco.nome}: ${percentual(bloco.feitoMin, bloco.metaMin)}%, ${horasCompactas(bloco.feitoMin)} de ${horasCompactas(bloco.metaMin)}`;
  return ehProximo ? `${base} (próximo)` : base;
}

/** Um anel por bloco do ciclo. Bloco fechado fica verde; o proximo, com o codigo em coral. */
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
          {horasCompactas(feito)} de {horasCompactas(meta)}
        </p>
      </header>

      <ol className="aneis">
        {ciclo.blocos.map((bloco) => {
          const ehProximo = proximos.has(bloco.codigo);
          const pct = percentual(bloco.feitoMin, bloco.metaMin);

          return (
            <li key={bloco.codigo} className="aneis__item" data-proximo={ehProximo || undefined}>
              <AnelProgresso percentual={pct} cor={pct >= 100 ? 'positivo' : 'acento'} rotulo={descricao(bloco, ehProximo)}>
                {pct}%
              </AnelProgresso>
              <span className="aneis__codigo" title={bloco.nome}>{bloco.codigo}</span>
              <span className="aneis__horas" aria-hidden="true">
                {horasCompactas(bloco.feitoMin)}/{horasCompactas(bloco.metaMin)}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
