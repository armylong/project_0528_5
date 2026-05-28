#!/bin/sh

set -e

echo "========================================"
echo "  会议室预订与访客通行系统"
echo "  启动初始化脚本"
echo "========================================"
echo ""

# 环境变量检查
echo "[1/6] 检查环境变量..."
if [ -z "$DATABASE_URL" ]; then
  echo "⚠️  警告: DATABASE_URL 未设置，使用默认值"
  export DATABASE_URL="postgresql://postgres:postgres@db:5432/meeting_room"
fi
echo "✅ 环境变量已就绪"
echo ""

# 解析数据库连接信息（使用更简单的方法）
echo "[2/6] 解析数据库连接..."

# 从 DATABASE_URL 提取信息
# 格式: postgresql://user:password@host:port/dbname

# 提取主机（@ 和 : 或 / 之间）
DB_HOST=$(echo "$DATABASE_URL" | sed 's/.*@//;s/:.*//;s/\/.*//')
if [ -z "$DB_HOST" ] || [ "$DB_HOST" = "localhost" ]; then
  DB_HOST="db"
fi

# 提取端口
DB_PORT=$(echo "$DATABASE_URL" | sed 's/.*@[^:]*://;s/\/.*//')
if [ -z "$DB_PORT" ] || ! echo "$DB_PORT" | grep -qE '^[0-9]+$'; then
  DB_PORT="5432"
fi

# 提取用户和密码（更简单的方法，基于 docker-compose 的默认配置）
# 默认: postgresql://postgres:postgres@db:5432/meeting_room
if echo "$DATABASE_URL" | grep -q "postgres:postgres@"; then
  DB_USER="postgres"
  DB_PASS="postgres"
else
  # 尝试从 URL 提取
  DB_USER=$(echo "$DATABASE_URL" | awk -F'[/:@]' '{print $4}')
  DB_PASS=$(echo "$DATABASE_URL" | awk -F'[@:]' '{print $4}')
fi

# 如果提取失败，使用默认值
DB_USER=${DB_USER:-postgres}
DB_PASS=${DB_PASS:-postgres}

echo "   主机: $DB_HOST"
echo "   端口: $DB_PORT"
echo "   用户: $DB_USER"
echo "✅ 数据库连接信息已解析"
echo ""

# 等待数据库就绪
echo "[3/6] 等待数据库就绪..."
echo "   尝试连接到 $DB_HOST:$DB_PORT..."

MAX_WAIT=60
WAIT_COUNT=0

while [ $WAIT_COUNT -lt $MAX_WAIT ]; do
  if PGPASSWORD="$DB_PASS" pg_isready -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -t 2 >/dev/null 2>&1; then
    echo ""
    echo "✅ 数据库已就绪!"
    break
  fi
  
  WAIT_COUNT=$((WAIT_COUNT + 1))
  echo "   等待数据库... ($WAIT_COUNT/$MAX_WAIT)"
  sleep 1
done

if [ $WAIT_COUNT -ge $MAX_WAIT ]; then
  echo ""
  echo "❌ 错误: 数据库连接超时 ($MAX_WAIT 秒)"
  echo "   请检查数据库服务是否正常启动"
  exit 1
fi

echo ""

# 确保 Prisma 客户端可用
echo "[4/6] 检查 Prisma 客户端..."
if [ -d "node_modules/.prisma" ]; then
  echo "✅ Prisma 客户端已存在"
else
  echo "🔧 生成 Prisma 客户端..."
  npx prisma generate
  echo "✅ Prisma 客户端生成完成"
fi
echo ""

# 同步数据库结构
echo "[5/6] 同步数据库结构..."
echo "   这可能需要几秒钟..."

# 尝试同步数据库
if npx prisma db push --accept-data-loss --skip-generate 2>&1; then
  echo "✅ 数据库结构同步完成!"
else
  echo "⚠️  数据库同步可能存在问题，但继续尝试启动..."
  # 即使失败也继续，因为可能是已经同步过了
fi

echo ""

# 初始化种子数据（首次运行时）
echo "[6/6] 检查种子数据..."

# 使用一个标记文件来记录是否已经初始化过
SEED_MARKER="/app/data/.seed_completed"

# 确保数据目录存在
mkdir -p /app/data

if [ ! -f "$SEED_MARKER" ]; then
  echo "🌱 首次运行，执行种子数据初始化..."
  echo "   这将创建测试账号和会议室..."
  
  # 尝试执行种子数据
  if npx prisma db seed 2>&1; then
    # 创建标记文件
    touch "$SEED_MARKER"
    echo ""
    echo "✅ 种子数据初始化完成!"
    echo ""
    echo "📋 测试账号已创建:"
    echo "   - 员工: employee / employee123"
    echo "   - 员工2: employee2 / employee456"
    echo "   - 安保: security / security123"
    echo "   - 管理员: admin / admin123"
  else
    echo "⚠️  种子数据执行失败（可能已存在）"
    # 即使失败也创建标记，避免重复尝试
    touch "$SEED_MARKER" 2>/dev/null || true
  fi
else
  echo "📦 种子数据已存在，跳过初始化"
fi

echo ""
echo "========================================"
echo "  初始化完成!"
echo "  启动应用服务器..."
echo "  访问地址: http://localhost:3000"
echo "========================================"
echo ""

# 启动 Next.js（非 standalone 模式）
exec npm start
