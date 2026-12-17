---
title: 在 EdgeOne Makers 上把拾光图床跑起来：只在控制台点，也能上线
date: 2026-12-16 16:05:00
updated: 2026-12-16 16:40:00
description: 拾光图床部署到腾讯云 EdgeOne Makers 的完整控制台流程：导入仓库、构建参数、GitHub App 一键创建、环境变量、验证 OAuth 接口、绑域名，全程不碰本地环境和代码。
keywords:
  - EdgeOne Makers
  - 图床部署
  - GitHub OAuth
  - 静态托管
categories:
  - 折腾记录
tags:
  - 图床
  - EdgeOne Makers
  - 部署教程
---

拾光图床是我博客配套的图床程序：图片不落在服务器上，而是通过 GitHub API 直接提交进你自己的仓库，再用 jsDelivr 之类的 CDN 对外访问。前端是一份 Vite 打出来的纯静态产物，服务端只剩一个「用 code 换 access_token」的薄接口——因为 GitHub App 的 client_secret 绝不能出现在浏览器里。

这种形态天生适合静态托管 + 边缘函数。这次把它放到腾讯云 EdgeOne Makers 上，全程只在浏览器里点点点：导入仓库、确认构建参数、填环境变量、验一次接口、绑域名。**不需要在本地装 Node、跑构建、改代码，也不需要一台服务器。**

<!-- more -->

## 一、这套图床在 Makers 上是两件事

| 模式 | 平台侧要做的 | 能用的登录方式 |
| --- | --- | --- |
| 纯静态 | 导入仓库、构建、绑域名 | 只能手填 GitHub Token |
| 静态 + 边缘函数 | 再加三个后端环境变量 | OAuth 授权登录 + Token 登录 |

两种模式共用同一份前端代码，差别只在那个换 Token 的接口有没有活着。**建议先把纯静态跑通，确认构建和访问都正常，再去配环境变量**——出问题时能立刻分清是构建挂了还是接口没配好。

![页面可以摊开，密钥必须上锁](assets/edgeone-makers-deploy-illustrations/01-two-modes.png)

## 二、动手前的准备

