# 会议室预订与访客通行系统

一个基于 Next.js 14 + TypeScript + Prisma + PostgreSQL 的企业级会议室预订与访客通行管理 MVP 系统。

## 核心功能

### 业务闭环
- **员工预约**：选择会议室和时间创建预约，可添加访客
- **冲突检测**：创建预约时在事务内检查同一房间时间段不可重叠
- **访客码生成**：预约创建后自动生成本地模拟访客码（随机 token + 过期时间）
- **访客核验**：前台/安保人员核验访客码有效性
- **访客签到**：核验成功后完成签到，更新预约状态
- **状态管理**：
  - 预约状态：booked (已预约)、cancelled (已取消)、checked_in (已签到)、finished (已完成)
  - 访客码状态：active (有效)、used (已使用)、expired (已过期)、revoked (已撤销)

### 前端页面 (5个)
1. **会议室列表与筛选页** (`/rooms`) - 浏览所有会议室，支持按楼层、容量筛选
2. **预约创建页** (`/bookings/create`) - 创建预约，添加访客信息
3. **我的预约页** (`/bookings`) - 查看和管理自己的预约，复制访客码
4. **访客通行核验页** (`/security`) - 安保/前台核验访客码并签到
5. **管理员预约审核/记录页** (`/admin`) - 查看所有预约和审计日志

### 数据表 (6张)
1. **user_account** - 用户账户表（员工、管理员、安保）
2. **meeting_room** - 会议室表
3. **room_booking** - 会议室预约表
4. **visitor_invite** - 访客邀请表（含访客码）
5. **checkin_log** - 签到记录表
6. **audit_log** - 审计日志表

