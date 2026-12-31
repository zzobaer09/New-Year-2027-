import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import {
  DEFAULT_TOKEN_TTL_MS,
  SlidingWindowRateLimiter,
  isAllowedMediaRequest,
  parseAllowedPhotoId,
  resolveConfinedPhotoPath,
  signMediaToken,
  verifyMediaToken,
} from './src/server/mediaSecurity.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const PRIVATE_PHOTOS_DIR = path.resolve(__dirname, 'private_photos');
const DIST_DIR = path.resolve(__dirname, 'dist');

// Ephemeral HMAC signing key: reads server env var when configured, else CSPRNG in memory
const TOKEN_SECRET: Buffer = process.env.MEDIA_TOKEN_SECRET
  ? crypto.createHash('sha256').update(process.env.MEDIA_TOKEN_SECRET, 'utf8').digest()
  : crypto.randomBytes(32);

const tokenLimiter = new SlidingWindowRateLimiter(40, 5 * 60 * 1000);
const photoLimiter = new SlidingWindowRateLimiter(180, 5 * 60 * 1000);

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function extractBearerToken(req: Request): string {
  const auth = req.headers.authorization;
  if (typeof auth !== 'string') return '';
  if (!auth.startsWith('Bearer ')) return '';
  return auth.slice(7).trim();
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.disable('etag');

  // Baseline security headers (omitting X-Frame-Options so iframe previews remain functional)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Explicitly block any legacy direct /photos/* attempts
  app.use('/photos', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found' });
  });

  // Issue short-lived signed session token for authenticated in-app photo fetching
  app.post('/api/media/token', (req: Request, res: Response) => {
    const check = isAllowedMediaRequest(req.headers);
    if (!check.allowed) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const ip = getClientIp(req);
    if (!tokenLimiter.allow(ip)) {
      res.status(429).json({ error: 'Too many requests' });
      return;
    }

    const now = Date.now();
    const token = signMediaToken(TOKEN_SECRET, now, DEFAULT_TOKEN_TTL_MS);
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private, max-age=0');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.json({
      token,
      expiresAt: now + DEFAULT_TOKEN_TTL_MS,
    });
  });

  // Protected private photo binary endpoint — requires valid Bearer token + app fetch headers
  app.get('/api/media/photo/:id', async (req: Request, res: Response) => {
    const check = isAllowedMediaRequest(req.headers);
    if (!check.allowed) {
      res.status(403).json({ error: 'Direct image access is disabled' });
      return;
    }

    const token = extractBearerToken(req);
    if (!verifyMediaToken(token, TOKEN_SECRET)) {
      res.status(401).json({ error: 'Session expired or unauthorized' });
      return;
    }

    const ip = getClientIp(req);
    if (!photoLimiter.allow(ip)) {
      res.status(429).json({ error: 'Too many requests' });
      return;
    }

    const photoId = parseAllowedPhotoId(req.params.id);
    if (photoId === null) {
      res.status(400).json({ error: 'Invalid photo id' });
      return;
    }

    const filePath = resolveConfinedPhotoPath(PRIVATE_PHOTOS_DIR, photoId);
    if (!filePath) {
      res.status(400).json({ error: 'Invalid photo path' });
      return;
    }

    try {
      const data = await fs.readFile(filePath);
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Content-Disposition', 'inline');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private, max-age=0');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
      res.status(200).send(data);
    } catch {
      res.status(404).json({ error: 'Photo unavailable' });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(DIST_DIR, {
        index: false,
      }),
    );
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Midnight Sky 2027 server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
