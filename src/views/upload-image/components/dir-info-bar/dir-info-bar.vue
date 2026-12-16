<template>
  <div class="dir-info-bar border-box" v-if="userConfigInfo.repo && userConfigInfo.branch">
    <div class="dir-name" @click="goConfigPage">
      <el-icon><IEpFolder /></el-icon>
      {{ $t('dir') }}
    </div>

    <div class="dir-picker" @click.capture="switchToRepoDir">
      <repo-dir-cascader
        :el-key="cascaderKey"
        :el-size="
          globalSettings!.elementPlusSize === ElementPlusSizeEnum.large
            ? ElementPlusSizeEnum.default
            : globalSettings.elementPlusSize
        "
        :el-clearable="false"
        :el-placeholder="dirPlaceholder"
      />
    </div>

    <div class="dir-actions">
      <el-button size="small" plain @click="openCreateDialog">
        {{ $t('dir_info_bar.create') }}
      </el-button>
      <el-button size="small" plain @click="removeDir">
        {{ $t('dir_info_bar.remove') }}
      </el-button>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, getCurrentInstance, ref } from 'vue'
import { useStore } from '@/stores'
import { DirModeEnum, ElementPlusSizeEnum } from '@/common/model'
import { createRepoDir, deleteRepoDir } from '@/utils'
import { getDirInfoList } from '@/common/api'
import router from '@/router'

const store = useStore()
const userConfigInfo = computed(() => store.getters.getUserConfigInfo).value
const globalSettings = computed(() => store.getters.getGlobalSettings)
const instance = getCurrentInstance()

const cascaderKey = ref(`dir-cascader-${Date.now()}`)

/** 当前实际生效的目录：自动目录模式下直接把路径显示在选择框里 */
const dirPlaceholder = computed(() => {
  const current = (userConfigInfo.selectedDir || '').replace(/^\/+|\/+$/g, '')
  return current || '/'
})

const t = (key: string, params?: any) =>
  params ? instance?.proxy?.$t(key, params) : instance?.proxy?.$t(key)

const goConfigPage = () => {
  router.push('/config')
}

/**
 * 当前如果处于“自动目录”模式（根目录 / 日期目录 / 新目录），
 * 用户在目录选择器上操作后需要切换成“指定目录”模式，否则选择不生效
 */
const switchToRepoDir = () => {
  if (userConfigInfo.dirMode !== DirModeEnum.repoDir) {
    userConfigInfo.dirMode = DirModeEnum.repoDir
    store.dispatch('USER_CONFIG_INFO_PERSIST')
  }
}

const refreshDirList = async () => {
  const dirs: any[] = await getDirInfoList(userConfigInfo, '')
  userConfigInfo.dirList.splice(0)
  dirs.forEach((item: any) => {
    userConfigInfo.dirList.push({ label: item.label, value: item.value })
  })
  cascaderKey.value = `dir-cascader-${Date.now()}`
  store.dispatch('USER_CONFIG_INFO_PERSIST')
}

const normalizeDir = (name: string) =>
  name
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .replace(/\s+/g, '-')

const openCreateDialog = () => {
  const base = (userConfigInfo.selectedDir || '').replace(/^\/+|\/+$/g, '')

  ElMessageBox.prompt(
    `${t('dir_info_bar.create_tip')}\n\n${t('dir')}：${base || '/'}`,
    t('dir_info_bar.create_title'),
    {
      confirmButtonText: t('dir_info_bar.create_ok'),
      cancelButtonText: t('cancel'),
      inputPlaceholder: t('dir_info_bar.create_placeholder'),
      inputValue: ''
    }
  )
    .then(async ({ value }) => {
      const name = normalizeDir(value || '')

      if (!name || /[#?%*"<>|\\]/.test(name)) {
        ElMessage.warning(t('dir_info_bar.name_invalid'))
        return
      }

      const fullPath = base ? `${base}/${name}` : name
      const ok = await createRepoDir(userConfigInfo, fullPath)

      if (!ok) {
        ElMessage.error(t('dir_info_bar.create_fail'))
        return
      }

      await refreshDirList()

      userConfigInfo.selectedDir = fullPath
      userConfigInfo.selectedDirList = fullPath.split('/')
      userConfigInfo.dirMode = DirModeEnum.repoDir
      if (!userConfigInfo.viewDir) {
        userConfigInfo.viewDir = fullPath
      }
      store.dispatch('USER_CONFIG_INFO_PERSIST')
      store.dispatch('USER_CONFIG_INFO_ADD_DIR', fullPath.split('/')[0])

      ElMessage.success(t('dir_info_bar.created'))
    })
    .catch(() => {})
}

const removeDir = () => {
  const current = (userConfigInfo.selectedDir || '').replace(/^\/+|\/+$/g, '')

  if (!current) {
    ElMessage.warning(t('dir_info_bar.no_selected'))
    return
  }

  ElMessageBox.confirm(
    `${t('dir_info_bar.remove_tip')}\n\n${t('dir')}：${current}`,
    t('dir_info_bar.remove_title'),
    {
      confirmButtonText: t('dir_info_bar.remove_ok'),
      cancelButtonText: t('cancel'),
      type: 'warning'
    }
  )
    .then(async () => {
      const res = await deleteRepoDir(userConfigInfo, current)

      if (res.ok) {
        ElMessage.success(t('dir_info_bar.removed'))
        userConfigInfo.selectedDir = ''
        userConfigInfo.selectedDirList = []
        if (userConfigInfo.viewDir === current) {
          userConfigInfo.viewDir = ''
        }
        store.dispatch('USER_CONFIG_INFO_REMOVE_DIR', current.split('/')[0])
        store.dispatch('USER_CONFIG_INFO_PERSIST')
        await refreshDirList()
        return
      }

      if (res.code === 'not-empty') {
        ElMessage.warning(t('dir_info_bar.not_empty', { total: res.total }))
        return
      }

      ElMessage.error(t('dir_info_bar.remove_fail'))
    })
    .catch(() => {})
}
</script>

<style scoped lang="stylus">
@import "dir-info-bar.styl"
</style>
