# Docker 部署

适用于已安装 Docker 的 Linux 服务器（Ubuntu / Debian 等），无需在宿主机安装 Node。

## 1. 安装 Docker

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo systemctl enable --now docker
docker --version
sudo docker compose version
```

## 2. 拉取代码

```bash
sudo mkdir -p /opt/gofree
sudo chown $USER:$USER /opt/gofree
git clone https://github.com/Sanritian/GoFree.git /opt/gofree
cd /opt/gofree
```

## 3. 配置环境变量

```bash
cp .env.example .env.local
nano .env.local
```

必须修改：

```ini
DATABASE_URL=file:data/gofree.db
ADMIN_USERNAME=你的后台账号
ADMIN_PASSWORD=强密码
AUTH_SECRET=（openssl rand -base64 32 生成）
NEXT_PUBLIC_SITE_URL=http://服务器公网IP:3000
```

> `NEXT_PUBLIC_SITE_URL` 同时用于构建（compose 的 build args）和运行时，改完要重新 `build`。

## 4. 构建并启动

```bash
sudo docker compose up -d --build
sudo docker compose logs -f app
```

容器启动时会自动执行 `npm run db:migrate`（幂等）再启动 Next.js。
首次部署成功后访问 `http://服务器公网IP:3000`，后台 `http://服务器公网IP:3000/admin`。

> 云服务器安全组 / 防火墙需放行 3000 端口。

## 5. 备份

数据在宿主机 `./data`，备份在 `./backups`（已挂载卷，重建容器不丢）。

```bash
sudo docker compose exec app npm run db:backup
```

宿主机 crontab 每天自动备份：

```cron
0 4 * * * cd /opt/gofree && /usr/bin/docker compose exec -T app npm run db:backup >> /var/log/gofree-backup.log 2>&1
```

## 6. 更新版本

```bash
cd /opt/gofree
git pull
sudo docker compose up -d --build
```

## 7. 常用命令

```bash
sudo docker compose ps
sudo docker compose logs -f app
sudo docker compose restart app
sudo docker compose down          # 停止（数据卷在宿主机，不丢数据）
sudo docker compose exec app sh   # 进入容器
```

## 说明

- 不要执行 `docker compose run app npm run db:seed` 除非是测试环境（会清空现有数据）。
- 镜像基于 `node:22-bookworm-slim`；容器默认以 root 运行，便于直接写宿主机挂载的 `./data`、`./backups`（单人站够用）。
- 如果用域名 + HTTPS，再在宿主机加 Caddy/Nginx 反代到 `127.0.0.1:3000` 即可（可选）。
