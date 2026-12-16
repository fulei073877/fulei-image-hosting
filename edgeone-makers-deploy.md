---
title: 用 EdgeOne Makers 部署拾光图床：静态站点 + 一个边缘函数，把 GitHub OAuth 登录跑通
date: 2026-12-16 16:05:00
updated: 2026-12-16 16:05:00
description: 拾光图床（PicX v2.0 二次开发）在腾讯云 EdgeOne Makers 上的完整部署记录：改 edgeone.json、搬 edge-functions 函数、配环境变量、排查 401/404/400，最后绑上自己的域名。
keywords:
  - EdgeOne Makers
  - 图床
  - GitHub OAuth
  - Vite 部署
  - pnpm
categories:
  - 折腾记录
tags:
  - 图床
  - EdgeOne Makers
  - 部署教程
  - GitHub OAuth
---

拾光图床是我博客配套的图床程序：图片不落在服务器上，而是通过 GitHub API 直接提交进你自己的仓库，再用 jsDelivr 之类的 CDN 对外访问。整个前端是一份 Vite 打出来的纯静态产物，唯一的服务端逻辑是「用 code 换 access_token」那一个接口——因为 GitHub App 的 client_secret 绝对不能出现在浏览器里。

这种形态天生适合静态托管 + 边缘函数。这次把它放到腾讯云 EdgeOne Makers 上，走的是「导入 Git 仓库 → 自动构建 → edge-functions 接管 `/api/github-authorize`」这一套。整个过程踩了几个坑，尤其是函数目录名这一处，所以把步骤完整记下来。

<!-- more -->

## 一、先明确：这套图床在 Makers 上是两件事

| 模式 | 需要什么 | 能用的登录方式 | 适用 |
| --- | --- | --- | --- |
| 纯静态 | `pnpm build` 产物 `dist/` | 只能手填 GitHub Token | 自己用、5 分钟上线、想先看效果 |
| 静态 + 边缘函数 | `dist/` + `edge-functions/api/github-authorize.js` + 后端环境变量 | OAuth 授权登录 + Token 登录 | 给别人用、想一点就登录 |

两种模式共用同一份前端代码，差别只在有没有那个换 Token 的接口。**建议先跑通纯静态，确认构建没问题，再补函数**——这样出问题时能立刻判断是构建挂了还是接口挂了。

![页面可以摊开，密钥必须上锁](assets/edgeone-makers-deploy-illustrations/01-two-modes.png)

## 二、准备工作

