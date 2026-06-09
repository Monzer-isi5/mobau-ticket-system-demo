# IT Helpdesk Ticket System

An internal IT helpdesk web app where employees submit support tickets and IT staff manage them.

## Quick Start (Docker)

No Node.js required — just [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
git clone <repo-url>
cd <repo-name>
docker compose up --build
```

First run takes ~2 minutes. Subsequent runs start in seconds.

- **Employee portal** — [http://localhost:3000](http://localhost:3000)
- **Admin dashboard** — [http://localhost:3000/admin](http://localhost:3000/admin) — login: `admin` / `admin123`

To stop: `Ctrl+C` then `docker compose down`

---

## Requirements (manual setup)

- [Node.js](https://nodejs.org/) v18 or higher

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create the environment file — create a file named `.env.local` in the project root with:
   ```
   AUTH_SECRET=replace_with_a_long_random_string
   ```

3. Create the data file:
   ```bash
   echo '{ "nextTicketNumber": 1, "tickets": [] }' > data/tickets.json
   ```

4. Create an admin account by running:
   ```bash
   node scripts/seed-admin.js
   ```
   Follow the prompts to set a username and password.

## Running

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

- **Employee portal** — [http://localhost:3000](http://localhost:3000)
- **Admin dashboard** — [http://localhost:3000/admin](http://localhost:3000/admin)

## Other commands

```bash
npm run build   # production build
npm run lint    # run ESLint
```
