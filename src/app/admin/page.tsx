'use client';

import { useEffect, useState } from 'react';
import type { Ticket } from '@/types/ticket';
import TicketTable from '@/components/TicketTable';
import Modal from '@/components/Modal';
import TicketForm from '@/components/TicketForm';

export default function AdminPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showNewTicket, setShowNewTicket] = useState(false);

  async function fetchTickets() {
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
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">IT Dashboard</h1>
          <p className="mt-1 text-base text-gray-500">Manage support tickets</p>
        </div>

        {/* Content */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          {loading ? (
            <p className="py-8 text-center text-sm text-gray-500">Loading tickets...</p>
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
              onNewTicket={() => setShowNewTicket(true)}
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
  );
}
