import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { BookingStatus, VisitorCodeStatus } from '@prisma/client';

export async function POST(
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
        visitors: true,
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
        { success: false, error: '无权取消此预约' },
        { status: 403 }
      );
    }

    if (booking.status === BookingStatus.cancelled) {
      return NextResponse.json(
        { success: false, error: '该预约已被取消' },
        { status: 400 }
      );
    }

    if (booking.status === BookingStatus.finished) {
      return NextResponse.json(
        { success: false, error: '该预约已完成，无法取消' },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const updatedBooking = await tx.room_booking.update({
        where: { id: params.bookingId },
        data: {
          status: BookingStatus.cancelled,
        },
      });

      for (const visitor of booking.visitors) {
        if (visitor.code_status === VisitorCodeStatus.active) {
          await tx.visitor_invite.update({
            where: { id: visitor.id },
            data: {
              code_status: VisitorCodeStatus.revoked,
            },
          });
        }
      }

      await tx.audit_log.create({
        data: {
          user_id: user.id,
          action: 'CANCEL_BOOKING',
          resource_type: 'room_booking',
          resource_id: booking.id,
          details: `取消预约: ${booking.title}`,
        },
      });

      return updatedBooking;
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Cancel booking error:', error);
    return NextResponse.json(
      { success: false, error: '取消预约失败' },
      { status: 500 }
    );
  }
}
