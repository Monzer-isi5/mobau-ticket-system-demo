import { TicketStatus } from '@/types/ticket';

interface StatusBadgeProps {
  status: TicketStatus;
}

const statusConfig: Record<TicketStatus, { label: string; className: string }> = {
  open: {
    label: 'Open',
    className: 'bg-gray-100 text-gray-700',
  },
  assigned: {
    label: 'Assigned',
    className: 'bg-blue-100 text-blue-700',
  },
  'in-progress': {
    label: 'In Progress',
    className: 'bg-yellow-100 text-yellow-700',
  },
  'waiting-on-external': {
    label: 'Waiting on External',
    className: 'bg-orange-100 text-orange-700',
  },
  resolved: {
    label: 'Resolved',
    className: 'bg-green-100 text-green-700',
  },
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status] ?? { label: status, className: 'bg-gray-100 text-gray-700' };
  const { label, className } = config;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${className}`}
    >
      {label}
    </span>
  );
}
