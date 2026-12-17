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
        <!-- 填写 GitHub Token 登录（本站只提供 Token 登录，不自建 OAuth 代理） -->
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
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { store } from '@/stores'
import { UrlTypeEnum } from '@/views/fulei-login/fulei-login.model'
import { getGitHubUserInfo } from '@/common/api'
import i18n from '@/plugins/vue/i18n'
import logoUrl from '@/assets/logo.png'

const router = useRouter()

const authorizationInfo = computed(() => store.getters.getGitHubAuthorizationInfo).value
const userConfigInfo = computed(() => store.getters.getUserConfigInfo).value

const verifyLoading = ref(false)
const tokenVisible = ref(false)
const tokenInput = ref(authorizationInfo.manualToken || userConfigInfo.token || '')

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
})
</script>

<style scoped lang="stylus">
@import "./fulei-login.styl"
</style>
