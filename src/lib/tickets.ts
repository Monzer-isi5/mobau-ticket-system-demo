import fs from 'fs';
import path from 'path';
import type { TicketsData } from '@/types/ticket';

const DATA_FILE = path.join(process.cwd(), 'data', 'tickets.json');

export function readTickets(): TicketsData {
  const raw = fs.readFileSync(DATA_FILE, 'utf-8');
  return JSON.parse(raw) as TicketsData;
}

export function writeTickets(data: TicketsData): void {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
}
