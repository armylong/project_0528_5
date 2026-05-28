'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import {
  ClipboardList,
  Building2,
  User,
  Clock,
  Filter,
  Calendar,
  Activity,
  Eye,
} from 'lucide-react';
import {
  formatDateTime,
  formatDate,
  formatTime,
  getStatusLabel,
  getStatusColor,
} from '@/lib/utils';
import { BookingStatus } from '@prisma/client';

interface User {
  id: string;
  name: string;
  role: string;
  department: string | null;
}

interface Room {
  id: string;
  name: string;
  floor: string;
}

interface Booking {
  id: string;
  title: string;
  description: string | null;
  start_time: string;
  end_time: string;
  status: string;
  room: Room;
  user: {
    id: string;
    name: string;
    username: string;
    department: string | null;
  };
  visitors: Array<{
    id: string;
    visitor_name: string;
    visitor_phone: string;
    code_status: string;
  }>;
  checkin_logs: Array<{
    id: string;
    checkin_time: string;
    visitor?: {
      visitor_name: string;
    } | null;
  }>;
}

interface AuditLog {
  id: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  details: string | null;
  created_at: string;
  user?: {
    id: string;
    name: string;
    username: string;
    role: string;
  } | null;
}

interface Stats {
  total: number;
  byStatus: Record<string, number>;
}

