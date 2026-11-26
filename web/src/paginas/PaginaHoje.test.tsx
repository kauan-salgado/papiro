import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { api, ApiError } from '../lib/api.js';
import { card, hoje, SAUDE, SAUDE_VITRINE, USUARIO } from '../test/mentor.js';
import { renderComProvedores } from '../test/utils.js';
import type { Hoje } from '../types/mentor.js';
import { PaginaHoje } from './PaginaHoje.js';

vi.mock('../lib/api.js', async (importarOriginal) => {
  const original = await importarOriginal<typeof import('../lib/api.js')>();
  return { ...original, api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), remover: vi.fn() } };
});

function responder(dadosDoDia: Hoje | Error, saude = SAUDE, usuario: unknown = USUARIO) {
  vi.mocked(api.get).mockImplementation(async (caminho: string) => {
    if (caminho === '/auth/eu') return usuario as never;
    if (caminho === '/health') return saude as never;
    if (caminho === '/hoje') {
      if (dadosDoDia instanceof Error) throw dadosDoDia;
      return dadosDoDia as never;
    }
    throw new Error(`rota inesperada: ${caminho}`);
  });
}

beforeEach(() => responder(hoje()));

describe('PaginaHoje — plano do dia', () => {
  test('mostra a data por extenso e os cards na ordem do dia', async () => {
    renderComProvedores(<PaginaHoje />);

    expect(await screen.findByRole('heading', { level: 1, name: 'quinta, 26 de novembro' })).toBeInTheDocument();
    const titulos = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(titulos).toEqual(['Normalização', 'Concordância verbal', 'Revisão de redes']);
    expect(screen.getByText('1 de 3 feitos · 3h planejados')).toBeInTheDocument();
  });

  test('o primeiro card nao feito e o "Agora"', async () => {
    renderComProvedores(<PaginaHoje />);

    const agora = await screen.findByText('Agora');
    expect(agora.closest('li')).toHaveTextContent('Concordância verbal');
    expect(within(agora.closest('li') as HTMLElement).getByText('Tarde')).toBeInTheDocument();
  });

  test('um toque avanca o status na hora e grava na API', async () => {
    const usuario = userEvent.setup();
    let resolver: (valor: unknown) => void = () => {};
    vi.mocked(api.patch).mockImplementation(() => new Promise((r) => { resolver = r; }));
    renderComProvedores(<PaginaHoje />);

    await usuario.click(await screen.findByRole('button', { name: /^Pendente: Concordância verbal/ }));

    // Otimista: muda antes de a API responder.
    expect(screen.getByRole('button', { name: /^Parcial: Concordância verbal/ })).toBeInTheDocument();
    expect(api.patch).toHaveBeenCalledWith('/plano/cards/2', { status: 'parcial' });
    resolver(card({ id: 2, status: 'parcial' }));
  });

  test('falha ao gravar devolve o status e avisa', async () => {
    const usuario = userEvent.setup();
    vi.mocked(api.patch).mockRejectedValue(new ApiError('fora do ar', 500));
    renderComProvedores(<PaginaHoje />);

    await usuario.click(await screen.findByRole('button', { name: /^Feito: Normalização/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível salvar o status');
    expect(screen.getByRole('button', { name: /^Feito: Normalização/ })).toBeInTheDocument();

    await usuario.click(screen.getByRole('button', { name: 'fechar' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('visitante da vitrine le, mas nao muda status', async () => {
    responder(hoje(), SAUDE_VITRINE, null);
    renderComProvedores(<PaginaHoje />);

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /^Pendente: Concordância verbal/ })).toBeDisabled(),
    );
  });

  test('link do card so sai se for http(s)', async () => {
    responder(hoje({
      cards: [
        card({ id: 1, titulo: 'Com link', link: 'https://exemplo.test/aula' }),
        card({ id: 2, ordem: 2, titulo: 'Link suspeito', link: 'javascript:alert(1)' }),
      ],
    }));
    renderComProvedores(<PaginaHoje />);

    const links = await screen.findAllByRole('link', { name: 'abrir material' });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute('href', 'https://exemplo.test/aula');
  });

  test('dia sem cards explica o vazio', async () => {
    responder(hoje({ cards: [] }));
    renderComProvedores(<PaginaHoje />);

    expect(await screen.findByText('Nada planejado para hoje')).toBeInTheDocument();
  });
});

describe('PaginaHoje — paineis', () => {
  test('ciclo mostra feito x meta e destaca o proximo bloco', async () => {
    renderComProvedores(<PaginaHoje />);

    expect(await screen.findByRole('heading', { name: /Ciclo/ })).toHaveTextContent('volta 3');
    // Um proximo por tipo de bloco: o basico (PT) e o simulado (SIM); especifico fechou.
    const selos = screen.getAllByText('próximo').map((selo) => selo.closest('li') as HTMLElement);
    expect(selos.map((li) => li.textContent?.slice(0, 3))).toEqual(['PTP', 'SIM']);
    const proximo = selos[0] as HTMLElement;
    expect(proximo).toHaveTextContent('Português');
    expect(within(proximo).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '25');
    expect(screen.getByRole('progressbar', { name: 'Banco de Dados: progresso' })).toHaveAttribute('aria-valuenow', '100');
  });

  test('sem volta aberta, o ciclo diz isso', async () => {
    responder(hoje({ ciclo: null }));
    renderComProvedores(<PaginaHoje />);

    expect(await screen.findByText('Nenhuma volta aberta')).toBeInTheDocument();
  });

  test('revisoes vencidas, horas da semana e contagem regressiva da prova', async () => {
    renderComProvedores(<PaginaHoje />);

    const resumo = await screen.findByRole('region', { name: 'Resumo' });
    expect(resumo).toHaveTextContent('Revisões vencidas4para hoje');
    expect(resumo).toHaveTextContent('10h 10min');
    expect(resumo).toHaveTextContent('de 28h');
    expect(resumo).toHaveTextContent('17dias · 13/12');
    expect(resumo).toHaveTextContent('Concurso Alfa');
    expect(resumo).toHaveTextContent('Concurso Beta · 01/02');
  });

  test('prova hoje, prova sem data e nenhuma prova', async () => {
    responder(hoje({
      revisoesVencidas: 0,
      semana: { minutos: 0, metaMinutos: 0 },
      proximasProvas: [{ id: 1, nome: 'Alfa', banca: null, dataProva: '2026-11-26', status: 'inscrito' }],
    }));
    const { unmount } = renderComProvedores(<PaginaHoje />);
    const resumo = await screen.findByRole('region', { name: 'Resumo' });
    expect(resumo).toHaveTextContent('em dia');
    expect(resumo).toHaveTextContent('hoje26/11');
    unmount();

    responder(hoje({ proximasProvas: [{ id: 1, nome: 'Alfa', banca: null, dataProva: null, status: 'agendada' }] }));
    const segundo = renderComProvedores(<PaginaHoje />);
    expect(await screen.findByText('sem data marcada')).toBeInTheDocument();
    segundo.unmount();

    responder(hoje({ proximasProvas: [] }));
    renderComProvedores(<PaginaHoje />);
    expect(await screen.findByText('nenhuma agendada')).toBeInTheDocument();
  });
});

describe('PaginaHoje — estados', () => {
  test('carregando mostra esqueleto', () => {
    vi.mocked(api.get).mockImplementation(() => new Promise(() => {}));
    renderComProvedores(<PaginaHoje />);

    expect(screen.getByRole('status', { name: 'Carregando o plano de hoje' })).toBeInTheDocument();
  });

  test('erro oferece tentar de novo', async () => {
    const usuario = userEvent.setup();
    responder(new Error('fora do ar'));
    renderComProvedores(<PaginaHoje />);

    expect(await screen.findByText('Não foi possível carregar o plano de hoje')).toBeInTheDocument();

    responder(hoje());
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('Concordância verbal')).toBeInTheDocument();
  });
});
