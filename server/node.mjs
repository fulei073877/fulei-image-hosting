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
import https from 'node:https'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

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

// GitHub App 私钥：优先环境变量，其次 Manifest 生成的文件
let PEM = (process.env.GITHUB_APP_PRIVATE_KEY || '').replace(/\\n/g, '\n')
if (!PEM) {
  try {
    PEM = fs.readFileSync(
      path.join(process.cwd(), fileCreds.pem_path || 'server/app-private-key.pem'),
      'utf8'
    )
  } catch {
    PEM = ''
  }
}

const b64url = (input) => {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : new Uint8Array(input)
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const pemToDer = (pem) => {
  // GitHub App 下发的私钥是 PKCS#1（BEGIN RSA PRIVATE KEY），WebCrypto 只吃 PKCS#8，
  // 这里用 Node 自带的 crypto 统一转成 PKCS#8
  const keyObject = crypto.createPrivateKey({ key: pem, format: 'pem' })
  const der = keyObject.export({ type: 'pkcs8', format: 'der' })
  return der.buffer.slice(der.byteOffset, der.byteOffset + der.byteLength)
}

/** 用 App 私钥签发 RS256 JWT（供 api.github.com 的 App 接口使用） */
const signAppJwt = async (clientId, pem) => {
  const now = Math.floor(Date.now() / 1000)
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const payload = b64url(JSON.stringify({ iat: now - 60, exp: now + 540, iss: clientId }))
  const data = `${header}.${payload}`
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToDer(pem),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(data)
  )
  return `${data}.${b64url(signature)}`
}
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:4000')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean)
const ALLOWED_REDIRECTS = (process.env.ALLOWED_REDIRECTS || '')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean)

// ---- github.com 直连兜底 ----
// 部分网络环境下 github.com 的 DNS 解析到了被阻断的地址，而 api.github.com 正常。
// 这里在直连失败时，改用已验证可连通的 IP 定向连接（TLS SNI 仍是 github.com）。
const PIN_IPS = (process.env.GITHUB_PIN_IPS || '140.82.112.3,140.82.113.3,140.82.114.3,140.82.116.3,20.27.177.113')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)
let pinnedIp = ''

const postViaIp = (pathname, body, ip, timeout = 12000) =>
  new Promise((resolve, reject) => {
    const payload = JSON.stringify(body)
    const req = https.request(
      {
        host: 'github.com',
        servername: 'github.com',
        path: pathname,
        method: 'POST',
        timeout,
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          'content-length': Buffer.byteLength(payload),
          'user-agent': 'fulei-image-hosting'
        },
        lookup: (_hostname, _options, cb) => cb(null, ip, 4)
      },
      (ghRes) => {
        let raw = ''
        ghRes.on('data', (chunk) => {
          raw += chunk
        })
        ghRes.on('end', () => {
          try {
            resolve({ status: ghRes.statusCode, payload: JSON.parse(raw) })
          } catch {
            reject(new Error(`invalid json from github (status ${ghRes.statusCode})`))
          }
        })
      }
    )
    req.on('timeout', () => req.destroy(new Error(`timeout via ${ip}`)))
    req.on('error', reject)
    req.end(payload)
  })

