import { AvisoErro } from '../components/mentor/AvisoErro.js';
import { FalhaAoCarregar } from '../components/mentor/FalhaAoCarregar.js';
import { ProvaNaLinha } from '../components/mentor/ProvaNaLinha.js';
import { Carregando } from '../components/ui/Carregando.js';
import { EstadoVazio } from '../components/ui/EstadoVazio.js';
import { useEhVisitante } from '../hooks/useAmbiente.js';
import { useMarcarPrazo, useProvas } from '../hooks/useProvas.js';
import { hojeLocal } from '../lib/datas.js';
import { ordenarProvas, urgenciaDoPrazo } from '../lib/provas.js';
import './mentor.css';

export function PaginaProvas() {
  const { data: provas, isPending, isError, refetch } = useProvas();
  const marcar = useMarcarPrazo();
  const ehVisitante = useEhVisitante();
  const hoje = hojeLocal();

  if (isPending) {
    return <Carregando linhas={6} rotulo="Carregando provas" />;
  }

  if (isError || !provas) {
    return <FalhaAoCarregar oQue="as provas" aoTentarDeNovo={() => void refetch()} />;
  }

  const pendencias = provas
    .filter((prova) => prova.status !== 'desistiu')
    .flatMap((prova) => prova.prazos)
    .map((prazo) => urgenciaDoPrazo(prazo, hoje));
  const vencidos = pendencias.filter((u) => u === 'vencido').length;
  const urgentes = pendencias.filter((u) => u === 'urgente').length;

  return (
    <div className="provas">
      <header className="tela-cabecalho">
        <p className="tela-cabecalho__contexto">
          {provas.length === 0 ? 'Nenhuma prova' : `${provas.length} ${provas.length === 1 ? 'prova' : 'provas'}`}
        </p>
        <h1 className="tela-cabecalho__titulo">Provas</h1>
        {(vencidos > 0 || urgentes > 0) && (
          <p className="tela-cabecalho__resumo">
            {vencidos > 0 && <strong className="texto-negativo">{vencidos} {vencidos === 1 ? 'prazo vencido' : 'prazos vencidos'}</strong>}
            {vencidos > 0 && urgentes > 0 && ' · '}
            {urgentes > 0 && <strong className="texto-atencao">{urgentes} em até 3 dias</strong>}
          </p>
        )}
      </header>

      {marcar.isError && (
        <AvisoErro
          mensagem="Não foi possível salvar o prazo. Ele voltou ao que era; tente de novo."
          aoFechar={() => marcar.reset()}
        />
      )}

      {provas.length === 0 ? (
        <EstadoVazio
          titulo="Nenhuma prova cadastrada"
          descricao="Quando uma prova for registrada, os prazos dela (inscrição, isenção, boleto, documentos) aparecem aqui em ordem."
        />
      ) : (
        <ol className="concursos">
          {ordenarProvas(provas).map((prova) => (
            <ProvaNaLinha
              key={prova.id}
              prova={prova}
              hoje={hoje}
              somenteLeitura={ehVisitante}
              aoMarcarPrazo={(id, feito) => marcar.mutate({ id, feito })}
            />
          ))}
        </ol>
      )}
    </div>
  );
}
