import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import crypto from 'crypto';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function generateVisitorCode(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `VC${timestamp}${random}`.slice(0, 16);
}

export function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    booked: '已预约',
    cancelled: '已取消',
    checked_in: '已签到',
    finished: '已完成',
    active: '有效',
    used: '已使用',
    expired: '已过期',
    revoked: '已撤销',
  };
  return labels[status] || status;
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    booked: 'bg-blue-100 text-blue-800',
    cancelled: 'bg-gray-100 text-gray-800',
    checked_in: 'bg-green-100 text-green-800',
    finished: 'bg-purple-100 text-purple-800',
    active: 'bg-green-100 text-green-800',
    used: 'bg-gray-100 text-gray-800',
    expired: 'bg-red-100 text-red-800',
    revoked: 'bg-orange-100 text-orange-800',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
}
