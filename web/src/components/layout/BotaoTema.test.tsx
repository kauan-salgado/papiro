import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { BotaoTema } from './BotaoTema.js';

afterEach(() => {
  delete document.documentElement.dataset.theme;
  localStorage.clear();
});

describe('BotaoTema', () => {
  it('oferece o tema escuro e, depois do toque, o claro', async () => {
    render(<BotaoTema />);

    await userEvent.click(screen.getByRole('button', { name: 'Usar tema escuro' }));

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('button', { name: 'Usar tema claro' })).toBeInTheDocument();
  });
});
