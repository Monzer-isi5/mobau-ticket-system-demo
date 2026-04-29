'use client';

import { useState } from 'react';
import type { Ticket, TicketStatus, TicketPriority, TicketCategory, TicketType, TicketComment } from '@/types/ticket';
import PriorityBadge from '@/components/PriorityBadge';
import ConfirmDialog from '@/components/ConfirmDialog';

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
  const [ticketType, setTicketType] = useState<TicketType | ''>(ticket.ticketType ?? '');
  const [team, setTeam] = useState<string>(ticket.team ?? '');
  const [assignee, setAssignee] = useState<string>(ticket.assignee ?? '');
  const [dueDate, setDueDate] = useState<string>(ticket.dueDate ?? '');
  const [subCategory, setSubCategory] = useState<string>(ticket.subCategory ?? '');
  const [resolution, setResolution] = useState<string>(ticket.resolution ?? '');
  const [extRefId, setExtRefId] = useState<string>(ticket.extRefId ?? '');
  const [isEscalation, setIsEscalation] = useState<boolean>(ticket.isEscalation ?? false);
  const [notes, setNotes] = useState<string>(ticket.notes ?? '');
  const [comments, setComments] = useState<TicketComment[]>(ticket.comments ?? []);
  const [commentText, setCommentText] = useState('');
  const [commentAuthor, setCommentAuthor] = useState('');
  const [addingComment, setAddingComment] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const unchanged =
    status === ticket.status &&
    priority === (ticket.priority ?? 'medium') &&
    category === (ticket.category ?? 'other') &&
    ticketType === (ticket.ticketType ?? '') &&
    team === (ticket.team ?? '') &&
    assignee === (ticket.assignee ?? '') &&
    dueDate === (ticket.dueDate ?? '') &&
    subCategory === (ticket.subCategory ?? '') &&
    resolution === (ticket.resolution ?? '') &&
    extRefId === (ticket.extRefId ?? '') &&
    isEscalation === (ticket.isEscalation ?? false) &&
    notes === (ticket.notes ?? '');

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/tickets/${ticket.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          priority,
          category,
          notes,
          ...(ticketType !== '' ? { ticketType } : {}),
          ...(team.trim() !== '' ? { team: team.trim() } : { team: '' }),
          ...(assignee.trim() !== '' ? { assignee: assignee.trim() } : { assignee: '' }),
          ...(dueDate !== '' ? { dueDate } : { dueDate: '' }),
          subCategory: subCategory.trim(),
          resolution: resolution.trim(),
          extRefId: extRefId.trim(),
          isEscalation,
        }),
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
      setShowDeleteConfirm(false);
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
            <option value="assigned">Assigned</option>
            <option value="in-progress">In Progress</option>
            <option value="waiting-on-external">Waiting on External</option>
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

      {/* Ticket Type / Team / Assignee / Due Date */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`ticketType-${ticket.id}`} className="mb-1 block text-sm font-medium text-gray-700">Type</label>
          <select id={`ticketType-${ticket.id}`} value={ticketType} onChange={(e) => setTicketType(e.target.value as TicketType | '')} className={selectClass}>
            <option value="">— not set —</option>
            <option value="request">Request</option>
            <option value="incident">Incident</option>
          </select>
        </div>
        <div>
          <label htmlFor={`dueDate-${ticket.id}`} className="mb-1 block text-sm font-medium text-gray-700">Due Date</label>
          <input
            id={`dueDate-${ticket.id}`}
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <div>
          <label htmlFor={`team-${ticket.id}`} className="mb-1 block text-sm font-medium text-gray-700">Team</label>
          <input
            id={`team-${ticket.id}`}
            type="text"
            value={team}
            onChange={(e) => setTeam(e.target.value)}
            placeholder="e.g. Infrastructure"
            className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <div>
          <label htmlFor={`assignee-${ticket.id}`} className="mb-1 block text-sm font-medium text-gray-700">Assignee</label>
          <input
            id={`assignee-${ticket.id}`}
            type="text"
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
            placeholder="IT staff member name"
            className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Subcategory + EXT-REF-ID */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`subCategory-${ticket.id}`} className="mb-1 block text-sm font-medium text-gray-700">Subcategory</label>
          <input
            id={`subCategory-${ticket.id}`}
            type="text"
            value={subCategory}
            onChange={(e) => setSubCategory(e.target.value)}
            placeholder="e.g. Statistics"
            className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <div>
          <label htmlFor={`extRefId-${ticket.id}`} className="mb-1 block text-sm font-medium text-gray-700">EXT-REF-ID</label>
          <input
            id={`extRefId-${ticket.id}`}
            type="text"
            value={extRefId}
            onChange={(e) => setExtRefId(e.target.value)}
            placeholder="External reference ID"
            className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Escalation checkbox */}
      <div className="flex items-center gap-2">
        <input
          id={`escalation-${ticket.id}`}
          type="checkbox"
          checked={isEscalation}
          onChange={(e) => setIsEscalation(e.target.checked)}
          className="h-4 w-4 rounded border-gray-300 text-red-600 focus:ring-red-500"
        />
        <label htmlFor={`escalation-${ticket.id}`} className="text-sm font-medium text-gray-700">
          Escalation
        </label>
        {isEscalation && (
          <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">Escalated</span>
        )}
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
          rows={3}
          placeholder="Add internal notes visible only to IT staff..."
          className="block w-full resize-none rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      {/* Resolution */}
      <div>
        <label htmlFor={`resolution-${ticket.id}`} className="mb-1 block text-sm font-medium text-gray-700">
          Resolution / Solution
        </label>
        <textarea
          id={`resolution-${ticket.id}`}
          value={resolution}
          onChange={(e) => setResolution(e.target.value)}
          rows={3}
          placeholder="Describe how this ticket was resolved..."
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

      {/* Comment thread */}
      <div className="border-t border-gray-100 pt-4">
        <h4 className="mb-3 text-sm font-semibold text-gray-700">Comment History</h4>
        {comments.length === 0 ? (
          <p className="text-sm text-gray-400 italic">No comments yet.</p>
        ) : (
          <ul className="mb-4 flex flex-col gap-3">
            {comments.map((c) => (
              <li key={c.id} className="rounded-md border border-gray-100 bg-gray-50 px-4 py-3">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-gray-800">{c.author}</span>
                  <span className="text-xs text-gray-400" title={new Date(c.createdAt).toLocaleString()}>
                    {new Date(c.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{c.text}</p>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-col gap-2">
          <input
            type="text"
            value={commentAuthor}
            onChange={(e) => setCommentAuthor(e.target.value)}
            placeholder="Your name"
            className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <textarea
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            rows={2}
            placeholder="Add a comment…"
            className="block w-full resize-none rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <button
            onClick={async () => {
              if (!commentAuthor.trim() || !commentText.trim()) return;
              setAddingComment(true);
              try {
                const res = await fetch(`/api/tickets/${ticket.id}/comments`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ author: commentAuthor.trim(), text: commentText.trim() }),
                });
                if (!res.ok) throw new Error('Failed to add comment');
                const newComment: TicketComment = await res.json();
                setComments((prev) => [...prev, newComment]);
                setCommentText('');
              } finally {
                setAddingComment(false);
              }
            }}
            disabled={addingComment || !commentAuthor.trim() || !commentText.trim()}
            className="self-end rounded-md bg-gray-700 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {addingComment ? 'Adding…' : 'Add Comment'}
          </button>
        </div>
      </div>

      {/* Delete */}
      {onDelete && (
        <>
          <div className="border-t border-gray-100 pt-4">
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="text-sm font-medium text-red-600 hover:text-red-700"
            >
              Delete ticket
            </button>
          </div>
          {showDeleteConfirm && (
            <ConfirmDialog
              title="Delete ticket?"
              message="This ticket will be permanently removed and cannot be recovered."
              confirmLabel="Delete ticket"
              destructive
              loading={deleting}
              onConfirm={handleDelete}
              onCancel={() => setShowDeleteConfirm(false)}
            />
          )}
        </>
      )}
    </div>
  );
}
