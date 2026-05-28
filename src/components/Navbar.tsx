'use client';

import { User } from '@prisma/client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Building2,
  CalendarCheck,
  ClipboardList,
  LogOut,
  ShieldCheck,
  User as UserIcon,
  Menu,
  X,
} from 'lucide-react';

interface NavbarProps {
  user: {
    id: string;
    name: string;
    role: string;
    department?: string | null;
  } | null;
}

const roleLabels: Record<string, string> = {
  employee: '员工',
  admin: '管理员',
  security: '安保/前台',
};

export function Navbar({ user }: NavbarProps) {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  };

  if (!user) return null;

  const isAdmin = user.role === 'admin';
  const isSecurity = user.role === 'security';
  const isEmployee = user.role === 'employee';

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Building2 className="h-8 w-8 text-blue-600" />
            <span className="ml-2 text-xl font-semibold text-gray-900">
              会议室预订系统
            </span>
          </div>

          <div className="hidden md:flex items-center space-x-4">
            {isEmployee && (
              <>
                <button
                  onClick={() => router.push('/rooms')}
                  className="flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  <Building2 className="h-4 w-4 mr-2" />
                  会议室列表
                </button>
                <button
                  onClick={() => router.push('/bookings')}
                  className="flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  <CalendarCheck className="h-4 w-4 mr-2" />
                  我的预约
                </button>
              </>
            )}

            {isSecurity && (
              <button
                onClick={() => router.push('/security')}
                className="flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                <ShieldCheck className="h-4 w-4 mr-2" />
                访客核验
              </button>
            )}

            {isAdmin && (
              <>
                <button
                  onClick={() => router.push('/rooms')}
                  className="flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  <Building2 className="h-4 w-4 mr-2" />
                  会议室列表
                </button>
                <button
                  onClick={() => router.push('/bookings')}
                  className="flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  <CalendarCheck className="h-4 w-4 mr-2" />
                  我的预约
                </button>
                <button
                  onClick={() => router.push('/security')}
                  className="flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  <ShieldCheck className="h-4 w-4 mr-2" />
                  访客核验
                </button>
                <button
                  onClick={() => router.push('/admin')}
                  className="flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  <ClipboardList className="h-4 w-4 mr-2" />
                  管理后台
                </button>
              </>
            )}

            <div className="flex items-center ml-6 pl-6 border-l border-gray-200">
              <div className="flex items-center mr-4">
                <UserIcon className="h-5 w-5 text-gray-500 mr-2" />
                <div className="text-sm">
                  <div className="font-medium text-gray-900">{user.name}</div>
                  <div className="text-gray-500">
                    {roleLabels[user.role]}
                    {user.department && ` · ${user.department}`}
                  </div>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center px-3 py-2 rounded-md text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4 mr-2" />
                退出
              </button>
            </div>
          </div>

          <div className="md:hidden flex items-center">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-md text-gray-500 hover:text-gray-700 hover:bg-gray-100"
            >
              {mobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-gray-200 bg-white">
          <div className="px-4 py-3 space-y-1">
            {isEmployee && (
              <>
                <button
                  onClick={() => {
                    router.push('/rooms');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  <Building2 className="h-4 w-4 mr-2" />
                  会议室列表
                </button>
                <button
                  onClick={() => {
                    router.push('/bookings');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  <CalendarCheck className="h-4 w-4 mr-2" />
                  我的预约
                </button>
              </>
            )}

            {isSecurity && (
              <button
                onClick={() => {
                  router.push('/security');
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                <ShieldCheck className="h-4 w-4 mr-2" />
                访客核验
              </button>
            )}

            {isAdmin && (
              <>
                <button
                  onClick={() => {
                    router.push('/rooms');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  <Building2 className="h-4 w-4 mr-2" />
                  会议室列表
                </button>
                <button
                  onClick={() => {
                    router.push('/bookings');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  <CalendarCheck className="h-4 w-4 mr-2" />
                  我的预约
                </button>
                <button
                  onClick={() => {
                    router.push('/security');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  <ShieldCheck className="h-4 w-4 mr-2" />
                  访客核验
                </button>
                <button
                  onClick={() => {
                    router.push('/admin');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  <ClipboardList className="h-4 w-4 mr-2" />
                  管理后台
                </button>
              </>
            )}

            <div className="pt-3 mt-3 border-t border-gray-200">
              <div className="flex items-center px-3 py-2 text-sm">
                <UserIcon className="h-4 w-4 text-gray-500 mr-2" />
                <span className="font-medium text-gray-900">
                  {user.name} ({roleLabels[user.role]})
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center px-3 py-2 rounded-md text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4 mr-2" />
                退出登录
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
