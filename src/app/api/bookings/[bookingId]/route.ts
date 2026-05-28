import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { BookingStatus } from '@prisma/client';

export async function GET(
  request: NextRequest,
  { params }: { params: { bookingId: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    const booking = await prisma.room_booking.findUnique({
      where: { id: params.bookingId },
      include: {
        room: true,
        user: {
          select: {
            id: true,
            name: true,
            department: true,
          },
        },
        visitors: true,
        checkin_logs: {
          include: {
            visitor: true,
          },
        },
      },
    });

    if (!booking) {
      return NextResponse.json(
        { success: false, error: '预约不存在' },
        { status: 404 }
      );
    }

    if (user.role !== 'admin' && booking.user_id !== user.id) {
      return NextResponse.json(
        { success: false, error: '无权查看此预约' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      data: booking,
    });
  } catch (error) {
    console.error('Get booking error:', error);
    return NextResponse.json(
      { success: false, error: '获取预约详情失败' },
      { status: 500 }
    );
  }
}
