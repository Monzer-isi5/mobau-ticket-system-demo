'use client';

import { useState, useEffect, useRef } from 'react';
import type { Ticket, TicketStatus, TicketCategory } from '@/types/ticket';
import StatusBadge from '@/components/StatusBadge';
import PriorityBadge from '@/components/PriorityBadge';
import TicketDetail from '@/components/TicketDetail';
import Modal from '@/components/Modal';
import ConfirmDialog from '@/components/ConfirmDialog';
import { timeAgo } from '@/lib/timeAgo';

interface TicketTableProps {
  tickets: Ticket[];
  onUpdate: (updated: Ticket) => void;
  onDelete: (id: string) => void;
}

type FilterTab = 'all' | TicketStatus;
type SortOrder = 'newest' | 'oldest' | 'priority';

const STATUS_TABS: { label: string; value: FilterTab }[] = [
  { label: 'All', value: 'all' },
  { label: 'Open', value: 'open' },
  { label: 'Assigned', value: 'assigned' },
  { label: 'In Progress', value: 'in-progress' },
  { label: 'Waiting', value: 'waiting-on-external' },
  { label: 'Resolved', value: 'resolved' },
];

const PRIORITY_ORDER: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 };

export default function TicketTable({ tickets, onUpdate, onDelete }: TicketTableProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [categoryFilter, setCategoryFilter] = useState<TicketCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [activeTicket, setActiveTicket] = useState<Ticket | null>(null);

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
  const selectAllRef = useRef<HTMLInputElement>(null);

  const statusCounts: Record<FilterTab, number> = {
    all: tickets.length,
    open: tickets.filter((t) => t.status === 'open').length,
    assigned: tickets.filter((t) => t.status === 'assigned').length,
    'in-progress': tickets.filter((t) => t.status === 'in-progress').length,
    'waiting-on-external': tickets.filter((t) => t.status === 'waiting-on-external').length,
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

  // Clear selection when filters change
  useEffect(() => { setSelectedIds(new Set()); }, [activeTab, categoryFilter, search]);

  // Indeterminate checkbox state
  useEffect(() => {
    if (selectAllRef.current) {
      const some = selectedIds.size > 0 && selectedIds.size < filtered.length;
      selectAllRef.current.indeterminate = some;
    }
  }, [selectedIds.size, filtered.length]);

  function handleUpdate(updated: Ticket) {
    onUpdate(updated);
    setActiveTicket(updated);
  }

  function handleDelete() {
    if (activeTicket) {
      setSelectedIds((prev) => { const n = new Set(prev); n.delete(activeTicket.id); return n; });
      onDelete(activeTicket.id);
      setActiveTicket(null);
    }
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((t) => t.id)));
    }
  }

  function exportCSV() {
    const headers = ['#', 'Title', 'Submitted By', 'Team', 'Assignee', 'Type', 'Status', 'Priority', 'Category', 'Due Date', 'Created', 'Notes'];
    const escape = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = filtered.map((t) => [
      t.ticketNumber,
      escape(t.title),
      escape(t.submittedBy),
      escape(t.team ?? ''),
      escape(t.assignee ?? ''),
      t.ticketType ?? '',
      t.status,
      t.priority ?? 'medium',
      t.category ?? 'other',
      t.dueDate ?? '',
      new Date(t.createdAt).toLocaleDateString('en-US'),
      escape(t.notes ?? ''),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tickets-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleBulkResolve() {
    setBulkLoading(true);
    try {
      const results = await Promise.all(
        [...selectedIds].map(async (id) => {
          const res = await fetch(`/api/tickets/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'resolved' }),
          });
          return res.ok ? (res.json() as Promise<Ticket>) : null;
        })
      );
      results.forEach((t) => { if (t) onUpdate(t); });
      setSelectedIds(new Set());
    } finally {
      setBulkLoading(false);
    }
  }

  async function handleBulkDelete() {
    setBulkLoading(true);
    try {
      await Promise.all([...selectedIds].map((id) => fetch(`/api/tickets/${id}`, { method: 'DELETE' })));
      [...selectedIds].forEach((id) => onDelete(id));
      setSelectedIds(new Set());
      setShowBulkDeleteConfirm(false);
      setActiveTicket(null);
    } finally {
      setBulkLoading(false);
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
      <div className="mb-4 flex flex-wrap gap-2 items-center">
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
          onClick={exportCSV}
          disabled={filtered.length === 0}
          title="Export current view to CSV"
          className="ml-auto rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
        >
          ↓ Export CSV
        </button>
      </div>

      {/* Bulk action bar */}
      {selectedIds.size > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5">
          <span className="text-sm font-medium text-blue-700">
            {selectedIds.size} ticket{selectedIds.size > 1 ? 's' : ''} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleBulkResolve}
              disabled={bulkLoading}
              className="rounded-md bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-60 transition-colors"
            >
              Mark resolved
            </button>
            <button
              onClick={() => setShowBulkDeleteConfirm(true)}
              disabled={bulkLoading}
              className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60 transition-colors"
            >
              Delete selected
            </button>
            <button
              onClick={() => setSelectedIds(new Set())}
              className="px-2 text-sm text-blue-600 hover:text-blue-800"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Table / empty state */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center py-14 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100">
            {tickets.length === 0 ? (
              <svg className="h-7 w-7 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
            ) : (
              <svg className="h-7 w-7 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            )}
          </div>
          <p className="text-sm font-semibold text-gray-900">
            {tickets.length === 0 ? 'No tickets yet' : 'No tickets found'}
          </p>
          <p className="mt-1 text-sm text-gray-500">
            {tickets.length === 0
              ? 'Tickets submitted by employees will appear here.'
              : 'Try adjusting your search or filters.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="w-10 px-4 py-3">
                  <input
                    ref={selectAllRef}
                    type="checkbox"
                    aria-label="Select all"
                    checked={selectedIds.size === filtered.length && filtered.length > 0}
                    onChange={toggleSelectAll}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-600">#</th>
                <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-600">Title</th>
                <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-600">Submitted By</th>
                <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-600">Team</th>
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
                  aria-selected={selectedIds.has(ticket.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActiveTicket(ticket); }
                  }}
                  className={`cursor-pointer transition-colors hover:bg-gray-50 ${selectedIds.has(ticket.id) ? 'bg-blue-50 hover:bg-blue-50' : ''}`}
                >
                  <td className="w-10 px-4 py-3" onClick={(e) => { e.stopPropagation(); toggleSelect(ticket.id); }}>
                    <input
                      type="checkbox"
                      aria-label={`Select ticket ${ticket.ticketNumber}`}
                      checked={selectedIds.has(ticket.id)}
                      onChange={() => toggleSelect(ticket.id)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-gray-500">{ticket.ticketNumber}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{ticket.title}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-600">{ticket.submittedBy}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-500">{ticket.team ?? <span className="text-gray-300">—</span>}</td>
                  <td className="whitespace-nowrap px-4 py-3"><PriorityBadge priority={ticket.priority ?? 'medium'} /></td>
                  <td className="whitespace-nowrap px-4 py-3"><StatusBadge status={ticket.status} /></td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-500">
                    <span title={new Date(ticket.createdAt).toLocaleString()}>{timeAgo(ticket.createdAt)}</span>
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

      {/* Bulk delete confirmation */}
      {showBulkDeleteConfirm && (
        <ConfirmDialog
          title={`Delete ${selectedIds.size} ticket${selectedIds.size > 1 ? 's' : ''}?`}
          message="These tickets will be permanently removed and cannot be recovered."
          confirmLabel={`Delete ${selectedIds.size} ticket${selectedIds.size > 1 ? 's' : ''}`}
          destructive
          loading={bulkLoading}
          onConfirm={handleBulkDelete}
          onCancel={() => setShowBulkDeleteConfirm(false)}
        />
      )}
    </div>
  );
}
