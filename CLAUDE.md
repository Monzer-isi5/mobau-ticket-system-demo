# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm run dev      # start dev server at http://localhost:3000
npm run build    # production build
npm run lint     # ESLint
npx tsc --noEmit # type-check without emitting
```

On Windows, Node.js may not be in the bash PATH. If `npm` is not found, refresh the PATH in PowerShell first:
```powershell
$env:PATH = [System.Environment]::GetEnvironmentVariable("PATH","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("PATH","User")
```

There are no automated tests.

## Architecture

**Internal IT helpdesk** — no authentication. Employees identify by name. Data persists in `data/tickets.json` (never committed with real data; reset to `{ "nextTicketNumber": 1, "tickets": [] }` to start fresh).

### Pages
| Route | Purpose |
|---|---|
| `/` | Employee portal — name-entry screen → auto-loads tickets, filter tabs, inline create/edit |
| `/admin` | IT dashboard — table of all tickets, filter tabs, expand row to update status/notes |

Both pages are `'use client'` components that fetch data on mount via `fetch()`. There is no server-side rendering of ticket data.

### API
| Method | Route | Body / Params | Notes |
|---|---|---|---|
| GET | `/api/tickets` | `?submittedBy=name` (optional) | Returns `{ tickets }` (always wrapped) |
| POST | `/api/tickets` | `{ title, description, submittedBy }` | Returns the new ticket (201) |
| PATCH | `/api/tickets/[id]` | Any of `{ status, notes, title, description }` | Returns the full updated ticket |

`params` in route handlers is a **Promise** (Next.js 16 breaking change) — always `await params` before destructuring:
```ts
export async function PATCH(req, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
```

### Data layer
`src/lib/tickets.ts` — synchronous `fs.readFileSync` / `fs.writeFileSync`. No locking; concurrent writes are last-write-wins. Reads fall back to `{ nextTicketNumber: 1, tickets: [] }` on any error. `ticketNumber` is a human-readable auto-increment counter stored in the JSON file; `id` is a UUID used for API routing.

### Key component relationships
- `TicketForm` — used inside `MyTickets` (inline new-ticket form, name pre-filled + read-only) and can also stand alone. Accepts `defaultName`, `nameReadOnly`, `onSuccess` props.
- `MyTickets` — requires `employeeName` prop; fetches that employee's tickets automatically, manages filter state and inline edit.
- `TicketTable` → `TicketDetail` — IT dashboard table. `TicketDetail` receives `key={ticket.id}` to reset local state when a different row is selected.
- `StatusBadge` — safe fallback for unknown statuses.

### Styling
Tailwind CSS v4 — uses `@tailwindcss/postcss` (not the v3 plugin). All inputs, textareas, and selects must have `text-gray-900` explicitly; browsers may render text as invisible gray otherwise.
