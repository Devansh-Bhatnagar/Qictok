import { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../auth/tokens';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.header('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) {
    res.status(401).json({ error: 'missing_token' });
    return;
  }
  try {
    req.userId = verifyAccessToken(token).sub;
    next();
  } catch {
    res.status(401).json({ error: 'invalid_token' });
  }
}

export function userId(req: Request): string {
  if (!req.userId) throw new Error('requireAuth middleware missing');
  return req.userId;
}
