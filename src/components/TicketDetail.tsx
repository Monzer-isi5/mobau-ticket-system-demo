'use client';

import { useState } from 'react';
import type { Ticket, TicketStatus } from '@/types/ticket';

interface TicketDetailProps {
  ticket: Ticket;
  onUpdate: (updated: Ticket) => void;
}

export default function TicketDetail({ ticket, onUpdate }: TicketDetailProps) {
  const [status, setStatus] = useState<TicketStatus>(ticket.status);
  const [notes, setNotes] = useState<string>(ticket.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/tickets/${ticket.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, notes }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error ?? `Request failed with status ${res.status}`);
      }
      const updatedTicket: Ticket = await res.json();
      onUpdate(updatedTicket);
      setMessage({ type: 'success', text: 'Ticket saved successfully.' });
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to save ticket.' });
    } finally {
      setSaving(false);
    }
  }

  const formattedDate = new Date(ticket.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
      {/* Ticket metadata */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="text-sm font-medium text-gray-500">Ticket #{ticket.ticketNumber}</span>
          <h3 className="mt-0.5 text-lg font-semibold text-gray-900">{ticket.title}</h3>
        </div>
        <div className="text-right text-sm text-gray-500">
          <div>Submitted by <span className="font-medium text-gray-700">{ticket.submittedBy}</span></div>
          <div>{formattedDate}</div>
        </div>
      </div>

      {/* Description */}
      <div className="mb-5 rounded-md bg-gray-50 p-4">
        <p className="text-sm leading-relaxed text-gray-700">{ticket.description}</p>
      </div>

      {/* Status */}
      <div className="mb-4">
        <label htmlFor={`status-${ticket.id}`} className="mb-1 block text-sm font-medium text-gray-700">
          Status
        </label>
        <select
          id={`status-${ticket.id}`}
          value={status}
          onChange={(e) => setStatus(e.target.value as TicketStatus)}
          className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="open">Open</option>
          <option value="in-progress">In Progress</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      {/* Notes */}
      <div className="mb-5">
        <label htmlFor={`notes-${ticket.id}`} className="mb-1 block text-sm font-medium text-gray-700">
          Internal Notes
        </label>
        <textarea
          id={`notes-${ticket.id}`}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={4}
          placeholder="Add internal notes visible only to IT staff..."
          className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3">
        <button
          onClick={handleSave}
          disabled={saving || (status === ticket.status && notes === (ticket.notes ?? ''))}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save'}
        </button>

        {message && (
          <p
            role={message.type === 'success' ? 'status' : 'alert'}
            className={`text-sm font-medium ${
              message.type === 'success' ? 'text-green-600' : 'text-red-600'
            }`}
          >
            {message.text}
          </p>
        )}
      </div>
    </div>
  );
}
