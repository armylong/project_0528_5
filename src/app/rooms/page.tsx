'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { Navbar } from '@/components/Navbar';
import {
  Building2,
  Search,
  Users,
  Monitor,
  CalendarPlus,
  Clock,
  Filter,
} from 'lucide-react';
import { getStatusLabel, getStatusColor, formatDateTime, formatDate } from '@/lib/utils';

interface Room {
  id: string;
  name: string;
  floor: string;
  capacity: number;
  equipment: string | null;
  description: string | null;
  is_active: boolean;
}

interface User {
  id: string;
  name: string;
  role: string;
  department: string | null;
}

export default function RoomsPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [filterFloor, setFilterFloor] = useState<string>('');
  const [filterCapacity, setFilterCapacity] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');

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

  const fetchRooms = async () => {
    try {
      const params = new URLSearchParams();
      if (filterFloor) params.set('floor', filterFloor);
      if (filterCapacity) params.set('capacity', filterCapacity);

      const res = await fetch(`/api/rooms?${params.toString()}`);
      const data = await res.json();

      if (data.success) {
        setRooms(data.data);
      } else {
        setError(data.error || '获取会议室列表失败');
      }
    } catch (err) {
      setError('获取会议室列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchRooms();
    }
  }, [filterFloor, filterCapacity, user]);

  const filteredRooms = rooms.filter((room) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      room.name.toLowerCase().includes(term) ||
      room.floor.toLowerCase().includes(term) ||
      (room.description && room.description.toLowerCase().includes(term)) ||
      (room.equipment && room.equipment.toLowerCase().includes(term))
    );
  });

  const floors = Array.from(new Set(rooms.map((r) => r.floor))).sort();

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">会议室列表</h1>
          <p className="mt-2 text-gray-600">查看所有可用会议室并创建预约</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="搜索会议室名称、楼层、设备..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <Filter className="h-5 w-5 text-gray-400" />
                <select
                  value={filterFloor}
                  onChange={(e) => setFilterFloor(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                >
                  <option value="">全部楼层</option>
                  {floors.map((floor) => (
                    <option key={floor} value={floor}>
                      {floor}
                    </option>
                  ))}
                </select>
              </div>

              <select
                value={filterCapacity}
                onChange={(e) => setFilterCapacity(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              >
                <option value="">容量不限</option>
                <option value="8">8人以上</option>
                <option value="12">12人以上</option>
                <option value="20">20人以上</option>
              </select>
            </div>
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
        ) : filteredRooms.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <Building2 className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              没有找到会议室
            </h3>
            <p className="text-gray-500">
              请尝试调整筛选条件
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredRooms.map((room) => (
              <div
                key={room.id}
                className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
              >
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-white">
                        {room.name}
                      </h3>
                      <p className="text-blue-100 text-sm">{room.floor}</p>
                    </div>
                    <div className="bg-white/20 rounded-full px-3 py-1 flex items-center gap-1">
                      <Users className="h-4 w-4 text-white" />
                      <span className="text-white text-sm font-medium">
                        {room.capacity}人
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  {room.description && (
                    <p className="text-gray-600 text-sm mb-4">
                      {room.description}
                    </p>
                  )}

                  {room.equipment && (
                    <div className="mb-4">
                      <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
                        <Monitor className="h-4 w-4" />
                        <span>设备</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {room.equipment.split(',').map((eq, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-gray-100 text-gray-700"
                          >
                            {eq.trim()}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex gap-3 mt-6">
                    <button
                      onClick={() => router.push(`/rooms/${room.id}/availability`)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                    >
                      <Clock className="h-4 w-4" />
                      查看可用时段
                    </button>
                    <button
                      onClick={() => router.push(`/bookings/create?roomId=${room.id}`)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <CalendarPlus className="h-4 w-4" />
                      预约
                    </button>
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
