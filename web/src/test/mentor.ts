import type { Hoje, PlanoCard, PrazoProva, Prova } from '../types/mentor.js';

/** Dados inventados para os testes do Mentor. Nada aqui e dado real de estudo. */
export function card(parcial: Partial<PlanoCard> = {}): PlanoCard {
  return {
    id: 1,
    data: '2026-11-26',
    ordem: 1,
    periodo: 'manha',
    blocoCodigo: 'BD',
    titulo: 'Card',
    detalhe: null,
    minutos: 60,
    status: 'pendente',
    link: null,
    ...parcial,
  };
}

export function hoje(parcial: Partial<Hoje> = {}): Hoje {
  return {
    data: '2026-11-26',
    cards: [
      card({ id: 1, ordem: 1, titulo: 'Normalização', detalhe: '1FN a 3FN, 20 questões', status: 'feito' }),
      card({ id: 2, ordem: 2, periodo: 'tarde', titulo: 'Concordância verbal', blocoCodigo: 'PT', minutos: 90 }),
      card({ id: 3, ordem: 3, periodo: 'noite', titulo: 'Revisão de redes', blocoCodigo: null, minutos: 30 }),
    ],
    ciclo: {
      volta: 3,
      blocos: [
        { codigo: 'BD', nome: 'Banco de Dados', tipo: 'especifico', metaMin: 240, feitoMin: 240 },
        { codigo: 'PT', nome: 'Português', tipo: 'basico', metaMin: 180, feitoMin: 45 },
        { codigo: 'SIM', nome: 'Simulado', tipo: 'simulado', metaMin: 120, feitoMin: 0 },
      ],
      proximo: { especifico: null, basico: 'PT', simulado: 'SIM' },
    },
    revisoesVencidas: 4,
    semana: { minutos: 610, metaMinutos: 1680 },
    proximasProvas: [
      { id: 1, nome: 'Concurso Alfa', banca: 'Banca Alfa', dataProva: '2026-12-13', status: 'inscrito' },
      { id: 2, nome: 'Concurso Beta', banca: null, dataProva: '2027-02-01', status: 'agendada' },
    ],
    ...parcial,
  };
}

export function prazo(parcial: Partial<PrazoProva> = {}): PrazoProva {
  return {
    id: 1,
    provaId: 1,
    tipo: 'inscricao',
    descricao: null,
    data: '2026-12-01',
    feito: false,
    ...parcial,
  };
}

export function prova(parcial: Partial<Prova> = {}): Prova {
  return {
    id: 1,
    nome: 'Concurso Alfa',
    banca: 'Banca Alfa',
    dataProva: '2026-12-13',
    status: 'inscrito',
    local: null,
    observacoes: null,
    prazos: [],
    ...parcial,
  };
}

export const USUARIO = { id: 1, login: 'estudante', nome: 'Estudante', avatarUrl: null };
export const SAUDE = { status: 'ok', modoDemonstracao: false, vitrinePublica: false };
export const SAUDE_VITRINE = { status: 'ok', modoDemonstracao: true, vitrinePublica: true };
