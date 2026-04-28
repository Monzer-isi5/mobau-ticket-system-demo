'use client';

import { useState } from 'react';
import type { Ticket, TicketStatus, TicketCategory } from '@/types/ticket';
import StatusBadge from '@/components/StatusBadge';
import PriorityBadge from '@/components/PriorityBadge';
import TicketDetail from '@/components/TicketDetail';
import Modal from '@/components/Modal';
import { timeAgo } from '@/lib/timeAgo';

interface TicketTableProps {
  tickets: Ticket[];
  onUpdate: (updated: Ticket) => void;
  onDelete: (id: string) => void;
  onNewTicket: () => void;
}

type FilterTab = 'all' | TicketStatus;
type SortOrder = 'newest' | 'oldest' | 'priority';

const STATUS_TABS: { label: string; value: FilterTab }[] = [
  { label: 'All', value: 'all' },
  { label: 'Open', value: 'open' },
  { label: 'In Progress', value: 'in-progress' },
  { label: 'Resolved', value: 'resolved' },
];

const PRIORITY_ORDER: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 };

export default function TicketTable({ tickets, onUpdate, onDelete, onNewTicket }: TicketTableProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [categoryFilter, setCategoryFilter] = useState<TicketCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [activeTicket, setActiveTicket] = useState<Ticket | null>(null);

  const statusCounts: Record<FilterTab, number> = {
    all: tickets.length,
    open: tickets.filter((t) => t.status === 'open').length,
    'in-progress': tickets.filter((t) => t.status === 'in-progress').length,
    resolved: tickets.filter((t) => t.status === 'resolved').length,
  };

  const filtered = tickets
    .filter((t) => activeTab === 'all' || t.status === activeTab)
    .filter((t) => categoryFilter === 'all' || t.category === categoryFilter)
    .filter((t) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.submittedBy.toLowerCase().includes(q) ||
        String(t.ticketNumber).includes(q)
      );
    })
    .sort((a, b) => {
      if (sortOrder === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (sortOrder === 'priority') {
        return (PRIORITY_ORDER[b.priority ?? 'medium'] ?? 2) - (PRIORITY_ORDER[a.priority ?? 'medium'] ?? 2);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  function handleUpdate(updated: Ticket) {
    onUpdate(updated);
    setActiveTicket(updated);
  }

  function handleDelete() {
    if (activeTicket) {
      onDelete(activeTicket.id);
      setActiveTicket(null);
    }
  }

  return (
    <div>
      {/* Status filter tabs */}
      <div role="tablist" className="mb-4 flex gap-1 rounded-lg bg-gray-100 p-1">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            role="tab"
            aria-selected={activeTab === tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              activeTab === tab.value
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
            {statusCounts[tab.value] > 0 && (
              <span className={`ml-1.5 text-xs ${activeTab === tab.value ? 'text-gray-500' : 'text-gray-400'}`}>
                ({statusCounts[tab.value]})
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Search + filters row */}
      <div className="mb-4 flex flex-wrap gap-2">
        <input
          type="search"
          aria-label="Search tickets"
          placeholder="Search by title, name, or #…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as TicketCategory | 'all')}
          className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="all">All categories</option>
          <option value="hardware">Hardware</option>
          <option value="software">Software</option>
          <option value="network">Network</option>
          <option value="access">Access</option>
          <option value="other">Other</option>
        </select>
        <select
          aria-label="Sort order"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as SortOrder)}
          className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="priority">By priority</option>
        </select>
        <button
          onClick={onNewTicket}
          className="rounded-md bg-blue-600 px-4 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
        >
          + New Ticket
        </button>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500">No tickets found.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-600">#</th>
                <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-600">Title</th>
                <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-600">Submitted By</th>
                <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-600">Priority</th>
                <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-600">Status</th>
                <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-600">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {filtered.map((ticket) => (
                <tr
                  key={ticket.id}
                  onClick={() => setActiveTicket(ticket)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveTicket(ticket);
                    }
                  }}
                  className="cursor-pointer transition-colors hover:bg-gray-50"
                >
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-gray-500">
                    {ticket.ticketNumber}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">{ticket.title}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-600">{ticket.submittedBy}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <PriorityBadge priority={ticket.priority ?? 'medium'} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <StatusBadge status={ticket.status} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-500">
                    <span title={new Date(ticket.createdAt).toLocaleString()}>
                      {timeAgo(ticket.createdAt)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Ticket detail modal */}
      {activeTicket && (
        <Modal
          title={`Ticket #${activeTicket.ticketNumber} — ${activeTicket.title}`}
          onClose={() => setActiveTicket(null)}
        >
          <TicketDetail
            key={activeTicket.id}
            ticket={activeTicket}
            onUpdate={handleUpdate}
            onDelete={handleDelete}
          />
        </Modal>
      )}
    </div>
  );
}
