import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { api } from '../../lib/api.js';
import { SAUDE, SAUDE_VITRINE, USUARIO } from '../../test/mentor.js';
import { AbasPrincipais } from './AbasPrincipais.js';

vi.mock('../../lib/api.js', async (importarOriginal) => {
  const original = await importarOriginal<typeof import('../../lib/api.js')>();
  return { ...original, api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), remover: vi.fn() } };
});

const CARGOS = [{ id: 7 }, { id: 8 }];

function responder(usuario: unknown, cargos: unknown[] = CARGOS, saude: unknown = SAUDE) {
  vi.mocked(api.get).mockImplementation(async (caminho: string) => {
    if (caminho === '/auth/eu') return usuario as never;
    if (caminho === '/health') return saude as never;
    return cargos as never;
  });
}

function renderizar(rota: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[rota]}>
        <Routes>
          <Route path="*" element={<AbasPrincipais />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => responder(USUARIO));

describe('AbasPrincipais', () => {
  test('as cinco abas, com a atual marcada', async () => {
    renderizar('/semana');

    const nav = await screen.findByRole('navigation', { name: 'Seções' });
    const abas = screen.getAllByRole('link');
    expect(abas.map((aba) => aba.getAttribute('aria-label'))).toEqual(['Hoje', 'Semana', 'Edital', 'Desempenho', 'Provas']);
    // Cinco abas em 320px: no celular o rotulo comprido da lugar ao curto.
    expect(screen.getByRole('link', { name: 'Desempenho' })).toHaveTextContent('Desemp.');
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Semana' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Hoje' })).not.toHaveAttribute('aria-current');
  });

  test('fora de um cargo, Edital vai para a lista e Desempenho para o primeiro cargo', async () => {
    renderizar('/');

    expect(await screen.findByRole('link', { name: 'Hoje' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Edital' })).toHaveAttribute('href', '/editais');
    expect(await screen.findByRole('link', { name: 'Desempenho' })).toHaveAttribute('href', '/cargos/7/dashboard');
  });

  test('dentro de um cargo, as abas do edital ficam naquele cargo', async () => {
    renderizar('/cargos/8/dashboard/3');

    expect(await screen.findByRole('link', { name: 'Desempenho' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Edital' })).toHaveAttribute('href', '/cargos/8/edital');
    expect(screen.getByRole('link', { name: 'Desempenho' })).toHaveAttribute('href', '/cargos/8/dashboard');
  });

  test('sem nenhum edital, Desempenho leva a lista', async () => {
    responder(USUARIO, []);
    renderizar('/provas');

    expect(await screen.findByRole('link', { name: 'Provas' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Desempenho' })).toHaveAttribute('href', '/editais');
  });

  test('visitante da vitrine navega pelas abas da demonstracao', async () => {
    responder(null, CARGOS, SAUDE_VITRINE);
    renderizar('/');

    expect(await screen.findByRole('link', { name: 'Hoje' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Provas' })).toBeInTheDocument();
  });

  test('sem conta e sem vitrine, nao ha abas', async () => {
    responder(null);
    renderizar('/');

    await vi.waitFor(() => expect(api.get).toHaveBeenCalledWith('/auth/eu'));
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });
});
