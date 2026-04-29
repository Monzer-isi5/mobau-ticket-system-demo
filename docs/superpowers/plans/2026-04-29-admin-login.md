# Admin Login Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Gate `/admin` behind a username + password login backed by `data/admins.json` with scrypt-hashed passwords and a HMAC-signed localStorage token.

**Architecture:** A server-only `src/lib/auth.ts` module handles all crypto (scrypt hashing, HMAC token signing). A POST route at `/api/auth/login` validates credentials and returns a token. The client stores the token in `localStorage` under `admin_session`; an `AdminGuard` component reads it on mount and redirects to `/admin/login` when absent or expired.

**Tech Stack:** Next.js 16.2.4 App Router, TypeScript, Tailwind CSS v4, Node.js built-in `crypto` (no extra packages).

---

## File Map

| Action | File | Responsibility |
|---|---|---|
| Create | `scripts/seed-admin.js` | One-time script: hash default password, write `data/admins.json` |
| Create | `.env.local` | `AUTH_SECRET` for HMAC signing |
| Create | `src/lib/auth.ts` | Server-only: `hashPassword`, `verifyPassword`, `createToken`, `verifyToken`, `readAdmins`, `getAuthSecret` |
| Create | `src/app/api/auth/login/route.ts` | `POST /api/auth/login` — validate credentials, return token |
| Create | `src/app/admin/login/page.tsx` | Login form: submit → store session → redirect `/admin` |
| Create | `src/components/AdminGuard.tsx` | Client wrapper: check localStorage on mount, redirect if invalid |
| Modify | `src/app/admin/page.tsx` | Wrap JSX return with `<AdminGuard>` |
| Modify | `src/components/Header.tsx` | Add Logout button on admin pages |

---

## Task 1: ENV setup and seed script

**Files:**
- Create: `.env.local`
- Create: `scripts/seed-admin.js`
- Modify: `package.json` (add `seed-admin` script)

- [ ] **Step 1: Generate AUTH_SECRET and write `.env.local`**

Run in PowerShell:
```powershell
$secret = -join ((1..64) | ForEach-Object { '{0:x}' -f (Get-Random -Maximum 16) })
"AUTH_SECRET=$secret" | Out-File -FilePath .env.local -Encoding utf8
```

- [ ] **Step 2: Create `scripts/seed-admin.js`**

```js
// scripts/seed-admin.js
const { scrypt, randomBytes } = require('crypto');
const { promisify } = require('util');
const fs = require('fs');
const path = require('path');

const scryptAsync = promisify(scrypt);

async function main() {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = await scryptAsync('admin123', salt, 64);
  const hash = derivedKey.toString('hex');
  const data = { admins: [{ username: 'admin', hash, salt }] };
  const filePath = path.join(__dirname, '..', 'data', 'admins.json');
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  console.log('Created data/admins.json');
  console.log('Username: admin | Password: admin123');
  console.log('Change these credentials before deploying to production.');
}

main().catch(console.error);
```

- [ ] **Step 3: Add seed script to `package.json`**

In `package.json`, add to the `"scripts"` object:
```json
"seed-admin": "node scripts/seed-admin.js"
```

- [ ] **Step 4: Run seed script**

```bash
npm run seed-admin
```

Expected output:
```
Created data/admins.json
Username: admin | Password: admin123
Change these credentials before deploying to production.
```

Verify `data/admins.json` now exists and contains `{ "admins": [{ "username": "admin", "hash": "...", "salt": "..." }] }`.

- [ ] **Step 5: Commit**

```bash
git add scripts/seed-admin.js package.json data/admins.json
git commit -m "Add admin seed script and default credentials"
```

Note: `.env.local` is gitignored — do not add it.

---

## Task 2: Auth utilities (`src/lib/auth.ts`)

**Files:**
- Create: `src/lib/auth.ts`

- [ ] **Step 1: Create `src/lib/auth.ts`**

