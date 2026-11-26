import { Botao } from '../ui/Botao.js';
import { EstadoVazio } from '../ui/EstadoVazio.js';

type Props = {
  readonly oQue: string;
  readonly aoTentarDeNovo: () => void;
};

export function FalhaAoCarregar({ oQue, aoTentarDeNovo }: Props) {
  return (
    <EstadoVazio
      titulo={`Não foi possível carregar ${oQue}`}
      descricao="A API não respondeu. Confira a conexão e tente de novo."
      acao={
        <div className="estado-vazio__acoes">
          <Botao type="button" onClick={aoTentarDeNovo}>
            Tentar de novo
          </Botao>
        </div>
      }
    />
  );
}
