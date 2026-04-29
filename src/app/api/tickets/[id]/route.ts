import { NextRequest, NextResponse } from 'next/server';
import { readTickets, writeTickets } from '@/lib/tickets';
import type { TicketStatus, TicketPriority, TicketCategory, TicketType } from '@/types/ticket';

const VALID_STATUSES: TicketStatus[] = ['open', 'assigned', 'in-progress', 'waiting-on-external', 'resolved'];
const VALID_PRIORITIES: TicketPriority[] = ['low', 'medium', 'high', 'critical'];
const VALID_CATEGORIES: TicketCategory[] = ['hardware', 'software', 'network', 'access', 'other'];
const VALID_TICKET_TYPES: TicketType[] = ['incident', 'request'];

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  let body: {
    status?: TicketStatus;
    notes?: string;
    title?: string;
    description?: string;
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

  if (body.status !== undefined && !VALID_STATUSES.includes(body.status)) {
    return NextResponse.json({ error: 'Invalid status value' }, { status: 400 });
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
  if (body.title !== undefined && (typeof body.title !== 'string' || !body.title.trim())) {
    return NextResponse.json({ error: 'Title must be a non-empty string' }, { status: 400 });
  }
  if (body.description !== undefined && (typeof body.description !== 'string' || !body.description.trim())) {
    return NextResponse.json({ error: 'Description must be a non-empty string' }, { status: 400 });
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
    ...(body.title !== undefined ? { title: body.title.trim() } : {}),
    ...(body.description !== undefined ? { description: body.description.trim() } : {}),
    ...(body.priority !== undefined ? { priority: body.priority } : {}),
    ...(body.category !== undefined ? { category: body.category } : {}),
    ...(body.ticketType !== undefined ? { ticketType: body.ticketType } : {}),
    ...(body.team !== undefined ? { team: body.team } : {}),
    ...(body.assignee !== undefined ? { assignee: body.assignee } : {}),
    ...(body.dueDate !== undefined ? { dueDate: body.dueDate } : {}),
    ...(body.subCategory !== undefined ? { subCategory: body.subCategory } : {}),
    ...(body.resolution !== undefined ? { resolution: body.resolution } : {}),
    ...(body.extRefId !== undefined ? { extRefId: body.extRefId } : {}),
    ...(body.isEscalation !== undefined ? { isEscalation: body.isEscalation } : {}),
    updatedAt: new Date().toISOString(),
  };

  data.tickets[index] = updated;
  writeTickets(data);

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const data = readTickets();
  const index = data.tickets.findIndex((t) => t.id === id);

  if (index === -1) {
    return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
  }

  data.tickets.splice(index, 1);
  writeTickets(data);

  return new NextResponse(null, { status: 204 });
}
