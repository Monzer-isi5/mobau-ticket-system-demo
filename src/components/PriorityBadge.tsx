import type { TicketPriority } from '@/types/ticket';

const config: Record<TicketPriority, { label: string; className: string }> = {
  critical: { label: 'Critical', className: 'bg-red-100 text-red-700' },
  high:     { label: 'High',     className: 'bg-orange-100 text-orange-700' },
  medium:   { label: 'Medium',   className: 'bg-blue-100 text-blue-700' },
  low:      { label: 'Low',      className: 'bg-gray-100 text-gray-600' },
};

export default function PriorityBadge({ priority }: { priority: TicketPriority }) {
  const { label, className } = config[priority] ?? config.medium;
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${className}`}>
      {label}
    </span>
  );
}
