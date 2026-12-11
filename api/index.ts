import type { NextFunction, Request, Response } from 'express';
import express from 'express';
import { createApiRouter } from '../server/routes';

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '4mb' }));

// Ensure /api prefix works whether Vercel passes /api/... or strips /api
app.use((req: Request, _res: Response, next: NextFunction) => {
  if (!req.url.startsWith('/api')) {
    req.url = `/api${req.url.startsWith('/') ? '' : '/'}${req.url}`;
  }
  next();
});

app.use('/api', createApiRouter());

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const message = err instanceof Error ? err.message : 'Internal server error';
  console.error('Serverless API Error:', message);
  res.status(500).json({ error: 'An unexpected server error occurred.' });
});

export default app;
