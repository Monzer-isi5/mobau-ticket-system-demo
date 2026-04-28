'use client';

import { useState } from 'react';
import type { Ticket, TicketStatus, TicketPriority, TicketCategory } from '@/types/ticket';
import PriorityBadge from '@/components/PriorityBadge';

interface TicketDetailProps {
  ticket: Ticket;
  onUpdate: (updated: Ticket) => void;
  onDelete?: () => void;
}

const CATEGORY_LABELS: Record<TicketCategory, string> = {
  hardware: 'Hardware',
  software: 'Software',
  network: 'Network',
  access: 'Access',
  other: 'Other',
};

export default function TicketDetail({ ticket, onUpdate, onDelete }: TicketDetailProps) {
  const [status, setStatus] = useState<TicketStatus>(ticket.status);
  const [priority, setPriority] = useState<TicketPriority>(ticket.priority ?? 'medium');
  const [category, setCategory] = useState<TicketCategory>(ticket.category ?? 'other');
  const [notes, setNotes] = useState<string>(ticket.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const unchanged =
    status === ticket.status &&
    priority === (ticket.priority ?? 'medium') &&
    category === (ticket.category ?? 'other') &&
    notes === (ticket.notes ?? '');

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/tickets/${ticket.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, priority, category, notes }),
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

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/tickets/${ticket.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error ?? `Request failed with status ${res.status}`);
      }
      onDelete?.();
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to delete ticket.' });
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  const formattedDate = new Date(ticket.createdAt).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });

  const selectClass = 'block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

  return (
    <div className="flex flex-col gap-5">
      {/* Metadata */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <p className="text-sm font-medium text-gray-500">Ticket #{ticket.ticketNumber}</p>
            <PriorityBadge priority={ticket.priority ?? 'medium'} />
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
              {CATEGORY_LABELS[ticket.category ?? 'other']}
            </span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900">{ticket.title}</h3>
        </div>
        <div className="text-right text-sm text-gray-500">
          <div>Submitted by <span className="font-medium text-gray-700">{ticket.submittedBy}</span></div>
          <div>{formattedDate}</div>
        </div>
      </div>

      {/* Description */}
      <div className="rounded-md bg-gray-50 p-4">
        <p className="text-sm leading-relaxed text-gray-700">{ticket.description}</p>
      </div>

      {/* Status / Priority / Category */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor={`status-${ticket.id}`} className="mb-1 block text-sm font-medium text-gray-700">Status</label>
          <select id={`status-${ticket.id}`} value={status} onChange={(e) => setStatus(e.target.value as TicketStatus)} className={selectClass}>
            <option value="open">Open</option>
            <option value="in-progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
        <div>
          <label htmlFor={`priority-${ticket.id}`} className="mb-1 block text-sm font-medium text-gray-700">Priority</label>
          <select id={`priority-${ticket.id}`} value={priority} onChange={(e) => setPriority(e.target.value as TicketPriority)} className={selectClass}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>
        <div>
          <label htmlFor={`category-${ticket.id}`} className="mb-1 block text-sm font-medium text-gray-700">Category</label>
          <select id={`category-${ticket.id}`} value={category} onChange={(e) => setCategory(e.target.value as TicketCategory)} className={selectClass}>
            <option value="hardware">Hardware</option>
            <option value="software">Software</option>
            <option value="network">Network</option>
            <option value="access">Access</option>
            <option value="other">Other</option>
          </select>
        </div>
      </div>

      {/* Notes */}
      <div>
        <label htmlFor={`notes-${ticket.id}`} className="mb-1 block text-sm font-medium text-gray-700">
          Internal Notes
        </label>
        <textarea
          id={`notes-${ticket.id}`}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={4}
          placeholder="Add internal notes visible only to IT staff..."
          className="block w-full resize-none rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      {/* Save */}
      <div className="flex items-center gap-3">
        <button
          onClick={handleSave}
          disabled={saving || unchanged}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save'}
        </button>
        {message && (
          <p
            role={message.type === 'success' ? 'status' : 'alert'}
            className={`text-sm font-medium ${message.type === 'success' ? 'text-green-600' : 'text-red-600'}`}
          >
            {message.text}
          </p>
        )}
      </div>

      {/* Delete */}
      {onDelete && (
        <div className="border-t border-gray-100 pt-4">
          {!confirmDelete ? (
            <button
              onClick={() => setConfirmDelete(true)}
              className="text-sm font-medium text-red-600 hover:text-red-700"
            >
              Delete ticket
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm text-gray-600">This cannot be undone.</span>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? 'Deleting…' : 'Confirm delete'}
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
