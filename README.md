<p align="right">
  <img width="88" alt="拾光" src="./public/logo.png">
</p>

# 拾光图床

拾光是我个人博客 [拾光小记](https://blog.073877.xyz/) 配套使用的图床程序：图片不落服务器，直接提交进你自己的 GitHub 仓库，再通过 jsDelivr 等 CDN 对外提供访问。

- 在线使用，无需下载安装
- 只支持 GitHub Token 登录（Token 只留在你自己的浏览器里）
- 图片上传、链接生成、批量管理与常用图片工具箱一体化
- 内置图片水印、压缩、链接格式转换等开关

## 如何使用

1. 在 GitHub 生成一个带 `repo` 权限的 Token，粘贴到登录框即可登录。
2. 在图床配置里确认仓库与分支（默认仓库 `shiguang-images-hosting`，分支 `master`）。
3. 到上传图片页拖拽或粘贴图片，复制生成的链接即可。

站内「使用指南」页面有完整的分步说明与常见问题。

## 本地运行

```bash
corepack enable
corepack pnpm install
corepack pnpm dev      # http://localhost:4000
corepack pnpm build    # 产物输出到 dist/
```

前端变量写在 `.env.development` / `.env.production`，全部变量名与示例值见下文[环境变量一览](#环境变量一览)。

## 用 Docker 部署

仓库自带 `fulei-web` 镜像（Nginx 托管静态站点），一条命令起站点：

```bash
docker compose up -d --build                   # 访问 http://服务器IP:8080
```

说明：

- 打包产物是纯静态文件，镜像里只有 Nginx；图片直连 GitHub API，不经过这台服务器。
- 路由是 hash 模式（`/#/upload`），Nginx 的 `try_files` 只是兜底。
- 想换端口改 `docker-compose.yml` 的 `8080:80`；想绑域名就在前面再加一层 Nginx / Caddy 反代，再把 `.env.production` 里的 `VITE_PROJECT_REPO`、`VITE_PAGES_DOMAIN` 改成自己的后重新构建。
- `public/CNAME` 是给 GitHub Pages 用的自定义域名文件，Docker 部署时忽略即可。

## 环境变量一览

一共两类：前端构建变量（写进 `.env.*`，会打进静态产物）和平台构建变量（CI 里用的）。表里的「本站值」是 `img.073877.xyz` 这一套的实际配置，自己部署时把域名、仓库换成自己的。

### 前端构建变量（`.env.development` / `.env.production`）

| 变量名 | 本站值 | 示例（换域名后） | 说明 |
| --- | --- | --- | --- |
| `VITE_PROJECT_REPO` | `fulei073877/fulei-image-hosting` | `<你的账号>/<你的仓库>` | 本项目源码仓库，用于「给项目点 Star」 |
| `VITE_PAGES_DOMAIN` | 留空 | 留空用 `{{owner}}.github.io`；填了就给图片链接换成你的 Pages 自定义域 | 图床仓库 Pages 的域名。国内直连 `github.io` 常被污染，绑了自定义域（如 `img.example.com`）就填这里。也可以不改变量，在站点「设置 → 图片链接规则」里直接改 GitHub Pages 那条规则 |
| `VITE_USE_PWA` | 生产 `true`、开发 `false` | 按需 | 是否生成并注册 Service Worker |

### 平台构建变量

| 变量名 | 值 | 用在哪 |
| --- | --- | --- |
| `HUSKY` | `0` | EdgeOne / Cloudflare Pages / Docker 构建时跳过 git 钩子 |
| `NODE_VERSION` | `22` | Cloudflare Pages |
| `NODE_VERSION` / `PNPM_VERSION` | 见 `edgeone.json`（Node `22.11.0`） | EdgeOne Makers 已被 `edgeone.json` 覆盖，不用手填 |

## 部署到静态托管平台

`corepack pnpm build` 之后把 `dist/` 整个目录上传即可，适合 GitHub Pages、Cloudflare Pages、Vercel、Netlify、宝塔、对象存储静态网站这类平台。构建命令 `pnpm build`，输出目录 `dist`，无需 Node 运行时。

### 腾讯云 EdgeOne Makers

仓库自带 `edgeone.json`，导入后不用手填构建参数（分步截图与注意事项见 [edgeone-makers-deploy.md](./edgeone-makers-deploy.md)）：

1. EdgeOne 控制台 → Makers → 创建项目 → 导入 Git 仓库，选 `fulei073877/fulei-image-hosting`（或你的 fork）。
2. 框架选 Vite，构建配置会被 `edgeone.json` 覆盖：安装 `HUSKY=0 pnpm install --frozen-lockfile`、构建 `pnpm build`、输出 `dist`、Node `22.11.0`。
3. 生产分支选 `master`，点部署；之后每次 push 自动重新部署。也可以用「直接上传」把本地 `dist/` 拖进去。

注意：Makers 原生支持 `pnpm-lock.yaml`（pnpm 6–11），本项目锁的是 7.33.7，能直接识别。

### Cloudflare Pages

仓库自带 `wrangler.toml`（`pages_build_output_dir = "dist"`）和 `public/_headers`（入口页与 `sw.js` 不缓存、`/assets/*` 长缓存）。

- 控制台连 Git：框架预设选 Vite，构建命令 `pnpm build`，输出目录 `dist`，环境变量填 `HUSKY=0`、`NODE_VERSION=22`。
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

scripts/             阿里云 OSS 等部署脚本
```

## 许可

本项目基于 AGPL-3.0 协议授权的开源图床项目二次开发，许可证全文见 [LICENSE](./LICENSE)。二次分发或部署为公开服务时，请遵守该协议保留许可证与源码可得性要求。
