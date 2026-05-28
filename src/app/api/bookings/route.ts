import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { generateVisitorCode } from '@/lib/utils';
import { BookingStatus, VisitorCodeStatus } from '@prisma/client';
import { z } from 'zod';
import { addHours } from 'date-fns';

const visitorSchema = z.object({
  visitor_name: z.string().min(1, '访客姓名不能为空'),
  visitor_phone: z.string().min(1, '访客电话不能为空'),
  visitor_company: z.string().optional(),
});

const createBookingSchema = z.object({
  room_id: z.string().min(1, '会议室ID不能为空'),
  title: z.string().min(1, '会议主题不能为空'),
  description: z.string().optional(),
  start_time: z.coerce.date().refine((d) => d > new Date(), {
    message: '开始时间必须晚于当前时间',
  }),
  end_time: z.coerce.date().refine((d) => d > new Date(), {
    message: '结束时间必须晚于当前时间',
  }),
  visitors: z.array(visitorSchema).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validated = createBookingSchema.parse(body);

    if (validated.end_time <= validated.start_time) {
      return NextResponse.json(
        { success: false, error: '结束时间必须晚于开始时间' },
        { status: 400 }
      );
    }

    const room = await prisma.meeting_room.findUnique({
      where: { id: validated.room_id },
    });

    if (!room) {
      return NextResponse.json(
        { success: false, error: '会议室不存在' },
        { status: 404 }
      );
    }

    if (!room.is_active) {
      return NextResponse.json(
        { success: false, error: '该会议室已停用' },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const conflictingBookings = await tx.room_booking.findMany({
        where: {
          room_id: validated.room_id,
          status: {
            in: [BookingStatus.booked, BookingStatus.checked_in],
          },
          AND: [
            {
              start_time: {
                lt: validated.end_time,
              },
            },
            {
              end_time: {
                gt: validated.start_time,
              },
            },
          ],
        },
      });

      if (conflictingBookings.length > 0) {
        throw new Error('CONFLICT');
      }

      const booking = await tx.room_booking.create({
        data: {
          room_id: validated.room_id,
          user_id: user.id,
          title: validated.title,
          description: validated.description || null,
          start_time: validated.start_time,
          end_time: validated.end_time,
          status: BookingStatus.booked,
        },
      });

      let visitors = [];
      if (validated.visitors && validated.visitors.length > 0) {
        for (const visitor of validated.visitors) {
          const visitorCode = generateVisitorCode();
          const codeExpiresAt = addHours(validated.end_time, 2);

          const v = await tx.visitor_invite.create({
            data: {
              booking_id: booking.id,
              visitor_name: visitor.visitor_name,
              visitor_phone: visitor.visitor_phone,
              visitor_company: visitor.visitor_company || null,
              visitor_code: visitorCode,
              code_status: VisitorCodeStatus.active,
              code_expires_at: codeExpiresAt,
            },
          });
          visitors.push(v);
        }
      }

      await tx.audit_log.create({
        data: {
          user_id: user.id,
          action: 'CREATE_BOOKING',
          resource_type: 'room_booking',
          resource_id: booking.id,
          details: `创建预约: ${validated.title}`,
        },
      });

      return { booking, visitors };
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'CONFLICT') {
      return NextResponse.json(
        { success: false, error: '该时间段会议室已被预约' },
        { status: 409 }
      );
    }

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0]?.message || '参数错误' },
        { status: 400 }
      );
    }

    console.error('Create booking error:', error);
    return NextResponse.json(
      { success: false, error: '创建预约失败' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: '未登录' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const roomId = searchParams.get('roomId');

    const where: any = {
      user_id: user.id,
    };

    if (status) {
      where.status = status;
    }

    if (roomId) {
      where.room_id = roomId;
    }

    const bookings = await prisma.room_booking.findMany({
      where,
      include: {
        room: true,
        visitors: true,
        checkin_logs: true,
      },
      orderBy: {
        start_time: 'desc',
      },
    });

    return NextResponse.json({
      success: true,
      data: bookings,
    });
  } catch (error) {
    console.error('Get bookings error:', error);
    return NextResponse.json(
      { success: false, error: '获取预约列表失败' },
      { status: 500 }
    );
  }
}
