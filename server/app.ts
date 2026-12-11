import dotenv from 'dotenv';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { createApiRouter } from './routes';

dotenv.config();

export function createApiApp(): Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  // Normalize rewritten serverless URLs if Vercel strips or preserves /api
  app.use((req: Request, _res: Response, next: NextFunction) => {
    if (req.url && !req.url.startsWith('/api') && !req.url.startsWith('/assets') && !req.url.startsWith('/src')) {
      // Only rewrite inside serverless function entry if needed; server.ts passes full URLs
    }
    next();
  });

  app.use('/api', createApiRouter());

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : 'Internal server error';
    console.error('API Error:', message);
    res.status(500).json({ error: 'An unexpected server error occurred.' });
  });

  return app;
}
