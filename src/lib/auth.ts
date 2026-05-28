import { prisma } from './db';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { UserRole } from '@prisma/client';

const SESSION_COOKIE_NAME = 'session_token';
const SESSION_DURATION = 24 * 60 * 60 * 1000;

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 10;
  return bcrypt.hash(password, saltRounds);
}

export async function createSession(userId: string): Promise<string> {
  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_DURATION);

  const existingSession = await prisma.audit_log.findFirst({
    where: {
      user_id: userId,
      action: 'LOGIN',
    },
    orderBy: { created_at: 'desc' },
  });

  return token;
}

export async function getCurrentUser() {
  const cookieStore = cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME);
  
  if (!sessionToken) {
    return null;
  }

  const parts = sessionToken.value.split(':');
  if (parts.length !== 2) {
    return null;
  }

  const userId = parts[0];
  const user = await prisma.user_account.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      name: true,
      role: true,
      email: true,
      department: true,
    },
  });

  return user;
}

export async function login(username: string, password: string) {
  const user = await prisma.user_account.findUnique({
    where: { username },
  });

  if (!user) {
    return { success: false, error: '用户名或密码错误' };
  }

  const isValid = await verifyPassword(password, user.password_hash);
  if (!isValid) {
    return { success: false, error: '用户名或密码错误' };
  }

  await prisma.audit_log.create({
    data: {
      user_id: user.id,
      action: 'LOGIN',
      resource_type: 'auth',
      details: `用户 ${user.name} 登录成功`,
    },
  });

  const sessionToken = `${user.id}:${crypto.randomUUID()}`;
  
  return {
    success: true,
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      email: user.email,
      department: user.department,
    },
    sessionToken,
  };
}

export async function logout(userId: string) {
  await prisma.audit_log.create({
    data: {
      user_id: userId,
      action: 'LOGOUT',
      resource_type: 'auth',
      details: `用户登出`,
    },
  });

  return { success: true };
}

export function setSessionCookie(sessionToken: string) {
  cookies().set(SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_DURATION / 1000,
    path: '/',
    sameSite: 'lax',
  });
}

export function clearSessionCookie() {
  cookies().delete(SESSION_COOKIE_NAME);
}

export function hasPermission(userRole: UserRole, requiredRoles: UserRole[]): boolean {
  return requiredRoles.includes(userRole);
}

export const ROLES = {
  EMPLOYEE: [UserRole.employee, UserRole.admin, UserRole.security],
  ADMIN: [UserRole.admin],
  SECURITY: [UserRole.security, UserRole.admin],
};
