'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface SessionData {
  token: string;
  expiresAt: number;
}

export default function AdminGuard({ children }: { children: React.ReactNode }) {
  const [verified, setVerified] = useState(false);
  const router = useRouter();

  useEffect(() => {
    try {
      const raw = localStorage.getItem('admin_session');
      if (!raw) {
        router.replace('/admin/login');
        return;
      }
      const session = JSON.parse(raw) as SessionData;
      if (Date.now() > session.expiresAt) {
        localStorage.removeItem('admin_session');
        router.replace('/admin/login');
        return;
      }
      setVerified(true);
    } catch {
      localStorage.removeItem('admin_session');
      router.replace('/admin/login');
    }
  }, [router]);

  if (!verified) return null;
  return <>{children}</>;
}
