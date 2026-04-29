'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Ticket, TicketStatus, TicketPriority, TicketCategory } from '@/types/ticket';
import StatusBadge from '@/components/StatusBadge';
import PriorityBadge from '@/components/PriorityBadge';
import TicketForm from '@/components/TicketForm';
import Modal from '@/components/Modal';
import { timeAgo } from '@/lib/timeAgo';

type Filter = 'all' | TicketStatus;

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'waiting-on-external', label: 'Waiting' },
  { value: 'resolved', label: 'Resolved' },
];

const CATEGORY_LABELS: Record<TicketCategory, string> = {
  hardware: 'Hardware',
  software: 'Software',
  network: 'Network',
  access: 'Access',
  other: 'Other',
};

const PRIORITY_BORDER: Record<TicketPriority, string> = {
  critical: 'border-l-red-500',
  high:     'border-l-orange-500',
  medium:   'border-l-blue-400',
  low:      'border-l-gray-300',
};

function TicketCardSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-gray-200 bg-white px-5 py-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-3 w-5 rounded bg-gray-200" />
          <div className="h-4 w-48 rounded bg-gray-200" />
          <div className="h-5 w-14 rounded-full bg-gray-200" />
        </div>
        <div className="flex items-center gap-3">
          <div className="h-5 w-20 rounded-full bg-gray-200" />
          <div className="h-3 w-10 rounded bg-gray-200" />
        </div>
      </div>
    </div>
  );
}

type ActiveModal = { type: 'new' } | { type: 'edit'; ticket: Ticket };

interface EditForm {
  title: string;
  description: string;
  priority: TicketPriority;
  category: TicketCategory;
}

interface MyTicketsProps {
  employeeName: string;
}

