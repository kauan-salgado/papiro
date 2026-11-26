import { z } from 'zod';

/** Data no formato do formulario HTML: YYYY-MM-DD. */
export const dataISOSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato YYYY-MM-DD.');

/**
 * Converte YYYY-MM-DD para Date ancorado ao MEIO-DIA UTC.
 *
 * Colunas DATE no Postgres recebem um timestamp e o convertem usando o fuso da
 * sessao. Meia-noite UTC vira o dia anterior em qualquer fuso negativo (o
 * Brasil inteiro) — o classico erro de um dia. Meio-dia UTC cai no mesmo dia do
 * calendario em qualquer fuso entre -11 e +11.
 */
export function paraDataDoBanco(iso: string): Date {
  const [ano, mes, dia] = iso.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(ano, mes - 1, dia, 12, 0, 0));
}

/** Volta de Date para YYYY-MM-DD, sem deixar o fuso local mexer no dia. */
export function formatarDataISO(data: Date): string {
  return data.toISOString().slice(0, 10);
}

/** Fuso de quem estuda: "hoje" e o dia do calendario em Brasilia, nao em UTC. */
export const FUSO_DO_ESTUDO = 'America/Sao_Paulo';

/** Data de hoje (YYYY-MM-DD) no fuso do estudo. `agora` existe para o teste. */
export function hojeNoFuso(agora: Date = new Date(), fuso = FUSO_DO_ESTUDO): string {
  // en-CA formata como YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: fuso,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(agora);
}

/** Soma (ou subtrai) dias a uma data YYYY-MM-DD, sem passar por fuso local. */
export function somarDias(iso: string, dias: number): string {
  const base = paraDataDoBanco(iso);
  return formatarDataISO(new Date(base.getTime() + dias * 24 * 60 * 60 * 1000));
}

/** Dias corridos de `de` ate `ate` (negativo se `ate` vem antes). */
export function diasEntre(de: string, ate: string): number {
  return Math.round(
    (paraDataDoBanco(ate).getTime() - paraDataDoBanco(de).getTime()) / (24 * 60 * 60 * 1000),
  );
}

/** Segunda-feira da semana de `iso` (semana de segunda a domingo). */
export function segundaDaSemana(iso: string): string {
  const diaDaSemana = paraDataDoBanco(iso).getUTCDay(); // 0 = domingo
  return somarDias(iso, -((diaDaSemana + 6) % 7));
}
