import type { ButtonHTMLAttributes } from 'react';
import './ponto.css';

/** A acao principal do bloco. Uma por bloco: se ha duas, uma delas nao e principal. */
export function BotaoPrincipal({ className, type = 'button', ...resto }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={['botao-principal', className].filter(Boolean).join(' ')} {...resto} />;
}