- GitHub 账号，把 [fulei073877/fulei-image-hosting](https://github.com/fulei073877/fulei-image-hosting) fork 一份（下文都以你的 fork 为准）。
- 腾讯云账号，能进 EdgeOne 控制台；Makers 免费版对个人非商用场景够用。
- 本地环境：Node 22、pnpm 7.33.7（仓库 `packageManager` 锁的是这个版本），用来本地改代码和验证构建。
- 一个域名（可选）。Makers 会给一个默认域名，先用默认域名把 OAuth 跑通再换域名更省事。

本地验证构建：

```bash
corepack enable
corepack pnpm install
corepack pnpm build      # 产物在 dist/
```

## 三、纯静态模式：先让壳子上线

1. 进入 EdgeOne 控制台，切到 **Makers**，点「创建项目」→「导入 Git 仓库」，授权 GitHub 后选中你 fork 的仓库。
2. 框架预设选 **Vite**。这一步其实只是填表单，真正的构建参数由仓库根目录的 [`edgeone.json`](https://cloud.tencent.com/document/product/1552/127389) 覆盖：

```json
{
  "installCommand": "HUSKY=0 pnpm install --frozen-lockfile",
  "buildCommand": "pnpm build",
  "outputDirectory": "dist",
  "nodeVersion": "22.11.0"
}
```

这几个值不是随手写的，每个都对应一个坑：

| 配置 | 值 | 为什么 |
| --- | --- | --- |
| `installCommand` | `HUSKY=0 pnpm install --frozen-lockfile` | 仓库配了 husky 的 `prepare` 钩子，CI 里没有 `.git/hooks` 写权限时会直接失败，`HUSKY=0` 跳过它；锁文件安装保证依赖版本一致 |
| `buildCommand` | `pnpm build` | 就是 `vite build` |
| `outputDirectory` | `dist` | Vite 默认输出目录，别填 `./dist` 之外的路径 |
| `nodeVersion` | `22.11.0` | 必须是平台预装的版本号之一，填别的版本会构建失败 |

![四个参数像四个夹子，把构建固定住](assets/edgeone-makers-deploy-illustrations/03-build-config.png)

3. 生产分支选 `master`（这个仓库的默认分支），点部署。首次构建大概一两分钟。
4. 构建完成后打开 Makers 给的默认域名，进「图床配置」填仓库和分支，再填一个有 `repo` 权限的 GitHub Token，就能上传图片了。

到这一步静态部分已经通了。接下来补 OAuth。

## 四、注册自己的 GitHub App

这里有个容易忽略的点：仓库 `.env.production` 里的 `VITE_CLIENT_ID` 和安装链接指向的是作者自己的 App，**Client Secret 你拿不到**，所以 OAuth 登录一定失败在服务端。必须自己注册一个 App。

仓库里带了半自动的注册页 `server/github-app-setup.html`，本地双击打开（需已登录 GitHub），点「创建 GitHub App」即可。手动建的话，参数按下表：

| 配置项 | 值 |
| --- | --- |
| App name | 随意，例如 `My Image Hosting`（GitHub 要求至少含一个字母数字） |
| App slug | 生成后固定，例如 `my-image-hosting`，后面拼安装链接要用 |
| Homepage URL | 你的站点地址，例如 `https://img.example.com` |
| Callback URL | `https://<你的 Makers 域名>`，本地调试再加一条 `http://localhost:4000` |
| 仓库权限 | Contents `Read and write`、Administration `Read and write`、Metadata `Read-only` |
| Webhook | 不勾 Active |
| Request user authorization (OAuth) during installation | 勾上 |
| Where can this App be installed | Any account |

建好后记下 **Client ID**，再点「Generate a new client secret」拿 **Client Secret**（只显示一次）。

## 五、把换 Token 的函数放对位置（本篇最关键的一节）

Makers 的 Functions 有两条目录约定（详见 [Edge Functions 文档](https://cloud.tencent.com/document/product/1552/127416)）：

- `edge-functions/`：Edge Functions，跑在全球边缘节点，Web 标准 API，用 `onRequest` / `onRequestGet` 等处理器，毫秒级冷启动。
- `cloud-functions/`：Cloud Functions，跑在云端服务器，支持 Node.js / Python / Go，适合重逻辑。

两个目录都是「文件即路由」：`edge-functions/api/github-authorize.js` 对应 `/api/github-authorize`。

而仓库里现成的 `functions/api/github-authorize.js` 是 **Cloudflare Pages 的目录约定**（`functions/`），Makers 不会把它当函数路由，访问 `/api/github-authorize` 会直接 404。函数体本身是兼容的——用的就是 `export async function onRequestGet({ request, env })` 这套签名，和 Edge Functions 完全一致，所以不用改代码，搬个位置就行：

```powershell
# Windows / PowerShell
New-Item -ItemType Directory -Force edge-functions\api | Out-Null
Copy-Item functions\api\github-authorize.js edge-functions\api\github-authorize.js
```

```bash
# macOS / Linux
mkdir -p edge-functions/api && cp functions/api/github-authorize.js edge-functions/api/
```

搬完的目录结构应该是这样：

```text
你的仓库/
├── edgeone.json
├── edge-functions/
│   └── api/
│       └── github-authorize.js    ← Makers 认这个
├── functions/
│   └── api/
│       └── github-authorize.js    ← Cloudflare Pages 用，留着不冲突
├── server/                        ← Worker / Node 版后端，Makers 不需要
├── src/
└── dist/                          ← 构建产物，不用提交
```

![代码没错，只是门牌换了](assets/edgeone-makers-deploy-illustrations/02-move-function.png)

函数的核心逻辑很短，就是把 code 换成 token，顺便校验回调白名单：

```js
// edge-functions/api/github-authorize.js（节选）
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  })

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const redirectUri = (url.searchParams.get('redirect_uri') || '').replace(/\/$/, '')

  if (!code) return json({ code: 400, msg: 'missing code' }, 400)
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    return json({ code: 500, msg: 'server not configured' }, 500)
  }

  const allowed = (env.ALLOWED_REDIRECTS || '')
    .split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean)
  if (allowed.length && !allowed.includes(redirectUri)) {
    return json({ code: 400, msg: 'redirect_uri not allowed' }, 400)
  }

  const res = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: redirectUri || undefined
    })
  })
  const payload = await res.json()
  if (payload.error || !payload.access_token) {
    return json({ code: 401, msg: payload.error_description || payload.error }, 401)
  }
  return json({ code: 0, data: payload.access_token })
}
```

![递进 code，换回 token，secret 不出门](assets/edgeone-makers-deploy-illustrations/04-token-exchange.png)

几个细节值得留意：

- 环境变量通过 `context.env` 注入，不是 `process.env`，Edge Functions 里没有 Node 的进程对象。
- 静态路由优先级高于函数路由：如果哪天 `dist/` 里真出现一个 `api/github-authorize` 的静态文件，函数就不会被触发。这个仓库只有 hash 路由（`/#/upload`），不会有这个问题。
- 这段代码只做了 `GET` 和 `OPTIONS`，足够前端用；不要在里面加写操作，换 Token 接口被滥用等于把 secret 借给别人。

提交并推送，Makers 会自动重新构建部署：

```bash
git add edge-functions
git commit -m "feat: 增加 EdgeOne Makers 边缘函数入口"
git push
```

## 六、配后端环境变量和前端构建变量

这是两块，别混在一起：

**后端变量**（只在函数运行时可见，不进静态产物）——在 Makers 项目设置 → 环境管理 → 生产环境 → 环境变量里加：

| 变量名 | 值 | 类型 |
| --- | --- | --- |
| `GITHUB_CLIENT_ID` | 你的 App Client ID | 明文 |
| `GITHUB_CLIENT_SECRET` | 你的 40 位 Client Secret | 加密 / Secret |
| `ALLOWED_REDIRECTS` | `https://<你的域名>,http://localhost:4000` | 明文 |

**前端构建变量**（会在 `pnpm build` 时被写进 JS 里，任何人都能看到）——改仓库的 `.env.production`：

| 变量名 | 改成 |
| --- | --- |
| `VITE_CLIENT_ID` | 你的 App Client ID |
| `VITE_REDIRECT_URI` | `https://<你的 Makers 域名>`，必须和 GitHub App 的 Callback URL 完全一致 |
| `VITE_AUTHORIZE_API` | 保持 `/api/github-authorize`（同源，不用管跨域） |
| `VITE_INSTALL_URL` | `https://github.com/apps/<你的slug>/installations/select_target` |
| `VITE_INSTALL_URL_USER` | `https://github.com/apps/<你的slug>/installations/new/permissions?target_id=` |
| `VITE_APP_SLUG` | 你的 App slug |

两个提醒：

1. **环境变量的改动只对新的部署生效**，改完必须在控制台点一次「重新部署」，否则函数里读到的还是旧值。
2. `VITE_*` 也可以直接填在 Makers 的环境变量里（构建期生效），但写在 `.env.production` 里更可控——变量散落在两个地方，以后换域名会漏改。

## 七、验证：先打接口，再点登录

接口是唯一有状态的环节，先用假 code 探一探，比在浏览器里猜快得多：

```text
https://<你的域名>/api/github-authorize?code=fake&redirect_uri=https://<你的域名>
```

| 返回 | 含义 | 下一步 |
| --- | --- | --- |
| `401 The code passed is incorrect or expired.` | 凭据正确，GitHub 已受理请求 | 可以正常走登录了 |
| `500 server not configured` | 环境变量没配上，或没重新部署 | 检查变量名拼写、生效环境、重新部署 |
| `400 redirect_uri not allowed` | `ALLOWED_REDIRECTS` 少了这个地址 | 补上域名，重新部署 |
| `404 Not Found` | 函数没被识别 | 九成是目录不是 `edge-functions/api/`，去构建日志确认 |
| 502 | 请求 GitHub 失败 | 看函数日志里的具体报错 |

接口通了之后回网页：点「GitHub 授权登录」→ 授权 → 跳回站点 → 拖一张图上传 → 复制链接。图能显示、链接能访问，就算部署完成。

## 八、换成自己的域名

1. 项目设置 → 环境管理 → 生产环境 → 域名，添加你的域名；按控制台提示在 DNS 里加 CNAME，证书由平台自动签发。
2. **三处要同步改，遗漏一处就登不上**：
   - `.env.production` 的 `VITE_REDIRECT_URI` → 新域名（改完要重新构建，因为它是构建期注入的）
   - GitHub App 的 Callback URL → 加上新域名
   - Makers 环境变量的 `ALLOWED_REDIRECTS` → 加上新域名，然后重新部署

3. 加速区域含中国大陆时，绑定自定义域名需要域名完成 ICP 备案，这是国内 CDN 的通用要求，与 Makers 本身无关。
4. 预览环境的域名是独立的。预览站点上点 OAuth 会因为回调地址不在白名单而失败，属正常现象；要调试就把预览域名也加进 Callback URL 和 `ALLOWED_REDIRECTS`。

![一个域名要同时卡进三个孔](assets/edgeone-makers-deploy-illustrations/05-domain-sync.png)

## 九、踩坑清单

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 构建在 `husky install` 处失败 | CI 里跑 `prepare` 钩子 | `edgeone.json` 的安装命令保留 `HUSKY=0` |
| `pnpm install` 报锁文件不匹配 | 本地 pnpm 大版本变了 | 用 `corepack pnpm` 统一到 7.33.7，或删锁文件重装后提交 |
| 构建报 Node 版本不支持 | `edgeone.json` 里填了平台没预装的版本 | 换成 `22.11.0` 这类预装版本 |
| 页面能开、`/api/github-authorize` 404 | 函数放在 `functions/` 里 | 复制到 `edge-functions/api/` |
| 登录后回到站点报「授权失败」 | `VITE_REDIRECT_URI` 与 Callback URL 不一致 | 两边逐字符对比，注意结尾斜杠 |
| GitHub 报 `redirect_uri_mismatch` | App 的 Callback URL 缺这个地址 | 补上，保存后重试 |
| 接口一直 500 | 变量加在预览环境，或改完没重新部署 | 确认生效环境，重新部署一次 |
| 登录成功但上传 403 | GitHub App 权限不足，或 Token 没有 `repo` | 检查 Contents 读写权限、Token scope |
| 用「直接上传」方式部署，OAuth 不可用 | 上传方式只发布静态文件，没有 Functions | 必须走 Git 导入才能用 OAuth |

## 十、这套方案的成本和边界

图片本身不经过 EdgeOne：上传是浏览器直连 `api.github.com`，访问走 jsDelivr 一类 CDN，所以 Makers 只承担页面静态资源和那一个换 Token 的请求，流量压力基本可以忽略。Edge Functions 单次 CPU 时间上限 200ms，对这个只做一次 `fetch` 的接口来说绰绰有余。

真要说边界：Makers 的免费版定位是个人非商用，函数代码包 5MB、请求体 1MB；图床这种「前端 + 一个薄接口」的形态刚好落在舒适区，一旦你想在服务端做图片处理、加数据库，就该换 Cloud Functions 或者干脆上一台小机器了。

整套流程走下来，你会得到一个：push 即部署、自带 HTTPS 和国内访问速度、图片零存储成本的图床。剩下的时间可以拿去写文章了。
