FROM node:22-bookworm-slim AS deps

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci


FROM node:22-bookworm-slim AS builder

WORKDIR /app

ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ARG NEXT_PUBLIC_SITE_LAUNCH_DATE=2026-12-23
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_SITE_LAUNCH_DATE=$NEXT_PUBLIC_SITE_LAUNCH_DATE \
    NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# 构建 Next.js，并把迁移 / 备份脚本打包成不依赖 tsx、drizzle-kit 的单个 CJS 文件。
RUN npm run build \
    && node_modules/.bin/esbuild src/db/migrate.ts \
        --bundle --platform=node --format=cjs --target=node22 \
        --outfile=.next/standalone/migrate.cjs \
        --external:@libsql/client --external:@libsql/core \
        --external:@libsql/hrana-client --external:libsql --external:ws \
    && node_modules/.bin/esbuild scripts/backup.ts \
        --bundle --platform=node --format=cjs --target=node22 \
        --outfile=.next/standalone/backup.cjs \
    && node -e 'const fs=require("fs");const p=".next/standalone/package.json";const j=JSON.parse(fs.readFileSync(p));j.scripts={start:"node server.js","db:migrate":"node migrate.cjs","db:backup":"node backup.cjs"};delete j.devDependencies;fs.writeFileSync(p,JSON.stringify(j,null,2));'


FROM node:22-bookworm-slim AS runner

WORKDIR /app

ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    NEXT_TELEMETRY_DISABLED=1

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
COPY --from=builder /app/src/db/migrations ./src/db/migrations

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/categories').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# 启动前自动执行数据库迁移（幂等）
CMD ["sh", "-c", "node migrate.cjs && node server.js"]
