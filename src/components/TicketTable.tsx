'use client';

import React, { useState } from 'react';
import type { Ticket, TicketStatus } from '@/types/ticket';
import StatusBadge from '@/components/StatusBadge';
import TicketDetail from '@/components/TicketDetail';

interface TicketTableProps {
  tickets: Ticket[];
  onUpdate: (updated: Ticket) => void;
}

type FilterTab = 'all' | TicketStatus;

const TABS: { label: string; value: FilterTab }[] = [
  { label: 'All', value: 'all' },
  { label: 'Open', value: 'open' },
  { label: 'In Progress', value: 'in-progress' },
  { label: 'Resolved', value: 'resolved' },
];

export default function TicketTable({ tickets, onUpdate }: TicketTableProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered =
    activeTab === 'all' ? tickets : tickets.filter((t) => t.status === activeTab);

  function handleRowClick(id: string) {
    setExpandedId((prev) => (prev === id ? null : id));
  }

  function handleUpdate(updated: Ticket) {
    onUpdate(updated);
    // If the updated ticket no longer matches the active filter, collapse it
    if (activeTab !== 'all' && updated.status !== activeTab) {
      setExpandedId(null);
    }
  }

  return (
    <div>
      {/* Filter tabs */}
      <div role="tablist" className="mb-4 flex gap-1 border-b border-gray-200">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            role="tab"
            aria-selected={activeTab === tab.value}
            onClick={() => {
              setActiveTab(tab.value);
              setExpandedId(null);
            }}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.value
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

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
                <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-600">Status</th>
                <th scope="col" className="px-4 py-3 text-left font-semibold text-gray-600">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {filtered.map((ticket) => {
                const isExpanded = expandedId === ticket.id;
                const formattedDate = new Date(ticket.createdAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                });
                return (
                  <React.Fragment key={ticket.id}>
                    <tr
                      onClick={() => handleRowClick(ticket.id)}
                      role="button"
                      tabIndex={0}
                      aria-expanded={isExpanded}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleRowClick(ticket.id);
                        }
                      }}
                      className={`cursor-pointer transition-colors hover:bg-gray-50 ${
                        isExpanded ? 'bg-blue-50 hover:bg-blue-50' : ''
                      }`}
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-gray-500">
                        {ticket.ticketNumber}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-900">{ticket.title}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                        {ticket.submittedBy}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge status={ticket.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-500">{formattedDate}</td>
                    </tr>
                    {isExpanded && (
                      <tr>
                        <td colSpan={5} className="bg-gray-50 px-4 py-4">
                          <TicketDetail key={ticket.id} ticket={ticket} onUpdate={handleUpdate} />
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
