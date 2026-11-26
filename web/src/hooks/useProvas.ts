import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import type { PrazoProva, Prova } from '../types/mentor.js';
import { chavesPlano } from './usePlano.js';

export const chavesProvas = { provas: ['provas'] as const };

export function useProvas() {
  return useQuery({
    queryKey: chavesProvas.provas,
    queryFn: () => api.get<Prova[]>('/provas'),
  });
}

type MudancaDePrazo = { readonly id: number; readonly feito: boolean };

function comPrazo(provas: readonly Prova[], { id, feito }: MudancaDePrazo): Prova[] {
  return provas.map((prova) => ({
    ...prova,
    prazos: prova.prazos.map((prazo) => (prazo.id === id ? { ...prazo, feito } : prazo)),
  }));
}

/** Marcar prazo como feito: otimista, com volta da foto se o servidor recusar. */
export function useMarcarPrazo() {
  const queryClient = useQueryClient();

  return useMutation<PrazoProva, Error, MudancaDePrazo, { anterior: Prova[] | undefined }>({
    mutationFn: ({ id, feito }) => api.patch<PrazoProva>(`/prazos/${id}`, { feito }),
    onMutate: async (mudanca) => {
      await queryClient.cancelQueries({ queryKey: chavesProvas.provas });
      const anterior = queryClient.getQueryData<Prova[]>(chavesProvas.provas);

      if (anterior) {
        queryClient.setQueryData(chavesProvas.provas, comPrazo(anterior, mudanca));
      }

      return { anterior };
    },
    onError: (_erro, _mudanca, contexto) => {
      if (contexto?.anterior) queryClient.setQueryData(chavesProvas.provas, contexto.anterior);
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: chavesProvas.provas }),
        // A proxima prova do /hoje pode ter mudado de prazo decisivo.
        queryClient.invalidateQueries({ queryKey: chavesPlano.hoje }),
      ]),
  });
}
