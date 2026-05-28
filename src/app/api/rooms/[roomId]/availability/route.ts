import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { BookingStatus } from '@prisma/client';
import { startOfDay, endOfDay, eachHourOfInterval, format, isSameDay } from 'date-fns';
import { zhCN } from 'date-fns/locale';

export async function GET(
  request: NextRequest,
  { params }: { params: { roomId: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const dateStr = searchParams.get('date');
    
    let targetDate: Date;
    if (dateStr) {
      targetDate = new Date(dateStr);
    } else {
      targetDate = new Date();
    }

    const room = await prisma.meeting_room.findUnique({
      where: { id: params.roomId },
    });

    if (!room) {
      return NextResponse.json(
        { success: false, error: '会议室不存在' },
        { status: 404 }
      );
    }

    const dayStart = startOfDay(targetDate);
    const dayEnd = endOfDay(targetDate);

    const bookings = await prisma.room_booking.findMany({
      where: {
        room_id: params.roomId,
        status: {
          in: [BookingStatus.booked, BookingStatus.checked_in],
        },
        AND: [
          {
            start_time: {
              lt: dayEnd,
            },
          },
          {
            end_time: {
              gt: dayStart,
            },
          },
        ],
      },
      select: {
        start_time: true,
        end_time: true,
        status: true,
      },
      orderBy: {
        start_time: 'asc',
      },
    });

    const workingHoursStart = 8;
    const workingHoursEnd = 20;
    const timeSlots: Array<{
      time: string;
      hour: number;
      available: boolean;
      bookingInfo?: { startTime: Date; endTime: Date };
    }> = [];

    for (let hour = workingHoursStart; hour < workingHoursEnd; hour++) {
      const slotStart = new Date(targetDate);
      slotStart.setHours(hour, 0, 0, 0);

      const slotEnd = new Date(targetDate);
      slotEnd.setHours(hour + 1, 0, 0, 0);

      const hasConflict = bookings.some((booking) => {
        return (
          slotStart < booking.end_time && slotEnd > booking.start_time
        );
      });

      const conflictingBooking = bookings.find((booking) => {
        return (
          slotStart < booking.end_time && slotEnd > booking.start_time
        );
      });

      timeSlots.push({
        time: `${hour.toString().padStart(2, '0')}:00`,
        hour,
        available: !hasConflict,
        bookingInfo: conflictingBooking
          ? {
              startTime: conflictingBooking.start_time,
              endTime: conflictingBooking.end_time,
            }
          : undefined,
      });
    }

    const bookedRanges = bookings.map((b) => ({
      start: format(b.start_time, 'HH:mm', { locale: zhCN }),
      end: format(b.end_time, 'HH:mm', { locale: zhCN }),
    }));

    return NextResponse.json({
      success: true,
      data: {
        room,
        date: format(targetDate, 'yyyy-MM-dd'),
        dateLabel: format(targetDate, 'yyyy年MM月dd日 EEEE', { locale: zhCN }),
        timeSlots,
        bookedRanges,
      },
    });
  } catch (error) {
    console.error('Get availability error:', error);
    return NextResponse.json(
      { success: false, error: '获取可用时段失败' },
      { status: 500 }
    );
  }
}
