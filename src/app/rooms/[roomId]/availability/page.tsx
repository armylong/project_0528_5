'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import {
  ArrowLeft,
  Building2,
  Clock,
  CalendarPlus,
  Users,
  Calendar,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { format, addDays, isSameDay } from 'date-fns';
import { zhCN } from 'date-fns/locale';

interface Room {
  id: string;
  name: string;
  floor: string;
  capacity: number;
  equipment: string | null;
  description: string | null;
  is_active: boolean;
}

interface TimeSlot {
  time: string;
  hour: number;
  available: boolean;
}

interface User {
  id: string;
  name: string;
  role: string;
  department: string | null;
}

export default function RoomAvailabilityPage() {
  const router = useRouter();
  const params = useParams();
  const roomId = params.roomId as string;

  const [user, setUser] = useState<User | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [dateLabel, setDateLabel] = useState('');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookedRanges, setBookedRanges] = useState<{ start: string; end: string }[]>([]);

  const [selectedStartHour, setSelectedStartHour] = useState<number | null>(null);
  const [selectedEndHour, setSelectedEndHour] = useState<number | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (!data.success || !data.user) {
          router.push('/');
        } else {
          setUser(data.user);
        }
      })
      .catch(() => {
        router.push('/');
      });
  }, [router]);

  useEffect(() => {
    if (user && roomId) {
      fetchAvailability();
    }
  }, [user, roomId, currentDate]);

  const fetchAvailability = async () => {
    try {
      setLoading(true);
      const dateStr = format(currentDate, 'yyyy-MM-dd');
      const res = await fetch(`/api/rooms/${roomId}/availability?date=${dateStr}`);
      const data = await res.json();

      if (data.success) {
        setRoom(data.data.room);
        setTimeSlots(data.data.timeSlots);
        setDateLabel(data.data.dateLabel);
        setBookedRanges(data.data.bookedRanges || []);
      } else {
        setError(data.error || '获取可用时段失败');
      }
    } catch (err) {
      setError('获取可用时段失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSlotClick = (slot: TimeSlot) => {
    if (!slot.available) return;

    if (selectedStartHour === null) {
      setSelectedStartHour(slot.hour);
      setSelectedEndHour(null);
    } else if (selectedEndHour === null) {
      if (slot.hour > selectedStartHour) {
        const isRangeAvailable = timeSlots
          .filter((s) => s.hour >= selectedStartHour && s.hour < slot.hour)
          .every((s) => s.available);

        if (isRangeAvailable) {
          setSelectedEndHour(slot.hour);
        } else {
          setSelectedStartHour(slot.hour);
          setSelectedEndHour(null);
        }
      } else {
        setSelectedStartHour(slot.hour);
        setSelectedEndHour(null);
      }
    } else {
      setSelectedStartHour(slot.hour);
      setSelectedEndHour(null);
    }
  };

  const getSlotClass = (slot: TimeSlot) => {
    if (!slot.available) {
      return 'bg-red-50 border-red-200 cursor-not-allowed';
    }

    const isSelected =
      selectedStartHour !== null &&
      slot.hour >= selectedStartHour &&
      (selectedEndHour === null ? slot.hour === selectedStartHour : slot.hour < selectedEndHour);

    if (isSelected) {
      return 'bg-blue-500 border-blue-600 text-white cursor-pointer';
    }

    return 'bg-green-50 border-green-200 hover:bg-green-100 cursor-pointer';
  };

  const handleBookNow = () => {
    if (selectedStartHour === null || selectedEndHour === null) return;

    const startTime = new Date(currentDate);
    startTime.setHours(selectedStartHour, 0, 0, 0);

    const endTime = new Date(currentDate);
    endTime.setHours(selectedEndHour, 0, 0, 0);

    router.push(
      `/bookings/create?roomId=${roomId}&startTime=${startTime.toISOString()}&endTime=${endTime.toISOString()}`
    );
  };

  const goToPrevDay = () => {
    setCurrentDate((d) => addDays(d, -1));
    setSelectedStartHour(null);
    setSelectedEndHour(null);
  };

  const goToNextDay = () => {
    setCurrentDate((d) => addDays(d, 1));
    setSelectedStartHour(null);
    setSelectedEndHour(null);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
    setSelectedStartHour(null);
    setSelectedEndHour(null);
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar user={user} />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          onClick={() => router.push('/rooms')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          返回会议室列表
        </button>

        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Building2 className="h-8 w-8 text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {room?.name || '加载中...'}
              </h1>
              <p className="text-gray-500">{room?.floor}</p>
            </div>
          </div>
          {room && (
            <div className="flex items-center gap-6 text-sm text-gray-600 mt-2">
              <div className="flex items-center gap-1">
                <Users className="h-4 w-4" />
                <span>容量 {room.capacity} 人</span>
              </div>
              {room.equipment && (
                <div className="text-gray-500">设备: {room.equipment}</div>
              )}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={goToPrevDay}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <ArrowLeft className="h-5 w-5 text-gray-600" />
            </button>

            <div className="text-center">
              <div className="text-lg font-semibold text-gray-900">
                {dateLabel || format(currentDate, 'yyyy年MM月dd日 EEEE', { locale: zhCN })}
              </div>
              <button
                onClick={goToToday}
                className="text-sm text-blue-600 hover:text-blue-700 mt-1"
              >
                今天
              </button>
            </div>

            <button
              onClick={goToNextDay}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <ArrowLeft className="h-5 w-5 text-gray-600 rotate-180" />
            </button>
          </div>

          {bookedRanges.length > 0 && (
            <div className="mb-4">
              <h4 className="text-sm font-medium text-gray-700 mb-2">已预约时段:</h4>
              <div className="flex flex-wrap gap-2">
                {bookedRanges.map((range, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-red-100 text-red-700"
                  >
                    <XCircle className="h-3 w-3 mr-1" />
                    {range.start} - {range.end}
                  </span>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600">加载中...</span>
            </div>
          ) : (
            <div>
              <div className="grid grid-cols-4 md:grid-cols-6 gap-3 mb-6">
                {timeSlots.map((slot) => (
                  <button
                    key={slot.hour}
                    onClick={() => handleSlotClick(slot)}
                    className={`border rounded-lg p-3 text-center transition-colors ${getSlotClass(slot)}`}
                    disabled={!slot.available}
                  >
                    <div className="font-medium">{slot.time}</div>
                    {!slot.available ? (
                      <XCircle className="h-4 w-4 mx-auto mt-1 text-red-500" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 mx-auto mt-1" />
                    )}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between gap-4 text-sm text-gray-500 mb-6">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-green-100 border border-green-300"></div>
                  <span>可用</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-red-100 border border-red-300"></div>
                  <span>已预约</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-blue-500"></div>
                  <span>已选择</span>
                </div>
              </div>

              <p className="text-sm text-gray-500 text-center mb-6">
                提示: 点击开始时间，再点击结束时间来选择时段
              </p>
            </div>
          )}
        </div>

        {selectedStartHour !== null && selectedEndHour !== null && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900 mb-1">已选择时段</h3>
                <p className="text-blue-700">
                  <Clock className="h-4 w-4 inline mr-1" />
                  {selectedStartHour.toString().padStart(2, '0')}:00 -{' '}
                  {selectedEndHour.toString().padStart(2, '0')}:00
                  <span className="text-gray-500 ml-2">
                    ({selectedEndHour - selectedStartHour} 小时)
                  </span>
                </p>
              </div>
              <button
                onClick={handleBookNow}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <CalendarPlus className="h-5 w-5" />
                立即预约
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
