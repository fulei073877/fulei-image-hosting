import { computed } from 'vue'
import axios from 'axios'
import { store } from '@/stores'
import { APP_SLUG, GITHUB_AUTHORIZE_EXPIRE } from '@/common/constant'
import { getUserInstallations } from '@/common/api'
import i18n from '@/plugins/vue/i18n'

const redirect_uri = import.meta!.env.VITE_REDIRECT_URI
const authorize_api = import.meta!.env.VITE_AUTHORIZE_API as string

// 懒加载 router：本文件被登录页引用，而登录页又被 router/index.ts 静态引入，
// 顶层 import router 会形成循环依赖（白屏 / TDZ），改成调用时再取
const getRouter = async () => (await import('@/router')).default

/**
 * 判断授权获取的 Token 是否已过期
 */
export const isAuthorizeExpire = () => {
  const { tokenCreateTime } = computed(() => store.getters.getGitHubAuthorizationInfo).value
  return Date.now() - tokenCreateTime > GITHUB_AUTHORIZE_EXPIRE
}

/**
 * GitHub Device Flow：申请设备码
 * 走同源的 /api/github-device 中转（GitHub 的接口没有 CORS 头，浏览器直连读不到响应），
 * 整个流程不需要 Client Secret，Token 由 GitHub 直接发给浏览器。
 */
export interface DeviceCodeInfo {
  device_code: string
  user_code: string
  verification_uri: string
  expires_in: number
  interval: number
}

export const requestDeviceCode = async (): Promise<DeviceCodeInfo | null> => {
  try {
    const res = await fetch('/api/github-device', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ step: 'code' })
    })

    const data = await res.json()

    if (data && data.code === 0 && data.data) {
      return data.data as DeviceCodeInfo
    }

    if (data && data.msg === 'device_flow_disabled') {
      ElMessage.error({
        message: i18n.global.t('authorization.device_disabled'),
        duration: 9000
      })
      return null
    }

    ElMessage.error({ message: i18n.global.t('authorization.device_error'), duration: 6000 })
    return null
  } catch {
    ElMessage.error({ message: i18n.global.t('authorization.device_error'), duration: 6000 })
    return null
  }
}

/**
 * GitHub Device Flow：查询一次授权结果
 * 返回 access_token 表示授权完成；返回 error 表示仍在等待（authorization_pending / slow_down）或已失败
 */
export const fetchDeviceToken = async (
  deviceCode: string
): Promise<{ access_token?: string; error?: string } | null> => {
  try {
    const res = await fetch('/api/github-device', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ step: 'token', device_code: deviceCode })
    })

    const data = await res.json()

    if (data && data.code === 0 && data.data) {
      return data.data as { access_token?: string; error?: string }
    }

    return null
  } catch {
    return null
  }
}

/**
 * 跳转到 Fulei GitHub APP 安装页
 * 安装完成后 GitHub 会带 installation_id & setup_action 回到本站
 */
export const goInstallApp = async () => {
  const installUrl = import.meta!.env.VITE_INSTALL_URL as string

  // 记下"正在装 App"，回到本站后可自动继续授权（App 未配置 setup_url 时的兜底）
  await store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
    pendingInstall: true
  })

  window.location.href = installUrl
}

/**
 * 探测换 Token 服务是否可用（避免跳一圈 GitHub 回来才发现后端没起）
 * @returns { ok, reason } reason: ok 可用 / offline 接口不存在或网络不通 / unconfigured 接口在但缺凭据
 */
export const pingAuthorizeServer = async (): Promise<{
  ok: boolean
  reason: 'ok' | 'offline' | 'unconfigured'
}> => {
  if (!authorize_api) {
    return { ok: false, reason: 'offline' }
  }
  try {
    // 不带 code 请求：服务可用时会立刻返回 JSON（missing code），不会真的去换 Token
    const res = await fetch(
      `${authorize_api}?redirect_uri=${encodeURIComponent((redirect_uri as string) || '')}`,
      { method: 'GET' }
    )
    const text = await res.text()

    // 静态托管会把 index.html 回给任意路径，JSON 解析失败即视为接口不存在
    const body = JSON.parse(text)

    if (body?.msg === 'server not configured') {
      return { ok: false, reason: 'unconfigured' }
    }

    return { ok: true, reason: 'ok' }
  } catch (e) {
    return { ok: false, reason: 'offline' }
  }
}

/**
 * GitHub APP 授权获取 Token
 */
export const githubAppAuthorize = () => {
  const authorize_uri = import.meta!.env.VITE_AUTHORIZE_URI
  const client_id = import.meta!.env.VITE_CLIENT_ID
  window.location.href = `${authorize_uri}?client_id=${client_id}&redirect_uri=${redirect_uri}`
}

/**
 * 检查当前 Token 是否已经安装并授权了 Fulei GitHub APP
 * @param token
 */
export const checkAppInstalled = async (token: string): Promise<boolean | null> => {
  try {
    const res = await getUserInstallations(token)

    if (!res || !Array.isArray(res.installations)) {
      return null
    }

    const hit = res.installations.find((item: any) => item.app_slug === APP_SLUG)

    if (hit) {
      await store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
        installed: true,
        installationId: String(hit.id)
      })
      return true
    }

    return false
  } catch (e) {
    return null
  }
}

