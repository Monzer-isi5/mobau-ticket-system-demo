import fs from 'fs';
import path from 'path';
import { scrypt, randomBytes, createHmac, timingSafeEqual } from 'crypto';
import { promisify } from 'util';

const scryptAsync = promisify(scrypt);
const ADMINS_FILE = path.join(process.cwd(), 'data', 'admins.json');

export interface Admin {
  username: string;
  hash: string;
  salt: string;
}

interface AdminsData {
  admins: Admin[];
}

export function readAdmins(): AdminsData {
  try {
    return JSON.parse(fs.readFileSync(ADMINS_FILE, 'utf-8')) as AdminsData;
  } catch {
    return { admins: [] };
  }
}

export async function hashPassword(password: string): Promise<{ hash: string; salt: string }> {
  const salt = randomBytes(16).toString('hex');
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  return { hash: derived.toString('hex'), salt };
}

export async function verifyPassword(password: string, hash: string, salt: string): Promise<boolean> {
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  const hashBuf = Buffer.from(hash, 'hex');
  if (derived.length !== hashBuf.length) return false;
  return timingSafeEqual(derived, hashBuf);
}

let _secret: string | null = null;

export function getAuthSecret(): string {
  if (_secret) return _secret;
  if (process.env.AUTH_SECRET) {
    _secret = process.env.AUTH_SECRET;
    return _secret;
  }
  console.warn('[auth] AUTH_SECRET not set — using ephemeral secret. Tokens will invalidate on server restart.');
  _secret = randomBytes(32).toString('hex');
  return _secret;
}

function b64url(str: string): string {
  return Buffer.from(str).toString('base64url');
}

function b64urlDecode(str: string): string {
  return Buffer.from(str, 'base64url').toString('utf-8');
}

export function createToken(username: string, secret: string): { token: string; expiresAt: number } {
  const exp = Math.floor(Date.now() / 1000) + 8 * 60 * 60; // 8 hours
  const payload = b64url(JSON.stringify({ username, exp }));
  const sig = createHmac('sha256', secret).update(payload).digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt: exp * 1000 };
}

export function verifyToken(token: string, secret: string): { username: string; exp: number } | null {
  const dotIndex = token.lastIndexOf('.');
  if (dotIndex === -1) return null;
  const payload = token.slice(0, dotIndex);
  const sig = token.slice(dotIndex + 1);
  const expectedSig = createHmac('sha256', secret).update(payload).digest('base64url');
  if (expectedSig !== sig) return null;
  try {
    const data = JSON.parse(b64urlDecode(payload)) as { username: string; exp: number };
    if (data.exp < Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch {
    return null;
  }
}
