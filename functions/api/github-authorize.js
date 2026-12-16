/**
 * Fulei 图床 OAuth 换 Token 接口（Pages Functions 版本）
 *
 * 同一份文件同时适用于 EdgeOne Pages 与 Cloudflare Pages：
 * 仓库根目录的 functions/api/*.js 会按目录结构自动变成 /api/* 接口，
 * 与前端同源，不需要额外域名、不需要处理跨域。
 *
 * 需要在 Pages 项目的环境变量里配置：
 *   GITHUB_CLIENT_ID       GitHub App 的 Client ID
 *   GITHUB_CLIENT_SECRET   GitHub App 的 Client Secret
 *   ALLOWED_REDIRECTS      允许的回调地址，逗号分隔（可选）
 *                          https://img.073877.xyz,http://localhost:4000
 */

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store'
    }
  })

const listFrom = (value = '') =>
  value
    .split(',')
    .map((item) => item.trim().replace(/\/$/, ''))
    .filter(Boolean)

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const redirectUri = (url.searchParams.get('redirect_uri') || '').replace(/\/$/, '')

  // 临时诊断：只返回长度，不返回凭据内容
  if (url.searchParams.get('diag') === '1') {
    const id = env.GITHUB_CLIENT_ID || ''
    const secret = env.GITHUB_CLIENT_SECRET || ''
    return json({
      idLen: id.length,
      secretLen: secret.length,
      idTrimmedLen: id.trim().length,
      secretTrimmedLen: secret.trim().length,
      keys: Object.keys(env).filter((k) => /GITHUB|REDIRECT/i.test(k))
    })
  }

  if (!code) return json({ code: 400, msg: 'missing code' }, 400)
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    return json({ code: 500, msg: 'server not configured' }, 500)
  }

  const allowedRedirects = listFrom(env.ALLOWED_REDIRECTS)
  if (allowedRedirects.length && !allowedRedirects.includes(redirectUri)) {
    return json({ code: 400, msg: 'redirect_uri not allowed' }, 400)
  }

  try {
    const res = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'user-agent': 'fulei-image-hosting-oauth'
      },
      body: JSON.stringify({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: redirectUri || undefined
      })
    })

    const payload = await res.json()

    if (payload.error || !payload.access_token) {
      return json(
        { code: 401, msg: payload.error_description || payload.error || 'authorize failed' },
        401
      )
    }

    // 前端读取的是 res.data.data
    return json({ code: 0, data: payload.access_token, token_type: payload.token_type })
  } catch (e) {
    return json({ code: 502, msg: e.message || 'upstream error' }, 502)
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,OPTIONS',
      'access-control-allow-headers': 'content-type'
    }
  })
}
