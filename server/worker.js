/**
 * Fulei 图床 OAuth 换 Token 后端（Cloudflare Worker 版本）
 *
 * 用途：GitHub App 的 client_secret 不能放在前端，这里负责把回调 code 换成 access_token。
 *
 * 环境变量（在 Cloudflare 后台或 wrangler secret 里配置）：
 *   GITHUB_CLIENT_ID       GitHub App 的 Client ID
 *   GITHUB_CLIENT_SECRET   GitHub App 的 Client Secret
 *   ALLOWED_ORIGINS        允许跨域的来源，逗号分隔，例如 https://img.073877.xyz,http://localhost:4000
 *   ALLOWED_REDIRECTS      允许的回调地址，逗号分隔，同上
 */

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...headers
    }
  })

const listFrom = (value = '') =>
  value
    .split(',')
    .map((item) => item.trim().replace(/\/$/, ''))
    .filter(Boolean)

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const origin = request.headers.get('Origin') || ''
    const allowedOrigins = listFrom(env.ALLOWED_ORIGINS)
    const allowOrigin = allowedOrigins.includes(origin.replace(/\/$/, '')) ? origin : ''

    const cors = {
      'access-control-allow-origin': allowOrigin || allowedOrigins[0] || '*',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'access-control-allow-headers': 'content-type',
      vary: 'Origin'
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors })
    }

    if (!url.pathname.endsWith('/api/github-authorize')) {
      return json({ code: 404, msg: 'Not Found' }, 404, cors)
    }

    const code = url.searchParams.get('code')
    const redirectUri = (url.searchParams.get('redirect_uri') || '').replace(/\/$/, '')

    if (!code) {
      return json({ code: 400, msg: 'missing code' }, 400, cors)
    }

    if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
      return json({ code: 500, msg: 'server not configured' }, 500, cors)
    }

    const allowedRedirects = listFrom(env.ALLOWED_REDIRECTS)
    if (allowedRedirects.length && !allowedRedirects.includes(redirectUri)) {
      return json({ code: 400, msg: 'redirect_uri not allowed' }, 400, cors)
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
          401,
          cors
        )
      }

      // 前端读取的是 res.data.data
      return json(
        { code: 0, data: payload.access_token, token_type: payload.token_type },
        200,
        cors
      )
    } catch (e) {
      return json({ code: 502, msg: e.message || 'upstream error' }, 502, cors)
    }
  }
}
