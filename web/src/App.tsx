import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Guarda } from './components/layout/Guarda.js';
import { Layout } from './components/layout/Layout.js';
import { PaginaDesempenho } from './paginas/PaginaDesempenho.js';
import { PaginaEdital } from './paginas/PaginaEdital.js';
import { PaginaEntrar } from './paginas/PaginaEntrar.js';
import { PaginaImportar } from './paginas/PaginaImportar.js';
import { PaginaInicial } from './paginas/PaginaInicial.js';
import { PaginaInicio } from './paginas/PaginaInicio.js';
import { PaginaProvas } from './paginas/PaginaProvas.js';
import { PaginaSemana } from './paginas/PaginaSemana.js';
import { PaginaNovoEdital } from './paginas/PaginaNovoEdital.js';

/**
 * Estado de servidor fica no React Query; estado de navegacao fica na URL
 * (cargo, disciplina, topico aberto). Nao ha store de cliente — duplicar em
 * Zustand o que o banco ja e dono de significa manter dois donos da verdade.
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            {/* Unica tela publica: e por onde se entra. */}
            <Route path="/entrar" element={<PaginaEntrar />} />

            <Route path="/" element={<Guarda><PaginaInicio /></Guarda>} />
            <Route path="/editais" element={<Guarda><PaginaInicial /></Guarda>} />
            <Route path="/semana" element={<Guarda><PaginaSemana /></Guarda>} />
            <Route path="/provas" element={<Guarda><PaginaProvas /></Guarda>} />
            <Route path="/novo" element={<Guarda exigirConta><PaginaNovoEdital /></Guarda>} />
            <Route
              path="/cargos/:cargoId/importar"
              element={<Guarda exigirConta><PaginaImportar /></Guarda>}
            />
            <Route path="/cargos/:cargoId/edital" element={<Guarda><PaginaEdital /></Guarda>} />
            <Route path="/cargos/:cargoId/dashboard" element={<Guarda><PaginaDesempenho /></Guarda>} />
            <Route
              path="/cargos/:cargoId/dashboard/:disciplinaId"
              element={<Guarda><PaginaDesempenho /></Guarda>}
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