export default function AdminPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [stats, setStats] = useState<Stats>({ total: 0, byStatus: {} });
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'bookings' | 'logs'>('bookings');

  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (!data.success || !data.user) {
          router.push('/');
        } else {
          if (data.user.role !== 'admin') {
            router.push('/rooms');
            return;
          }
          setUser(data.user);
        }
      })
      .catch(() => {
        router.push('/');
      });
  }, [router]);

  useEffect(() => {
    if (user) {
      if (activeTab === 'bookings') {
        fetchBookings();
      } else {
        fetchAuditLogs();
      }
    }
  }, [user, activeTab, filterStatus, filterDateFrom, filterDateTo]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filterStatus) params.set('status', filterStatus);
      if (filterDateFrom) params.set('dateFrom', filterDateFrom);
      if (filterDateTo) params.set('dateTo', filterDateTo);

      const res = await fetch(`/api/admin/bookings?${params.toString()}`);
      const data = await res.json();

      if (data.success) {
        setBookings(data.data.bookings);
        setStats(data.data.stats);
      } else {
        setError(data.error || '获取预约列表失败');
      }
    } catch (err) {
      setError('获取预约列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchAuditLogs = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/audit-logs?limit=100');
      const data = await res.json();

      if (data.success) {
        setAuditLogs(data.data.logs);
      } else {
        setError(data.error || '获取审计日志失败');
      }
    } catch (err) {
      setError('获取审计日志失败');
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  const actionLabels: Record<string, string> = {
    LOGIN: '登录',
    LOGOUT: '登出',
    CREATE_BOOKING: '创建预约',
    CANCEL_BOOKING: '取消预约',
    VERIFY_CODE_SUCCESS: '核验成功',
    VERIFY_CODE_FAILED: '核验失败',
    CHECKIN: '访客签到',
    GENERATE_VISITOR_CODE: '生成访客码',
    VIEW_ALL_BOOKINGS: '查看预约列表',
  };

  const getActionColor = (action: string) => {
    if (action.includes('SUCCESS') || action === 'CHECKIN' || action === 'CREATE_BOOKING') {
      return 'bg-green-100 text-green-700';
    }
    if (action.includes('FAILED') || action === 'CANCEL_BOOKING') {
      return 'bg-red-100 text-red-700';
    }
    return 'bg-blue-100 text-blue-700';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">管理后台</h1>
          <p className="mt-2 text-gray-600">查看所有预约记录和系统日志</p>
        </div>

        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setActiveTab('bookings')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors ${
              activeTab === 'bookings'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            <ClipboardList className="h-5 w-5" />
            预约记录
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors ${
              activeTab === 'logs'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            <Activity className="h-5 w-5" />
            审计日志
          </button>
        </div>

        {activeTab === 'bookings' && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                <div className="text-sm text-gray-500 mb-1">总预约</div>
                <div className="text-3xl font-bold text-gray-900">{stats.total}</div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                <div className="text-sm text-gray-500 mb-1">已预约</div>
                <div className="text-3xl font-bold text-blue-600">
                  {stats.byStatus[BookingStatus.booked] || 0}
                </div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                <div className="text-sm text-gray-500 mb-1">已签到</div>
                <div className="text-3xl font-bold text-green-600">
                  {stats.byStatus[BookingStatus.checked_in] || 0}
                </div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                <div className="text-sm text-gray-500 mb-1">已取消</div>
                <div className="text-3xl font-bold text-gray-500">
                  {stats.byStatus[BookingStatus.cancelled] || 0}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <Filter className="h-5 w-5 text-gray-400" />
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  >
                    <option value="">全部状态</option>
                    <option value={BookingStatus.booked}>已预约</option>
                    <option value={BookingStatus.checked_in}>已签到</option>
                    <option value={BookingStatus.finished}>已完成</option>
                    <option value={BookingStatus.cancelled}>已取消</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-gray-400" />
                  <input
                    type="date"
                    value={filterDateFrom}
                    onChange={(e) => setFilterDateFrom(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    placeholder="开始日期"
                  />
                  <span className="text-gray-500">至</span>
                  <input
                    type="date"
                    value={filterDateTo}
                    onChange={(e) => setFilterDateTo(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    placeholder="结束日期"
                  />
                </div>

                <button
                  onClick={() => {
                    setFilterStatus('');
                    setFilterDateFrom('');
                    setFilterDateTo('');
                  }}
                  className="text-sm text-blue-600 hover:text-blue-700"
                >
                  清除筛选
                </button>
              </div>
            </div>
          </>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-3 text-gray-600">加载中...</span>
          </div>
        ) : activeTab === 'bookings' ? (
          bookings.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
              <ClipboardList className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                暂无预约记录
              </h3>
              <p className="text-gray-500">
                {filterStatus || filterDateFrom || filterDateTo
                  ? '当前筛选条件下没有预约记录'
                  : '系统中还没有任何预约记录'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map((booking) => (
                <div
                  key={booking.id}
                  className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden"
                >
                  <div className="bg-gray-50 px-6 py-4 border-b border-gray-100">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          {booking.title}
                        </h3>
                        {booking.description && (
                          <p className="text-gray-500 text-sm mt-1">
                            {booking.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(booking.status)}`}
                        >
                          {getStatusLabel(booking.status)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-6 py-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                      <div className="flex items-center gap-2 text-gray-600">
                        <User className="h-4 w-4 text-gray-400" />
                        <div>
                          <div className="text-xs text-gray-500">预约人</div>
                          <div className="font-medium">{booking.user.name}</div>
                          <div className="text-sm text-gray-500">
                            {booking.user.department || '未设置部门'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Building2 className="h-4 w-4 text-gray-400" />
                        <div>
                          <div className="text-xs text-gray-500">会议室</div>
                          <div className="font-medium">{booking.room.name}</div>
                          <div className="text-sm text-gray-500">{booking.room.floor}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar className="h-4 w-4 text-gray-400" />
                        <div>
                          <div className="text-xs text-gray-500">日期</div>
                          <div className="font-medium">
                            {formatDate(new Date(booking.start_time))}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Clock className="h-4 w-4 text-gray-400" />
                        <div>
                          <div className="text-xs text-gray-500">时间</div>
                          <div className="font-medium">
                            {formatTime(new Date(booking.start_time))} -{' '}
                            {formatTime(new Date(booking.end_time))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {booking.visitors.length > 0 && (
                      <div className="border-t border-gray-100 pt-4">
                        <h4 className="text-sm font-medium text-gray-700 mb-3">
                          访客 ({booking.visitors.length})
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {booking.visitors.map((visitor) => (
                            <div
                              key={visitor.id}
                              className="inline-flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg"
                            >
                              <span className="font-medium">{visitor.visitor_name}</span>
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(visitor.code_status)}`}
                              >
                                {getStatusLabel(visitor.code_status)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {booking.checkin_logs.length > 0 && (
                      <div className="border-t border-gray-100 pt-4 mt-4">
                        <h4 className="text-sm font-medium text-gray-700 mb-3">
                          签到记录 ({booking.checkin_logs.length})
                        </h4>
                        <div className="space-y-2">
                          {booking.checkin_logs.map((log) => (
                            <div
                              key={log.id}
                              className="flex items-center gap-2 text-sm text-gray-600 bg-green-50 px-3 py-2 rounded-lg"
                            >
                              <Eye className="h-4 w-4 text-green-500" />
                              <span className="font-medium text-green-700">
                                {log.visitor?.visitor_name || '签到'}
                              </span>
                              <span className="text-gray-500">
                                {formatDateTime(new Date(log.checkin_time))}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          auditLogs.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
              <Activity className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                暂无审计日志
              </h3>
              <p className="text-gray-500">系统中还没有任何操作记录</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        操作时间
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        操作人
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        操作类型
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        详情
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatDateTime(new Date(log.created_at))}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {log.user ? (
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {log.user.name}
                              </div>
                              <div className="text-xs text-gray-500">
                                {log.user.username}
                              </div>
                            </div>
                          ) : (
                            <span className="text-sm text-gray-400">系统</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getActionColor(log.action)}`}
                          >
                            {actionLabels[log.action] || log.action}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {log.details || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        )}
      </main>
    </div>
  );
}
