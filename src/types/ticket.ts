export type TicketStatus = 'open' | 'assigned' | 'in-progress' | 'waiting-on-external' | 'resolved';
export type TicketPriority = 'low' | 'medium' | 'high' | 'critical';
export type TicketCategory = 'hardware' | 'software' | 'network' | 'access' | 'other';
export type TicketType = 'incident' | 'request';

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
  ticketType?: TicketType;
  team?: string;
  assignee?: string;
  dueDate?: string;
  subCategory?: string;
  resolution?: string;
  extRefId?: string;
  isEscalation?: boolean;
  comments?: TicketComment[];
}

export interface TicketComment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface TicketsData {
  nextTicketNumber: number;
  tickets: Ticket[];
}
