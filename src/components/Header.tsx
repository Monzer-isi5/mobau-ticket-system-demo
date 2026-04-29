'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const isAdminArea = pathname.startsWith('/admin') && pathname !== '/admin/login';

  function handleLogout() {
    localStorage.removeItem('admin_session');
    router.push('/admin/login');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white shadow-sm">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-between">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-600">
              <span className="text-xs font-bold text-white">IT</span>
            </div>
            <span className="text-base font-semibold text-gray-900">Helpdesk</span>
          </div>

          {/* Nav + Logout */}
          <div className="flex items-center gap-1">
            <nav className="flex gap-1">
              <Link
                href="/"
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  pathname === '/'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                Employee Portal
              </Link>
              <Link
                href="/admin"
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  pathname === '/admin'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                IT Admin
              </Link>
            </nav>
            {isAdminArea && (
              <button
                onClick={handleLogout}
                className="ml-3 rounded-md border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900"
              >
                Logout
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
