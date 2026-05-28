import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { BookingStatus } from '@prisma/client';
import { format } from 'date-fns';

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    if (user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: '权限不足' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');
    const roomId = searchParams.get('roomId');

    const where: any = {};

    if (status) {
      where.status = status;
    }

    if (dateFrom || dateTo) {
      where.start_time = {};
      if (dateFrom) {
        where.start_time.gte = new Date(dateFrom);
      }
      if (dateTo) {
        const endDate = new Date(dateTo);
        endDate.setHours(23, 59, 59, 999);
        where.start_time.lte = endDate;
      }
    }

    if (roomId) {
      where.room_id = roomId;
    }

    const bookings = await prisma.room_booking.findMany({
      where,
      include: {
        room: true,
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            department: true,
            email: true,
          },
        },
        visitors: true,
        checkin_logs: {
          include: {
            visitor: true,
          },
          orderBy: {
            checkin_time: 'desc',
          },
        },
      },
      orderBy: {
        start_time: 'desc',
      },
    });

    const stats = {
      total: bookings.length,
      byStatus: {} as Record<string, number>,
    };

    bookings.forEach((b) => {
      stats.byStatus[b.status] = (stats.byStatus[b.status] || 0) + 1;
    });

    await prisma.audit_log.create({
      data: {
        user_id: user.id,
        action: 'VIEW_ALL_BOOKINGS',
        resource_type: 'room_booking',
        details: '管理员查看所有预约列表',
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        bookings,
        stats,
      },
    });
  } catch (error) {
    console.error('Get admin bookings error:', error);
    return NextResponse.json(
      { success: false, error: '获取预约列表失败' },
      { status: 500 }
    );
  }
}
