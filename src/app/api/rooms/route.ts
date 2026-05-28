import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser, hasPermission, ROLES } from '@/lib/auth';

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
    const floor = searchParams.get('floor');
    const capacity = searchParams.get('capacity');
    const isActive = searchParams.get('isActive');

    const where: any = {};

    if (floor) {
      where.floor = floor;
    }

    if (capacity) {
      where.capacity = { gte: parseInt(capacity) };
    }

    if (isActive !== null && isActive !== undefined) {
      where.is_active = isActive === 'true';
    } else {
      where.is_active = true;
    }

    const rooms = await prisma.meeting_room.findMany({
      where,
      orderBy: [
        { floor: 'asc' },
        { name: 'asc' },
      ],
    });

    return NextResponse.json({
      success: true,
      data: rooms,
    });
  } catch (error) {
    console.error('Get rooms error:', error);
    return NextResponse.json(
      { success: false, error: '获取会议室列表失败' },
      { status: 500 }
    );
  }
}
