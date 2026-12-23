# 部署到服务器（Ubuntu 22.04 / 24.04 + 香港轻量服务器）

目标：一台 2C2G 的 Linux 服务器，Node 托管 Next.js，Caddy 自动 HTTPS，systemd 守护，cron 每日备份。

> 下文假设：服务器 SSH 用户有 sudo 权限；项目目录 `/opt/gofree`；域名 `example.com`（换成你的）；运行用户 `gofree`。

## 1. 服务器初始化

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git ufw caddy

# 防火墙：只开 SSH / HTTP / HTTPS
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable

# 安装 Node.js 22 LTS（NodeSource）
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v && npm -v
```

## 2. 创建运行用户与目录

```bash
sudo useradd --system --create-home --shell /usr/sbin/nologin gofree
sudo mkdir -p /opt/gofree
sudo chown gofree:gofree /opt/gofree
```

## 3. 拉取代码

```bash
sudo -u gofree git clone git@github.com:Sanritian/GoFree.git /opt/gofree
# 或使用 HTTPS：
# sudo -u gofree git clone https://github.com/Sanritian/GoFree.git /opt/gofree
```

私有仓库需要给 `gofree` 用户配置 deploy key，或先用自己的账号 clone 后 `chown -R gofree:gofree /opt/gofree`。

## 4. 配置环境变量

```bash
sudo -u gofree cp /opt/gofree/.env.example /opt/gofree/.env.local
sudo -u gofree nano /opt/gofree/.env.local
```

必须修改：

```ini
DATABASE_URL=file:data/gofree.db
ADMIN_USERNAME=你的后台账号
ADMIN_PASSWORD=强密码
AUTH_SECRET=（用 openssl rand -base64 32 生成）
NEXT_PUBLIC_SITE_URL=https://example.com
```

> `NEXT_PUBLIC_SITE_URL` 在构建时会被写入页面元信息，务必先填好再构建。

## 5. 安装依赖、构建、建库

```bash
cd /opt/gofree
sudo -u gofree npm ci
sudo -u gofree npm run build
sudo -u gofree npm run db:migrate
# 可选：写入示例数据（会清空现有数据，正式站不要执行）
# sudo -u gofree npm run db:seed
```

内存只有 1G 的机器构建容易失败，建议加 swap：

```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

## 6. systemd 守护

仓库自带 `deploy/gofree.service`：

```bash
sudo cp /opt/gofree/deploy/gofree.service /etc/systemd/system/gofree.service
sudo systemctl daemon-reload
sudo systemctl enable --now gofree
sudo systemctl status gofree
curl -I http://127.0.0.1:3000          # 应返回 200 / 307
```

日志：`sudo journalctl -u gofree -f`

## 7. Caddy 反向代理 + HTTPS

1. 在域名服务商处添加 A 记录：`example.com` → 服务器公网 IP（建议用 Cloudflare 管理 DNS，先关闭小黄云或保持代理均可，Caddy 申请证书时用 DNS only 更稳）。
2. 配置 Caddy：

```bash
sudo cp /opt/gofree/deploy/Caddyfile /etc/caddy/Caddyfile
sudo nano /etc/caddy/Caddyfile   # 把 example.com 换成你的域名
sudo systemctl reload caddy
```

Caddy 会自动申请并续期 Let's Encrypt 证书，之后访问 `https://example.com` 即可。

## 8. 每日自动备份

```bash
sudo -u gofree crontab -e
```

加入：

```cron
0 4 * * * cd /opt/gofree && /usr/bin/npm run db:backup >> /home/gofree/backup.log 2>&1
```

备份文件在 `/opt/gofree/backups/`（保留最近 14 份）。建议再定期下载一份到本地或对象存储。

## 9. 更新版本

```bash
cd /opt/gofree
sudo -u gofree git pull
sudo -u gofree npm ci
sudo -u gofree npm run build
sudo -u gofree npm run db:migrate
sudo systemctl restart gofree
```

## 10. 上线后检查清单

- [ ] `https://example.com` 可访问，证书有效
- [ ] `/admin` 未登录跳转登录页；用 `ADMIN_USERNAME` / `ADMIN_PASSWORD` 能登录
- [ ] `NEXT_PUBLIC_SITE_URL` 正确：`/sitemap.xml`、`/feed.xml` 里的域名是正式域名
- [ ] 后台「设置」里确认站名、信任条、开站日期；需要时配置通知（webhook / Telegram）并点「发送测试通知」
- [ ] 提交一条测试线报 → 后台待审可见 → 通过后首页出现
- [ ] `AUTH_SECRET`、`ADMIN_PASSWORD` 不是默认值；`data/` 与 `.env.local` 未提交到 git
- [ ] cron 备份已生效（手动跑一次 `npm run db:backup` 确认）
- [ ] 如使用 AI 预审：设置 → AI 辅助填写接口/Key，点「拉取模型」后保存

## 常见问题

- **Caddy 申请证书失败**：确认域名 A 记录已生效（`dig +short example.com`）、80/443 端口放行；Cloudflare 开启代理时先切为 DNS only 再试。
- **502 Bad Gateway**：`sudo systemctl status gofree` 看进程是否起来，`journalctl -u gofree -n 100` 看报错（常见是 `.env.local` 缺 `AUTH_SECRET` 或端口不是 3000）。
- **构建 OOM**：加 swap 或换 2G 内存规格。
- **从本地 SQLite 迁到 Turso**：把 `DATABASE_URL` 改为 `libsql://...`（另配 `TURSO_AUTH_TOKEN`，`src/db/index.ts` 的 createClient 需加上 `authToken`），再用 `npm run db:migrate`。
