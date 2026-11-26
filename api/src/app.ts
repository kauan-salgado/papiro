import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { env } from './env.js';
import { errorHandler } from './middlewares/error-handler.js';
import { notFound } from './middlewares/not-found.js';
import { criarRotas } from './routes.js';

/**
 * O Express 5 encaminha rejeicoes de handlers async direto para o handler de
 * erro, entao as rotas nao precisam de try/catch nem de wrapper: basta lancar.
 */
export function createApp(
  { modoDemo, vitrinePublica }: { modoDemo?: boolean; vitrinePublica?: boolean } = {},
) {
  const app = express();

  // credentials: o cookie de sessao precisa viajar nas requisicoes do front.
  app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
  // A sincronizacao do Mentor manda os arquivos inteiros: passa de 1 MB com
  // facilidade. So essa rota ganha o limite maior (o teto da Vercel e 4,5 MB).
  app.use('/api/importar', express.json({ limit: '4mb' }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.use('/api', criarRotas({ modoDemo, vitrinePublica }));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
