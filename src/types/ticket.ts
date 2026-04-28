export type TicketStatus = 'open' | 'in-progress' | 'resolved';

export interface Ticket {
  id: string;
  ticketNumber: number;
  title: string;
  description: string;
  submittedBy: string;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
  notes?: string;
}

export interface TicketsData {
  nextTicketNumber: number;
  tickets: Ticket[];
}