### API 接口 (12个)
| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/auth/login` | POST | 登录 |
| `/api/auth/logout` | POST | 登出 |
| `/api/auth/me` | GET | 获取当前用户信息 |
| `/api/rooms` | GET | 会议室列表（支持筛选） |
| `/api/rooms/[roomId]/availability` | GET | 查看会议室可用时段 |
| `/api/bookings` | POST | 创建预约 |
| `/api/bookings` | GET | 我的预约列表 |
| `/api/bookings/[bookingId]` | GET | 预约详情 |
| `/api/bookings/[bookingId]/cancel` | POST | 取消预约 |
| `/api/visitors/generate-code` | POST | 生成访客码 |
| `/api/visitors/verify-code` | POST | 核验访客码 |
| `/api/visitors/checkin` | POST | 访客签到 |
| `/api/admin/bookings` | GET | 管理员预约列表 |
| `/api/admin/audit-logs` | GET | 审计日志 |

## 技术栈

- **前端框架**: Next.js 14 (App Router)
- **编程语言**: TypeScript
- **样式方案**: Tailwind CSS
- **UI 组件**: 自定义组件 (基于 Tailwind)
- **ORM**: Prisma 5
- **数据库**: PostgreSQL 15
- **密码加密**: bcryptjs
- **数据校验**: Zod
- **日期处理**: date-fns
- **容器化**: Docker Compose

## 快速开始

### 方式一：Docker Compose (推荐) - 一键启动

项目已配置好完整的 Docker 容器化方案，包括自动数据库初始化和种子数据。

1. 启动所有服务（数据库 + Web 应用）：
```bash
docker-compose up -d --build
```

2. 查看启动日志，等待初始化完成：
```bash
docker-compose logs -f web
```

你应该能看到类似这样的日志输出：
```
🚀 启动会议室预订系统...
⏳ 等待数据库就绪...
✅ 数据库已就绪!
🗄️  同步数据库结构...
✅ 数据库结构同步完成!
🌱 首次运行，执行种子数据初始化...
✅ 种子数据初始化完成!
🎉 启动应用服务器...
📍 应用将在 http://localhost:3000 访问
```

3. 访问应用：http://localhost:3000

**注意**：
- 首次启动会自动执行数据库同步和种子数据初始化
- 种子数据会创建 4 个测试账号和 5 个会议室
- 如果需要重新初始化，可以删除数据库卷：
  ```bash
  docker-compose down -v
  docker-compose up -d --build
  ```

### 方式二：本地开发

1. 确保本地已安装 Node.js 20+ 和 PostgreSQL 15+

2. 创建数据库：
```sql
CREATE DATABASE meeting_room;
```

3. 安装依赖：
```bash
npm install
```

4. 配置环境变量（已默认配置在 `.env`）：
```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/meeting_room"
```

5. 同步数据库结构：
```bash
npm run db:push
```

6. 填充种子数据：
```bash
npm run db:seed
```

7. 启动开发服务器：
```bash
npm run dev
```

8. 访问应用：http://localhost:3000

## 测试账号

运行 seed 脚本后，系统会创建以下测试账号：

| 角色 | 用户名 | 密码 | 说明 |
|------|--------|------|------|
| 员工 | `employee` | `employee123` | 张三（技术部）- 可预约会议室 |
| 员工 | `employee2` | `employee456` | 李四（市场部）- 用于测试冲突预约 |
| 安保/前台 | `security` | `security123` | 赵保安（安保部）- 可核验访客码和签到 |
| 管理员 | `admin` | `admin123` | 王经理（行政部）- 可查看所有预约和审计日志 |

## 验收步骤

### 1. 员工预约会议室并添加访客

1. 使用员工账号 `employee / employee123` 登录
2. 点击"会议室列表"，选择一个会议室
3. 点击"预约"按钮进入创建页面
4. 填写：
   - 会议主题：如"项目评审会"
   - 日期：选择明天的日期
   - 开始时间：10:00
   - 结束时间：11:00
   - 点击"添加访客"，填写：
     - 访客姓名：王访客
     - 访客电话：13800138000
     - 公司：某某科技公司
5. 点击"创建预约"

成功后：
- 跳转到"我的预约"页面
- 可以看到新建的预约，状态为"已预约"
- 访客信息显示，访客码状态为"有效"
- 可点击"复制"按钮复制访客码

### 2. 另一个员工抢同一时段失败

1. 退出登录（右上角"退出"按钮）
2. 使用员工账号 `employee2 / employee456` 登录
3. 选择**同一个会议室**
4. 选择**相同的日期和时间段**（明天 10:00-11:00）
5. 点击"创建预约"

预期结果：
- 系统返回错误提示："该时间段会议室已被预约"
- 预约创建失败，返回 HTTP 409 状态码

### 3. 前台/安保核验访客码成功签到

1. 退出登录
2. 使用安保账号 `security / security123` 登录
3. 系统自动跳转到"访客核验"页面
4. 在输入框中输入员工预约时生成的**访客码**（可从 employee 账号的"我的预约"页面复制）
5. 点击"核验"按钮

核验成功后：
- 显示访客信息（姓名、电话、公司）
- 显示预约信息（会议主题、会议室、时间、预约人）
- 访客码状态显示"有效"
- 底部显示绿色的"确认签到"按钮

6. 点击"确认签到"按钮

签到成功后：
- 显示绿色提示："访客 XXX 签到成功！"
- 输入框清空，可继续核验下一位访客

### 4. 过期或已使用访客码再次核验失败

场景一：已使用的访客码

1. 使用相同的访客码再次输入
2. 点击"核验"

预期结果：
- 显示"核验失败"
- 错误提示："该访客码已使用"
- 访客信息可能显示，但状态为"已使用"
- 无"确认签到"按钮

场景二：模拟过期访客码（需要修改代码或等待实际过期）

验证逻辑说明：
- 访客码过期时间 = 预约结束时间 + 2小时
- 核验时会检查当前时间是否超过过期时间
- 超过则自动更新状态为"expired"并返回"已过期"错误

### 5. 管理员查看预约和签到日志

1. 退出登录
2. 使用管理员账号 `admin / admin123` 登录
3. 系统自动跳转到"管理后台"页面

查看预约记录：
- 默认显示"预约记录"标签页
- 顶部显示统计卡片：
  - 总预约数
  - 已预约数（蓝色）
  - 已签到数（绿色）
  - 已取消数（灰色）
- 列表显示所有预约，包含：
  - 会议主题和状态标签
  - 预约人、部门
  - 会议室、日期、时间
  - 访客信息（如有）
  - 签到记录（如有）

查看审计日志：
- 点击"审计日志"标签切换
- 显示系统所有操作记录：
  - 操作时间
  - 操作人
  - 操作类型（登录、创建预约、取消预约、核验、签到等）
  - 详情描述
- 不同类型操作用不同颜色标识
  - 绿色：成功操作
  - 红色：失败/取消操作
  - 蓝色：其他操作

## curl 示例

### 1. 登录

```bash
# 员工登录
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"employee","password":"employee123"}' \
  -c cookies.txt

