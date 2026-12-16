<p align="right">
  <img width="88" alt="Fulei" src="./public/logo.png">
</p>

# Fulei 图床

Fulei 是我个人博客 [拾光小记](https://blog.073877.xyz/) 配套使用的图床程序：图片不落服务器，直接提交进你自己的 GitHub 仓库，再通过 jsDelivr 等 CDN 对外提供访问。

- 在线使用，无需下载安装
- 支持 GitHub OAuth 授权登录与 GitHub Token 登录
- 图片上传、链接生成、批量管理与常用图片工具箱一体化
- 内置图片水印、压缩、链接格式转换等开关

## 如何使用

1. 用 GitHub OAuth 授权登录（需先安装 Fulei GitHub APP），或填写具有 `repo` 权限的 GitHub Token 登录。
2. 在图床配置里确认仓库与分支（默认仓库 `fulei-images-hosting`，分支 `master`）。
3. 到上传图片页拖拽或粘贴图片，复制生成的链接即可。

站内「使用指南」页面有完整的分步说明与常见问题。

## 本地运行

```bash
corepack enable
corepack pnpm install
corepack pnpm dev      # http://localhost:4000
corepack pnpm build    # 产物输出到 dist/
```

环境变量写在 `.env.development` / `.env.production`，涉及 OAuth 的 `VITE_CLIENT_ID`、`VITE_INSTALL_URL`、`VITE_REDIRECT_URI`。

## 用 Docker 部署

仓库自带两个镜像：`fulei-web`（Nginx 托管静态站点）和 `fulei-oauth`（换 Token 后端），由 `docker-compose.yml` 一起拉起来，前端 OAuth 登录开箱即用。

```bash
cp server/oauth.env.example server/oauth.env   # 填 Client Secret
docker compose up -d --build                   # 访问 http://服务器IP:8080
```

`server/oauth.env` 里填 `GITHUB_CLIENT_ID`、`GITHUB_CLIENT_SECRET`，以及允许的来源/回调：把 `ALLOWED_ORIGINS`、`ALLOWED_REDIRECTS` 改成你实际访问的地址（例如 `https://img.example.com`）。凭据不会打进镜像。

说明：

- 打包产物是纯静态文件，`fulei-web` 镜像里只有 Nginx；图片直连 GitHub API，不经过这台服务器。
- 容器内前端用相对路径 `/api/github-authorize`（Dockerfile 里的 `VITE_AUTHORIZE_API` 构建参数），Nginx 反代到 `fulei-oauth:4010`，所以不存在跨域问题。
- 路由是 hash 模式（`/#/upload`），Nginx 的 `try_files` 只是兜底。
- 想换端口改 `docker-compose.yml` 的 `8080:80`；想绑域名就在前面再加一层 Nginx / Caddy 反代，并把 `.env.production` 的 `VITE_REDIRECT_URI` 改成对外域名后重新构建。
- 只想要静态站点、不用 OAuth 时，可以只起 `fulei-web`：`docker compose up -d --build fulei-web`（此时用「填写 Token」方式登录）。
- `public/CNAME` 是给 GitHub Pages 用的自定义域名文件，Docker 部署时忽略即可。
- 换 Token 后端也可以单独跑：`docker build -t fulei-oauth ./server`，再 `docker run -d -p 4010:4010 --env-file server/oauth.env fulei-oauth`。

## GitHub App 与换 Token 后端

OAuth 授权登录依赖一个 GitHub App 和一个换 Token 的小后端：`client_secret` 不能出现在前端，必须在服务端把回调的 `code` 换成 `access_token`。

### 1. 注册 GitHub App

浏览器打开 `server/github-app-setup.html`（本机双击即可，需已登录 GitHub），点「创建 GitHub App」。这个页面会把下面的配置一次性提交给 GitHub：

| 配置项 | 值 |
| --- | --- |
| App name | `Fulei Image Hosting` |
| Homepage URL | `https://img.073877.xyz` |
| Callback URL | `http://localhost:4000`、`https://img.073877.xyz`（两个都填） |
| 仓库权限 | Contents `Read and write`、Administration `Read and write`、Metadata `Read-only` |
| Webhook | 不勾 Active |
| Request user authorization (OAuth) during installation | 勾上 |
| Where can this App be installed | Any account |

建好后记下 **Client ID**，并在 App 设置页点「Generate a new client secret」拿到 **Client Secret**（只显示一次）。手动建也行，参数与上表一致。

### 2. 换 Token 后端（三种放法，选一种）

| 方式 | 文件 | 适用 |
| --- | --- | --- |
| Cloudflare Pages Functions | `functions/api/github-authorize.js` | 站点部署在 Cloudflare Pages，与前端同源，`VITE_AUTHORIZE_API = /api/github-authorize`，不用处理跨域 |
| Cloudflare Worker | `server/worker.js` | 想独立一个域名/接口时用，需配 `ALLOWED_ORIGINS`、`ALLOWED_REDIRECTS` |
| Node 服务 | `server/node.mjs` | 本机调试、NAS、Docker，零依赖，Node 18+ |

最省事的是 `docker compose`（见上文「用 Docker 部署」），一条命令同时起前端和这个后端；下面分别说单独部署时怎么配。

EdgeOne Pages / Cloudflare Pages 都是同源方案（推荐，`functions/api/github-authorize.js` 一份代码两边通用）：

1. 项目 → 设置 → 环境变量，添加 `GITHUB_CLIENT_ID`、`GITHUB_CLIENT_SECRET`（Secret 类型），可选 `ALLOWED_REDIRECTS=https://img.073877.xyz,http://localhost:4000`。
2. 生产分支设为 `master` 并触发一次构建，`/api/github-authorize?code=...` 就会由 `functions/` 接管。
3. `.env.production` 里 `VITE_AUTHORIZE_API` 保持相对路径 `/api/github-authorize`，前端与接口同源，不用处理跨域。

本机调试：

```bash
GITHUB_CLIENT_ID=xxx GITHUB_CLIENT_SECRET=xxx node server/node.mjs
# 默认监听 http://localhost:4010/api/github-authorize，对应 .env.development
```

### 3. 前端环境变量

`VITE_CLIENT_ID` 填上一步的 Client ID；`VITE_AUTHORIZE_API` 指向换 Token 接口；`VITE_INSTALL_URL`、`VITE_INSTALL_URL_USER` 里的 App slug 换成自己 App 的（`https://github.com/apps/<slug>/...`）。

## 部署到静态托管平台

`corepack pnpm build` 之后把 `dist/` 整个目录上传即可，适合 GitHub Pages、Cloudflare Pages、Vercel、Netlify、宝塔、对象存储静态网站这类平台。构建命令 `pnpm build`，输出目录 `dist`，无需 Node 运行时。

### 腾讯云 EdgeOne Makers

仓库自带 `edgeone.json`，导入后不用手填构建参数：

1. EdgeOne 控制台 → Makers → 创建项目 → 导入 Git 仓库，选 `fulei073877/fulei-image-hosting`（或你的 fork）。
2. 框架选 Vite，构建配置会被 `edgeone.json` 覆盖：安装 `HUSKY=0 pnpm install --frozen-lockfile`、构建 `pnpm build`、输出 `dist`、Node `22.11.0`。
3. 生产分支选 `master`，点部署；之后每次 push 自动重新部署。
4. 项目设置里加环境变量 `GITHUB_CLIENT_ID`、`GITHUB_CLIENT_SECRET`，把 OAuth 换 Token 接口一并跑起来（`functions/api/github-authorize.js` 会自动映射成 `/api/github-authorize`）。
5. 不想接 Git 也可以用「直接上传」，把本地 `dist/` 拖进去——但这种方式只有静态文件，没有 Functions，OAuth 登录会不可用，只能走手动填 Token。想用 OAuth 就必须接 Git 仓库。

注意：Makers 原生支持 `pnpm-lock.yaml`（pnpm 6–11），本项目锁的是 7.33.7，能直接识别；`.env.production` 里的 `VITE_REDIRECT_URI` 要改成 Makers 给的域名，OAuth 回跳才对。

### Cloudflare Pages

仓库自带 `wrangler.toml`（`pages_build_output_dir = "dist"`）和 `public/_headers`（入口页与 `sw.js` 不缓存、`/assets/*` 长缓存）。

- 控制台连 Git：框架预设选 Vite，构建命令 `pnpm build`，输出目录 `dist`，环境变量加 `HUSKY=0`（构建环境里执行 husky 的 git 钩子没必要）和 `NODE_VERSION=22`。
- CLI：`npx wrangler pages deploy dist --project-name fulei-image-hosting`。

hash 路由不需要 `_redirects`，静态产物直接可用。

### 阿里云 OSS 静态网站托管

仓库自带上传脚本，走 [ossutil](https://help.aliyun.com/zh/oss/developer-reference/ossutil)：

```bash
export OSS_BUCKET=your-bucket
export OSS_ENDPOINT=oss-cn-beijing.aliyuncs.com
bash scripts/deploy-oss.sh          # Windows 用 pwsh -File scripts/deploy-oss.ps1
```

脚本会构建、增量上传 `dist/`，再给 `index.html`、`sw.js` 打 `no-cache`，给 `assets/` 打一年期强缓存。控制台还需要两步：Bucket 里开启「静态页面」把默认首页设为 `index.html`，然后把自定义域名绑到该 Bucket（或前置阿里云 CDN，缓存规则同样按上面的来）。OSS 默认域名是 http，正式用建议绑自己已备案的域名并开 HTTPS。

## 目录结构

```
src/
├── common/          常量、模型、GitHub API 封装
├── components/      侧栏、头像、设置、导航等通用组件
├── views/           图床配置 / 上传 / 管理 / 设置 / 工具箱 / 使用指南
├── locales/         简体、繁体、英文文案
├── router/          路由与页面标题
└── styles/          全局样式与组件观感覆盖

functions/api/       Cloudflare Pages Function：OAuth 换 Token 接口
server/              GitHub App 注册页、Worker / Node 两种换 Token 后端
scripts/             阿里云 OSS 等部署脚本
```

## 许可

本项目基于 AGPL-3.0 协议授权的开源图床项目二次开发，许可证全文见 [LICENSE](./LICENSE)。二次分发或部署为公开服务时，请遵守该协议保留许可证与源码可得性要求。
