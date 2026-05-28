import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, logout, clearSessionCookie } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (user) {
      await logout(user.id);
    }

    clearSessionCookie();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json(
      { success: false, error: '登出失败' },
      { status: 500 }
    );
  }
}
