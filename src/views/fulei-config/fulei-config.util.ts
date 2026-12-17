import { computed } from 'vue'
import { store } from '@/stores'
import { DirModeEnum } from '@/common/model'
import {
  createRepo,
  getDirInfoList,
  getGitHubUserInfo,
  getRepoInfo,
  initRepoREADME
} from '@/common/api'
import { INIT_REPO_BARNCH, INIT_REPO_NAME } from '@/common/constant'
import router from '@/router'
import i18n from '@/plugins/vue/i18n'

const userConfigInfo = computed(() => store.getters.getUserConfigInfo).value

/**
 * 持久化用户图床配置信息
 */
export const persistUserConfigInfo = async () => {
  await store.dispatch('USER_CONFIG_INFO_PERSIST')
}

/**
 * 保存用户信息
 * @param userInfo
 */
export async function saveUserInfo(userInfo: any) {
  await store.dispatch('SET_USER_CONFIG_INFO', {
    logined: true,
    id: userInfo.id,
    owner: userInfo.login,
    name: userInfo.name,
    email: userInfo.email,
    avatarUrl: userInfo.avatar_url
  })
}

/**
 * 前往 [上传图片] 页面
 */
export const goUploadPage = async (inputRef: any) => {
  const { selectedDir, dirMode } = userConfigInfo
  let warningMessage: string = i18n.global.t('config_page.message_6')

  if (selectedDir === '') {
    // eslint-disable-next-line default-case
    switch (dirMode) {
      case DirModeEnum.newDir:
        warningMessage = i18n.global.t('config_page.message_7')
        inputRef?.focus()
        break
      case DirModeEnum.repoDir:
        warningMessage = i18n.global.t('config_page.message_8')
        break
    }
    ElMessage.warning({ message: warningMessage })
  } else {
    await router.push('/upload')
  }
}

/**
 * 授权状态处理
 * 本站已取消「必须安装 GitHub App」的前置要求（改用 Token 登录），
 * 这里只保留一个空实现，避免旧版本用 App 授权过的用户再被弹安装提示。
 */
export const installedStatusHandle = async () => {
  const authorizationInfo = store.getters.getGitHubAuthorizationInfo

  if (authorizationInfo.installed !== true) {
    await store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
      installed: true
    })
  }
}

/**
 * 一键自动配置图床
 */
export const oneClickAutoConfig = async (tokenInput: any) => {
  const { token } = userConfigInfo

  if (!token) {
    ElMessage.error({ message: i18n.global.t('config_page.message_1') })
    tokenInput?.focus()
    return
  }

  const loading = ElLoading.service({
    lock: true,
    text: i18n.global.t('config_page.loading_6')
  })

  try {
    // 获取用户信息
    const userInfo = await getGitHubUserInfo(userConfigInfo.token)
    console.log('getGitHubUserInfo >> ', userInfo)

    if (!userInfo) {
      loading.close()
      // 走到这里基本是 Token 失效（GitHub 返回 401 Bad credentials），
      // 先把本地失效凭据清掉，再引导重新授权，避免用户反复点一键配置都失败
      await store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
        token: '',
        tokenCreateTime: 0,
        authorized: false,
        code: ''
      })
      await store.dispatch('SET_USER_CONFIG_INFO', { token: '' })
      ElMessage.error({ message: i18n.global.t('config_page.message_2'), duration: 6000 })
      // 本站只支持 Token 登录：清掉失效凭据后回到登录页，让用户重新粘贴 Token
      window.setTimeout(() => {
        router.push('/')
      }, 1500)
      return
    }

    // 保存 Token 到授权信息 store
    if (!store.getters.getGitHubAuthorizationInfo.isAutoAuthorize) {
      await store.dispatch('SET_GITHUB_AUTHORIZATION_INFO', {
        manualToken: userConfigInfo.token
      })
    }

    // 保存用户信息
    await saveUserInfo(userInfo)

    // 判断是否已存在 Fulei 图床仓库
    let isExistInitRepo: boolean = false
    const initRepoInfo = await getRepoInfo(userConfigInfo.owner, INIT_REPO_NAME)
    console.log('initRepoInfo : ', initRepoInfo)
    if (initRepoInfo) {
      isExistInitRepo = true
      await store.dispatch('SET_USER_CONFIG_INFO', {
        repoPrivate: initRepoInfo.private
      })
    }

    const repoInfo = await createRepo(userConfigInfo.token)
    console.log('createRepo >> ', repoInfo)

    // ---- Fulei GitHub APP 安装状态处理
    const authorizationInfo = computed(() => store.getters.getGitHubAuthorizationInfo).value
    const { token, authorized } = authorizationInfo
    await installedStatusHandle()
    if (!repoInfo) {
      loading.close()
      if (!(authorized && token)) {
        ElMessage.error({ message: i18n.global.t('config_page.message_3') })
      }
      return
    }
    // --------------------------------

    // 仓库名、分支固定使用内置配置；目录默认回到根目录
    const dirModePatch: any = {
      repo: INIT_REPO_NAME,
      branch: INIT_REPO_BARNCH,
      dirMode: DirModeEnum.rootDir,
      selectedDir: '/'
    }
    if (isExistInitRepo) {
      dirModePatch.dirList = await getDirInfoList({
        ...userConfigInfo,
        repo: INIT_REPO_NAME,
        branch: INIT_REPO_BARNCH
      })
    }
    await store.dispatch('SET_USER_CONFIG_INFO', dirModePatch)

    if (!isExistInitRepo) {
      await initRepoREADME(userConfigInfo)
    }
    // 持久化存储用户配置信息
    await persistUserConfigInfo()
    loading.close()
    ElMessage.success({ message: i18n.global.t('config_page.message_4') })
    await router.push('/upload')
  } catch (err) {
    ElMessage.error({ message: i18n.global.t('config_page.message_5') })
    console.error('oneClickAutoConfig >> ', err)
  }
}
