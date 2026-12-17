<template>
  <div class="login-mask border-box" @click.self="closeLogin">
    <section class="login-dialog border-box" role="dialog" aria-modal="true">
      <button class="dialog-close" :title="$t('authorization.close')" @click="closeLogin">
        <el-icon><IEpClose /></el-icon>
      </button>

      <header class="dialog-head">
        <img class="dialog-logo" :src="logoUrl" :alt="$t('brand.name')" />
        <div class="dialog-head-text">
          <h2 class="dialog-title">{{ $t('authorization.login_title') }}</h2>
          <p class="dialog-sub">{{ $t('authorization.login_sub') }}</p>
        </div>
      </header>

      <div class="dialog-body">
        <!-- 方式一：GitHub 设备码授权（不用自己申请 Token，Token 只回到浏览器） -->
        <template v-if="!deviceInfo">
          <p class="body-desc">{{ $t('authorization.device_intro') }}</p>
          <el-button
            class="dialog-btn"
            type="primary"
            :loading="deviceLoading"
            @click="onDeviceLogin"
          >
            <img class="btn-logo" :src="logoUrl" alt="" />
            <span>{{ $t('authorization.device_btn') }}</span>
          </el-button>
        </template>

        <template v-else>
          <p class="body-desc">{{ $t('authorization.device_desc') }}</p>

          <div class="device-code">
            <span class="device-code-text">{{ deviceInfo.user_code }}</span>
            <el-button link class="device-copy" @click="copyDeviceCode">
              {{ $t('authorization.device_copy') }}
            </el-button>
          </div>

          <p class="device-status" :class="{ error: deviceStatus !== 'waiting' }">
            {{ deviceStatusText }}
          </p>

          <div class="dialog-foot">
            <span class="foot-link" @click="openDevicePage">
              {{ $t('authorization.device_open') }}
            </span>
            <span class="foot-link muted" @click="cancelDeviceLogin">
              {{ $t('authorization.device_cancel') }}
            </span>
          </div>
        </template>

        <div class="or-sep">
          <span>{{ $t('authorization.or_token') }}</span>
        </div>

        <!-- 方式二：手动填写 GitHub Token -->
        <label class="token-label">GitHub Token</label>
        <el-input
          class="token-input"
          v-model="tokenInput"
          size="large"
          :type="tokenVisible ? 'text' : 'password'"
          clearable
          :placeholder="$t('authorization.text_17')"
          @keyup.enter="onVerifyToken"
        >
          <template #suffix>
            <el-icon class="token-eye" @click="tokenVisible = !tokenVisible">
              <IEpView v-if="!tokenVisible" />
              <IEpHide v-else />
            </el-icon>
          </template>
        </el-input>

        <el-button class="dialog-btn" :loading="verifyLoading" @click="onVerifyToken">
          <el-icon class="btn-icon"><IEpKey /></el-icon>
          <span>{{ $t('authorization.text_16') }}</span>
        </el-button>

        <div class="dialog-foot">
          <span class="foot-link" @click="goTargetUrl(UrlTypeEnum.generateTokenURL)">
            {{ $t('authorization.text_12') }}
          </span>
          <span class="foot-link muted" @click="goTargetUrl(UrlTypeEnum.tokenLoginDocs)">
            {{ $t('authorization.text_19') }}
          </span>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { store } from '@/stores'
import { UrlTypeEnum } from '@/views/fulei-login/fulei-login.model'
import {
  requestDeviceCode,
  fetchDeviceToken,
  type DeviceCodeInfo
} from '@/views/fulei-login/fulei-login.util'
import { getGitHubUserInfo } from '@/common/api'
import i18n from '@/plugins/vue/i18n'
import logoUrl from '@/assets/logo.png'

const router = useRouter()

const authorizationInfo = computed(() => store.getters.getGitHubAuthorizationInfo).value
const userConfigInfo = computed(() => store.getters.getUserConfigInfo).value

const verifyLoading = ref(false)
const tokenVisible = ref(false)
const tokenInput = ref(authorizationInfo.manualToken || userConfigInfo.token || '')

// ---- 设备码授权（自动获取 Token）----
const deviceLoading = ref(false)
const deviceInfo = ref<DeviceCodeInfo | null>(null)
const deviceStatus = ref<'waiting' | 'denied' | 'expired' | 'error'>('waiting')
const deviceTimer = ref(0)

const deviceStatusText = computed(() => {
  if (deviceStatus.value === 'denied') return i18n.global.t('authorization.device_denied')
  if (deviceStatus.value === 'expired') return i18n.global.t('authorization.device_expired')
  if (deviceStatus.value === 'error') return i18n.global.t('authorization.device_error')
  return i18n.global.t('authorization.device_waiting')
})

