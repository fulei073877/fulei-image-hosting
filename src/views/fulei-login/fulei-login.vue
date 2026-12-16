<template>
  <div class="login-container">
    <!-- GitHub OAuth 授权登录 -->
    <section class="login-card">
      <div class="card-head">
        <span class="card-icon">
          <svg class="github-logo" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"
            />
          </svg>
        </span>
        <span class="card-badge">{{ $t('authorization.text_20') }}</span>
      </div>

      <h2 class="card-title">{{ $t('authorization.text_1') }}</h2>
      <p class="card-desc">{{ $t('authorization.text_8') }}</p>
      <p class="card-note">
        <el-icon><IEpLock /></el-icon>
        <span>{{ $t('authorization.text_14') }}</span>
      </p>

      <div class="card-spacer"></div>

      <el-button
        class="card-btn"
        type="primary"
        :loading="authorizeLoading"
        @click="onGitHubAuthorizeLogin"
      >
        <el-icon class="btn-icon">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"
            />
          </svg>
        </el-icon>
        <span>{{ $t('authorization.text_15') }}</span>
      </el-button>

      <div class="card-foot">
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
    </section>

    <!-- 填写 GitHub Token 登录 -->
    <section class="login-card">
      <div class="card-head">
        <span class="card-icon">
          <el-icon :size="28"><IEpKey /></el-icon>
        </span>
      </div>

      <h2 class="card-title">{{ $t('authorization.text_2') }}</h2>
      <p class="card-desc">{{ $t('authorization.text_9') }}</p>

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

      <div class="card-spacer"></div>

      <el-button class="card-btn" :loading="verifyLoading" @click="onVerifyToken">
        <el-icon class="btn-icon"><IEpKey /></el-icon>
        <span>{{ $t('authorization.text_16') }}</span>
      </el-button>

      <div class="card-foot">
        <span class="foot-link" @click="goTargetUrl(UrlTypeEnum.generateTokenURL)">
          {{ $t('authorization.text_12') }}
        </span>
        <span class="foot-link muted" @click="goTargetUrl(UrlTypeEnum.tokenLoginDocs)">
          {{ $t('authorization.text_19') }}
        </span>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, computed, ref, watch } from 'vue'
import {
  githubAppAuthorize,
  githubAppAuthorizeCallback,
  isAuthorizeExpire,
  pingAuthorizeServer,
  resumeAfterInstall
} from '@/views/fulei-login/fulei-login.util'
import router from '@/router'
import { store } from '@/stores'
import { UrlTypeEnum } from '@/views/fulei-login/fulei-login.model'
import { getGitHubUserInfo } from '@/common/api'
import i18n from '@/plugins/vue/i18n'

const authorizationInfo = computed(() => store.getters.getGitHubAuthorizationInfo).value
const userConfigInfo = computed(() => store.getters.getUserConfigInfo).value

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
  const online = await pingAuthorizeServer()

  if (!online) {
    authorizeLoading.value = false
    ElMessage.error({ message: i18n.global.t('authorization.msg_7'), duration: 8000 })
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
  // 从 App 安装页回到本站：已装好就直接继续，不再让用户点第二次
  const resumed = await resumeAfterInstall()

  if (resumed) {
    return
  }

  githubAppAuthorizeCallback()
  init()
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