```ts
import fs from 'fs';
import path from 'path';
import { scrypt, randomBytes, createHmac } from 'crypto';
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
  return derived.toString('hex') === hash;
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
```

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/auth.ts
git commit -m "Add server-side auth utilities (scrypt + HMAC token)"
```

---

## Task 3: Login API route

**Files:**
- Create: `src/app/api/auth/login/route.ts`

- [ ] **Step 1: Create `src/app/api/auth/login/route.ts`**

```ts
import { NextRequest, NextResponse } from 'next/server';
import { readAdmins, verifyPassword, createToken, getAuthSecret } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as { username?: string; password?: string };
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const { admins } = readAdmins();
    const admin = admins.find((a) => a.username === username);

    if (!admin) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const valid = await verifyPassword(password, admin.hash, admin.salt);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const secret = getAuthSecret();
    const { token, expiresAt } = createToken(username, secret);
    return NextResponse.json({ token, expiresAt });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
```

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Verify manually**

Start the dev server (`npm run dev`), then run:
```bash
curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

Expected: `{"token":"...","expiresAt":...}` (200 OK)

```bash
curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"wrong"}'
```

Expected: `{"error":"Invalid credentials"}` (401)

- [ ] **Step 4: Commit**

```bash
git add src/app/api/auth/login/route.ts
git commit -m "Add POST /api/auth/login route"
```

---

## Task 4: Login page

**Files:**
- Create: `src/app/admin/login/page.tsx`

- [ ] **Step 1: Create `src/app/admin/login/page.tsx`**

```tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) {
        setError('Invalid username or password.');
        return;
      }
      const { token, expiresAt } = await res.json() as { token: string; expiresAt: number };
      localStorage.setItem('admin_session', JSON.stringify({ token, expiresAt }));
      router.replace('/admin');
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600">
            <span className="text-lg font-bold text-white">IT</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Login</h1>
          <p className="mt-1 text-sm text-gray-500">IT staff access only</p>
        </div>
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
        >
          <div className="flex flex-col gap-1">
            <label htmlFor="username" className="text-sm font-medium text-gray-700">
              Username
            </label>
            <input
              id="username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className="rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="password" className="text-sm font-medium text-gray-700">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          {error && (
            <p role="alert" className="text-sm font-medium text-red-600">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading || !username.trim() || !password}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/app/admin/login/page.tsx
git commit -m "Add admin login page"
```

---

## Task 5: AdminGuard component

**Files:**
- Create: `src/components/AdminGuard.tsx`

- [ ] **Step 1: Create `src/components/AdminGuard.tsx`**

```tsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface SessionData {
  token: string;
  expiresAt: number;
}

export default function AdminGuard({ children }: { children: React.ReactNode }) {
  const [verified, setVerified] = useState(false);
  const router = useRouter();

  useEffect(() => {
    try {
      const raw = localStorage.getItem('admin_session');
      if (!raw) {
        router.replace('/admin/login');
        return;
      }
      const session = JSON.parse(raw) as SessionData;
      if (Date.now() > session.expiresAt) {
        localStorage.removeItem('admin_session');
        router.replace('/admin/login');
        return;
      }
      setVerified(true);
    } catch {
      router.replace('/admin/login');
    }
  }, [router]);

  if (!verified) return null;
  return <>{children}</>;
}
```

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/AdminGuard.tsx
git commit -m "Add AdminGuard client component"
```

---

## Task 6: Wire AdminGuard into the admin page

**Files:**
- Modify: `src/app/admin/page.tsx`

- [ ] **Step 1: Add AdminGuard import to `src/app/admin/page.tsx`**

Add at the top of the import block:
```ts
import AdminGuard from '@/components/AdminGuard';
```

- [ ] **Step 2: Wrap the page return with AdminGuard**

Replace the final `return (` block:

```tsx
  return (
    <AdminGuard>
      <div>
        {/* Dark header band */}
        <div className="bg-slate-800">
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-white">IT Dashboard</h1>
                <p className="mt-0.5 text-sm text-slate-400">Manage and resolve support tickets</p>
              </div>
              <button
                onClick={() => setShowNewTicket(true)}
                className="rounded-md border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/50"
              >
                + New Ticket
              </button>
            </div>

            {/* Stats bar */}
            <div className="mt-5 grid grid-cols-3 gap-3">
              {[
                { label: 'Open', count: tickets.filter((t) => t.status === 'open').length, color: 'text-red-300' },
                { label: 'In Progress', count: tickets.filter((t) => t.status === 'in-progress').length, color: 'text-yellow-300' },
                { label: 'Resolved', count: tickets.filter((t) => t.status === 'resolved').length, color: 'text-emerald-300' },
              ].map(({ label, count, color }) => (
                <div key={label} className="rounded-lg bg-white/10 px-4 py-3 text-center">
                  <p className={`text-2xl font-bold ${loading ? 'text-slate-500' : color}`}>{loading ? '—' : count}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Content card */}
        <div className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:px-8">
          <div className="-mt-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            {loading ? (
              <TableSkeleton />
            ) : error ? (
              <div className="py-8 text-center">
                <p className="text-sm text-red-600">{error}</p>
                <button
                  onClick={fetchTickets}
                  className="mt-3 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  Retry
                </button>
              </div>
            ) : (
              <TicketTable
                tickets={tickets}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
              />
            )}
          </div>
        </div>

        {showNewTicket && (
          <Modal title="New Ticket" onClose={() => setShowNewTicket(false)}>
            <TicketForm
              onSuccess={() => {
                setShowNewTicket(false);
                fetchTickets();
              }}
            />
          </Modal>
        )}
      </div>
    </AdminGuard>
  );
```

- [ ] **Step 3: Type-check**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Verify manually**

Open browser, navigate to `http://localhost:3000/admin`. Should immediately redirect to `/admin/login`. Enter `admin` / `admin123` — should redirect back to `/admin` and show the dashboard.

- [ ] **Step 5: Commit**

```bash
git add src/app/admin/page.tsx
git commit -m "Gate admin page behind AdminGuard"
```

---

## Task 7: Add Logout button to Header

**Files:**
- Modify: `src/components/Header.tsx`

- [ ] **Step 1: Replace `src/components/Header.tsx` entirely**

```tsx
'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const isAdminArea = pathname.startsWith('/admin') && pathname !== '/admin/login';

  function handleLogout() {
    localStorage.removeItem('admin_session');
    router.push('/admin/login');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white shadow-sm">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-between">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-600">
              <span className="text-xs font-bold text-white">IT</span>
            </div>
            <span className="text-base font-semibold text-gray-900">Helpdesk</span>
          </div>

          {/* Nav + Logout */}
          <div className="flex items-center gap-1">
            <nav className="flex gap-1">
              <Link
                href="/"
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  pathname === '/'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                Employee Portal
              </Link>
              <Link
                href="/admin"
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  pathname === '/admin'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                IT Admin
              </Link>
            </nav>
            {isAdminArea && (
              <button
                onClick={handleLogout}
                className="ml-3 rounded-md border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900"
              >
                Logout
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
```

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Verify manually**

1. While logged into `/admin`, the header should show a "Logout" button to the right of the nav links.
2. Clicking Logout should clear `admin_session` from localStorage and redirect to `/admin/login`.
3. On the employee portal (`/`) and the login page, the Logout button should not appear.

- [ ] **Step 4: Commit**

```bash
git add src/components/Header.tsx
git commit -m "Add logout button to header on admin pages"
```

---

## Done

All tasks complete. End-to-end flow to verify:

1. Open a fresh private/incognito window and navigate to `http://localhost:3000/admin` — redirected to `/admin/login` ✓
2. Enter wrong credentials — "Invalid username or password." error shown ✓
3. Enter `admin` / `admin123` — redirected to `/admin`, dashboard loads ✓
4. Refresh the page — stays logged in (localStorage persists) ✓
5. Click Logout — redirected to `/admin/login` ✓
6. After logout, navigate back to `/admin` — redirected to `/admin/login` ✓
7. Employee portal (`/`) is completely unaffected ✓
