import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { api } from '../lib/api.js';
import { card, hoje } from '../test/mentor.js';
import type { DiaDoPlano, Hoje } from '../types/mentor.js';
import { chavesPlano, useAlternarStatusCard } from './usePlano.js';

vi.mock('../lib/api.js', async (importarOriginal) => {
  const original = await importarOriginal<typeof import('../lib/api.js')>();
  return { ...original, api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), remover: vi.fn() } };
});

function montar() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } } });
  const semana = chavesPlano.semana('2026-11-23', '2026-11-29');
  client.setQueryData(chavesPlano.hoje, hoje());
  client.setQueryData<DiaDoPlano[]>(semana, [{ data: '2026-11-26', cards: [card({ id: 2 })] }]);
  // Uma semana que ainda nao carregou: a troca otimista nao pode inventar dados nela.
  client.setQueryData(chavesPlano.semana('2026-11-30', '2026-12-06'), undefined);

  const { result } = renderHook(() => useAlternarStatusCard(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });

  return { client, semana, result };
}

describe('useAlternarStatusCard', () => {
  test('troca o card no /hoje e no /plano ao mesmo tempo', async () => {
    vi.mocked(api.patch).mockImplementation(() => new Promise(() => {}));
    vi.mocked(api.get).mockImplementation(() => new Promise(() => {}));
    const { client, semana, result } = montar();

    act(() => result.current.mutate({ id: 2, status: 'feito' }));

    await waitFor(() =>
      expect(client.getQueryData<Hoje>(chavesPlano.hoje)?.cards[1]?.status).toBe('feito'),
    );
    expect(client.getQueryData<DiaDoPlano[]>(semana)?.[0]?.cards[0]?.status).toBe('feito');
  });

  test('erro devolve os dois caches ao que eram', async () => {
    vi.mocked(api.patch).mockRejectedValue(new Error('fora do ar'));
    vi.mocked(api.get).mockImplementation(() => new Promise(() => {}));
    const { client, semana, result } = montar();

    act(() => result.current.mutate({ id: 2, status: 'feito' }));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(client.getQueryData<Hoje>(chavesPlano.hoje)?.cards[1]?.status).toBe('pendente');
    expect(client.getQueryData<DiaDoPlano[]>(semana)?.[0]?.cards[0]?.status).toBe('pendente');
  });
});
