# Docker Support Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add four files so a friend can run the full IT helpdesk app (employee portal + admin dashboard) with `docker compose up --build` and nothing else.

**Architecture:** Multi-stage Dockerfile — `builder` stage compiles the Next.js app, `runner` stage copies the output into a lean image and serves it via `npm start`. A shell entrypoint auto-seeds `data/admins.json` (admin/admin123) on first boot if it doesn't exist. A bind-mounted `./data` volume persists tickets and admin credentials across restarts.

**Tech Stack:** Docker, docker-compose v2, node:20-alpine, Next.js 16, shell script

---

## File Map

| File | Action | Responsibility |
|---|---|---|
| `.dockerignore` | Create | Keeps build context lean; excludes node_modules, .next, .git, .env*, .superpowers, data/admins.json |
| `docker-entrypoint.sh` | Create | Seeds admins.json if absent, then execs `npm start` |
| `Dockerfile` | Create | Multi-stage build: builder + runner |
| `docker-compose.yml` | Create | Wires port 3000 and ./data volume mount |

---

### Task 1: Create `.dockerignore`

**Files:**
- Create: `.dockerignore`

- [ ] **Step 1: Create `.dockerignore`**

  ```
  node_modules
  .next
  .git
  .env*
  .superpowers
  data/admins.json
  ```

  > `data/admins.json` is excluded from the build context so it is never baked into the image. `data/tickets.json` is included as a starting-state fallback (overridden at runtime by the volume mount anyway).

- [ ] **Step 2: Commit**

  ```bash
  git add .dockerignore
  git commit -m "chore: add .dockerignore for Docker build"
  ```

---

### Task 2: Create `docker-entrypoint.sh`

**Files:**
- Create: `docker-entrypoint.sh`

- [ ] **Step 1: Create `docker-entrypoint.sh`**

  ```sh
  #!/bin/sh
  set -e

  if [ ! -f /app/data/admins.json ]; then
    echo "[entrypoint] Seeding admin credentials (admin / admin123)..."
    node /app/scripts/seed-admin.js
  fi

  exec npm start
  ```

  > `exec` replaces the shell process so Node becomes PID 1 and receives OS signals correctly (e.g. SIGTERM on `docker compose down`).

- [ ] **Step 2: Commit**

  ```bash
  git add docker-entrypoint.sh
  git commit -m "chore: add Docker entrypoint with admin auto-seed"
  ```

---

### Task 3: Create `Dockerfile`

**Files:**
- Create: `Dockerfile`

- [ ] **Step 1: Create `Dockerfile`**

  ```dockerfile
  # ── Stage 1: build ────────────────────────────────────────────────
  FROM node:20-alpine AS builder
  WORKDIR /app

  COPY package*.json ./
  RUN npm ci

  COPY . .
  RUN npm run build

  # ── Stage 2: runtime ──────────────────────────────────────────────
  FROM node:20-alpine AS runner
  WORKDIR /app

  ENV NODE_ENV=production

  COPY --from=builder /app/.next        ./.next
  COPY --from=builder /app/node_modules ./node_modules
  COPY --from=builder /app/public       ./public
  COPY --from=builder /app/package.json ./package.json
  COPY --from=builder /app/scripts      ./scripts
  COPY --from=builder /app/data         ./data
  COPY docker-entrypoint.sh             ./docker-entrypoint.sh

  RUN chmod +x /app/docker-entrypoint.sh

  EXPOSE 3000
  ENTRYPOINT ["/app/docker-entrypoint.sh"]
  ```

  > `node_modules` is copied from the builder rather than re-installed, so the runner stage does not need npm to download anything. All packages needed by `npm start` (i.e. `next start`) are already present.

- [ ] **Step 2: Commit**

  ```bash
  git add Dockerfile
  git commit -m "chore: add multi-stage Dockerfile (builder + runner)"
  ```

---

### Task 4: Create `docker-compose.yml`

**Files:**
- Create: `docker-compose.yml`

- [ ] **Step 1: Create `docker-compose.yml`**

  ```yaml
  services:
    app:
      build: .
      ports:
        - "3000:3000"
      volumes:
        - ./data:/app/data
  ```

  > The bind mount `./data:/app/data` means the host directory is used at runtime; the `data/` baked into the image is irrelevant once the volume is active. Tickets and admin credentials survive `docker compose down` / restarts. Only `docker compose down -v` (not the default) would wipe them.

- [ ] **Step 2: Commit**

  ```bash
  git add docker-compose.yml
  git commit -m "chore: add docker-compose.yml with port and data volume"
  ```

---

### Task 5: Verify end-to-end

- [ ] **Step 1: Build and start**

  ```bash
  docker compose up --build
  ```

  Expected output (last few lines):
  ```
  app-1  | [entrypoint] Seeding admin credentials (admin / admin123)...
  app-1  | Created data/admins.json
  app-1  | ▲ Next.js 16.x.x
  app-1  | - Local:        http://localhost:3000
  app-1  | ✓ Ready in Xs
  ```

- [ ] **Step 2: Smoke-test employee portal**

  Open `http://localhost:3000` in a browser. Enter any name and confirm the ticket list loads (or shows empty state). Create a ticket and verify it appears.

- [ ] **Step 3: Smoke-test admin dashboard**

  Open `http://localhost:3000/admin`. Log in with `admin` / `admin123`. Confirm the ticket table loads.

- [ ] **Step 4: Verify data persistence**

  ```bash
  docker compose down
  docker compose up
  ```

  Expected: tickets created in Step 2 still appear; no second "Seeding admin credentials" log line (admins.json already exists).

- [ ] **Step 5: Commit verification note (optional)**

  ```bash
  git commit --allow-empty -m "chore: verified Docker setup end-to-end"
  ```

---

## Friend's instructions (share these)

```bash
git clone <repo-url>
cd <repo-name>
docker compose up --build
```

First run: ~2 minutes (downloads node:20-alpine, installs deps, builds Next.js).  
Subsequent runs: ~10 seconds.

- Employee portal: http://localhost:3000  
- Admin dashboard: http://localhost:3000/admin — login: `admin` / `admin123`

To stop: `Ctrl+C` then `docker compose down`
