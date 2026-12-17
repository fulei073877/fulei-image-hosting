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

/**
 * 登录白名单：只有列表里的 GitHub 账号可以用「一键授权登录」。
 * 站长的 App 一旦公开给所有访客使用，站长就相当于所有授权者仓库的代理方，
 * 所以默认只放行站长自己，其余访客请走 PAT（Personal Access Token）方式。
 */
const allowedLogins = (env) => {
  const list = listFrom(env.ALLOWED_LOGINS || 'fulei073877').map((item) => item.toLowerCase())
  return list
}

/** 不在白名单里的 Token 立刻吊销，避免把凭据留在服务端 */
const revokeToken = async (env, token) => {
  try {
    const basic = btoa(`${env.GITHUB_CLIENT_ID}:${env.GITHUB_CLIENT_SECRET}`)
    await fetch(`https://api.github.com/applications/${env.GITHUB_CLIENT_ID}/token`, {
      method: 'DELETE',
      headers: {
        authorization: `Basic ${basic}`,
        accept: 'application/vnd.github+json',
        'user-agent': 'fulei-image-hosting-oauth'
      },
      body: JSON.stringify({ access_token: token })
    })
  } catch {
    // 吊销失败不影响拒绝登录，Token 8 小时后自然过期
  }
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const redirectUri = (url.searchParams.get('redirect_uri') || '').replace(/\/$/, '')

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

    // 只有白名单账号可以走一键授权登录
    const allow = allowedLogins(env)
    if (allow.length) {
      const me = await fetch('https://api.github.com/user', {
        headers: {
          authorization: `Bearer ${payload.access_token}`,
          accept: 'application/vnd.github+json',
          'user-agent': 'fulei-image-hosting-oauth'
        }
      })

      if (!me.ok) {
        await revokeToken(env, payload.access_token)
        return json({ code: 403, msg: 'login not allowed' }, 403)
      }

      const meInfo = await me.json()
      const login = String(meInfo && meInfo.login ? meInfo.login : '').toLowerCase()

      if (!login || !allow.includes(login)) {
        await revokeToken(env, payload.access_token)
        return json({ code: 403, msg: 'login not allowed' }, 403)
      }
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
