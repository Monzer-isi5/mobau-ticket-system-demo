'use client';

import { useState } from 'react';
import { Ticket } from '@/types/ticket';
import StatusBadge from '@/components/StatusBadge';

export default function MyTickets() {
  const [name, setName] = useState('');
  const [searchedName, setSearchedName] = useState('');
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    setErrorMessage(null);
    setIsLoading(true);
    setSearchedName(trimmed);

    try {
      const res = await fetch(
        `/api/tickets?submittedBy=${encodeURIComponent(trimmed)}`
      );

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error ?? `Request failed with status ${res.status}`);
      }

      const data = await res.json();
      setTickets(data.tickets);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Something went wrong.');
      setTickets(null);
    } finally {
      setIsLoading(false);
    }
  }

  function formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleSearch} className="flex gap-2">
        <label htmlFor="my-tickets-name" className="sr-only">Your name</label>
        <input
          id="my-tickets-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter your name"
          className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        <button
          type="submit"
          disabled={isLoading}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isLoading ? 'Searching…' : 'Search'}
        </button>
      </form>

      {errorMessage && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 border border-red-200">
          {errorMessage}
        </p>
      )}

      {tickets !== null && (
        <div className="flex flex-col gap-3">
          {tickets.length === 0 ? (
            <p className="text-sm text-gray-500">
              No tickets found for {searchedName}.
            </p>
          ) : (
            tickets.map((ticket) => (
              <div
                key={ticket.id}
                className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-gray-900">
                    #{ticket.ticketNumber} {ticket.title}
                  </p>
                  <StatusBadge status={ticket.status} />
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  Submitted {formatDate(ticket.createdAt)}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
