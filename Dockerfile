FROM node:20-alpine

WORKDIR /app

# 安装系统依赖
RUN apk add --no-cache \
    libc6-compat \
    openssl \
    postgresql-client

# 创建非 root 用户
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# 复制依赖文件
COPY package*.json ./

# 安装所有依赖（包括 devDependencies，用于构建）
RUN npm install

# 复制所有源代码
COPY . .

# 生成 Prisma 客户端
RUN npx prisma generate

# 构建 Next.js 应用
ENV NODE_ENV=production
RUN npm run build

# 复制启动脚本并设置权限
COPY start.sh /app/start.sh
RUN chmod +x /app/start.sh

# 创建数据目录
RUN mkdir -p /app/data && chown -R nextjs:nodejs /app

# 切换到非 root 用户
USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
ENV NODE_ENV=production

# 启动脚本
CMD ["/app/start.sh"]
