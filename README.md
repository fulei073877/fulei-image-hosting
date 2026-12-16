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

## 目录结构

```
src/
├── common/          常量、模型、GitHub API 封装
├── components/      侧栏、头像、设置、导航等通用组件
├── views/           图床配置 / 上传 / 管理 / 设置 / 工具箱 / 使用指南
├── locales/         简体、繁体、英文文案
├── router/          路由与页面标题
└── styles/          全局样式与组件观感覆盖
```

## 许可

本项目基于 AGPL-3.0 协议授权的开源图床项目二次开发，许可证全文见 [LICENSE](./LICENSE)。二次分发或部署为公开服务时，请遵守该协议保留许可证与源码可得性要求。
