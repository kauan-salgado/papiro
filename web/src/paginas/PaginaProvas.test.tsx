import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { api } from '../lib/api.js';
import { prazo, prova, SAUDE, SAUDE_VITRINE, USUARIO } from '../test/mentor.js';
import { renderComProvedores } from '../test/utils.js';
import type { Prova } from '../types/mentor.js';
import { PaginaProvas } from './PaginaProvas.js';

vi.mock('../lib/api.js', async (importarOriginal) => {
  const original = await importarOriginal<typeof import('../lib/api.js')>();
  return { ...original, api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), remover: vi.fn() } };
});

const PROVAS: Prova[] = [
  prova({ id: 1, nome: 'Concurso Longe', dataProva: '2027-04-10', status: 'agendada' }),
  prova({
    id: 2,
    nome: 'Concurso Perto',
    dataProva: '2027-01-20',
    local: 'Brasília',
    prazos: [
      prazo({ id: 21, tipo: 'pagamento', descricao: 'Boleto', data: '2026-11-28' }),
      prazo({ id: 20, tipo: 'isencao', data: '2026-11-20' }),
      prazo({ id: 22, tipo: 'inscricao', data: '2026-11-10', feito: true }),
      prazo({ id: 23, tipo: 'resultado', data: '2027-02-15' }),
    ],
  }),
  prova({
    id: 3,
    nome: 'Concurso Largado',
    status: 'desistiu',
    dataProva: '2026-12-01',
    prazos: [prazo({ id: 30, tipo: 'documentos', data: '2026-11-27' })],
  }),
];

function responder(provas: Prova[] | Error, saude = SAUDE, usuario: unknown = USUARIO) {
  vi.mocked(api.get).mockImplementation(async (caminho: string) => {
    if (caminho === '/auth/eu') return usuario as never;
    if (caminho === '/health') return saude as never;
    if (provas instanceof Error) throw provas;
    return provas as never;
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 26, 8, 0));
  responder(PROVAS);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('PaginaProvas', () => {
  test('o que vence primeiro fica no topo; desistencia por ultimo', async () => {
    renderComProvedores(<PaginaProvas />);

    const nomes = (await screen.findAllByRole('heading', { level: 2 })).map((h) => h.textContent);
    expect(nomes).toEqual(['Concurso Perto', 'Concurso Longe', 'Concurso Largado']);
  });

  test('prazos em ordem de data, com vencido e urgente marcados', async () => {
    renderComProvedores(<PaginaProvas />);

    const lista = await screen.findByRole('list', { name: 'Prazos de Concurso Perto' });
    const itens = within(lista).getAllByRole('listitem');

    expect(itens.map((item) => item.getAttribute('data-urgencia'))).toEqual([
      'feito',
      'vencido',
      'urgente',
      'normal',
    ]);
    expect(itens[1]).toHaveTextContent('venceu há 6 dias');
    expect(itens[2]).toHaveTextContent('vence em 2 dias');
    expect(itens[2]).toHaveTextContent('Boleto');
    expect(screen.getByText(/1 prazo vencido/)).toBeInTheDocument();
    expect(screen.getByText(/1 em até 3 dias/)).toBeInTheDocument();
  });

  test('prova mostra contagem, local e status', async () => {
    renderComProvedores(<PaginaProvas />);

    const perto = (await screen.findByRole('article', { name: 'Concurso Perto' }));
    expect(perto).toHaveTextContent('20/01 · prova em 55 dias · Brasília');
    expect(screen.getByRole('article', { name: 'Concurso Longe' })).toHaveTextContent('Nenhum prazo cadastrado.');
  });

  test('desistencia fica esmaecida e com prazos travados', async () => {
    renderComProvedores(<PaginaProvas />);

    const largado = await screen.findByRole('article', { name: 'Concurso Largado' });
    expect(largado.closest('li')).toHaveAttribute('data-status', 'desistiu');
    expect(within(largado).getByRole('checkbox', { name: 'Documentos' })).toBeDisabled();
  });

  test('marcar prazo como feito e otimista e grava na API', async () => {
    const usuario = userEvent.setup();
    vi.mocked(api.patch).mockImplementation(() => new Promise(() => {}));
    renderComProvedores(<PaginaProvas />);

    const boleto = await screen.findByRole('checkbox', { name: 'Pagamento Boleto' });
    await usuario.click(boleto);

    expect(boleto).toBeChecked();
    expect(api.patch).toHaveBeenCalledWith('/prazos/21', { feito: true });
  });

  test('falha ao marcar devolve o prazo e avisa', async () => {
    const usuario = userEvent.setup();
    vi.mocked(api.patch).mockRejectedValue(new Error('fora do ar'));
    renderComProvedores(<PaginaProvas />);

    await usuario.click(await screen.findByRole('checkbox', { name: 'Isenção' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível salvar o prazo');
    expect(screen.getByRole('checkbox', { name: 'Isenção' })).not.toBeChecked();
  });

  test('visitante nao marca prazo', async () => {
    responder(PROVAS, SAUDE_VITRINE, null);
    renderComProvedores(<PaginaProvas />);

    const caixa = await screen.findByRole('checkbox', { name: 'Isenção' });
    await vi.waitFor(() => expect(caixa).toBeDisabled());
  });

  test('vazio, carregando e erro', async () => {
    responder([]);
    const { unmount } = renderComProvedores(<PaginaProvas />);
    expect(screen.getByRole('status', { name: 'Carregando provas' })).toBeInTheDocument();
    expect(await screen.findByText('Nenhuma prova cadastrada')).toBeInTheDocument();
    unmount();

    responder(new Error('fora do ar'));
    renderComProvedores(<PaginaProvas />);
    expect(await screen.findByText('Não foi possível carregar as provas')).toBeInTheDocument();
  });

  test('prova realizada e prova sem data', async () => {
    responder([
      prova({ id: 1, nome: 'Feita', status: 'realizada', dataProva: '2026-10-11' }),
      prova({ id: 2, nome: 'Sem data', dataProva: null }),
    ]);
    renderComProvedores(<PaginaProvas />);

    expect(await screen.findByRole('article', { name: 'Feita' })).toHaveTextContent('11/10');
    expect(screen.getByRole('article', { name: 'Sem data' })).toHaveTextContent('sem data');
  });
});
