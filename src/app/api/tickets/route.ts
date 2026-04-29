import { NextRequest, NextResponse } from 'next/server';
import { readTickets, writeTickets } from '@/lib/tickets';
import type { Ticket, TicketPriority, TicketCategory, TicketType } from '@/types/ticket';

const VALID_PRIORITIES: TicketPriority[] = ['low', 'medium', 'high', 'critical'];
const VALID_CATEGORIES: TicketCategory[] = ['hardware', 'software', 'network', 'access', 'other'];
const VALID_TICKET_TYPES: TicketType[] = ['incident', 'request'];

export async function GET(request: NextRequest) {
  const data = readTickets();
  const { searchParams } = request.nextUrl;
  const submittedBy = searchParams.get('submittedBy');

  let tickets: Ticket[] = data.tickets;

  if (submittedBy) {
    const lower = submittedBy.toLowerCase();
    tickets = tickets.filter(
      (t) => t.submittedBy.toLowerCase() === lower
    );
  }

  return NextResponse.json({ tickets });
}

export async function POST(request: NextRequest) {
  let body: {
    title: string;
    description: string;
    submittedBy: string;
    priority?: TicketPriority;
    category?: TicketCategory;
    ticketType?: TicketType;
    team?: string;
    assignee?: string;
    dueDate?: string;
    subCategory?: string;
    resolution?: string;
    extRefId?: string;
    isEscalation?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!body.title || !body.description || !body.submittedBy) {
    return NextResponse.json(
      { error: 'title, description, and submittedBy are required' },
      { status: 400 }
    );
  }
  if (body.priority !== undefined && !VALID_PRIORITIES.includes(body.priority)) {
    return NextResponse.json({ error: 'Invalid priority value' }, { status: 400 });
  }
  if (body.category !== undefined && !VALID_CATEGORIES.includes(body.category)) {
    return NextResponse.json({ error: 'Invalid category value' }, { status: 400 });
  }
  if (body.ticketType !== undefined && !VALID_TICKET_TYPES.includes(body.ticketType)) {
    return NextResponse.json({ error: 'Invalid ticketType value' }, { status: 400 });
  }

  const data = readTickets();
  const now = new Date().toISOString();

  const newTicket: Ticket = {
    id: crypto.randomUUID(),
    ticketNumber: data.nextTicketNumber,
    title: body.title,
    description: body.description,
    submittedBy: body.submittedBy,
    status: 'open',
    priority: body.priority ?? 'medium',
    category: body.category ?? 'other',
    createdAt: now,
    updatedAt: now,
    ...(body.ticketType !== undefined ? { ticketType: body.ticketType } : {}),
    ...(body.team !== undefined ? { team: body.team } : {}),
    ...(body.assignee !== undefined ? { assignee: body.assignee } : {}),
    ...(body.dueDate !== undefined ? { dueDate: body.dueDate } : {}),
    ...(body.subCategory !== undefined ? { subCategory: body.subCategory } : {}),
    ...(body.resolution !== undefined ? { resolution: body.resolution } : {}),
    ...(body.extRefId !== undefined ? { extRefId: body.extRefId } : {}),
    ...(body.isEscalation !== undefined ? { isEscalation: body.isEscalation } : {}),
  };

  data.tickets.push(newTicket);
  data.nextTicketNumber += 1;

  writeTickets(data);

  return NextResponse.json(newTicket, { status: 201 });
}
