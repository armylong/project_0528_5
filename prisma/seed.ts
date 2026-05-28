import { PrismaClient, UserRole, BookingStatus, VisitorCodeStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const hashPassword = async (password: string): Promise<string> => {
  const saltRounds = 10;
  return bcrypt.hash(password, saltRounds);
};

const generateVisitorCode = (): string => {
  return 'VC' + Math.random().toString(36).substring(2, 10).toUpperCase();
};

async function main() {
  console.log('Seeding database...');

  // Clear existing data
  await prisma.checkin_log.deleteMany({});
  await prisma.visitor_invite.deleteMany({});
  await prisma.room_booking.deleteMany({});
  await prisma.meeting_room.deleteMany({});
  await prisma.audit_log.deleteMany({});
  await prisma.user_account.deleteMany({});

  console.log('Creating test users...');

  // Create test users
  const employeePassword = await hashPassword('employee123');
  const adminPassword = await hashPassword('admin123');
  const securityPassword = await hashPassword('security123');
  const employee2Password = await hashPassword('employee456');

  const employee = await prisma.user_account.create({
    data: {
      username: 'employee',
      password_hash: employeePassword,
      name: '张三',
      role: UserRole.employee,
      email: 'zhangsan@company.com',
      department: '技术部',
    },
  });

  const employee2 = await prisma.user_account.create({
    data: {
      username: 'employee2',
      password_hash: employee2Password,
      name: '李四',
      role: UserRole.employee,
      email: 'lisi@company.com',
      department: '市场部',
    },
  });

  const admin = await prisma.user_account.create({
    data: {
      username: 'admin',
      password_hash: adminPassword,
      name: '王经理',
      role: UserRole.admin,
      email: 'wangmanager@company.com',
      department: '行政部',
    },
  });

  const security = await prisma.user_account.create({
    data: {
      username: 'security',
      password_hash: securityPassword,
      name: '赵保安',
      role: UserRole.security,
      email: 'zhao@security.com',
      department: '安保部',
    },
  });

  console.log('Creating meeting rooms...');

  // Create meeting rooms
  const rooms = await prisma.meeting_room.createManyAndReturn({
    data: [
      {
        name: '会议室 A',
        floor: '1F',
        capacity: 8,
        equipment: '投影仪, 白板, 视频会议',
        description: '小型会议室，适合部门周会',
        is_active: true,
      },
      {
        name: '会议室 B',
        floor: '1F',
        capacity: 12,
        equipment: '投影仪, 白板, 音响系统',
        description: '中型会议室，适合项目评审',
        is_active: true,
      },
      {
        name: '会议室 C',
        floor: '2F',
        capacity: 20,
        equipment: '投影仪, 白板, 视频会议, 音响系统',
        description: '大型会议室，适合全员会议',
        is_active: true,
      },
      {
        name: '董事会议室',
        floor: '3F',
        capacity: 16,
        equipment: '高清投影仪, 视频会议, 电子白板',
        description: '豪华会议室，适合重要会议',
        is_active: true,
      },
      {
        name: '培训室',
        floor: '2F',
        capacity: 30,
        equipment: '投影仪, 音响, 麦克风',
        description: '大型培训室',
        is_active: true,
      },
    ],
  });

  console.log('Creating sample bookings...');

  // Create a sample booking with visitor
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);

  const tomorrowEnd = new Date(tomorrow);
  tomorrowEnd.setHours(11, 0, 0, 0);

  const sampleBooking = await prisma.room_booking.create({
    data: {
      room_id: rooms[0].id,
      user_id: employee.id,
      title: '技术周会',
      description: '本周技术进展汇报',
      start_time: tomorrow,
      end_time: tomorrowEnd,
      status: BookingStatus.booked,
    },
  });

  // Create visitor invite for the sample booking
  const codeExpires = new Date(tomorrowEnd);
  codeExpires.setHours(12, 0, 0, 0);

  await prisma.visitor_invite.create({
    data: {
      booking_id: sampleBooking.id,
      visitor_name: '陈访客',
      visitor_phone: '13800138001',
      visitor_company: '科技有限公司',
      visitor_code: generateVisitorCode(),
      code_status: VisitorCodeStatus.active,
      code_expires_at: codeExpires,
    },
  });

  // Create audit logs
  await prisma.audit_log.createMany({
    data: [
      {
        user_id: employee.id,
        action: 'CREATE_BOOKING',
        resource_type: 'room_booking',
        resource_id: sampleBooking.id,
        details: '创建预约: 技术周会',
      },
      {
        user_id: admin.id,
        action: 'VIEW_BOOKINGS',
        resource_type: 'room_booking',
        details: '管理员查看所有预约列表',
      },
    ],
  });

  console.log('Seeding completed!');
  console.log('\n=== Test Accounts ===');
  console.log('Employee (员工):');
  console.log('  Username: employee');
  console.log('  Password: employee123');
  console.log('  Name: 张三');
  console.log('');
  console.log('Employee 2 (员工):');
  console.log('  Username: employee2');
  console.log('  Password: employee456');
  console.log('  Name: 李四');
  console.log('');
  console.log('Admin (管理员):');
  console.log('  Username: admin');
  console.log('  Password: admin123');
  console.log('  Name: 王经理');
  console.log('');
  console.log('Security (安保/前台):');
  console.log('  Username: security');
  console.log('  Password: security123');
  console.log('  Name: 赵保安');
  console.log('');
  console.log('=== Meeting Rooms ===');
  rooms.forEach((room, index) => {
    console.log(`  ${index + 1}. ${room.name} (${room.floor}) - 容量: ${room.capacity}人`);
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
