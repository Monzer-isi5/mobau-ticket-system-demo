'use client';

import { useState, useEffect } from 'react';
import MyTickets from '@/components/MyTickets';

const NAME_KEY = 'it-helpdesk-employee-name';

export default function Home() {
  const [employeeName, setEmployeeName] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(NAME_KEY);
    if (saved) setEmployeeName(saved);
    setHydrated(true);
  }, []);

  function handleStart(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (trimmed) {
      localStorage.setItem(NAME_KEY, trimmed);
      setEmployeeName(trimmed);
    }
  }

  function handleChangeName() {
    localStorage.removeItem(NAME_KEY);
    setEmployeeName(null);
    setNameInput('');
  }

  if (!hydrated) return <div className="min-h-screen bg-gray-50" />;

  if (!employeeName) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">IT Helpdesk</h1>
            <p className="mt-2 text-sm text-gray-500">Internal support portal</p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <form onSubmit={handleStart} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="employee-name" className="text-sm font-medium text-gray-700">
                  Your name
                </label>
                <input
                  id="employee-name"
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="e.g. Jane Smith"
                  autoFocus
                  className="rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <button
                type="submit"
                disabled={!nameInput.trim()}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
              >
                Get Started
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">IT Helpdesk</h1>
            <p className="mt-1 text-sm text-gray-500">
              Hello, <span className="font-medium text-gray-700">{employeeName}</span>
            </p>
          </div>
          <button
            onClick={handleChangeName}
            className="text-sm text-gray-500 underline hover:text-gray-700"
          >
            Not you?
          </button>
        </div>
        <MyTickets employeeName={employeeName} />
      </div>
    </div>
  );
}
