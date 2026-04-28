import { NextRequest, NextResponse } from 'next/server';
import { readTickets, writeTickets } from '@/lib/tickets';
import type { TicketStatus } from '@/types/ticket';

const VALID_STATUSES: TicketStatus[] = ['open', 'in-progress', 'resolved'];

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  let body: { status?: TicketStatus; notes?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (body.status !== undefined && !VALID_STATUSES.includes(body.status)) {
    return NextResponse.json({ error: 'Invalid status value' }, { status: 400 });
  }

  const data = readTickets();
  const index = data.tickets.findIndex((t) => t.id === id);

  if (index === -1) {
    return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
  }

  const updated = {
    ...data.tickets[index],
    ...(body.status !== undefined ? { status: body.status } : {}),
    ...(body.notes !== undefined ? { notes: body.notes } : {}),
    updatedAt: new Date().toISOString(),
  };

  data.tickets[index] = updated;
  writeTickets(data);

  return NextResponse.json(updated);
}
