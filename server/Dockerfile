# Fulei 图床 OAuth 换 Token 后端（零依赖 Node 服务）
FROM node:22-alpine

WORKDIR /app

COPY node.mjs ./

ENV PORT=4010
ENV NODE_ENV=production

EXPOSE 4010

USER node

CMD ["node", "node.mjs"]
