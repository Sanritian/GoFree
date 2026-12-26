# 羊毛线报站 · GoFree

> 每日人工审核的优惠线报站：纸媒风阅读体验，游客可提交线报，编辑在后台审核发布，到期自动标失效。

一个为单人运营设计、面向「今日快报」阅读体验的线报站：**人工审核**保证信息质量，**结构化字段**让优惠信息一眼看懂，**轻量技术栈**让维护成本尽量低。

---

## ✨ 功能一览

### 前台

- **纸媒风首页**：报头（站名 / 期号 / 今日收录数）、信任条、分类 Tab、编辑精选 2 条、按「今天 / 昨天 / 更早」分组的时间线
- **列表项**：左侧等宽时间列、分类/来源/「已审」戳、标题、状态行、可展开倒计时、标签
- **有效期类型**：`限时`（倒计时 + 到期自动失效）、`长期有效`、`一次性`（领完即止，后台手动标失效）
- **倒计时**：列表到分钟、详情到秒；剩不足 1 小时自动变「即将结束」；归零时整条自动弱化
- **搜索**：标题/正文/厂商/平台/标签/额度模糊匹配，550ms 防抖自动搜索，本机搜索历史；与分类 Tab 组合（切分类保留关键词）
- **详情页**：双栏布局（正文 + 吸顶行动卡）、正文自动识别「怎么薅 / 注意事项」并结构化排版、一句话结论、兑换码复制、含邀请码披露、最后核验时间、上一篇/下一篇、相关线报
- **提交页**：蜜罐、填写时长、限频、字段校验、同链接去重、草稿自动暂存、成功显示提交编号；「更多信息」折叠区可填厂商/类型/额度/门槛
- **纠错反馈**：关联线报 + 问题类型 + 说明，可选联系方式
- **夜间模式**：跟随系统 / 手动切换，记忆选择，刷新不闪白；前台后台统一
- **其他**：已失效隐藏开关、移动端底部提交条、回到顶部、骨架屏、空态提示、SEO（sitemap / robots / OpenGraph）、RSS（`/feed.xml`）

### 后台

- **待审队列**：按关键词/分类筛选、查看补充说明、疑似重复提示（链接/标题）、快捷键（`↑↓` 切换 / `A` 通过 / `R` 驳回）、批量通过/驳回、新提交自动轮询提示
- **编辑后通过**：可修改标题/链接/分类/有效期/上线时间/精选/草稿及结构化字段，支持「预览效果」
- **AI 预审建议**（可选）：手动点击调用兼容 OpenAI 接口的模型，给出字段/一句话结论/风险提示建议，可一键填入表单，不会自动通过
- **线报管理**：搜索 + 分类/来源/状态筛选（草稿·定时 / 24h 内到期 / 长期·一次性 / 已失效 / 已下线 / 回收站）、批量上线/下线/失效/改分类/删除、「确认有效」刷新核验时间、移入回收站可恢复或彻底删除
- **分类管理**：新增 / 改名 / 改 slug / 排序，被引用时禁止删除
- **记录**：审核历史（可恢复待审）+ 操作日志 + 数据统计（提交量、通过率、平均审核用时、分类分布）+ 数据健康检查 + 纠错反馈处理
- **站点设置**：站名/副标题/信任条/开站日期/公告、提交开关、维护模式、自定义驳回理由、通知配置与测试、AI 接口配置与「拉取模型」、域名/关键词黑名单
- **导出与备份**：CSV / JSON 导出（线报、提交、反馈）；`npm run db:backup` 本地备份（保留最近 14 份）
- **待办提醒**：超时未审、超时草稿、待处理纠错、24h 内到期集中提示

---

## 🧱 技术栈

| 层 | 选型 |
|---|---|
| 框架 | Next.js 16（App Router / Server Actions / PPR） |
| UI | React 19 + Tailwind CSS v4（CSS 优先 `@theme` Token） |
| 数据库 | SQLite（`@libsql/client`，可切换 Turso） |
| ORM | Drizzle ORM + drizzle-kit |
| 语言 | TypeScript 5 |
| 运行时 | Node.js ≥ 20（开发环境 v26） |

无 UI 组件库、无外部图片、无客户端状态库，依赖保持最少。

