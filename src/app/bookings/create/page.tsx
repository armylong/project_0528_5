'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Clock,
  Users,
  User,
  Phone,
  Building,
  Plus,
  X,
  Save,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

interface Room {
  id: string;
  name: string;
  floor: string;
  capacity: number;
}

interface VisitorForm {
  id: string;
  visitor_name: string;
  visitor_phone: string;
  visitor_company: string;
}

interface User {
  id: string;
  name: string;
  role: string;
  department: string | null;
}

export default function CreateBookingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [user, setUser] = useState<User | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [roomId, setRoomId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [visitors, setVisitors] = useState<VisitorForm[]>([]);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (!data.success || !data.user) {
          router.push('/');
        } else {
          setUser(data.user);
          fetchRooms();
        }
      })
      .catch(() => {
        router.push('/');
      });
  }, [router]);

  useEffect(() => {
    const roomIdParam = searchParams.get('roomId');
    const startTimeParam = searchParams.get('startTime');
    const endTimeParam = searchParams.get('endTime');

    if (roomIdParam) {
      setRoomId(roomIdParam);
    }

    if (startTimeParam) {
      try {
        const start = parseISO(startTimeParam);
        setDate(format(start, 'yyyy-MM-dd'));
        setStartTime(format(start, 'HH:mm'));
      } catch (e) {}
    }

    if (endTimeParam) {
      try {
        const end = parseISO(endTimeParam);
        setEndTime(format(end, 'HH:mm'));
      } catch (e) {}
    }

    if (!date) {
      const today = new Date();
      setDate(format(today, 'yyyy-MM-dd'));
    }
  }, [searchParams]);

  const fetchRooms = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/rooms');
      const data = await res.json();
      if (data.success) {
        setRooms(data.data);
      }
    } catch (err) {
      setError('获取会议室列表失败');
    } finally {
      setLoading(false);
    }
  };

  const addVisitor = () => {
    const newVisitor: VisitorForm = {
      id: Date.now().toString(),
      visitor_name: '',
      visitor_phone: '',
      visitor_company: '',
    };
    setVisitors([...visitors, newVisitor]);
  };

  const removeVisitor = (id: string) => {
    setVisitors(visitors.filter((v) => v.id !== id));
  };

  const updateVisitor = (id: string, field: string, value: string) => {
    setVisitors(
      visitors.map((v) =>
        v.id === id ? { ...v, [field]: value } : v
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!roomId) {
      setError('请选择会议室');
      return;
    }

    if (!title.trim()) {
      setError('请填写会议主题');
      return;
    }

    if (!date) {
      setError('请选择日期');
      return;
    }

    const startDateTime = new Date(`${date}T${startTime}`);
    const endDateTime = new Date(`${date}T${endTime}`);

    if (endDateTime <= startDateTime) {
      setError('结束时间必须晚于开始时间');
      return;
    }

    if (startDateTime < new Date()) {
      setError('预约时间必须晚于当前时间');
      return;
    }

    const validVisitors = visitors.filter(
      (v) => v.visitor_name.trim() || v.visitor_phone.trim()
    );

    for (const visitor of validVisitors) {
      if (!visitor.visitor_name.trim()) {
        setError('请填写访客姓名');
        return;
      }
      if (!visitor.visitor_phone.trim()) {
        setError('请填写访客电话');
        return;
      }
    }

    try {
      setSubmitting(true);

      const payload: any = {
        room_id: roomId,
        title: title.trim(),
        description: description.trim() || null,
        start_time: startDateTime.toISOString(),
        end_time: endDateTime.toISOString(),
        visitors: validVisitors.length > 0
          ? validVisitors.map((v) => ({
              visitor_name: v.visitor_name.trim(),
              visitor_phone: v.visitor_phone.trim(),
              visitor_company: v.visitor_company.trim() || null,
            }))
          : undefined,
      };

      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (data.success) {
        setSuccess(true);
        setTimeout(() => {
          router.push('/bookings');
        }, 2000);
      } else {
        setError(data.error || '创建预约失败');
      }
    } catch (err) {
      setError('创建预约失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedRoom = rooms.find((r) => r.id === roomId);

  const hourOptions = [];
  for (let i = 8; i < 20; i++) {
    hourOptions.push(i.toString().padStart(2, '0') + ':00');
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar user={user} />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          onClick={() => router.push('/rooms')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          返回会议室列表
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">创建预约</h1>
          <p className="mt-2 text-gray-600">填写会议信息创建预约</p>
        </div>

        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-6">
            预约创建成功！正在跳转到我的预约...
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                会议室 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <select
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  disabled={loading}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none disabled:opacity-50"
                  required
                >
                  <option value="">请选择会议室</option>
                  {rooms.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.name} ({room.floor}) - 容量{room.capacity}人
                    </option>
                  ))}
                </select>
              </div>
              {selectedRoom && (
                <p className="mt-1 text-sm text-gray-500">
                  {selectedRoom.name} - {selectedRoom.floor}，容量 {selectedRoom.capacity} 人
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                会议主题 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="请输入会议主题"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                会议描述
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="请输入会议描述（可选）"
                rows={3}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                日期 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  开始时间 <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <select
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  >
                    {hourOptions.map((time) => (
                      <option key={time} value={time}>
                        {time}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  结束时间 <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <select
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  >
                    {hourOptions.map((time) => (
                      <option key={time} value={time}>
                        {time}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <div className="flex items-center justify-between mb-4">
                <label className="block text-sm font-medium text-gray-700">
                  访客信息（可选）
                </label>
                <button
                  type="button"
                  onClick={addVisitor}
                  className="flex items-center gap-1 px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  添加访客
                </button>
              </div>

              {visitors.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-8 border-2 border-dashed border-gray-200 rounded-lg">
                  暂无访客，点击"添加访客"按钮添加
                </p>
              ) : (
                <div className="space-y-4">
                  {visitors.map((visitor, index) => (
                    <div
                      key={visitor.id}
                      className="bg-gray-50 rounded-lg p-4"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-medium text-gray-700">
                          访客 {index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeVisitor(visitor.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">
                            姓名
                          </label>
                          <div className="relative">
                            <User className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <input
                              type="text"
                              value={visitor.visitor_name}
                              onChange={(e) =>
                                updateVisitor(visitor.id, 'visitor_name', e.target.value)
                              }
                              placeholder="访客姓名"
                              className="w-full pl-8 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs text-gray-500 mb-1">
                            电话
                          </label>
                          <div className="relative">
                            <Phone className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <input
                              type="text"
                              value={visitor.visitor_phone}
                              onChange={(e) =>
                                updateVisitor(visitor.id, 'visitor_phone', e.target.value)
                              }
                              placeholder="访客电话"
                              className="w-full pl-8 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs text-gray-500 mb-1">
                            公司
                          </label>
                          <div className="relative">
                            <Building className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <input
                              type="text"
                              value={visitor.visitor_company}
                              onChange={(e) =>
                                updateVisitor(visitor.id, 'visitor_company', e.target.value)
                              }
                              placeholder="公司名称（可选）"
                              className="w-full pl-8 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-gray-200">
              <button
                type="submit"
                disabled={submitting || success}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="h-5 w-5" />
                {submitting ? '提交中...' : success ? '创建成功!' : '创建预约'}
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
