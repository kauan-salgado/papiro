import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { AnelProgresso } from './AnelProgresso.js';
import { BotaoPrincipal } from './BotaoPrincipal.js';
import { PontoUrgencia } from './PontoUrgencia.js';

describe('AnelProgresso', () => {
  test('e uma imagem com nome, e o preenchimento segue o percentual', () => {
    render(<AnelProgresso percentual={42} rotulo="Redes: 42%">42%</AnelProgresso>);

    const anel = screen.getByRole('img', { name: 'Redes: 42%' });
    expect(anel.style.getPropertyValue('--anel-pct')).toBe('42%');
    expect(anel).toHaveTextContent('42%');
  });

  test('passou da meta: o anel fecha em 100%, sem dar a volta', () => {
    render(<AnelProgresso percentual={118} rotulo="Forense" cor="positivo" />);

    const anel = screen.getByRole('img', { name: 'Forense' });
    expect(anel.style.getPropertyValue('--anel-pct')).toBe('100%');
    expect(anel).toHaveAttribute('data-cor', 'positivo');
  });

  test('sem dado: anel vazio, na cor de sem dado', () => {
    render(<AnelProgresso percentual={null} rotulo="Programação: sem dado" cor="positivo" />);

    const anel = screen.getByRole('img', { name: 'Programação: sem dado' });
    expect(anel.style.getPropertyValue('--anel-pct')).toBe('0%');
    expect(anel).toHaveAttribute('data-cor', 'sem-dado');
  });
});

describe('PontoUrgencia', () => {
  test('e decorativo: fica fora da arvore de acessibilidade', () => {
    const { container } = render(<PontoUrgencia urgencia="vencido" grande />);

    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.firstChild).toHaveAttribute('data-urgencia', 'vencido');
  });
});

describe('BotaoPrincipal', () => {
  test('e um botao de verdade, que nao envia formulario por engano', async () => {
    const aoClicar = vi.fn();
    render(<BotaoPrincipal onClick={aoClicar}>Marcar como feito</BotaoPrincipal>);

    const botao = screen.getByRole('button', { name: 'Marcar como feito' });
    expect(botao).toHaveAttribute('type', 'button');
    await userEvent.click(botao);
    expect(aoClicar).toHaveBeenCalledOnce();
  });
});
