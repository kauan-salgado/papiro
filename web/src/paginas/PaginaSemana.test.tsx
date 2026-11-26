import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { api } from '../lib/api.js';
import { card } from '../test/mentor.js';
import { PaginaSemana } from './PaginaSemana.js';

vi.mock('../lib/api.js', async (importarOriginal) => {
  const original = await importarOriginal<typeof import('../lib/api.js')>();
  return { ...original, api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), remover: vi.fn() } };
});

function renderizar(rota = '/semana') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[rota]}>
        <Routes>
          <Route path="/semana" element={<PaginaSemana />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  // So o relogio e falso: userEvent e os waits continuam com timers reais.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 26, 8, 0));
  vi.mocked(api.get).mockResolvedValue([
    {
      data: '2026-11-26',
      cards: [
        card({ id: 2, ordem: 2, titulo: 'Redes', periodo: 'tarde', status: 'parcial' }),
        card({ id: 1, ordem: 1, titulo: 'Banco de Dados', status: 'feito' }),
      ],
    },
    { data: '2026-11-24', cards: [card({ id: 3, titulo: 'Português', minutos: 90 })] },
  ]);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('PaginaSemana', () => {
  test('pede a semana de segunda a domingo e mostra os 7 dias', async () => {
    renderizar();

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('23/11 a 29/11');
    expect(api.get).toHaveBeenCalledWith('/plano?de=2026-11-23&ate=2026-11-29');
    expect(await screen.findAllByRole('article')).toHaveLength(7);
    expect(screen.getByText('3h 30min planejados')).toBeInTheDocument();
  });

  test('dia atual em destaque, cards em ordem, dia sem plano com estado vazio', async () => {
    renderizar();

    const quinta = await screen.findByRole('article', { name: 'qui 26/11' });
    expect(quinta.closest('li')).toHaveAttribute('data-hoje', 'true');
    expect(quinta).toHaveTextContent('hoje');
    expect(quinta.textContent?.indexOf('Banco de Dados')).toBeLessThan(quinta.textContent?.indexOf('Redes') ?? 0);
    expect(quinta).toHaveTextContent('Parcial');

    expect(screen.getByRole('article', { name: 'seg 23/11' })).toHaveTextContent('Sem plano');
    expect(screen.getAllByText('Sem plano')).toHaveLength(5);
  });

  test('a semana vive na URL e da para andar para frente e voltar', async () => {
    const usuario = userEvent.setup();
    renderizar('/semana?de=2026-12-02');

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('30/11 a 06/12');

    await usuario.click(screen.getByRole('link', { name: /próxima/ }));
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('07/12 a 13/12');

    await usuario.click(screen.getByRole('link', { name: 'esta semana' }));
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('23/11 a 29/11');
    expect(screen.queryByRole('link', { name: 'esta semana' })).not.toBeInTheDocument();

    await usuario.click(screen.getByRole('link', { name: /anterior/ }));
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('16/11 a 22/11');
  });

  test('parametro invalido cai na semana atual', async () => {
    renderizar('/semana?de=ontem');

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('23/11 a 29/11');
  });

  test('carregando e erro', async () => {
    vi.mocked(api.get).mockRejectedValue(new Error('fora do ar'));
    renderizar();

    expect(screen.getByRole('status', { name: 'Carregando a semana' })).toBeInTheDocument();
    expect(await screen.findByText('Não foi possível carregar a semana')).toBeInTheDocument();
  });
});
