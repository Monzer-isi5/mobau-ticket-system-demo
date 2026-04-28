export type TicketStatus = 'open' | 'in-progress' | 'resolved';
export type TicketPriority = 'low' | 'medium' | 'high' | 'critical';
export type TicketCategory = 'hardware' | 'software' | 'network' | 'access' | 'other';

export interface Ticket {
  id: string;
  ticketNumber: number;
  title: string;
  description: string;
  submittedBy: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: TicketCategory;
  createdAt: string;
  updatedAt: string;
  notes?: string;
}

export interface TicketsData {
  nextTicketNumber: number;
  tickets: Ticket[];
}
