'use client';

import { useEffect, useState } from 'react';
import type { Ticket } from '@/types/ticket';
import TicketTable from '@/components/TicketTable';
import Modal from '@/components/Modal';
import TicketForm from '@/components/TicketForm';
import AdminGuard from '@/components/AdminGuard';

function TableSkeleton() {
  return (
    <div className="animate-pulse">
      {/* Status tabs */}
      <div className="mb-4 flex gap-1 rounded-lg bg-gray-100 p-1">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex-1 rounded-md py-1.5">
            <div className="mx-auto h-4 w-14 rounded bg-gray-200" />
          </div>
        ))}
      </div>
      {/* Search row */}
      <div className="mb-4 flex gap-2">
        <div className="h-8 flex-1 rounded-md bg-gray-200" />
        <div className="h-8 w-36 rounded-md bg-gray-200" />
        <div className="h-8 w-32 rounded-md bg-gray-200" />
      </div>
      {/* Table */}
      <div className="overflow-hidden rounded-lg border border-gray-200">
        <div className="bg-gray-50 px-4 py-3">
          <div className="flex gap-6">
            {[6, 40, 28, 16, 20, 14].map((w, i) => (
              <div key={i} className={`h-4 w-${w} rounded bg-gray-200`} />
            ))}
          </div>
        </div>
        {[...Array(5)].map((_, i) => (
          <div key={i} className="border-t border-gray-100 px-4 py-3">
            <div className="flex items-center gap-6">
              <div className="h-4 w-6 rounded bg-gray-200" />
              <div className="h-4 w-40 rounded bg-gray-200" />
              <div className="h-4 w-28 rounded bg-gray-200" />
              <div className="h-5 w-16 rounded-full bg-gray-200" />
              <div className="h-5 w-20 rounded-full bg-gray-200" />
              <div className="h-4 w-14 rounded bg-gray-200" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showNewTicket, setShowNewTicket] = useState(false);

  async function fetchTickets() {
    setError(null);
    try {
      const res = await fetch('/api/tickets');
      if (!res.ok) throw new Error(`Failed to fetch tickets (${res.status})`);
      const data: { tickets: Ticket[] } = await res.json();
      setTickets(data.tickets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tickets.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchTickets(); }, []);

  function handleUpdate(updated: Ticket) {
    setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  }

  function handleDelete(id: string) {
    setTickets((prev) => prev.filter((t) => t.id !== id));
  }

  return (
    <AdminGuard>
    <div>
      {/* Dark header band */}
      <div className="bg-slate-800">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">IT Dashboard</h1>
              <p className="mt-0.5 text-sm text-slate-400">Manage and resolve support tickets</p>
            </div>
            <button
              onClick={() => setShowNewTicket(true)}
              className="rounded-md border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/50"
            >
              + New Ticket
            </button>
          </div>

          {/* Stats bar */}
          <div className="mt-5 grid grid-cols-3 gap-3">
            {[
              { label: 'Open', count: tickets.filter((t) => t.status === 'open').length, color: 'text-red-300' },
              { label: 'In Progress', count: tickets.filter((t) => t.status === 'in-progress').length, color: 'text-yellow-300' },
              { label: 'Resolved', count: tickets.filter((t) => t.status === 'resolved').length, color: 'text-emerald-300' },
            ].map(({ label, count, color }) => (
              <div key={label} className="rounded-lg bg-white/10 px-4 py-3 text-center">
                <p className={`text-2xl font-bold ${loading ? 'text-slate-500' : color}`}>{loading ? '—' : count}</p>
                <p className="mt-0.5 text-xs text-slate-400">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Content card — slightly overlaps header */}
      <div className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:px-8">
        <div className="-mt-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          {loading ? (
            <TableSkeleton />
          ) : error ? (
            <div className="py-8 text-center">
              <p className="text-sm text-red-600">{error}</p>
              <button
                onClick={fetchTickets}
                className="mt-3 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Retry
              </button>
            </div>
          ) : (
            <TicketTable
              tickets={tickets}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
            />
          )}
        </div>
      </div>

      {showNewTicket && (
        <Modal title="New Ticket" onClose={() => setShowNewTicket(false)}>
          <TicketForm
            onSuccess={() => {
              setShowNewTicket(false);
              fetchTickets();
            }}
          />
        </Modal>
      )}
    </div>
    </AdminGuard>
  );
}
