import dotenv from 'dotenv';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { ensureSessionSecret } from './auth.js';
import { getOrCreateMongoSessionSecret } from './db.js';
import { createApiRouter } from './routes.js';

dotenv.config();

export function createApiApp(): Express {
  const app = express();
  app.set('trust proxy', 1);
  const jsonParser = express.json({ limit: '4mb' });
  app.use((req: Request, res: Response, next: NextFunction) => {
    const preParsed = (req as Request & { body?: unknown }).body;
    if (
      preParsed !== undefined &&
      preParsed !== null &&
      typeof preParsed === 'object' &&
      !Buffer.isBuffer(preParsed)
    ) {
      next();
      return;
    }
    jsonParser(req, res, next);
  });

  // Ensure multi-instance serverless workers share the same signing secret when MongoDB is configured
  app.use('/api', async (_req: Request, _res: Response, next: NextFunction) => {
    try {
      await ensureSessionSecret(getOrCreateMongoSessionSecret);
    } catch {
      // Non-fatal fallback: routes continue with active secret or report DB errors if unreachable
    }
    next();
  });

  app.use('/api', createApiRouter());

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const rawName = err instanceof Error ? err.name : '';
    const message = err instanceof Error ? err.message : 'Internal server error';
    console.error('API Error:', rawName, message);

    const isMongoConnectError =
      rawName.includes('Mongo') ||
      /MongoServerSelectionError|MongoNetworkError|MongoParseError|ECONNREFUSED|ENOTFOUND|querySrv/i.test(message);

    if (isMongoConnectError) {
      res.status(503).json({
        error:
          'Unable to connect to MongoDB. Verify MONGODB_URI in your deployment environment variables and allow 0.0.0.0/0 in MongoDB Atlas Network Access.',
      });
      return;
    }

    res.status(500).json({ error: 'An unexpected server error occurred.' });
  });

  return app;
}
