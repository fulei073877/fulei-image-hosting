---
title: 在 EdgeOne Makers 上把拾光图床跑起来：只在控制台点，也能上线
date: 2026-12-16 16:05:00
updated: 2026-12-17 21:00:00
description: 拾光图床部署到腾讯云 EdgeOne Makers 的控制台流程：导入仓库、构建参数、绑域名，全程不碰本地环境和代码。
keywords:
  - EdgeOne Makers
  - 图床部署
  - 静态托管
categories:
  - 折腾记录
tags:
  - 图床
  - EdgeOne Makers
  - 静态托管
---

拾光图床是纯静态前端：构建出来的 `dist/` 就是全部产物，图片由浏览器直接提交到 GitHub，站点本身不落图、也不存 Token。所以部署到 EdgeOne Makers 只需要三件事——导仓库、确认构建参数、绑域名。

## 一、动手前的准备

| 需要 | 说明 |
| --- | --- |
| 一个 GitHub 账号 | 图床本身就是往这个账号的仓库里写图片 |
| 一个 Git 仓库（本项目 fork） | Makers 从仓库拉代码构建；没有仓库也能用「直接上传」 |
| 一个带 `repo` 权限的 Token | 站点部署好之后，在浏览器里登录时粘贴，服务端不保存 |

Token 是给**使用者**登录用的，不是部署用的，所以部署阶段不需要往平台里填任何密钥。

## 二、创建项目：导入仓库，构建参数不用填

仓库根目录带了 `edgeone.json`，Makers 会直接读它，控制台里不用手填命令：

```json
{
  "installCommand": "HUSKY=0 pnpm install --frozen-lockfile",
  "buildCommand": "pnpm build",
  "outputDirectory": "dist",
  "nodeVersion": "22.11.0"
}
```

流程：

1. EdgeOne 控制台 → Makers → 创建项目 → 导入 Git 仓库，授权后选中 `fulei073877/fulei-image-hosting`（或你自己的 fork）。
2. 框架选 Vite。安装命令、构建命令、输出目录会被 `edgeone.json` 覆盖，不用改。
3. 生产分支选 `master`，点「部署」。首次构建大约 1–3 分钟。

**不想接 Git 也行**：用「直接上传」，把本地 `pnpm build` 出来的 `dist/` 整个目录拖进去。这种方式没有构建缓存，升级版本要重新上传一次。

## 三、验证：打开首页，粘 Token 登录

1. 打开 Makers 给出的默认域名，首页能加载出来即说明构建与静态托管都正常。
2. 点登录，粘一个带 `repo` 权限的 GitHub Token，回车。
3. 进入「图床配置」后点「一键配置」，会自动建仓库 `shiguang-images-hosting`、初始化 README 与默认分支，然后跳到上传页。

能走完这三步，说明前端、GitHub API 这条链路都通了。

## 四、换成自己的域名：两处必须同步

1. Makers 项目 → 域名管理 → 添加自定义域名，按提示在 DNS 里加 CNAME。
2. `.env.production` 里的 `VITE_PROJECT_REPO`、`VITE_PAGES_DOMAIN` 改成自己的，重新部署一次；变量在构建期写进产物，不会热更新。

站点域名换了不影响已经存在的图床仓库；只有在「设置 → 图片链接规则」里改过 GitHub Pages 那条规则时，才需要顺手确认域名还是对的。

## 五、常见问题

**构建成功但页面白屏**：多半是 `base` 配置问题。本项目 `vite.config.ts` 里 `base: './'`，产物可以在任意子路径下打开；如果改过 `base`，记得重新确认。

**上传一直转圈**：上传是浏览器直接请求 `api.github.com`，本机网络连不通就会卡住，和站点部署无关。先确认本机能打开 GitHub。

**图片链接 404**：确认仓库是 public、文件确实提交成功；jsDelivr 对刚提交的文件可能有缓存延迟，等几分钟再试，或在「图片链接规则」里切到 GitHub raw。

**想回滚版本**：Makers 项目里有部署历史，选中某次部署点「回滚」即可，不需要改代码。

## 六、成本和边界

- 纯静态托管，Makers 免费额度足够个人图床自用；流量消耗主要在页面资源，图片走 CDN 不占 Makers 带宽。
- 站点不含任何服务端逻辑，登录凭据不会经过任何中间服务：Token 只存在你自己的浏览器里。
- 图片仓库属于你自己的 GitHub 账号，仓库删了图片才会真的消失，站点只是入口。
