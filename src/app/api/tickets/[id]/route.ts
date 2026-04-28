import { NextRequest, NextResponse } from 'next/server';
import { readTickets, writeTickets } from '@/lib/tickets';
import type { TicketStatus } from '@/types/ticket';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json() as {
    status?: TicketStatus;
    notes?: string;
  };

  const data = readTickets();
  const index = data.tickets.findIndex((t) => t.id === id);

  if (index === -1) {
    return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
  }

  const ticket = data.tickets[index];

  if (body.status !== undefined) {
    ticket.status = body.status;
  }
  if (body.notes !== undefined) {
    ticket.notes = body.notes;
  }
  ticket.updatedAt = new Date().toISOString();

  data.tickets[index] = ticket;
  writeTickets(data);

  return NextResponse.json(ticket);
}