# 安保登录
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"security","password":"security123"}' \
  -c security-cookies.txt

# 管理员登录
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}' \
  -c admin-cookies.txt
```

### 2. 获取会议室列表

```bash
curl -X GET "http://localhost:3000/api/rooms" \
  -b cookies.txt

# 按楼层筛选
curl -X GET "http://localhost:3000/api/rooms?floor=1F" \
  -b cookies.txt

# 按容量筛选
curl -X GET "http://localhost:3000/api/rooms?capacity=10" \
  -b cookies.txt
```

### 3. 查看会议室可用时段

```bash
# 先获取会议室列表找到 roomId
curl -X GET "http://localhost:3000/api/rooms" -b cookies.txt

# 查看指定日期的可用时段
curl -X GET "http://localhost:3000/api/rooms/{roomId}/availability?date=2024-05-20" \
  -b cookies.txt
```

### 4. 创建预约

```bash
# 先获取明天的日期（示例中使用具体日期）
TOMORROW=$(date -v +1d +%Y-%m-%d)  # macOS
# TOMORROW=$(date -d "+1 day" +%Y-%m-%d)  # Linux

# 查看会议室列表获取 roomId
curl -X GET "http://localhost:3000/api/rooms" -b cookies.txt

# 创建预约（需要替换 roomId 为实际值）
curl -X POST http://localhost:3000/api/bookings \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "room_id": "替换为实际的roomId",
    "title": "curl 测试预约",
    "description": "通过 API 创建的测试预约",
    "start_time": "'${TOMORROW}'T14:00:00.000Z",
    "end_time": "'${TOMORROW}'T15:00:00.000Z",
    "visitors": [
      {
        "visitor_name": "API访客",
        "visitor_phone": "13900139000",
        "visitor_company": "API测试公司"
      }
    ]
  }'
```

### 5. 查看我的预约

```bash
curl -X GET "http://localhost:3000/api/bookings" \
  -b cookies.txt

# 按状态筛选
curl -X GET "http://localhost:3000/api/bookings?status=booked" \
  -b cookies.txt
```

### 6. 取消预约

```bash
# 先获取预约列表找到 bookingId
curl -X GET "http://localhost:3000/api/bookings" -b cookies.txt

# 取消预约
curl -X POST "http://localhost:3000/api/bookings/{bookingId}/cancel" \
  -b cookies.txt
```

### 7. 核验访客码

```bash
# 使用安保/管理员 cookies
# 需要从预约详情中获取实际的 visitor_code

curl -X POST http://localhost:3000/api/visitors/verify-code \
  -H "Content-Type: application/json" \
  -b security-cookies.txt \
  -d '{
    "visitor_code": "替换为实际的访客码"
  }'
```

### 8. 访客签到

```bash
# 核验成功后执行签到

curl -X POST http://localhost:3000/api/visitors/checkin \
  -H "Content-Type: application/json" \
  -b security-cookies.txt \
  -d '{
    "visitor_code": "替换为实际的访客码"
  }'
```

### 9. 管理员查看所有预约

```bash
curl -X GET "http://localhost:3000/api/admin/bookings" \
  -b admin-cookies.txt

# 按状态筛选
curl -X GET "http://localhost:3000/api/admin/bookings?status=checked_in" \
  -b admin-cookies.txt

# 按日期范围筛选
curl -X GET "http://localhost:3000/api/admin/bookings?dateFrom=2024-05-01&dateTo=2024-05-31" \
  -b admin-cookies.txt
```

### 10. 查看审计日志

```bash
curl -X GET "http://localhost:3000/api/admin/audit-logs?limit=50" \
  -b admin-cookies.txt
```

### 11. 获取当前用户信息

```bash
curl -X GET "http://localhost:3000/api/auth/me" \
  -b cookies.txt
```

### 12. 登出

```bash
curl -X POST http://localhost:3000/api/auth/logout \
  -b cookies.txt
