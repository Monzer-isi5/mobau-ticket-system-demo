import { NextRequest, NextResponse } from 'next/server';
import { readAdmins, verifyPassword, createToken, getAuthSecret } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as { username?: string; password?: string };
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const { admins } = readAdmins();
    const admin = admins.find((a) => a.username === username);

    if (!admin) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const valid = await verifyPassword(password, admin.hash, admin.salt);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const secret = getAuthSecret();
    const { token, expiresAt } = createToken(username, secret);
    return NextResponse.json({ token, expiresAt });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
