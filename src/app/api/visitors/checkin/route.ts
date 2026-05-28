import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { VisitorCodeStatus, BookingStatus } from '@prisma/client';
import { z } from 'zod';

const checkinSchema = z.object({
  visitor_code: z.string().min(1, '访客码不能为空'),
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

    if (user.role !== 'admin' && user.role !== 'security') {
      return NextResponse.json(
        { success: false, error: '无权执行签到' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validated = checkinSchema.parse(body);

    const result = await prisma.$transaction(async (tx) => {
      const visitor = await tx.visitor_invite.findUnique({
        where: { visitor_code: validated.visitor_code },
        include: {
          booking: true,
        },
      });

      if (!visitor) {
        throw new Error('VISITOR_NOT_FOUND');
      }

      if (visitor.code_status !== VisitorCodeStatus.active) {
        if (visitor.code_status === VisitorCodeStatus.used) {
          throw new Error('CODE_USED');
        } else if (visitor.code_status === VisitorCodeStatus.expired) {
          throw new Error('CODE_EXPIRED');
        } else if (visitor.code_status === VisitorCodeStatus.revoked) {
          throw new Error('CODE_REVOKED');
        }
      }

      const now = new Date();
      if (now > visitor.code_expires_at) {
        await tx.visitor_invite.update({
          where: { id: visitor.id },
          data: { code_status: VisitorCodeStatus.expired },
        });
        throw new Error('CODE_EXPIRED');
      }

      await tx.visitor_invite.update({
        where: { id: visitor.id },
        data: {
          code_status: VisitorCodeStatus.used,
        },
      });

      if (visitor.booking.status === BookingStatus.booked) {
        await tx.room_booking.update({
          where: { id: visitor.booking.id },
          data: {
            status: BookingStatus.checked_in,
          },
        });
      }

      const checkinLog = await tx.checkin_log.create({
        data: {
          booking_id: visitor.booking_id,
          visitor_id: visitor.id,
          checked_in_by: user.id,
        },
      });

      await tx.audit_log.create({
        data: {
          user_id: user.id,
          action: 'CHECKIN',
          resource_type: 'visitor_invite',
          resource_id: visitor.id,
          details: `访客签到: ${visitor.visitor_name}`,
        },
      });

      return {
        visitor,
        checkinLog,
        booking: visitor.booking,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        message: '签到成功',
        visitor: {
          name: result.visitor.visitor_name,
          phone: result.visitor.visitor_phone,
          company: result.visitor.visitor_company,
        },
        booking: {
          title: result.booking.title,
          status: BookingStatus.checked_in,
        },
        checkin_time: new Date(),
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0]?.message || '参数错误' },
        { status: 400 }
      );
    }

    if (error instanceof Error) {
      const errorMessages: Record<string, string> = {
        VISITOR_NOT_FOUND: '访客码无效',
        CODE_USED: '该访客码已使用',
        CODE_EXPIRED: '该访客码已过期',
        CODE_REVOKED: '该访客码已被撤销',
      };

      if (errorMessages[error.message]) {
        return NextResponse.json(
          { success: false, error: errorMessages[error.message] },
          { status: 400 }
        );
      }
    }

    console.error('Visitor checkin error:', error);
    return NextResponse.json(
      { success: false, error: '签到失败' },
      { status: 500 }
    );
  }
}
