import { Botao } from '../ui/Botao.js';
import './plano.css';

type Props = {
  readonly mensagem: string;
  readonly aoFechar?: () => void;
};

/** Aviso de falha que nao some sozinho: quem estava no onibus precisa ver. */
export function AvisoErro({ mensagem, aoFechar }: Props) {
  return (
    <div className="aviso-erro" role="alert">
      <p className="aviso-erro__texto">{mensagem}</p>
      {aoFechar && (
        <Botao variante="texto" type="button" onClick={aoFechar}>
          fechar
        </Botao>
      )}
    </div>
  );
}
