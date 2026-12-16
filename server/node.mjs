/**
 * Fulei 图床 OAuth 换 Token 后端（Node.js 版本，零依赖）
 *
 * 适用于家里 NAS、云主机、Docker 等任何有 Node 18+ 的地方：
 *   GITHUB_CLIENT_ID=xxx GITHUB_CLIENT_SECRET=xxx node server/node.mjs
 *
 * 可选环境变量：
 *   PORT                 默认 4010
 *   ALLOWED_ORIGINS      允许跨域的来源，逗号分隔
 *   ALLOWED_REDIRECTS    允许的回调地址，逗号分隔
 */

import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const PORT = Number(process.env.PORT || 4010)

// 优先读环境变量；本地没有配置时，读 GitHub App Manifest 流程生成的凭据文件
let fileCreds = {}
try {
  fileCreds = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'server', 'app-credentials.json'), 'utf8'))
} catch {
  fileCreds = {}
}

const CLIENT_ID = process.env.GITHUB_CLIENT_ID || fileCreds.client_id || ''
const CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET || fileCreds.client_secret || ''
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:4000')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean)
const ALLOWED_REDIRECTS = (process.env.ALLOWED_REDIRECTS || '')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean)

const send = (res, status, body, cors) => {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...cors
  })
  res.end(JSON.stringify(body))
}

const server = http.createServer(async (req, res) => {
  const origin = (req.headers.origin || '').replace(/\/$/, '')
  const cors = {
    'access-control-allow-origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0] || '*',
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'content-type',
    vary: 'Origin'
  }

  if (req.method === 'OPTIONS') {
    res.writeHead(204, cors)
    res.end()
    return
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)

  // GitHub App Manifest 一键创建后的回调：用一次性 code 换成 App 凭据
  if (url.pathname === '/app-created') {
    const manifestCode = url.searchParams.get('code')

    if (!manifestCode) {
      send(res, 400, { code: 400, msg: 'missing manifest code' }, cors)
      return
    }

    try {
      const ghRes = await fetch(
        `https://api.github.com/app-manifests/${encodeURIComponent(manifestCode)}/conversions`,
        { method: 'POST', headers: { accept: 'application/vnd.github+json' } }
      )
      const app = await ghRes.json()

      if (!app.client_id) {
        send(res, 400, { code: 400, msg: JSON.stringify(app) }, cors)
        return
      }

      const record = {
        id: app.id,
        slug: app.slug,
        name: app.name,
        html_url: app.html_url,
        client_id: app.client_id,
        client_secret: app.client_secret,
        pem_path: 'server/app-private-key.pem',
        created_at: new Date().toISOString()
      }

      fs.writeFileSync(path.join(process.cwd(), 'server', 'app-credentials.json'), JSON.stringify(record, null, 2), 'utf8')
      if (app.pem) {
        fs.writeFileSync(path.join(process.cwd(), 'server', 'app-private-key.pem'), app.pem, 'utf8')
      }

      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      res.end(`<!doctype html><meta charset="utf-8">
<title>Fulei GitHub App 创建成功</title>
<body style="font-family:system-ui;padding:40px;line-height:1.7">
  <h2>GitHub App 创建成功</h2>
  <p>App 名称：<b>${app.name}</b></p>
  <p>App slug：<code>${app.slug}</code></p>
  <p>Client ID：<code>${app.client_id}</code></p>
  <p>Client Secret 与私钥已写入本机 <code>server/app-credentials.json</code> 与
  <code>server/app-private-key.pem</code>，不会显示在页面上。</p>
  <p>可以关掉这个页面，回到对话继续。</p>
</body>`)
    } catch (e) {
      send(res, 502, { code: 502, msg: e.message }, cors)
    }
    return
  }

  if (!url.pathname.endsWith('/api/github-authorize')) {
    send(res, 404, { code: 404, msg: 'Not Found' }, cors)
    return
  }

  if (!CLIENT_ID || !CLIENT_SECRET) {
    send(res, 500, { code: 500, msg: 'server not configured' }, cors)
    return
  }

  const code = url.searchParams.get('code')
  const redirectUri = (url.searchParams.get('redirect_uri') || '').replace(/\/$/, '')

  if (!code) {
    send(res, 400, { code: 400, msg: 'missing code' }, cors)
    return
  }

  if (ALLOWED_REDIRECTS.length && !ALLOWED_REDIRECTS.includes(redirectUri)) {
    send(res, 400, { code: 400, msg: 'redirect_uri not allowed' }, cors)
    return
  }

  try {
    const ghRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        code,
        redirect_uri: redirectUri || undefined
      })
    })

    const payload = await ghRes.json()

    if (payload.error || !payload.access_token) {
      send(
        res,
        401,
        { code: 401, msg: payload.error_description || payload.error || 'authorize failed' },
        cors
      )
      return
    }

    // 前端读取的是 res.data.data
    send(res, 200, { code: 0, data: payload.access_token, token_type: payload.token_type }, cors)
  } catch (e) {
    send(res, 502, { code: 502, msg: e.message || 'upstream error' }, cors)
  }
})

server.listen(PORT, () => {
  console.log(`Fulei OAuth server listening on http://localhost:${PORT}/api/github-authorize`)
})
