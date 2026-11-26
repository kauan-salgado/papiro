import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import { hojeComStatus, planoComStatus } from '../lib/plano.js';
import type { DiaDoPlano, Hoje, PlanoCard, StatusCard } from '../types/mentor.js';

export const chavesPlano = {
  hoje: ['hoje'] as const,
  plano: ['plano'] as const,
  semana: (de: string, ate: string) => ['plano', de, ate] as const,
};

export function useHoje() {
  return useQuery({
    queryKey: chavesPlano.hoje,
    queryFn: () => api.get<Hoje>('/hoje'),
  });
}

export function usePlanoDaSemana(de: string, ate: string) {
  return useQuery({
    queryKey: chavesPlano.semana(de, ate),
    queryFn: () => api.get<DiaDoPlano[]>(`/plano?de=${de}&ate=${ate}`),
  });
}

type MudancaDeStatus = { readonly id: number; readonly status: StatusCard };

type Foto = {
  readonly hoje: Hoje | undefined;
  readonly planos: ReadonlyArray<readonly [readonly unknown[], DiaDoPlano[] | undefined]>;
};

/**
 * Status do card muda na hora do toque (otimista) — no celular, esperar a
 * rede para ver o check e o que faz a pessoa tocar duas vezes. Se o servidor
 * recusar, a foto tirada antes volta para o cache e quem chamou mostra o aviso.
 * O mesmo card vive em /hoje e em /plano; os dois caches mudam juntos.
 */
export function useAlternarStatusCard() {
  const queryClient = useQueryClient();

  return useMutation<PlanoCard, Error, MudancaDeStatus, Foto>({
    mutationFn: ({ id, status }) => api.patch<PlanoCard>(`/plano/cards/${id}`, { status }),
    onMutate: async ({ id, status }) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: chavesPlano.hoje }),
        queryClient.cancelQueries({ queryKey: chavesPlano.plano }),
      ]);

      const foto: Foto = {
        hoje: queryClient.getQueryData<Hoje>(chavesPlano.hoje),
        planos: queryClient.getQueriesData<DiaDoPlano[]>({ queryKey: chavesPlano.plano }),
      };

      if (foto.hoje) {
        queryClient.setQueryData(chavesPlano.hoje, hojeComStatus(foto.hoje, id, status));
      }

      for (const [chave, dias] of foto.planos) {
        if (dias) queryClient.setQueryData(chave, planoComStatus(dias, id, status));
      }

      return foto;
    },
    onError: (_erro, _mudanca, foto) => {
      if (!foto) return;
      if (foto.hoje) queryClient.setQueryData(chavesPlano.hoje, foto.hoje);
      for (const [chave, dias] of foto.planos) queryClient.setQueryData(chave, dias);
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: chavesPlano.hoje }),
        queryClient.invalidateQueries({ queryKey: chavesPlano.plano }),
      ]),
  });
}
