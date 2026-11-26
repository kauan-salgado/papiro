import { screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { api } from '../lib/api.js';
import { hoje, SAUDE, USUARIO } from '../test/mentor.js';
import { renderComProvedores } from '../test/utils.js';
import { PaginaInicio } from './PaginaInicio.js';

vi.mock('../lib/api.js', async (importarOriginal) => {
  const original = await importarOriginal<typeof import('../lib/api.js')>();
  return { ...original, api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), remover: vi.fn() } };
});

function responder(usuario: unknown) {
  vi.mocked(api.get).mockImplementation(async (caminho: string) => {
    if (caminho === '/auth/eu') return usuario as never;
    if (caminho === '/health') return SAUDE as never;
    if (caminho === '/hoje') return hoje() as never;
    return [] as never;
  });
}

describe('PaginaInicio', () => {
  test('quem tem conta abre no Hoje', async () => {
    responder(USUARIO);
    renderComProvedores(<PaginaInicio />);

    expect(await screen.findByRole('heading', { level: 1, name: 'quinta, 26 de novembro' })).toBeInTheDocument();
  });

  test('visitante continua na lista de editais', async () => {
    responder(null);
    renderComProvedores(<PaginaInicio />);

    expect(await screen.findByText('Sua conta está vazia')).toBeInTheDocument();
    expect(api.get).not.toHaveBeenCalledWith('/hoje');
  });
});
