---
name: docker-support
description: Docker setup for sharing the IT helpdesk Next.js app — one-command startup via docker compose up --build
metadata:
  type: project
---

# Docker Support Design

## Goal

Let a friend run the full app (employee portal + admin dashboard) with a single command, without installing Node.js or npm.

## Approach

Production multi-stage Docker build. A `builder` stage compiles the Next.js app; a lean `runner` stage serves it. An entrypoint script auto-seeds admin credentials on first boot.

## Files

### `Dockerfile`
Two stages:
1. **builder** (`node:20-alpine`) — copies source, runs `npm ci`, runs `npm run build`
2. **runner** (`node:20-alpine`) — copies built `.next/`, `node_modules/`, `public/`, `scripts/`, `data/`, `package.json`; sets `NODE_ENV=production`; exposes port 3000; runs via entrypoint

### `docker-entrypoint.sh`
- If `data/admins.json` is absent → runs `node scripts/seed-admin.js` (creates admin/admin123)
- Execs `npm start`

### `docker-compose.yml`
- Single service `app`
- Builds from `.`
- Port mapping: `3000:3000`
- Volume: `./data:/app/data` — tickets and admins persist across restarts

### `.dockerignore`
Excludes: `node_modules`, `.next`, `data/admins.json`, `.git`, `.env*`, `.superpowers`

## Friend's workflow

```bash
git clone <repo-url>
cd <repo>
docker compose up --build
# open http://localhost:3000
# admin: username=admin password=admin123
```

First run takes ~2 min (build). Subsequent runs start in seconds.

## Data persistence

`./data` is bind-mounted, so tickets and admin accounts survive `docker compose down` and restarts. Only `docker compose down -v` would wipe it (not the default).

## Constraints

- No environment variables required
- No external database
- Admin credentials default to `admin / admin123` — friend should change via re-seeding if needed
