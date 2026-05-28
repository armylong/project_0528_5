import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { VisitorCodeStatus, BookingStatus } from '@prisma/client';
import { z } from 'zod';

const verifyCodeSchema = z.object({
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
        { success: false, error: '无权核验访客码' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validated = verifyCodeSchema.parse(body);

    const visitor = await prisma.visitor_invite.findUnique({
      where: { visitor_code: validated.visitor_code },
      include: {
        booking: {
          include: {
            room: true,
            user: {
              select: {
                id: true,
                name: true,
                department: true,
              },
            },
          },
        },
      },
    });

    if (!visitor) {
      return NextResponse.json(
        { success: false, error: '访客码无效' },
        { status: 404 }
      );
    }

    let validationError: string | null = null;

    if (visitor.code_status === VisitorCodeStatus.used) {
      validationError = '该访客码已使用';
    } else if (visitor.code_status === VisitorCodeStatus.expired) {
      validationError = '该访客码已过期';
    } else if (visitor.code_status === VisitorCodeStatus.revoked) {
      validationError = '该访客码已被撤销';
    } else if (visitor.code_status === VisitorCodeStatus.active) {
      const now = new Date();
      if (now > visitor.code_expires_at) {
        validationError = '该访客码已过期';
        await prisma.visitor_invite.update({
          where: { id: visitor.id },
          data: { code_status: VisitorCodeStatus.expired },
        });
      }
    }

    if (validationError) {
      await prisma.audit_log.create({
        data: {
          user_id: user.id,
          action: 'VERIFY_CODE_FAILED',
          resource_type: 'visitor_invite',
          resource_id: visitor.id,
          details: `核验访客码失败: ${validationError}`,
        },
      });

      return NextResponse.json(
        {
          success: false,
          error: validationError,
          visitor: {
            name: visitor.visitor_name,
            phone: visitor.visitor_phone,
            company: visitor.visitor_company,
            code_status: visitor.code_status,
            booking_title: visitor.booking.title,
          },
        },
        { status: 400 }
      );
    }

    await prisma.audit_log.create({
      data: {
        user_id: user.id,
        action: 'VERIFY_CODE_SUCCESS',
        resource_type: 'visitor_invite',
        resource_id: visitor.id,
        details: `核验访客码成功: ${visitor.visitor_name}`,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        visitor: {
          id: visitor.id,
          name: visitor.visitor_name,
          phone: visitor.visitor_phone,
          company: visitor.visitor_company,
          code_status: visitor.code_status,
          code_expires_at: visitor.code_expires_at,
        },
        booking: {
          id: visitor.booking.id,
          title: visitor.booking.title,
          status: visitor.booking.status,
          start_time: visitor.booking.start_time,
          end_time: visitor.booking.end_time,
          room: visitor.booking.room,
          organizer: {
            name: visitor.booking.user.name,
            department: visitor.booking.user.department,
          },
        },
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0]?.message || '参数错误' },
        { status: 400 }
      );
    }

    console.error('Verify visitor code error:', error);
    return NextResponse.json(
      { success: false, error: '核验访客码失败' },
      { status: 500 }
    );
  }
}
