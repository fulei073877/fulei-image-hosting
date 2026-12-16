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

      <!-- 登录方式选择 -->
      <div class="method-switch">
        <button
          class="method-item"
          :class="{ active: method === 'oauth' }"
          @click="method = 'oauth'"
        >
          <img class="method-logo" :src="logoUrl" alt="" />
          <span class="method-name">{{ $t('authorization.method_oauth') }}</span>
          <span class="method-tag">{{ $t('authorization.text_20') }}</span>
        </button>

        <button
          class="method-item"
          :class="{ active: method === 'token' }"
          @click="method = 'token'"
        >
          <el-icon class="method-icon"><IEpKey /></el-icon>
          <span class="method-name">{{ $t('authorization.method_token') }}</span>
        </button>
      </div>

      <div class="dialog-body">
        <!-- GitHub OAuth 授权登录 -->
        <template v-if="method === 'oauth'">
          <p class="body-desc">{{ $t('authorization.text_8') }}</p>
          <p class="body-note">
            <el-icon><IEpLock /></el-icon>
            <span>{{ $t('authorization.text_14') }}</span>
          </p>

          <el-button
            class="dialog-btn"
            type="primary"
            :loading="authorizeLoading"
            @click="onGitHubAuthorizeLogin"
          >
            <img class="btn-logo" :src="logoUrl" alt="" />
            <span>{{ $t('authorization.text_15') }}</span>
          </el-button>

          <div class="dialog-foot">
            <span class="foot-link" @click="goTargetUrl(UrlTypeEnum.installGitHubAppURL)">
              <span>{{ $t('authorization.text_11') }}</span>
              <el-icon class="install-status" v-if="authorizationInfo.installed">
                <IEpCircleCheckFilled />
              </el-icon>
            </span>
            <span class="foot-link muted" @click="goTargetUrl(UrlTypeEnum.oauthLoginDocs)">
              {{ $t('authorization.text_18') }}
            </span>
          </div>
        </template>

        <!-- 填写 GitHub Token 登录 -->
        <template v-else>
          <p class="body-desc">{{ $t('authorization.text_9') }}</p>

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
        </template>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  githubAppAuthorize,
  githubAppAuthorizeCallback,
  isAuthorizeExpire,
  pingAuthorizeServer,
  resumeAfterInstall
} from '@/views/fulei-login/fulei-login.util'
import { store } from '@/stores'
import { UrlTypeEnum } from '@/views/fulei-login/fulei-login.model'
import { getGitHubUserInfo } from '@/common/api'
import i18n from '@/plugins/vue/i18n'
import logoUrl from '@/assets/logo.png'

const router = useRouter()

const authorizationInfo = computed(() => store.getters.getGitHubAuthorizationInfo).value
const userConfigInfo = computed(() => store.getters.getUserConfigInfo).value

const method = ref<'oauth' | 'token'>('oauth')

const authorizeLoading = ref(false)
const verifyLoading = ref(false)
const tokenVisible = ref(false)
const tokenInput = ref(authorizationInfo.manualToken || userConfigInfo.token || '')

/**
 * GitHub 授权登录
 */
const onGitHubAuthorizeLogin = async () => {
  authorizeLoading.value = true

  store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
    isAutoAuthorize: true
  })

  const { authorized, installed, token } = authorizationInfo

  if (authorized && installed && token && !isAuthorizeExpire()) {
    store.dispatch('SET_USER_CONFIG_INFO', {
      token
    })

    router.push('/config')
    return
  }

  // 跳转 GitHub 之前先确认换 Token 服务在线，避免授权回来才报错
  const ping = await pingAuthorizeServer()

  if (!ping.ok) {
    authorizeLoading.value = false
    ElMessage.error({
      message: i18n.global.t(
        ping.reason === 'unconfigured' ? 'authorization.msg_9' : 'authorization.msg_7'
      ),
      duration: 9000
    })
    return
  }

  githubAppAuthorize()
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
    case UrlTypeEnum.installGitHubAppURL: {
      let url = import.meta.env.VITE_INSTALL_URL as string
      if (userConfigInfo.id) {
        url = import.meta.env.VITE_INSTALL_URL_USER + userConfigInfo.id
      }
      // 记下待安装状态，回到本站自动继续
      store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
        pendingInstall: true
      })
      window.location.href = url
      break
    }

    case UrlTypeEnum.oauthLoginDocs:
      router.push({ path: '/feedback', query: { section: 'login-oauth' } })
      break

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

onMounted(async () => {
  window.addEventListener('keydown', onKeydown)

  // 从 App 安装页回到本站：已装好就直接继续，不再让用户点第二次
  const resumed = await resumeAfterInstall()

  if (resumed) {
    return
  }

  githubAppAuthorizeCallback()
  init()
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
})

watch(
  () => authorizationInfo.authorizing,
  (nv) => {
    if (nv) {
      store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
        authorizing: false
      })
      onGitHubAuthorizeLogin()
    }
  }
)
</script>

<style scoped lang="stylus">
@import "./fulei-login.styl"
</style>
