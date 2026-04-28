import { NextRequest, NextResponse } from 'next/server';
import { readTickets, writeTickets } from '@/lib/tickets';
import type { Ticket } from '@/types/ticket';

export async function GET(request: NextRequest) {
  const data = readTickets();
  const { searchParams } = new URL(request.url);
  const submittedBy = searchParams.get('submittedBy');

  let tickets: Ticket[] = data.tickets;

  if (submittedBy) {
    const lower = submittedBy.toLowerCase();
    tickets = tickets.filter(
      (t) => t.submittedBy.toLowerCase() === lower
    );
  }

  return NextResponse.json(tickets);
}

export async function POST(request: NextRequest) {
  const body = await request.json() as {
    title: string;
    description: string;
    submittedBy: string;
  };

  const data = readTickets();
  const now = new Date().toISOString();

  const newTicket: Ticket = {
    id: crypto.randomUUID(),
    ticketNumber: data.nextTicketNumber,
    title: body.title,
    description: body.description,
    submittedBy: body.submittedBy,
    status: 'open',
    createdAt: now,
    updatedAt: now,
    notes: '',
  };

  data.tickets.push(newTicket);
  data.nextTicketNumber += 1;

  writeTickets(data);

  return NextResponse.json(newTicket, { status: 201 });
}
