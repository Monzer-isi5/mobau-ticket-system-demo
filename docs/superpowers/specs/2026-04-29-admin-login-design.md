# Admin Login — Design Spec

**Date:** 2026-04-29
**Scope:** Gate `/admin` behind a username + password login. Employee portal (`/`) is unchanged.

---

## Context

The IT helpdesk has two pages: `/` (employee portal, name-based identity) and `/admin` (IT dashboard, currently open to anyone). This spec adds an authentication layer to `/admin` only.

---

## Data

### `data/admins.json`

```json
{
  "admins": [
    { "username": "admin", "hash": "...", "salt": "..." }
  ]
}
```

- Passwords hashed with Node's built-in `crypto.scrypt` (no packages needed).
- File ships pre-seeded with default credentials: `admin` / `admin123`.
- Salt is a random 16-byte hex string generated at hash time.

### `AUTH_SECRET` env var

- Stored in `.env.local` (excluded from git).
- Used as the HMAC-SHA256 signing key for tokens.
- If missing at runtime, a random secret is generated in memory — tokens then invalidate on server restart.

---

## Token & Session

**Token format:** `base64url(payload) + "." + HMAC-SHA256(base64url(payload), AUTH_SECRET)`

**Payload:** `{ username: string, exp: number }` — `exp` is a Unix timestamp 8 hours from login.

**Storage:** `localStorage` key `admin_session` → `{ token: string, expiresAt: number }`.

**Verification:** Pure HMAC check — no server-side session table needed.

**Logout:** Delete `admin_session` from localStorage, redirect to `/admin/login`.

---

## Architecture

### New files

| File | Purpose |
|---|---|
| `src/lib/auth.ts` | Server-only utilities: `hashPassword`, `verifyPassword`, `createToken`, `verifyToken`, `readAdmins` |
| `src/app/api/auth/login/route.ts` | `POST /api/auth/login` — validates credentials, returns `{ token, expiresAt }` or 401 |
| `src/app/admin/login/page.tsx` | Login form page |
| `src/components/AdminGuard.tsx` | Client wrapper — checks localStorage on mount, redirects if session absent or expired |

### Changed files

| File | Change |
|---|---|
| `src/app/admin/page.tsx` | Wrap content with `<AdminGuard>` |
| `src/components/Header.tsx` | Show "Logout" button on `/admin` pages (clears localStorage, redirects to `/admin/login`) |

---

## Flow

1. User navigates to `/admin`.
2. `AdminGuard` runs on mount — reads `admin_session` from localStorage.
3. If absent or expired → redirect to `/admin/login`.
4. User enters username + password → form POSTs to `/api/auth/login`.
5. Server reads `data/admins.json`, finds matching username, verifies password with `scrypt`.
6. On success → returns `{ token, expiresAt }` (200). On failure → 401 with `{ error: "Invalid credentials" }`.
7. Client stores `{ token, expiresAt }` in `admin_session` → redirects to `/admin`.
8. `AdminGuard` now sees a valid session → renders admin content.
9. Logout: Header "Logout" button clears `admin_session` → redirects to `/admin/login`.

---

## API

### `POST /api/auth/login`

**Request body:** `{ username: string, password: string }`

**Success (200):**
```json
{ "token": "<signed-token>", "expiresAt": 1234567890 }
```

**Failure (401):**
```json
{ "error": "Invalid credentials" }
```

---

## Error Handling

- Wrong credentials → show "Invalid username or password" in the login form (same message for both to avoid username enumeration).
- Token expired → `AdminGuard` redirects silently to `/admin/login`.
- `admins.json` missing or malformed → login API returns 500; app still loads but login is impossible.
- `AUTH_SECRET` missing → warning logged server-side; random secret used (tokens invalidate on restart).

---

## Constraints & Limitations

- Admin **API routes** (`/api/tickets/*`) are not server-side protected — the guard is UI-only. Acceptable for an internal tool with no sensitive PII.
- No password change UI — credentials must be updated by editing `data/admins.json` directly (or a future admin management screen).
- No multi-session invalidation — logging out on one device does not invalidate tokens on others.
- Default credentials (`admin` / `admin123`) must be changed in production.
