import fs from 'fs';
import path from 'path';
import type { Ticket, TicketsData, TicketPriority, TicketCategory } from '@/types/ticket';

const DATA_FILE = path.join(process.cwd(), 'data', 'tickets.json');

type RawTicket = Omit<Ticket, 'priority' | 'category'> & {
  priority?: TicketPriority;
  category?: TicketCategory;
};

// NOTE: concurrent writes are not safe — last write wins; no locking is performed.
export function readTickets(): TicketsData {
  try {
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')) as { nextTicketNumber: number; tickets: RawTicket[] };
    return {
      nextTicketNumber: raw.nextTicketNumber,
      // Backfill defaults for tickets created before priority/category were added
      tickets: raw.tickets.map((t): Ticket => ({
        ...t,
        priority: t.priority ?? 'medium',
        category: t.category ?? 'other',
      })),
    };
  } catch {
    return { nextTicketNumber: 1, tickets: [] };
  }
}

export function writeTickets(data: TicketsData): void {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
}