export default function MyTickets({ employeeName }: MyTicketsProps) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal | null>(null);

  const [editForm, setEditForm] = useState<EditForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const res = await fetch(`/api/tickets?submittedBy=${encodeURIComponent(employeeName)}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error ?? `Request failed with status ${res.status}`);
      }
      const data = await res.json();
      setTickets(data.tickets);
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : 'Failed to load tickets.');
    } finally {
      setLoading(false);
    }
  }, [employeeName]);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  function openEditModal(ticket: Ticket) {
    setActiveModal({ type: 'edit', ticket });
    setEditForm({
      title: ticket.title,
      description: ticket.description,
      priority: ticket.priority ?? 'medium',
      category: ticket.category ?? 'other',
    });
    setSaveMessage(null);
  }

  function closeModal() {
    setActiveModal(null);
    setEditForm(null);
    setSaveMessage(null);
  }

  async function handleReopen(ticketId: string) {
    setReopening(true);
    setSaveMessage(null);
    try {
      const res = await fetch(`/api/tickets/${ticketId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'open' }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error ?? `Request failed with status ${res.status}`);
      }
      const updated: Ticket = await res.json();
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? updated : t)));
      setActiveModal({ type: 'edit', ticket: updated });
      setSaveMessage({ type: 'success', text: 'Ticket reopened.' });
    } catch (err) {
      setSaveMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to reopen.' });
    } finally {
      setReopening(false);
    }
  }

  async function handleSaveEdit(ticketId: string) {
    if (!editForm) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      const res = await fetch(`/api/tickets/${ticketId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error ?? `Request failed with status ${res.status}`);
      }
      const updated: Ticket = await res.json();
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? updated : t)));
      setActiveModal({ type: 'edit', ticket: updated });
      setSaveMessage({ type: 'success', text: 'Ticket updated successfully.' });
    } catch (err) {
      setSaveMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to save.' });
    } finally {
      setSaving(false);
    }
  }

  const statusCounts: Record<Filter, number> = {
    all: tickets.length,
    open: tickets.filter((t) => t.status === 'open').length,
    assigned: tickets.filter((t) => t.status === 'assigned').length,
    'in-progress': tickets.filter((t) => t.status === 'in-progress').length,
    'waiting-on-external': tickets.filter((t) => t.status === 'waiting-on-external').length,
    resolved: tickets.filter((t) => t.status === 'resolved').length,
  };

  const filtered = filter === 'all' ? tickets : tickets.filter((t) => t.status === filter);

  const editTicket = activeModal?.type === 'edit' ? activeModal.ticket : null;
  const hasChanges =
    editForm !== null &&
    editTicket !== null &&
    (editForm.title !== editTicket.title ||
      editForm.description !== editTicket.description ||
      editForm.priority !== (editTicket.priority ?? 'medium') ||
      editForm.category !== (editTicket.category ?? 'other'));

  const selectClass = 'rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

  return (
    <div className="flex flex-col gap-6">
      {/* New Ticket button */}
      <div className="flex justify-end">
        <button
          onClick={() => setActiveModal({ type: 'new' })}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
        >
          + New Ticket
        </button>
      </div>

      {/* Filter tabs with counts */}
      <div role="tablist" className="flex gap-1 rounded-lg bg-gray-100 p-1">
        {FILTERS.map(({ value, label }) => (
          <button
            key={value}
            role="tab"
            aria-selected={filter === value}
            onClick={() => setFilter(value)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              filter === value
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {label}
            {statusCounts[value] > 0 && (
              <span className={`ml-1.5 text-xs ${filter === value ? 'text-gray-500' : 'text-gray-400'}`}>
                ({statusCounts[value]})
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Ticket list */}
      {loading ? (
        <ul className="flex flex-col gap-3">
          {[...Array(3)].map((_, i) => <li key={i}><TicketCardSkeleton /></li>)}
        </ul>
      ) : fetchError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3">
          <p className="text-sm text-red-700">{fetchError}</p>
          <button onClick={fetchTickets} className="mt-2 text-sm font-medium text-red-700 underline hover:text-red-800">
            Retry
          </button>
        </div>
      ) : filtered.length === 0 ? (
        tickets.length === 0 ? (
          <div className="flex flex-col items-center py-14 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100">
              <svg className="h-7 w-7 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p className="text-sm font-semibold text-gray-900">No tickets yet</p>
            <p className="mt-1 mb-5 text-sm text-gray-500">Describe your issue and we'll get on it.</p>
            <button
              onClick={() => setActiveModal({ type: 'new' })}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
            >
              Submit your first ticket
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center py-14 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100">
              <svg className="h-7 w-7 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <p className="text-sm font-semibold text-gray-900">No tickets match this filter</p>
            <p className="mt-1 text-sm text-gray-500">Try selecting a different status tab.</p>
          </div>
        )
      ) : (
        <ul className="flex flex-col gap-3">
          {filtered.map((ticket) => (
            <li key={ticket.id}>
              <button
                onClick={() => openEditModal(ticket)}
                className={`w-full rounded-xl border border-gray-200 border-l-4 ${PRIORITY_BORDER[ticket.priority ?? 'medium']} bg-white px-5 py-4 shadow-sm transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="shrink-0 text-xs font-medium text-gray-400">#{ticket.ticketNumber}</span>
                    <span className="truncate text-sm font-semibold text-gray-900">{ticket.title}</span>
                    <PriorityBadge priority={ticket.priority ?? 'medium'} />
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <StatusBadge status={ticket.status} />
                    <span
                      className="text-xs text-gray-400"
                      title={new Date(ticket.createdAt).toLocaleString()}
                    >
                      {timeAgo(ticket.createdAt)}
                    </span>
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* New Ticket modal */}
      {activeModal?.type === 'new' && (
        <Modal title="New Ticket" onClose={closeModal}>
          <TicketForm
            defaultName={employeeName}
            nameReadOnly
            onSuccess={() => { closeModal(); fetchTickets(); }}
          />
        </Modal>
      )}

      {/* Edit Ticket modal */}
      {activeModal?.type === 'edit' && editTicket && editForm && (
        <Modal title={`Edit Ticket #${editTicket.ticketNumber}`} onClose={closeModal}>
          <div className="flex flex-col gap-4">
            {/* Status + time (read-only info) */}
            <div className="flex items-center gap-3">
              <StatusBadge status={editTicket.status} />
              <PriorityBadge priority={editTicket.priority ?? 'medium'} />
              <span className="text-xs text-gray-500">
                {CATEGORY_LABELS[editTicket.category ?? 'other']}
              </span>
              <span
                className="ml-auto text-xs text-gray-400"
                title={new Date(editTicket.createdAt).toLocaleString()}
              >
                {timeAgo(editTicket.createdAt)}
              </span>
            </div>

            {/* Title */}
            <div className="flex flex-col gap-1">
              <label htmlFor="edit-title" className="text-sm font-medium text-gray-700">Title</label>
              <input
                id="edit-title"
                type="text"
                value={editForm.title}
                onChange={(e) => setEditForm((p) => p ? { ...p, title: e.target.value } : p)}
                className={selectClass}
              />
            </div>

            {/* Description */}
            <div className="flex flex-col gap-1">
              <label htmlFor="edit-description" className="text-sm font-medium text-gray-700">Description</label>
              <textarea
                id="edit-description"
                value={editForm.description}
                onChange={(e) => setEditForm((p) => p ? { ...p, description: e.target.value } : p)}
                rows={4}
                className={`${selectClass} resize-none`}
              />
            </div>

            {/* Priority + Category */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="edit-priority" className="text-sm font-medium text-gray-700">Priority</label>
                <select
                  id="edit-priority"
                  value={editForm.priority}
                  onChange={(e) => setEditForm((p) => p ? { ...p, priority: e.target.value as TicketPriority } : p)}
                  className={selectClass}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="edit-category" className="text-sm font-medium text-gray-700">Category</label>
                <select
                  id="edit-category"
                  value={editForm.category}
                  onChange={(e) => setEditForm((p) => p ? { ...p, category: e.target.value as TicketCategory } : p)}
                  className={selectClass}
                >
                  <option value="hardware">Hardware</option>
                  <option value="software">Software</option>
                  <option value="network">Network</option>
                  <option value="access">Access</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            {/* IT Notes (read-only) */}
            {editTicket.notes && (
              <div className="rounded-md border border-blue-100 bg-blue-50 px-4 py-3">
                <p className="mb-1 text-xs font-medium text-blue-700">IT Notes</p>
                <p className="text-sm text-blue-800">{editTicket.notes}</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => handleSaveEdit(editTicket.id)}
                disabled={saving || reopening || !hasChanges || !editForm.title.trim() || !editForm.description.trim()}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
              {editTicket.status === 'resolved' && (
                <button
                  onClick={() => handleReopen(editTicket.id)}
                  disabled={reopening || saving}
                  className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {reopening ? 'Reopening…' : 'Reopen ticket'}
                </button>
              )}
              {saveMessage && (
                <p
                  role={saveMessage.type === 'success' ? 'status' : 'alert'}
                  className={`text-sm font-medium ${saveMessage.type === 'success' ? 'text-green-600' : 'text-red-600'}`}
                >
                  {saveMessage.text}
                </p>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