| 准备项 | 说明 |
| --- | --- |
| 一个 fork | 把 [fulei073877/fulei-image-hosting](https://github.com/fulei073877/fulei-image-hosting) fork 到自己账号下，后面都导入你的 fork |
| 一个 EdgeOne 账号 | 腾讯云账号即可，进控制台切到 Makers；免费版对个人非商用够用 |
| 一个 GitHub App | 不用手填，一键创建，登录后程序还会自动装好，见下文 |
| 一个域名（可选） | 先用 Makers 给的默认域名把 OAuth 跑通，再换自己的域名最省事 |

GitHub App 这一步是整套流程里唯一像「填表」的环节，但也能一键过。仓库里带了一个 manifest 页面 `server/github-app-setup.html`：App 名称、主页、回调地址、仓库权限、安装时请求 OAuth，全都写在这个页面自带的 manifest 里，GitHub 会照着它一次性把 App 建好，不用你逐项勾。

打开页面之前只改三处域名：

| manifest 字段 | 改成 |
| --- | --- |
| `url` | `https://<你的域名>` |
| `callback_urls` | `["https://<你的域名>"]` |
| `redirect_url` | `https://<你的域名>/app-created` |

然后用浏览器打开这个页面，点「创建 GitHub App」。GitHub 建好 App 后会把一次性凭据回调到 `redirect_url`。

这里有个现实情况要提前说：`/app-created` 是 Node 版后端（`server/node.mjs`）才有的接收端，EdgeOne 上没有这段，所以跳回来那一下会显示打不开——**不影响，App 已经建好了**。回 GitHub 的 App 设置页复制 Client ID，点「Generate a new client secret」生成 Client Secret（只显示一次），这两个值就是要填进 Makers 环境变量的东西。

不想用这个页面、想手动建也行，参数和 manifest 里的一致：

| 配置项 | 值 |
| --- | --- |
| App name | 随意，例如 `My Image Hosting`（至少含一个字母数字） |
| Callback URL | 你的 Makers 域名，例如 `https://xxx.edgeone.app` |
| 仓库权限 | Contents `Read and write`、Administration `Read and write`、Metadata `Read-only` |
| Request user authorization (OAuth) during installation | 勾上 |

## 三、创建项目：导入仓库，构建参数不用填

1. 进 EdgeOne 控制台，左侧切到 **Makers**，点「创建项目」→「导入 Git 仓库」，授权 GitHub 后选中你 fork 的仓库。
2. 框架预设选 **Vite**。这一步只是把表单填上，真正的构建参数由仓库根目录的 [`edgeone.json`](https://cloud.tencent.com/document/product/1552/127389) 覆盖：

| 配置 | 值 | 说明 |
| --- | --- | --- |
| 安装命令 | `HUSKY=0 pnpm install --frozen-lockfile` | `HUSKY=0` 跳过 git 钩子，构建机上没有 hooks 目录时不会失败；锁文件安装保证依赖一致 |
| 构建命令 | `pnpm build` | 就是 `vite build` |
| 输出目录 | `dist` | Vite 默认产物目录 |
| Node 版本 | `22.11.0` | 必须是平台预装版本之一，填别的会构建失败 |

3. 生产分支选 `master`（仓库默认分支），点部署。首次构建一两分钟，日志里能看到 pnpm 安装和 Vite 打包的完整过程。
4. 构建完成后打开 Makers 给的默认域名。这时候页面能开、能进「图床配置」，但点登录只会让你去填 Token——正常，因为还没配后端。

![四个参数像四个夹子，把构建固定住](assets/edgeone-makers-deploy-illustrations/03-build-config.png)

## 四、环境变量：三个变量决定 OAuth 能不能用

在项目设置 → 环境管理 → **生产环境** → 环境变量里加这三条：

| 变量名 | 值 | 类型 |
| --- | --- | --- |
| `GITHUB_CLIENT_ID` | 你的 App Client ID | 明文 |
| `GITHUB_CLIENT_SECRET` | 你的 40 位 Client Secret | 加密 / Secret |
| `ALLOWED_REDIRECTS` | `https://<你的域名>,http://localhost:4000` | 明文 |

两点提醒：

1. **改动只对新的部署生效**。变量填完必须回项目首页点一次「重新部署」，否则函数读到的还是旧值——这是最常见的「明明配了却不生效」。
2. 变量只对选中的环境生效。加在「预览」里、却在生产域名上调试，同样会 500。

补充一句边界：OAuth 换 Token 的能力由仓库里的边缘函数提供，属于代码侧的事，本篇只讲控制台。如果你的 fork 里没有对应的 `edge-functions/` 目录，控制台这边配完也只能用 Token 登录——这不是配置错了，是缺那一段函数。

## 五、验证：先打接口，再点登录

接口是唯一有状态的环节，用假 code 探一下最快，比在浏览器里猜省事：

```text
https://<你的域名>/api/github-authorize?code=fake&redirect_uri=https://<你的域名>
```

| 返回 | 含义 | 下一步 |
| --- | --- | --- |
| `401 The code passed is incorrect or expired.` | 凭据正确，GitHub 已受理 | 可以直接走登录了 |
| `500 server not configured` | 变量没配上，或没重新部署 | 查变量名拼写、生效环境，重新部署 |
| `400 redirect_uri not allowed` | `ALLOWED_REDIRECTS` 少了这个地址 | 补上域名再重新部署 |
| `404 Not Found` | 换 Token 接口不存在 | 仓库里缺边缘函数，见上一节末尾 |

接口通了就回页面操作。未登录时首页会弹登录框，两种方式都在这里：

![登录弹窗：GitHub 授权与 Token 两种入口](assets/edgeone-makers-deploy-illustrations/shot-01-login.png)

点「通过 GitHub 授权登录」之后，有两步是程序自己接管的，不用你手动做：

- **装 App**：授权回来发现你还没安装，会自动跳到安装页，装完自动回站点继续授权，不丢流程。
- **建仓库**：落到「图床配置」时会带 `?auto=1`，按默认仓库名和分支把库建好，你不用先去 GitHub 手动 new repo。

授权回来后进「上传图片」，拖拽、粘贴、点选都行，上传成功链接会自动进剪贴板：

![上传页：拖拽或点击选择图片](assets/edgeone-makers-deploy-illustrations/shot-02-upload.png)

如果自动配置没跑起来（比如网络抖一下），回「图床配置」确认仓库和分支，点「一键配置」重来一次即可：

![图床配置：确认仓库与分支](assets/edgeone-makers-deploy-illustrations/shot-03-config.png)

除了图床本体，侧栏还有一组纯前端的图片工具——压缩、裁剪、格式转换、九宫格切图、打码、水印、Base64 互转、Markdown 转图片，全部在浏览器本地处理，不消耗服务器资源：

![工具箱：图片水印等工具全部本地处理](assets/edgeone-makers-deploy-illustrations/shot-04-toolbox.png)

顺手说一句图片链接规则，这处最容易误会：「图床设置 → 图片链接规则」管的是**图片地址**走哪条线，和你把站点部署到 EdgeOne 没有关系。程序不再替你预设规则，登录后会逐条引导你选一条：

- 拾光 CDN、jsDelivr、GitHub raw 都是复制链接即用，不需要部署，上传页也不会出现部署条；
- 只有选中 GitHub Pages 这类需要先建分支的规则，上传页才会出现「图床部署」那一行，点「一键部署」成功后才算生效。

这样一来页面干净了不少，也不会出现「明明选了 CDN 还催你部署」的困惑。

图能显示、链接能打开，部署就算成了。

## 六、换成自己的域名：三处必须同步

1. 项目设置 → 环境管理 → 生产环境 → 域名，添加你的域名；按控制台提示在 DNS 里加 CNAME，证书平台自动签发。
2. 换域名时有三个地方要一起改，漏一处就登不上：
   - 仓库 `.env.production` 里的 `VITE_REDIRECT_URI` → 新域名（这是构建期注入的，改完要重新构建）
   - GitHub App 的 Callback URL → 加上新域名
   - Makers 环境变量的 `ALLOWED_REDIRECTS` → 加上新域名，然后重新部署
3. 加速区域含中国大陆时，自定义域名需要完成 ICP 备案，这是国内 CDN 的通用要求，与 Makers 无关。
4. 预览环境的域名是独立的，在预览站上点 OAuth 会因为回调不在白名单而失败，属正常；要调试就把预览域名也加进去。

![一个域名要同时卡进三个孔](assets/edgeone-makers-deploy-illustrations/05-domain-sync.png)

## 七、常见问题

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 构建在 `husky install` 处失败 | 构建机跑了 git 钩子 | 确认 `edgeone.json` 的安装命令带 `HUSKY=0`（控制台手填的值会被它覆盖） |
| 构建报 Node 版本不支持 | 填了平台没预装的版本 | 换成 `22.11.0` 这类预装版本 |
| 页面能开，`/api/github-authorize` 404 | 仓库里没有边缘函数 | 见第四节末尾的说明 |
| 接口一直 500 | 变量加在预览环境，或改完没重新部署 | 确认生效环境，重新部署一次 |
| 登录后回站点报「授权失败」 | `VITE_REDIRECT_URI` 与 Callback URL 不一致 | 两边逐字符对比，注意结尾斜杠 |
| GitHub 报 `redirect_uri_mismatch` | App 的 Callback URL 缺这个地址 | 补上后重试 |
| 登录成功但上传 403 | App 权限不足，或 Token 没 `repo` | 检查 Contents 读写权限、Token scope |
| 用「直接上传」建的站，OAuth 不可用 | 上传方式只发布静态文件，没有 Functions | 必须走 Git 导入才有函数 |

## 八、成本和边界

图片本身不经过 EdgeOne：上传是浏览器直连 `api.github.com`，访问走 jsDelivr 一类 CDN。Makers 只承担页面静态资源和那一个换 Token 的请求，流量压力可以忽略；边缘函数单次 CPU 上限 200ms，对这种只做一次 `fetch` 的接口绰绰有余。

边界也很清楚：免费版定位个人非商用，函数代码包 5MB、请求体 1MB。图床这种「前端 + 一个薄接口」的形态刚好落在舒适区；一旦你打算在服务端做图片处理、加数据库，就该换 Cloud Functions，或者干脆上一台小机器。

整套流程走下来，你会得到一个 push 即部署、自带 HTTPS 和国内访问速度、图片零存储成本的图床。