const stopDevicePolling = () => {
  if (deviceTimer.value) {
    window.clearInterval(deviceTimer.value)
    deviceTimer.value = 0
  }
}

/**
 * 拿到 Token 后与手动填写走同一条落地流程
 */
const finishDeviceLogin = async (token: string) => {
  const userInfo = await getGitHubUserInfo(token)

  if (!userInfo) {
    deviceStatus.value = 'error'
    return
  }

  await store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
    isAutoAuthorize: false,
    manualToken: token
  })

  await store.dispatch('SET_USER_CONFIG_INFO', {
    token
  })

  router.push({ path: '/config', query: { focus: '1' } })
}

const pollDeviceToken = async () => {
  if (!deviceInfo.value) return

  const res = await fetchDeviceToken(deviceInfo.value.device_code)

  if (!res) return

  if (res.access_token) {
    stopDevicePolling()
    await finishDeviceLogin(res.access_token)
    return
  }

  if (res.error === 'access_denied') {
    stopDevicePolling()
    deviceStatus.value = 'denied'
  } else if (res.error === 'expired_token') {
    stopDevicePolling()
    deviceStatus.value = 'expired'
  }
}

const startDevicePolling = (seconds: number) => {
  stopDevicePolling()
  deviceTimer.value = window.setInterval(pollDeviceToken, Math.max(seconds, 5) * 1000)
}

const onDeviceLogin = async () => {
  deviceLoading.value = true

  try {
    const info = await requestDeviceCode()

    if (!info) return

    deviceInfo.value = info
    deviceStatus.value = 'waiting'
    window.open(info.verification_uri, '_blank')
    startDevicePolling(info.interval)
  } finally {
    deviceLoading.value = false
  }
}

const openDevicePage = () => {
  if (deviceInfo.value) window.open(deviceInfo.value.verification_uri, '_blank')
}

const copyDeviceCode = async () => {
  if (!deviceInfo.value) return

  try {
    await navigator.clipboard.writeText(deviceInfo.value.user_code)
    ElMessage.success(i18n.global.t('authorization.device_copied'))
  } catch {
    ElMessage.info(deviceInfo.value.user_code)
  }
}

const cancelDeviceLogin = () => {
  stopDevicePolling()
  deviceInfo.value = null
  deviceStatus.value = 'waiting'
}

/**
 * 验证 Token 并进入图床配置
 */
const onVerifyToken = async () => {
  const token = (tokenInput.value || '').trim()

  if (!token) {
    ElMessage.warning({ message: i18n.global.t('authorization.text_21') })
    return
  }

  verifyLoading.value = true

  try {
    const userInfo = await getGitHubUserInfo(token)

    if (!userInfo) {
      ElMessage.error({ message: i18n.global.t('authorization.text_22'), duration: 6000 })
      return
    }

    await store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
      isAutoAuthorize: false,
      manualToken: token
    })

    await store.dispatch('SET_USER_CONFIG_INFO', {
      token
    })

    router.push({ path: '/config', query: { focus: '1' } })
  } finally {
    verifyLoading.value = false
  }
}

const closeLogin = () => {
  if (userConfigInfo.logined) {
    router.push('/upload')
    return
  }

  // 未登录时关闭登录框：回到最近访问过的页面，没有就落到工具箱（工具页不需要登录）
  const lastRoute = sessionStorage.getItem('FULEI_LAST_ROUTE') || ''
  const target =
    lastRoute.startsWith('/') && !lastRoute.startsWith('/?') ? lastRoute : '/toolbox/compress'

  router.push(target)
}

/**
 * ESC 关闭登录框
 */
const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    closeLogin()
  }
}

const goTargetUrl = (type: UrlTypeEnum) => {
  switch (type) {
    case UrlTypeEnum.generateTokenURL:
      window.open('https://github.com/settings/tokens/new?scopes=repo&description=shiguang-fulei')
      break

    case UrlTypeEnum.tokenLoginDocs:
      router.push({ path: '/feedback', query: { section: 'login-token' } })
      break

    default:
      break
  }
}

const init = () => {
  const { token, name, owner, repo, branch, selectedDir: dir, logined } = userConfigInfo

  if (router.currentRoute.value.query?.jump !== '0') {
    if (token && name && owner && logined) {
      if (repo && branch && dir) {
        router.push('/upload')
      } else {
        router.push('/config')
      }
    }
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  init()
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  stopDevicePolling()
})
</script>

<style scoped lang="stylus">
@import "./fulei-login.styl"
</style>