```

## 项目结构

```
next-prisma-mvp/
├── prisma/
│   ├── schema.prisma    # 数据库模型定义
│   └── seed.ts          # 种子数据脚本
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   │   ├── login/route.ts
│   │   │   │   ├── logout/route.ts
│   │   │   │   └── me/route.ts
│   │   │   ├── rooms/
│   │   │   │   ├── route.ts
│   │   │   │   └── [roomId]/availability/route.ts
│   │   │   ├── bookings/
│   │   │   │   ├── route.ts
│   │   │   │   └── [bookingId]/
│   │   │   │       ├── route.ts
│   │   │   │       └── cancel/route.ts
│   │   │   ├── visitors/
│   │   │   │   ├── generate-code/route.ts
│   │   │   │   ├── verify-code/route.ts
│   │   │   │   └── checkin/route.ts
│   │   │   └── admin/
│   │   │       ├── bookings/route.ts
│   │   │       └── audit-logs/route.ts
│   │   ├── rooms/
│   │   │   ├── page.tsx
│   │   │   └── [roomId]/availability/page.tsx
│   │   ├── bookings/
│   │   │   ├── page.tsx
│   │   │   └── create/page.tsx
│   │   ├── security/
│   │   │   └── page.tsx
│   │   ├── admin/
│   │   │   └── page.tsx
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx            # 登录页
│   ├── components/
│   │   └── Navbar.tsx          # 导航栏组件
│   └── lib/
│       ├── db.ts               # Prisma 客户端
│       ├── auth.ts             # 认证相关
│       └── utils.ts            # 工具函数
├── docker-compose.yml
├── Dockerfile
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── postcss.config.js
├── next.config.js
└── .env
```

## 核心实现说明

### 冲突检测机制

创建预约时使用 Prisma 事务（`$transaction`）确保原子性：

1. 先查询该会议室、该时间段内是否有已存在的预约
2. 查询条件：`status IN (booked, checked_in)` 且时间段重叠
3. 如果有冲突，抛出错误，事务回滚
4. 如果无冲突，创建预约和访客记录，提交事务

时间段重叠检测逻辑：
```sql
-- 新预约 start_time < 已有预约 end_time
-- 且 新预约 end_time > 已有预约 start_time
start_time < existing_end_time AND end_time > existing_start_time
```

### 访客码机制

- 生成规则：`VC` + 时间戳(36进制) + 随机字符串
- 示例：`VC8A3B2C1D`
- 过期时间：预约结束时间 + 2小时
- 状态转换：
  - 创建时：`active`
  - 签到后：`used`
  - 超时时：`expired`
  - 预约取消时：`revoked`

### 状态机

预约状态流转：
```
booked (已预约)
  ├──→ cancelled (已取消)  [用户主动取消]
  ├──→ checked_in (已签到)  [访客签到后]
  │       └──→ finished (已完成)  [预约结束后]
  └──→ finished (已完成)  [无人签到但预约已结束]
```

访客码状态流转：
```
active (有效)
  ├──→ used (已使用)    [签到成功]
  ├──→ expired (已过期)  [超过过期时间]
  └──→ revoked (已撤销)  [预约被取消]
```

### 权限控制

- **employee (员工)**：
  - 可浏览会议室
  - 可创建、查看、取消自己的预约
  - 可查看预约详情和访客码

- **security (安保/前台)**：
  - 可核验访客码
  - 可执行访客签到
  - 无预约创建和取消权限

- **admin (管理员)**：
  - 拥有所有权限
  - 可查看所有用户的预约
  - 可查看审计日志

## 注意事项

1. **本地开发环境**：
   - 本项目是 MVP 版本，使用简单的 Cookie Session 机制
   - 生产环境建议使用 NextAuth.js 或其他成熟的认证方案

2. **访客码**：
   - 访客码是本地随机生成的 token，没有连接真实门禁系统
   - 没有短信通知、身份证核验、对象存储等功能

3. **数据库**：
   - 使用 `prisma db push` 同步结构，生产环境建议使用迁移 (`prisma migrate`)
   - 种子数据每次运行会清空并重新创建，请谨慎使用

4. **并发控制**：
   - 冲突检测依赖数据库事务和查询
   - 高并发场景建议添加数据库唯一约束或使用锁机制

## License

MIT
