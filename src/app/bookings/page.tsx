'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import {
  CalendarCheck,
  Building2,
  Clock,
  Users,
  User,
  Phone,
  QrCode,
  XCircle,
  ChevronDown,
  Filter,
  Eye,
  Trash2,
  Copy,
  CheckCircle2,
} from 'lucide-react';
import {
  formatDateTime,
  formatDate,
  formatTime,
  getStatusLabel,
  getStatusColor,
} from '@/lib/utils';
import { BookingStatus, VisitorCodeStatus } from '@prisma/client';

interface Room {
  id: string;
  name: string;
  floor: string;
}

interface Visitor {
  id: string;
  visitor_name: string;
  visitor_phone: string;
  visitor_company: string | null;
  visitor_code: string;
  code_status: string;
  code_expires_at: string;
}

interface Booking {
  id: string;
  title: string;
  description: string | null;
  start_time: string;
  end_time: string;
  status: string;
  room: Room;
  visitors: Visitor[];
}

interface User {
  id: string;
  name: string;
  role: string;
  department: string | null;
}

export default function MyBookingsPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (!data.success || !data.user) {
          router.push('/');
        } else {
          setUser(data.user);
          fetchBookings();
        }
      })
      .catch(() => {
        router.push('/');
      });
  }, [router]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filterStatus) params.set('status', filterStatus);

      const res = await fetch(`/api/bookings?${params.toString()}`);
      const data = await res.json();

      if (data.success) {
        setBookings(data.data);
      } else {
        setError(data.error || '获取预约列表失败');
      }
    } catch (err) {
      setError('获取预约列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchBookings();
    }
  }, [filterStatus, user]);

  const handleCancelBooking = async (bookingId: string) => {
    if (!confirm('确定要取消这个预约吗？')) return;

    try {
      setCancellingId(bookingId);
      const res = await fetch(`/api/bookings/${bookingId}/cancel`, {
        method: 'POST',
      });

      const data = await res.json();

      if (data.success) {
        fetchBookings();
      } else {
        alert(data.error || '取消失败');
      }
    } catch (err) {
      alert('取消失败');
    } finally {
      setCancellingId(null);
    }
  };

  const copyVisitorCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };

  const canCancel = (status: string) => {
    return status === BookingStatus.booked;
  };

  if (!user) return null;

  const filteredBookings = filterStatus
    ? bookings.filter((b) => b.status === filterStatus)
    : bookings;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar user={user} />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">我的预约</h1>
          <p className="mt-2 text-gray-600">查看和管理您的会议室预约</p>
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

            <button
              onClick={() => router.push('/rooms')}
              className="ml-auto flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <CalendarCheck className="h-4 w-4" />
              创建新预约
            </button>
          </div>
        </div>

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
        ) : filteredBookings.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <CalendarCheck className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              暂无预约记录
            </h3>
            <p className="text-gray-500 mb-6">
              {filterStatus ? '当前筛选条件下没有预约' : '您还没有创建任何预约'}
            </p>
            <button
              onClick={() => router.push('/rooms')}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <CalendarCheck className="h-5 w-5" />
              浏览会议室
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredBookings.map((booking) => (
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
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div className="flex items-center gap-2 text-gray-600">
                      <Building2 className="h-4 w-4 text-gray-400" />
                      <span>
                        {booking.room.name} ({booking.room.floor})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <CalendarCheck className="h-4 w-4 text-gray-400" />
                      <span>{formatDate(new Date(booking.start_time))}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <Clock className="h-4 w-4 text-gray-400" />
                      <span>
                        {formatTime(new Date(booking.start_time))} -{' '}
                        {formatTime(new Date(booking.end_time))}
                      </span>
                    </div>
                  </div>

                  {booking.visitors.length > 0 && (
                    <div className="border-t border-gray-100 pt-4">
                      <h4 className="text-sm font-medium text-gray-700 mb-3">
                        访客信息 ({booking.visitors.length})
                      </h4>
                      <div className="space-y-3">
                        {booking.visitors.map((visitor) => (
                          <div
                            key={visitor.id}
                            className="bg-gray-50 rounded-lg p-3"
                          >
                            <div className="flex items-start justify-between">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-gray-900">
                                    {visitor.visitor_name}
                                  </span>
                                  <span
                                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(visitor.code_status)}`}
                                  >
                                    {getStatusLabel(visitor.code_status)}
                                  </span>
                                </div>
                                <div className="text-sm text-gray-500 mt-1">
                                  <span className="inline-flex items-center gap-1 mr-3">
                                    <Phone className="h-3 w-3" />
                                    {visitor.visitor_phone}
                                  </span>
                                  {visitor.visitor_company && (
                                    <span className="inline-flex items-center gap-1">
                                      <Building2 className="h-3 w-3" />
                                      {visitor.visitor_company}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {visitor.code_status === VisitorCodeStatus.active && (
                              <div className="mt-3 flex items-center gap-2">
                                <div className="flex items-center gap-2 flex-1 bg-blue-50 rounded-lg px-3 py-2">
                                  <QrCode className="h-4 w-4 text-blue-600" />
                                  <code className="font-mono text-sm text-blue-700">
                                    {visitor.visitor_code}
                                  </code>
                                </div>
                                <button
                                  onClick={() => copyVisitorCode(visitor.visitor_code)}
                                  className="flex items-center gap-1 px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                >
                                  {copiedCode === visitor.visitor_code ? (
                                    <>
                                      <CheckCircle2 className="h-4 w-4" />
                                      已复制
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-4 w-4" />
                                      复制
                                    </>
                                  )}
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-3 mt-4 pt-4 border-t border-gray-100">
                    {canCancel(booking.status) && (
                      <button
                        onClick={() => handleCancelBooking(booking.id)}
                        disabled={cancellingId === booking.id}
                        className="inline-flex items-center gap-2 px-4 py-2 text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
                      >
                        <XCircle className="h-4 w-4" />
                        {cancellingId === booking.id ? '取消中...' : '取消预约'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
