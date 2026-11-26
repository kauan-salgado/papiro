import { screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { api } from '../lib/api.js';
import { hoje, SAUDE, SAUDE_VITRINE, USUARIO } from '../test/mentor.js';
import { renderComProvedores } from '../test/utils.js';
import { PaginaInicio } from './PaginaInicio.js';

vi.mock('../lib/api.js', async (importarOriginal) => {
  const original = await importarOriginal<typeof import('../lib/api.js')>();
  return { ...original, api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), remover: vi.fn() } };
});

function responder(usuario: unknown, saude: unknown = SAUDE) {
  vi.mocked(api.get).mockImplementation(async (caminho: string) => {
    if (caminho === '/auth/eu') return usuario as never;
    if (caminho === '/health') return saude as never;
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

  test('visitante da vitrine abre no Hoje da demonstracao', async () => {
    responder(null, SAUDE_VITRINE);
    renderComProvedores(<PaginaInicio />);

    expect(await screen.findByRole('heading', { level: 1, name: 'quinta, 26 de novembro' })).toBeInTheDocument();
  });

  test('sem conta e sem vitrine, sobra a lista de editais', async () => {
    responder(null);
    renderComProvedores(<PaginaInicio />);

    expect(await screen.findByText('Sua conta está vazia')).toBeInTheDocument();
    expect(api.get).not.toHaveBeenCalledWith('/hoje');
  });
});
