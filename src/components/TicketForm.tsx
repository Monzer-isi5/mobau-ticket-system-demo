'use client';

import { useState } from 'react';
import type { TicketPriority, TicketCategory, TicketType } from '@/types/ticket';

interface FormState {
  name: string;
  title: string;
  description: string;
  priority: TicketPriority;
  category: TicketCategory;
  ticketType: TicketType;
  subCategory: string;
  extRefId: string;
  team: string;
  assignee: string;
}

interface TicketFormProps {
  defaultName?: string;
  nameReadOnly?: boolean;
  onSuccess?: () => void;
}

export default function TicketForm({ defaultName = '', nameReadOnly = false, onSuccess }: TicketFormProps) {
  const [form, setForm] = useState<FormState>({
    name: defaultName,
    title: '',
    description: '',
    priority: 'medium',
    category: 'other',
    ticketType: 'request',
    subCategory: '',
    extRefId: '',
    team: '',
    assignee: '',
  });
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSuccessMessage(null);
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submittedBy: form.name,
          title: form.title,
          description: form.description,
          priority: form.priority,
          category: form.category,
          ticketType: form.ticketType,
          ...(form.subCategory.trim() ? { subCategory: form.subCategory.trim() } : {}),
          ...(form.extRefId.trim() ? { extRefId: form.extRefId.trim() } : {}),
          ...(form.team.trim() ? { team: form.team.trim() } : {}),
          ...(form.assignee.trim() ? { assignee: form.assignee.trim() } : {}),
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error ?? `Request failed with status ${res.status}`);
      }

      const ticket = await res.json();
      setSuccessMessage(`Ticket #${ticket.ticketNumber} submitted successfully!`);
      setForm({ name: defaultName, title: '', description: '', priority: 'medium', category: 'other', ticketType: 'request', subCategory: '', extRefId: '', team: '', assignee: '' });
      onSuccess?.();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setIsSubmitting(false);
    }
  }

  const fieldClass = 'rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';
  const selectClass = `${fieldClass} bg-white`;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Name */}
      <div className="flex flex-col gap-1">
        <label htmlFor="name" className="text-sm font-medium text-gray-700">Name</label>
        <input
          id="name"
          name="name"
          type="text"
          required
          readOnly={nameReadOnly}
          value={form.name}
          onChange={handleChange}
          placeholder="Your name"
          className={`${fieldClass} ${nameReadOnly ? 'bg-gray-50 text-gray-500 cursor-default' : ''}`}
        />
      </div>

      {/* Title */}
      <div className="flex flex-col gap-1">
        <label htmlFor="title" className="text-sm font-medium text-gray-700">Title</label>
        <input
          id="title"
          name="title"
          type="text"
          required
          value={form.title}
          onChange={handleChange}
          placeholder="Brief summary of the issue"
          className={fieldClass}
        />
      </div>

      {/* Description */}
      <div className="flex flex-col gap-1">
        <label htmlFor="description" className="text-sm font-medium text-gray-700">Description</label>
        <textarea
          id="description"
          name="description"
          required
          rows={4}
          value={form.description}
          onChange={handleChange}
          placeholder="Describe the issue in detail"
          className={`${fieldClass} resize-none`}
        />
      </div>

      {/* Ticket Type */}
      <div className="flex flex-col gap-1">
        <label htmlFor="ticketType" className="text-sm font-medium text-gray-700">Type</label>
        <select id="ticketType" name="ticketType" value={form.ticketType} onChange={handleChange} className={selectClass}>
          <option value="request">Request</option>
          <option value="incident">Incident</option>
        </select>
      </div>

      {/* Priority + Category */}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="priority" className="text-sm font-medium text-gray-700">Priority</label>
          <select id="priority" name="priority" value={form.priority} onChange={handleChange} className={selectClass}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="category" className="text-sm font-medium text-gray-700">Category</label>
          <select id="category" name="category" value={form.category} onChange={handleChange} className={selectClass}>
            <option value="hardware">Hardware</option>
            <option value="software">Software</option>
            <option value="network">Network</option>
            <option value="access">Access</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="subCategory" className="text-sm font-medium text-gray-700">Subcategory</label>
          <input
            id="subCategory"
            name="subCategory"
            type="text"
            value={form.subCategory}
            onChange={handleChange}
            placeholder="e.g. Statistics"
            className={fieldClass}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="extRefId" className="text-sm font-medium text-gray-700">EXT-REF-ID</label>
          <input
            id="extRefId"
            name="extRefId"
            type="text"
            value={form.extRefId}
            onChange={handleChange}
            placeholder="External reference ID"
            className={fieldClass}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="team" className="text-sm font-medium text-gray-700">Team</label>
          <input
            id="team"
            name="team"
            type="text"
            value={form.team}
            onChange={handleChange}
            placeholder="e.g. Infrastructure"
            className={fieldClass}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="assignee" className="text-sm font-medium text-gray-700">Assignee</label>
          <input
            id="assignee"
            name="assignee"
            type="text"
            value={form.assignee}
            onChange={handleChange}
            placeholder="IT staff member name"
            className={fieldClass}
          />
        </div>
      </div>

      {/* Attachments (UI placeholder — upload not yet active) */}
      <div>
        <p className="mb-2 text-sm font-medium text-gray-700">Attachments</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {(['Attachment 1', 'Attachment 2', 'Attachment 3'] as const).map((label) => (
            <div
              key={label}
              className="flex flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-5 text-center"
            >
              <p className="text-xs font-medium text-gray-500">{label}</p>
              <p className="text-xs text-gray-400">Max. file size 15 MB</p>
              <div className="flex items-center gap-1 text-xs text-gray-400">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                </svg>
                Attach file
              </div>
            </div>
          ))}
        </div>
      </div>

      {successMessage && (
        <p className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          {successMessage}
        </p>
      )}
      {errorMessage && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {errorMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
      >
        {isSubmitting ? 'Submitting…' : 'Submit Ticket'}
      </button>
    </form>
  );
}
