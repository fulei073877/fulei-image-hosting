/**
 * GitHub Device Flow 中转接口（Pages Functions 版本）
 *
 * 为什么需要中转：GitHub 的设备码接口（github.com/login/device/code）不返回
 * Access-Control-Allow-Origin，浏览器直接 fetch 读不到响应，只能由服务端转发一次。
 *
 * 这个接口和 OAuth 换 Token 的关键区别：
 *   1. 不需要 Client Secret，只需要公开的 Client ID，别人部署时不用去申请密钥；
 *   2. 不做任何持久化，也不写日志，Token 取到后立刻回传给浏览器；
 *   3. 前端拿到 Token 后自己调 api.github.com，本站后端再也接触不到。
 *
 * 使用前提：GitHub App（或 OAuth App）的设置里勾选 "Enable device flow"。
 *
 * 可选环境变量：
 *   GITHUB_CLIENT_ID   App 的 Client ID，不填就用内置的默认值
 *   DEVICE_FLOW_ORIGINS 允许调用本接口的来源，逗号分隔（留空表示不校验）
 */

const DEFAULT_CLIENT_ID = 'Iv23licbxF28SkqY28o2'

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

export async function onRequestPost({ request, env }) {
  const origin = (request.headers.get('origin') || '').replace(/\/$/, '')
  const allowedOrigins = listFrom(env.DEVICE_FLOW_ORIGINS || '')

  if (allowedOrigins.length && origin && !allowedOrigins.includes(origin)) {
    return json({ code: 403, msg: 'origin not allowed' }, 403)
  }

  let payload = {}

  try {
    payload = await request.json()
  } catch {
    return json({ code: 400, msg: 'invalid body' }, 400)
  }

  const clientId = env.GITHUB_CLIENT_ID || DEFAULT_CLIENT_ID
  const step = payload && payload.step

  // 第一步：申请设备码与用户码
  if (step === 'code') {
    const res = await fetch('https://github.com/login/device/code', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'user-agent': 'shiguang-image-hosting'
      },
      body: JSON.stringify({ client_id: clientId, scope: 'repo' })
    })

    const data = await res.json()

    if (data.error) {
      return json({ code: 400, msg: data.error, detail: data.error_description }, 400)
    }

    return json({
      code: 0,
      data: {
        device_code: data.device_code,
        user_code: data.user_code,
        verification_uri: data.verification_uri,
        expires_in: data.expires_in,
        interval: data.interval
      }
    })
  }

  // 第二步：轮询换取用户 Token（不需要 client_secret）
  if (step === 'token') {
    const deviceCode = payload && payload.device_code
    if (!deviceCode) return json({ code: 400, msg: 'missing device_code' }, 400)

    const res = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'user-agent': 'shiguang-image-hosting'
      },
      body: JSON.stringify({
        client_id: clientId,
        device_code: deviceCode,
        grant_type: 'urn:ietf:params:oauth:grant-type:device_code'
      })
    })

    const data = await res.json()

    if (data.access_token) {
      return json({
        code: 0,
        data: { access_token: data.access_token, token_type: data.token_type }
      })
    }

    // authorization_pending 表示用户还没点授权，前端继续轮询
    return json({ code: 0, data: { error: data.error || 'authorization_pending' } })
  }

  return json({ code: 400, msg: 'unknown step' }, 400)
}

export async function onRequestGet() {
  return json({ code: 405, msg: 'use POST' }, 405)
}
