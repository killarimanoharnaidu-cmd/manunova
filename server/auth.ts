import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { config } from './config';
import { db, now, uuid } from './db';

export type AuthUser = {
  id: string;
  email: string;
  username?: string | null;
  role: 'user' | 'admin';
  name?: string | null;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

const b64url = (buf: Buffer) => buf.toString('base64url');

export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export function verifyPassword(password: string, stored: string) {
  try {
    const [scheme, saltHex, hashHex] = stored.split('$');
    if (scheme !== 'scrypt') return false;
    const hash = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), 64);
    const expected = Buffer.from(hashHex, 'hex');
    return hash.length === expected.length && crypto.timingSafeEqual(hash, expected);
  } catch {
    return false;
  }
}

export function signToken(user: AuthUser) {
  const header = b64url(Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const payload = b64url(
    Buffer.from(
      JSON.stringify({
        sub: user.id,
        email: user.email,
        role: user.role,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30,
      }),
    ),
  );
  const sig = crypto.createHmac('sha256', config.jwtSecret).update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${sig}`;
}

export function verifyToken(token: string): { sub: string; role: string; email: string } | null {
  try {
    const [header, payload, sig] = token.split('.');
    if (!header || !payload || !sig) return null;
    const expected = crypto.createHmac('sha256', config.jwtSecret).update(`${header}.${payload}`).digest('base64url');
    if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (data.exp && data.exp < Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch {
    return null;
  }
}

export async function findUserById(id: string) {
  return db.get<AuthUser>('SELECT id, email, username, role, name FROM users WHERE id = ? AND deleted_at IS NULL', [id]);
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const claims = token ? verifyToken(token) : null;
  if (!claims) {
    res.status(401).json({ error: 'unauthorized', message: 'Please sign in to continue.' });
    return;
  }
  const user = await findUserById(claims.sub);
  if (!user) {
    res.status(401).json({ error: 'unauthorized', message: 'Session is no longer valid.' });
    return;
  }
  req.user = user;
  next();
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'forbidden', message: 'Admin access only.' });
    return;
  }
  next();
}

export async function recordUsage(userId: string, kind: string, detail?: string) {
  await db.run('INSERT INTO usage_events (id, user_id, kind, detail, created_at) VALUES (?, ?, ?, ?, ?)', [
    uuid(),
    userId,
    kind,
    detail ?? null,
    now(),
  ]);
}

export async function usageToday(userId: string, kind: string) {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  const row = await db.get<{ c: number }>(
    'SELECT COUNT(*) AS c FROM usage_events WHERE user_id = ? AND kind = ? AND created_at >= ?',
    [userId, kind, start.toISOString()],
  );
  return Number(row?.c ?? 0);
}

export async function isPremium(userId: string) {
  const row = await db.get<{ plan: string; status: string; expires_at: string | null }>(
    'SELECT plan, status, expires_at FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
    [userId],
  );
  if (!row) return false;
  if (row.status !== 'active' || row.plan === 'free') return false;
  if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) return false;
  return true;
}

// Simple in-memory sliding window rate limiter for AI endpoints.
const buckets = new Map<string, number[]>();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const nowMs = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => nowMs - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return false;
  }
  hits.push(nowMs);
  buckets.set(key, hits);
  return true;
}
