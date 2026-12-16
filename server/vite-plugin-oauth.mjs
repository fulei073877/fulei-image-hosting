/**
 * 开发期 OAuth 助手插件
 *
 * 作用：执行 `pnpm dev` 时自动拉起 `server/node.mjs`（端口 4010），
 * 并把同源请求 /api/github-authorize、/api/github-install-token 转发过去。
 * 这样本地开发只需一条命令，不需要再单开终端跑 pnpm server。
 */

import { spawn } from 'node:child_process'
import http from 'node:http'
import path from 'node:path'

const TARGET_PORT = 4010
const PROXY_PATHS = ['/api/github-authorize', '/api/github-install-token']

const waitForPort = (port, timeout = 15000) =>
  new Promise((resolve, reject) => {
    const started = Date.now()

    const probe = () => {
      const req = http.get(
        { host: '127.0.0.1', port, path: '/api/github-authorize', timeout: 1200 },
        (res) => {
          res.resume()
          resolve(true)
        }
      )

      req.on('timeout', () => {
        req.destroy()
      })

      req.on('error', () => {
        if (Date.now() - started > timeout) {
          reject(new Error('oauth server start timeout'))
          return
        }
        setTimeout(probe, 400)
      })
    }

    probe()
  })

const isAlive = () =>
  new Promise((resolve) => {
    const req = http.get(
      { host: '127.0.0.1', port: TARGET_PORT, path: '/api/github-authorize', timeout: 1000 },
      (res) => {
        res.resume()
        resolve(true)
      }
    )
    req.on('timeout', () => {
      req.destroy()
      resolve(false)
    })
    req.on('error', () => resolve(false))
  })

const startServer = () =>
  new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(process.cwd(), 'server', 'node.mjs')], {
      cwd: process.cwd(),
      stdio: ['ignore', 'pipe', 'pipe'],
      env: process.env
    })

    child.stdout.on('data', (chunk) => process.stdout.write(`[oauth] ${chunk}`))
    child.stderr.on('data', (chunk) => process.stderr.write(`[oauth] ${chunk}`))
    child.on('exit', (code) => {
      if (code !== 0 && code !== null) {
        console.error(`[oauth] server exited with code ${code}`)
      }
    })

    waitForPort(TARGET_PORT)
      .then(() => resolve(child))
      .catch(() => resolve(child))
  })

const proxy = (req, res) => {
  const headers = { ...req.headers, host: `127.0.0.1:${TARGET_PORT}` }
  delete headers.origin

  const upstream = http.request(
    {
      host: '127.0.0.1',
      port: TARGET_PORT,
      path: req.url,
      method: req.method,
      headers
    },
    (upRes) => {
      const outHeaders = { ...upRes.headers }

      // 同源代理不需要 CORS 头
      delete outHeaders['access-control-allow-origin']
      delete outHeaders['access-control-allow-methods']
      delete outHeaders['access-control-allow-headers']
      delete outHeaders.vary

      res.writeHead(upRes.statusCode || 502, outHeaders)
      upRes.pipe(res)
    }
  )

  upstream.on('error', () => {
    res.writeHead(502, { 'content-type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ code: 502, msg: 'oauth server unreachable' }))
  })

  req.pipe(upstream)
}

export default function fuleiOAuthPlugin() {
  let child = null

  return {
    name: 'fulei-oauth-dev',
    apply: 'serve',
    async configureServer(server) {
      const alive = await isAlive()

      if (!alive) {
        child = await startServer()
      }

      server.middlewares.use((req, res, next) => {
        const pathname = (req.url || '').split('?')[0]

        if (PROXY_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
          proxy(req, res)
          return
        }

        next()
      })

      server.httpServer?.once('close', () => {
        if (child && !child.killed) {
          child.kill()
        }
      })
    }
  }
}
