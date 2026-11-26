/**
 * Progresso do ciclo por horas, transcrito de `cycle_progress` (mentor.py).
 *
 * O feito de cada bloco e a soma das sessoes desde o inicio da volta nas
 * disciplinas dele. O bloco de simulado soma as sessoes sem disciplina (ou
 * presas a um simulado), menos as de revisao geral, que ficam fora do ciclo
 * como no mentor.py.
 */
export type BlocoDaVolta = {
  readonly id: number;
  readonly codigo: string;
  readonly nome: string;
  readonly tipo: 'especifico' | 'basico' | 'simulado';
  readonly metaMinutos: number;
  readonly disciplinaIds: readonly number[];
};

export type SomaDeSessoes = {
  readonly disciplinaId: number | null;
  readonly ehRevisao: boolean;
  readonly temSimulado: boolean;
  readonly minutos: number;
};

export type ProgressoDoBloco = {
  readonly codigo: string;
  readonly metaMin: number;
  readonly feitoMin: number;
  readonly restanteMin: number;
};

function blocoDaSoma(
  soma: SomaDeSessoes,
  blocoDaDisciplina: ReadonlyMap<number, string>,
  blocoDeSimulado: string | undefined,
): string | undefined {
  if (soma.disciplinaId !== null) {
    return blocoDaDisciplina.get(soma.disciplinaId);
  }

  const contaComoSimulado = soma.temSimulado || !soma.ehRevisao;
  return contaComoSimulado ? blocoDeSimulado : undefined;
}

export function calcularProgresso(blocos: readonly BlocoDaVolta[], somas: readonly SomaDeSessoes[]) {
  const blocoDaDisciplina = new Map(
    blocos.flatMap((b) => b.disciplinaIds.map((d) => [d, b.codigo] as const)),
  );
  const blocoDeSimulado = blocos.find((b) => b.tipo === 'simulado')?.codigo;

  const feitoPorBloco = new Map<string, number>();
  let foraDoCicloMin = 0;

  for (const soma of somas) {
    const codigo = blocoDaSoma(soma, blocoDaDisciplina, blocoDeSimulado);

    if (codigo === undefined) {
      foraDoCicloMin += soma.minutos;
    } else {
      feitoPorBloco.set(codigo, (feitoPorBloco.get(codigo) ?? 0) + soma.minutos);
    }
  }

  const progresso = blocos.map((b) => {
    const feitoMin = feitoPorBloco.get(b.codigo) ?? 0;
    return {
      codigo: b.codigo,
      metaMin: b.metaMinutos,
      feitoMin,
      restanteMin: Math.max(b.metaMinutos - feitoMin, 0),
    };
  });

  const primeiroAberto = (tipo: BlocoDaVolta['tipo']) =>
    blocos.find((b, i) => b.tipo === tipo && (progresso[i]?.restanteMin ?? 0) > 0)?.codigo ?? null;

  return {
    blocos: progresso,
    proximo: {
      especifico: primeiroAberto('especifico'),
      basico: primeiroAberto('basico'),
      simulado: primeiroAberto('simulado'),
    },
    voltaConcluida: progresso.every((b) => b.restanteMin === 0),
    foraDoCicloMin,
  };
}