---

## 🚀 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 配置环境变量
cp .env.example .env.local
# 首次部署无需填写管理员账号（启动后按引导在 /setup 创建管理员）；AUTH_SECRET 可不填，会自动生成

# 3. 建库与示例数据
npm run db:migrate
npm run db:seed          # 可选：写入 9 个分类、20+ 条示例线报和待审提交

# 4. 启动开发服务器
npm run dev
```

- 前台：<http://localhost:3000>
- 后台：<http://localhost:3000/admin>（首次部署会引导到 `/setup` 创建第一个管理员；之后可在后台「账号管理」中维护管理员账号和密码）

---

## ⚙️ 环境变量

| 变量 | 必填 | 说明 |
|---|---|---|
| `DATABASE_URL` | 是 | 默认 `file:data/gofree.db`；使用 Turso 时改为 `libsql://...` |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | 否 | 旧版部署兼容/引导管理员：仅在数据库还没有任何管理员时生效，首次访问会自动以哈希形式入库；已有管理员后不再覆盖库内账号。新部署建议留空，改用 `/setup` 页面创建管理员 |
| `AUTH_SECRET` | 否 | 会话签名密钥；留空会自动生成并保存到 `data/.auth-secret`，一般无需填写 |
| `NEXT_PUBLIC_SITE_URL` | 部署必填 | 站点对外地址，用于 sitemap / RSS / OpenGraph，如 `https://example.com` |
| `NEXT_PUBLIC_SITE_LAUNCH_DATE` | 否 | 「第 N 期」起算日期，默认 `2026-12-23`；后台站点设置可覆盖 |
| `NOTIFY_WEBHOOK_URL` / `NOTIFY_WEBHOOK_TYPE` | 否 | 新提交通知：企业微信 / 钉钉 / 飞书 / 通用 JSON（`wecom` `dingtalk` `feishu` `json`） |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | 否 | 新提交通知：Telegram |
| `AI_API_BASE` / `AI_API_KEY` / `AI_MODEL` | 否 | AI 预审辅助，兼容 OpenAI Chat Completions 接口 |

> 通知与 AI 接口也可以直接在后台「设置」里填写；环境变量优先。

> **首次部署与账号管理**：打开站点会自动进入 `/setup` 初始化页面，创建第一个管理员账号和密码；创建完成后 `/setup` 自动关闭并跳转登录页。已有部署登录后台进入「账号管理」，可以新增管理员、修改用户名、修改/重置密码和删除账号（至少保留一个管理员；修改或重置密码会使该账号原有登录会话失效）。

---

## 🛠 常用脚本

| 命令 | 说明 |
|---|---|
| `npm run dev` | 启动开发服务器（Turbopack） |
| `npm run build` | 生产构建 |
| `npm run start` | 启动生产服务 |
| `npm run lint` | ESLint 检查 |
| `npm run db:generate` | 根据 `src/db/schema.ts` 生成迁移 |
| `npm run db:migrate` | 执行迁移 |
| `npm run db:seed` | 重建示例数据（会清空现有数据，仅用于开发） |
| `npm run db:backup` | 备份 SQLite 到 `backups/`，保留最近 14 份 |

建议在服务器 crontab 中每天执行备份：

```cron
0 4 * * * cd /path/to/GoFree && npm run db:backup >> logs/backup.log 2>&1
```

---

## 📁 目录结构

```
src/
├── app/
│   ├── (site)/                 # 前台路由（共用报头/页脚）
│   │   ├── page.tsx            # 首页（搜索 + 分类 + 精选 + 时间线）
│   │   ├── posts/[id]/         # 详情页
│   │   ├── submit/             # 提交线报
│   │   └── feedback/           # 纠错反馈
│   ├── admin/                  # 审核后台
│   │   ├── page.tsx            # 待审队列 + 待办提醒
│   │   ├── posts/              # 线报管理（含新建 / 编辑 / CSV 导入）
│   │   ├── categories/         # 分类管理
│   │   ├── records/            # 审核历史 / 操作日志 / 统计 / 纠错反馈
│   │   ├── settings/           # 站点设置
│   │   ├── submissions/[id]/   # 编辑后通过（含 AI 预审）
│   │   └── export/             # CSV / JSON 导出
│   ├── actions/                # Server Actions（提交 / 审核 / 登录）
│   ├── feed.xml/, sitemap.ts, robots.ts
│   ├── layout.tsx, globals.css # 根布局、设计 Token、夜间模式
├── components/                 # 前台与通用组件
├── db/                         # schema、连接、迁移、migrate 脚本
├── lib/                        # 业务逻辑（posts / submissions / auth / settings / ai-assist ...）
└── proxy.ts                    # 后台入口鉴权（未登录 307 到登录页）
scripts/                        # seed / backup
docs/                           # 设计方向与首页原型
```

