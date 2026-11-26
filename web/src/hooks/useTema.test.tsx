import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CHAVE_DO_TEMA, useTema } from './useTema.js';

afterEach(() => {
  delete document.documentElement.dataset.theme;
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('useTema', () => {
  it('segue o sistema quando nada foi fixado', () => {
    const { result } = renderHook(() => useTema());

    expect(result.current.tema).toBe('light');
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it('alterna para o escuro, fixa em data-theme e guarda a escolha', () => {
    const { result } = renderHook(() => useTema());

    act(() => result.current.alternar());

    expect(result.current.tema).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem(CHAVE_DO_TEMA)).toBe('dark');
  });

  it('volta para o claro na segunda troca', () => {
    const { result } = renderHook(() => useTema());

    act(() => result.current.alternar());
    act(() => result.current.alternar());

    expect(result.current.tema).toBe('light');
    expect(localStorage.getItem(CHAVE_DO_TEMA)).toBe('light');
  });

  it('respeita o tema ja fixado antes de montar', () => {
    document.documentElement.dataset.theme = 'dark';

    const { result } = renderHook(() => useTema());

    expect(result.current.tema).toBe('dark');
  });

  it('troca o tema mesmo com o armazenamento bloqueado', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    const { result } = renderHook(() => useTema());

    act(() => result.current.alternar());

    expect(result.current.tema).toBe('dark');
  });
});
