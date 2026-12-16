# ---- 构建阶段 ----
FROM node:22-alpine AS builder

WORKDIR /app

# 关闭 husky 的 git 钩子安装，容器内没有 .git
ENV HUSKY=0
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

# Docker 部署时前端与换 Token 后端同源，走 Nginx 反代 /api/github-authorize
# 进程环境变量优先级高于 .env 文件，会覆盖 .env.production 里的绝对地址
ARG VITE_AUTHORIZE_API=/api/github-authorize
ENV VITE_AUTHORIZE_API=$VITE_AUTHORIZE_API

RUN corepack enable

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

# ---- 运行阶段 ----
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