/** POST 到 github.com；直连失败时逐个尝试可用 IP */
const postToGithub = async (pathname, body) => {
  if (pinnedIp) {
    try {
      return await postViaIp(pathname, body, pinnedIp, 8000)
    } catch {
      pinnedIp = ''
    }
  }

  try {
    const ghRes = await fetch(`https://github.com${pathname}`, {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000)
    })
    return { status: ghRes.status, payload: await ghRes.json() }
  } catch {
    // 直连不通，走 IP 兜底
  }

  let lastError = null
  for (const ip of PIN_IPS) {
    try {
      const result = await postViaIp(pathname, body, ip)
      pinnedIp = ip
      return result
    } catch (e) {
      lastError = e
    }
  }

  throw new Error(
    `无法连接 github.com（直连与备用地址均失败）：${lastError?.message || 'unknown'}`
  )
}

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

  // 不经过 github.com 的登录：用 GitHub App 私钥签发 JWT，直接向 api.github.com 换安装令牌
  if (url.pathname.endsWith('/api/github-install-token')) {
    const owner = (url.searchParams.get('owner') || '').trim().toLowerCase()

    if (!CLIENT_ID || !PEM) {
      send(res, 500, { code: 500, msg: 'server not configured (client id / private key)' }, cors)
      return
    }

    try {
      const jwt = await signAppJwt(CLIENT_ID, PEM)
      const headers = {
        authorization: `Bearer ${jwt}`,
        accept: 'application/vnd.github+json',
        'user-agent': 'fulei-image-hosting',
        'x-github-api-version': '2022-11-28'
      }

      const listRes = await fetch('https://api.github.com/app/installations', { headers })
      const installations = await listRes.json()

      if (!Array.isArray(installations) || !installations.length) {
        send(
          res,
          400,
          { code: 400, msg: 'app not installed', detail: JSON.stringify(installations).slice(0, 300) },
          cors
        )
        return
      }

      const picked =
        installations.find(
          (item) => (item.account?.login || '').toLowerCase() === owner
        ) || installations[0]

      const tokenRes = await fetch(
        `https://api.github.com/app/installations/${picked.id}/access_tokens`,
        { method: 'POST', headers }
      )
      const tokenPayload = await tokenRes.json()

      if (!tokenPayload.token) {
        send(res, 502, { code: 502, msg: JSON.stringify(tokenPayload).slice(0, 300) }, cors)
        return
      }

      send(
        res,
        200,
        {
          code: 0,
          data: {
            token: tokenPayload.token,
            expires_at: tokenPayload.expires_at,
            installation_id: picked.id,
            account: picked.account?.login || ''
          }
        },
        cors
      )
    } catch (e) {
      send(res, 502, { code: 502, msg: e.message || 'upstream error' }, cors)
    }
    return
  }

  // GitHub Device Flow 中转（本地开发用，接口与 Pages Functions 版本一致）
  if (url.pathname.endsWith('/api/github-device')) {
    if (req.method !== 'POST') {
      send(res, 405, { code: 405, msg: 'use POST' }, cors)
      return
    }

    let body = ''

    req.on('data', (chunk) => {
      body += chunk
    })

    req.on('end', async () => {
      let payload = {}

      try {
        payload = JSON.parse(body || '{}')
      } catch {
        send(res, 400, { code: 400, msg: 'invalid body' }, cors)
        return
      }

      const clientId = CLIENT_ID || 'Iv23licbxF28SkqY28o2'

      try {
        if (payload.step === 'code') {
          const r = await postToGithub('/login/device/code', {
            client_id: clientId,
            scope: 'repo'
          })

          if (r.error) {
            send(res, 400, { code: 400, msg: r.error, detail: r.error_description }, cors)
            return
          }

          send(
            res,
            200,
            {
              code: 0,
              data: {
                device_code: r.device_code,
                user_code: r.user_code,
                verification_uri: r.verification_uri,
                expires_in: r.expires_in,
                interval: r.interval
              }
            },
            cors
          )
          return
        }

        if (payload.step === 'token') {
          const r = await postToGithub('/login/oauth/access_token', {
            client_id: clientId,
            device_code: payload.device_code,
            grant_type: 'urn:ietf:params:oauth:grant-type:device_code'
          })

          if (r.access_token) {
            send(res, 200, { code: 0, data: { access_token: r.access_token, token_type: r.token_type } }, cors)
            return
          }

          send(res, 200, { code: 0, data: { error: r.error || 'authorization_pending' } }, cors)
          return
        }

        send(res, 400, { code: 400, msg: 'unknown step' }, cors)
      } catch (e) {
        send(res, 502, { code: 502, msg: e.message || 'upstream error' }, cors)
      }
    })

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
    const ghRes = await postToGithub('/login/oauth/access_token', {
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      code,
      redirect_uri: redirectUri || undefined
    })

    const payload = ghRes.payload

    if (payload.error || !payload.access_token) {
      send(
        res,
        401,
        { code: 401, msg: payload.error_description || payload.error || 'authorize failed' },
        cors
      )
      return
    }

    // 只有白名单账号可以走一键授权登录（默认只放行站长自己）
    const allowedLogins = (process.env.ALLOWED_LOGINS || 'fulei073877')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)

    if (allowedLogins.length) {
      const meRes = await fetch('https://api.github.com/user', {
        headers: {
          authorization: `Bearer ${payload.access_token}`,
          accept: 'application/vnd.github+json',
          'user-agent': 'fulei-image-hosting'
        }
      })
      const me = meRes.ok ? await meRes.json() : {}
      const login = String(me.login || '').toLowerCase()

      if (!login || !allowedLogins.includes(login)) {
        // 立即吊销，别把凭据留在服务端
        try {
          const basic = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64')
          await fetch(`https://api.github.com/applications/${CLIENT_ID}/token`, {
            method: 'DELETE',
            headers: {
              authorization: `Basic ${basic}`,
              accept: 'application/vnd.github+json',
              'user-agent': 'fulei-image-hosting'
            },
            body: JSON.stringify({ access_token: payload.access_token })
          })
        } catch {
          //
        }
        send(res, 403, { code: 403, msg: 'login not allowed' }, cors)
        return
      }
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
