import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { config } from './config';
import { flushDatabase, initDatabase, seedIfNeeded } from './db';
import { seed } from './seed';
import { AIConfigError, aiStatus } from './ai';
import { authRouter } from './routes/auth';
import { learnRouter } from './routes/learn';
import { aiRouter } from './routes/ai';
import { adminRouter } from './routes/admin';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'microphone=(self), camera=(), geolocation=()');
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, status: 'healthy', time: new Date().toISOString(), ai: aiStatus().configured ? 'configured' : 'not_configured' });
});

app.use('/api/auth', authRouter);
app.use('/api/ai', aiRouter);
app.use('/api/admin', adminRouter);
app.use('/api', learnRouter);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'not_found', message: 'Endpoint not found.' });
});

const clientDir = path.resolve(process.cwd(), 'dist/client');
if (fs.existsSync(clientDir)) {
  app.use(express.static(clientDir, { index: false, maxAge: '1h' }));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(clientDir, 'index.html'));
  });
}

app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AIConfigError || err?.code === 'ai_not_configured') {
    res.status(503).json({
      error: 'ai_not_configured',
      message: 'The AI teacher is not connected yet. Add the AI provider key in Settings → Environment variables, then restart.',
      requiredEnvironment: ['AI_API_KEY', 'AI_BASE_URL (optional)', 'AI_MODEL (optional)'],
    });
    return;
  }
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'invalid_json', message: 'The request body was not valid JSON.' });
    return;
  }
  const status = Number(err?.status) >= 400 && Number(err?.status) < 600 ? Number(err.status) : 500;
  console.error('[api]', req.method, req.originalUrl, '-', err?.message || err);
  res.status(status).json({
    error: status === 500 ? 'server_error' : 'request_failed',
    message:
      status === 500
        ? 'Something went wrong on our side. Please try again in a moment.'
        : String(err?.message || 'The request could not be completed.'),
  });
});

async function main() {
  await initDatabase();
  await seedIfNeeded(seed);
  const server = app.listen(config.port, '0.0.0.0', () => {
    console.log(`[nova] listening on 0.0.0.0:${config.port} (db: ${config.databaseUrl ? 'postgres' : 'sqlite'}, ai: ${aiStatus().configured ? 'configured' : 'not configured'})`);
  });

  const shutdown = () => {
    console.log('[nova] shutting down');
    flushDatabase();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[nova] failed to start:', err);
  process.exit(1);
});