---

## 🎨 设计说明

视觉方向为 **A「今日快报」纸媒风**：纸白底（`#FBFAF7`）、墨黑正文、报头红强调色、衬线报头与分组标题、等宽时间与倒计时、分隔线列表、无卡片阴影。所有颜色 / 字体 / 状态色集中在 `src/app/globals.css` 的 `@theme` Token，夜间模式通过覆盖同一套 CSS 变量实现。

- 设计文档：[`docs/design-directions.md`](docs/design-directions.md)
- 首页静态原型：[`docs/mockups/home.html`](docs/mockups/home.html)

---

## 🛡 安全与防刷

- 提交防刷：蜜罐字段、填写时长（< 3 秒拒绝）、同 IP 限频（10 分钟 3 条）、URL 校验、域名黑名单、关键词屏蔽、同链接去重
- 后台鉴权：`proxy.ts` 入口校验会话 cookie（HMAC 签名、HttpOnly、7 天过期），每个 Server Action 内再次 `requireSession()`；登录失败限频（15 分钟 5 次）
- 内容安全：正文纯文本渲染，不解析 HTML；外链带 `rel="noopener noreferrer nofollow"`
- AI 辅助：提交内容作为不可信数据隔离，仅输出 JSON 建议，不自动通过/发布

---

## 🚢 Docker Compose 部署

确保 Docker 已启动、当前用户有权限访问 Docker，并安装了 Compose 插件：

```bash
docker version
docker compose version
```

在项目根目录先配置环境变量：

```bash
cp .env.example .env.local
# 首次部署无需设置管理员账号，启动后打开页面按引导在 /setup 创建管理员（NEXT_PUBLIC_SITE_URL 见下方）
```

`NEXT_PUBLIC_SITE_URL` 会在构建时写入页面，通过 `.env` 或当前 shell 变量传给 compose：

```bash
echo 'NEXT_PUBLIC_SITE_URL=http://服务器公网IP:3000' >> .env
```

首次部署：

```bash
docker compose config --quiet
docker compose up -d --build
docker compose ps
docker compose logs --tail=100 -f gofree
```

容器启动时会自动执行数据库迁移；访问 `http://服务器公网IP:3000`，首次部署会引导到 `/setup` 设置管理员账号和密码，之后后台为 `/admin`。默认端口 3000，可用 `.env` 里的 `GOFREE_PORT` 修改。服务器防火墙 / 云安全组需要放行对应端口。

> 从旧版本升级时如仍保留 `.env.local` 的 `ADMIN_USERNAME` / `ADMIN_PASSWORD`，首次访问会自动将原管理员账号哈希入库并跳过 `/setup`，原账号密码可继续登录；登录后可在后台「账号管理」修改。

| 操作 | 命令 |
|---|---|
| 查看容器和端口 | `docker compose ps` |
| 跟踪日志 | `docker compose logs --tail=100 -f gofree` |
| 拉取更新并重建 | `git pull --ff-only` 后 `docker compose up -d --build` |
| 停止并移除容器 | `docker compose down` |
| 手动备份 | `docker compose exec gofree npm run db:backup` |

数据库文件和备份挂载在宿主机 `./data`、`./backups`，重建容器不丢数据。定时备份可加到宿主机 crontab：

```cron
0 4 * * * cd /opt/gofree && /usr/bin/docker compose exec -T gofree npm run db:backup >> /var/log/gofree-backup.log 2>&1
```

> 不要在生产环境运行 `db:seed`（会清空现有数据）。如需切到 Turso，把 `.env.local` 的 `DATABASE_URL` 改为 `libsql://...` 并配置 token 即可。
