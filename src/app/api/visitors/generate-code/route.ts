import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { generateVisitorCode } from '@/lib/utils';
import { VisitorCodeStatus, BookingStatus } from '@prisma/client';
import { z } from 'zod';
import { addHours } from 'date-fns';

const generateCodeSchema = z.object({
  booking_id: z.string().min(1, '预约ID不能为空'),
  visitor_name: z.string().min(1, '访客姓名不能为空'),
  visitor_phone: z.string().min(1, '访客电话不能为空'),
  visitor_company: z.string().optional(),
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
    const validated = generateCodeSchema.parse(body);

    const booking = await prisma.room_booking.findUnique({
      where: { id: validated.booking_id },
    });

    if (!booking) {
      return NextResponse.json(
        { success: false, error: '预约不存在' },
        { status: 404 }
      );
    }

    if (user.role !== 'admin' && booking.user_id !== user.id) {
      return NextResponse.json(
        { success: false, error: '无权为该预约生成访客码' },
        { status: 403 }
      );
    }

    if (booking.status === BookingStatus.cancelled) {
      return NextResponse.json(
        { success: false, error: '该预约已取消' },
        { status: 400 }
      );
    }

    const visitorCode = generateVisitorCode();
    const codeExpiresAt = addHours(booking.end_time, 2);

    const visitor = await prisma.visitor_invite.create({
      data: {
        booking_id: validated.booking_id,
        visitor_name: validated.visitor_name,
        visitor_phone: validated.visitor_phone,
        visitor_company: validated.visitor_company || null,
        visitor_code: visitorCode,
        code_status: VisitorCodeStatus.active,
        code_expires_at: codeExpiresAt,
      },
    });

    await prisma.audit_log.create({
      data: {
        user_id: user.id,
        action: 'GENERATE_VISITOR_CODE',
        resource_type: 'visitor_invite',
        resource_id: visitor.id,
        details: `为访客 ${validated.visitor_name} 生成访客码`,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        visitor_id: visitor.id,
        visitor_code: visitor.visitor_code,
        code_status: visitor.code_status,
        code_expires_at: visitor.code_expires_at,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0]?.message || '参数错误' },
        { status: 400 }
      );
    }

    console.error('Generate visitor code error:', error);
    return NextResponse.json(
      { success: false, error: '生成访客码失败' },
      { status: 500 }
    );
  }
}
