FROM node:22-bookworm-slim

WORKDIR /app

ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ARG NEXT_PUBLIC_SITE_LAUNCH_DATE=2026-12-23
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_SITE_LAUNCH_DATE=$NEXT_PUBLIC_SITE_LAUNCH_DATE \
    NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0

EXPOSE 3000

# 启动前自动执行数据库迁移（幂等）
CMD ["sh", "-c", "npm run db:migrate && npm run start"]
