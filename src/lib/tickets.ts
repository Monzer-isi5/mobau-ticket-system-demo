import fs from 'fs';
import path from 'path';
import type { TicketsData } from '@/types/ticket';

const DATA_FILE = path.join(process.cwd(), 'data', 'tickets.json');

// NOTE: concurrent writes are not safe — last write wins; no locking is performed.
export function readTickets(): TicketsData {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(raw) as TicketsData;
  } catch {
    return { nextTicketNumber: 1, tickets: [] };
  }
}

export function writeTickets(data: TicketsData): void {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
}
