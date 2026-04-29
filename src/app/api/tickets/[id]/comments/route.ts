import { NextRequest, NextResponse } from 'next/server';
import { readTickets, writeTickets } from '@/lib/tickets';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  let body: { author: string; text: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!body.author?.trim() || !body.text?.trim()) {
    return NextResponse.json({ error: 'author and text are required' }, { status: 400 });
  }

  const data = readTickets();
  const index = data.tickets.findIndex((t) => t.id === id);
  if (index === -1) {
    return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
  }

  const comment = {
    id: crypto.randomUUID(),
    author: body.author.trim(),
    text: body.text.trim(),
    createdAt: new Date().toISOString(),
  };

  const ticket = data.tickets[index];
  data.tickets[index] = {
    ...ticket,
    comments: [...(ticket.comments ?? []), comment],
    updatedAt: new Date().toISOString(),
  };
  writeTickets(data);

  return NextResponse.json(comment, { status: 201 });
}