/**
 * 从安装页回到本站后，检测 App 是否已装好，装好就直接继续授权流程
 */
export const resumeAfterInstall = async (): Promise<boolean> => {
  const { pendingInstall, token } = computed(() => store.getters.getGitHubAuthorizationInfo).value

  if (!pendingInstall || !token) {
    return false
  }

  const installed = await checkAppInstalled(token)

  if (installed !== true) {
    return false
  }

  await store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
    pendingInstall: false,
    authorizing: false
  })

  ElMessage.success({
    message: i18n.global.t('authorization.msg_5'),
    duration: 1600
  })

  const router = await getRouter()
  router.push({ path: '/config', query: { auto: '1' } })
  return true
}

/**
 * GitHub APP 授权回调处理
 */
export const githubAppAuthorizeCallback = async () => {
  const params = new URLSearchParams(window.location.search)
  const code = params.get('code')
  const setup_action = params.get('setup_action')
  const installation_id = params.get('installation_id')

  // GitHub APP 安装之后的回调处理
  if (setup_action === 'install' && installation_id && !code) {
    await store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
      installed: true,
      installationId: installation_id
    })

    ElMessage.success({
      message: i18n.global.t('authorization.msg_5'),
      duration: 1800
    })

    window.setTimeout(() => {
      githubAppAuthorize()
    }, 900)
    return
  }

  // GitHub APP 授权之后的回调处理
  if (code) {
    const loading = ElLoading.service({
      lock: true,
      text: i18n.global.t('authorization.loading_1')
    })

    try {
      // 存储 code 状态信息
      await store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
        authorized: true,
        code,
        codeCreateTime: Date.now(),
        isAutoAuthorize: true
      })

      let newToken: string = ''

      // 能拿到 code 就说明刚走完一次授权，必须换新 Token。
      // 旧逻辑会复用"本地时间戳未过期"的 Token，但 GitHub 可能已把它吊销（改 secret、撤销授权、
      // 超过有效期），继续复用就会一直 401，表现为一键配置时「用户信息获取失败」。
      {
        // 在服务端获取 Token
        const res = await axios.get(
          `${authorize_api}?code=${encodeURIComponent(code)}&redirect_uri=${encodeURIComponent(
            redirect_uri as string
          )}`
        )

        if (res.data?.data) {
          newToken = res.data.data
          // 存储授权 Token 信息
          await store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
            token: newToken,
            tokenCreateTime: Date.now()
          })
        } else {
          const msg =
            typeof res.data?.msg === 'string' ? res.data.msg : i18n.global.t('authorization.msg_8')

          ElMessage.error({ message: msg, duration: 8000 })
        }
      }

      if (newToken) {
        // 存储 Token
        await store.dispatch('SET_USER_CONFIG_INFO', {
          token: newToken
        })

        loading.close()

        // 还没安装 Fulei GitHub APP 时，自动跳到安装页，装好后会回到本站继续授权
        const installed = await checkAppInstalled(newToken)

        if (installed === false) {
          ElMessage.warning({
            message: i18n.global.t('authorization.msg_6'),
            duration: 2200
          })
          window.setTimeout(() => {
            goInstallApp()
          }, 900)
          return
        }

        // 跳转到图床配置页面，进行一键自动配置（hash 路由必须走 router）
        const router = await getRouter()
        router.push({ path: '/config', query: { auto: '1' } })
        return
      }

      loading.close()
    } catch (e: any) {
      loading.close()
      const detail = e?.response?.data?.msg || e?.response?.data?.error || e?.message || ''
      const offline = !e?.response

      let msg = i18n.global.t('authorization.msg_4')

      if (detail === 'server not configured') {
        msg = i18n.global.t('authorization.msg_9')
      } else if (detail === 'login not allowed') {
        // 白名单之外：清掉本地授权，引导改用 Token 登录
        await store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
          token: '',
          tokenCreateTime: 0,
          authorized: false,
          code: ''
        })
        await store.dispatch('SET_USER_CONFIG_INFO', { token: '' })
        msg = i18n.global.t('authorization.msg_10')
      } else if (offline) {
        msg = i18n.global.t('authorization.msg_7')
      } else if (detail) {
        msg = `${i18n.global.t('authorization.msg_4')}（${detail}）`
      }

      ElMessage.error({ message: msg, duration: 9000 })
    }
  }
}

/**
 * 启动时的授权状态处理
 * 本站已改为纯 Token 登录（不再提供 GitHub OAuth 一键登录），
 * 这里只负责把旧版本遗留的自动授权标记清掉，避免误弹「授权已过期」提示。
 */
export const initGithubAuthorize = async () => {
  const { isAutoAuthorize, authorizing, pendingInstall } = computed(
    () => store.getters.getGitHubAuthorizationInfo
  ).value

  if (isAutoAuthorize || authorizing || pendingInstall) {
    await store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
      isAutoAuthorize: false,
      authorizing: false,
      pendingInstall: false
    })
  }
}
