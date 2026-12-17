<template>
  <div
    v-if="isShowBar"
    class="cloud-settings-data-box status-bar info"
    :class="{
      warning: selectedAction === CloudSettingsActions.update,
      success: selectedAction === CloudSettingsActions.equal
    }"
  >
    <div>{{ actionsTip }}</div>
    <el-button
      type="primary"
      text
      :icon="icon.IEpCheck"
      :loading="saveLoading"
      :disabled="saveDisabled"
      @click="onConfirm"
    >
      {{ $t('confirm') }}
    </el-button>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { store } from '@/stores'
import { decodeBase64Utf8, deepAssignObject, deepObjectEqual } from '@/utils'
import { CloudSettingsActions } from './cloud-settings-bar.model'
import { getCloudSettings, saveCloudSettings } from './cloud-settings-bar.util'
import i18n from '@/plugins/vue/i18n'

const icon = shallowRef({ IEpCheck, IEpClose })
const userSettings = computed(() => store.getters.getUserSettings).value
const userConfigInfo = computed(() => store.getters.getUserConfigInfo).value

const saveLoading = ref(false)
const saveDisabled = ref(false)
const selectedAction = ref<CloudSettingsActions>(CloudSettingsActions.save)

const actionsTip = computed(() => {
  switch (selectedAction.value) {
    case CloudSettingsActions.save:
      return i18n.global.t('settings_page.cloud_settings.tip_1')

    case CloudSettingsActions.use:
      return i18n.global.t('settings_page.cloud_settings.tip_2')

    case CloudSettingsActions.update:
      return i18n.global.t('settings_page.cloud_settings.tip_3')

    case CloudSettingsActions.equal:
      return i18n.global.t('settings_page.cloud_settings.tip_4')

    default:
      return i18n.global.t('settings_page.cloud_settings.tip_1')
  }
})

const isShowBar = ref(false)

// 保存（更新）到云端
const saveToCloud = async () => {
  saveLoading.value = true

  try {
    const cloudSettings = JSON.parse(JSON.stringify(userSettings))
    const isFirstSave = !store.getters.getCloudSettings

    const res = await saveCloudSettings(cloudSettings, userConfigInfo)

    // 请求失败（无权限、sha 冲突等）时给出提示，不要把失败当成成功
    if (!res) {
      ElMessage.error(i18n.global.t('settings_page.cloud_settings.error_msg_1'))
      return
    }

    ElMessage.success(
      isFirstSave
        ? i18n.global.t('settings_page.cloud_settings.success_msg_1')
        : i18n.global.t('settings_page.cloud_settings.success_msg_2')
    )

    await store.dispatch('SET_CLOUD_SETTINGS', cloudSettings)
  } catch (error) {
    // 编码或解析异常也要兜住，避免确定按钮一直处于 loading 状态
    console.error('save cloud settings failed >> ', error)
    ElMessage.error(i18n.global.t('settings_page.cloud_settings.error_msg_1'))
  } finally {
    saveLoading.value = false
  }
}

// 使用云端设置数据
const useCloudSettings = () => {
  if (store.getters.getCloudSettings) {
    deepAssignObject(userSettings, store.getters.getCloudSettings)
    store.dispatch('USER_SETTINGS_PERSIST')
    store.dispatch('SET_GLOBAL_SETTINGS', {
      useCloudSettings: true
    })
  }
}

// 初始化云端设置数据
const initCloudSettings = async () => {
  const res = await getCloudSettings(userConfigInfo)

  let cloudSettings = null

  if (res && res.content) {
    try {
      // 用 UTF-8 安全的方式解码，中文设置才不会变成乱码
      cloudSettings = JSON.parse(decodeBase64Utf8(res.content))
    } catch (error) {
      // 设置文件损坏或不是 JSON 时按"没有云端设置"处理，至少让页面可用
      console.error('parse cloud settings failed >> ', error)
      ElMessage.warning(i18n.global.t('settings_page.cloud_settings.error_msg_2'))
    }
  }

  isShowBar.value = true
  await store.dispatch('SET_CLOUD_SETTINGS', cloudSettings)
}

// 确定操作
const onConfirm = () => {
  // eslint-disable-next-line default-case
  switch (selectedAction.value) {
    case CloudSettingsActions.save:
    case CloudSettingsActions.update:
      saveToCloud()
      break

    case CloudSettingsActions.use:
      useCloudSettings()
      break
  }
}

watch(
  () => userSettings,
  (us) => {
    if (store.getters.getCloudSettings) {
      // 本地设置发生变化时，判断和云端设置是否相等
      if (deepObjectEqual(us, store.getters.getCloudSettings)) {
        // 相等情况
        selectedAction.value = CloudSettingsActions.equal
        saveDisabled.value = true
      } else {
        // 不相等情况
        selectedAction.value = CloudSettingsActions.update
        saveDisabled.value = false
      }
    }
  },
  {
    deep: true
  }
)

watch(
  () => store.getters.getCloudSettings,
  (cs) => {
    // 存在云端设置数据
    if (cs) {
      // 已使用
      if (store.getters.getGlobalSettings.useCloudSettings) {
        // 判断 云端数据 和 本地数据 是否相等，相等则禁止点击
        if (deepObjectEqual(cs, userSettings)) {
          saveDisabled.value = true
          selectedAction.value = CloudSettingsActions.equal
        } else {
          saveDisabled.value = false
          selectedAction.value = CloudSettingsActions.update
        }
      } else if (deepObjectEqual(cs, userSettings)) {
        saveDisabled.value = true
        selectedAction.value = CloudSettingsActions.equal
      } else {
        saveDisabled.value = false
        selectedAction.value = CloudSettingsActions.use
      }
    } else {
      // 不存在云端设置数据，提示是否保存
      selectedAction.value = CloudSettingsActions.save
    }
  },
  {
    deep: true,
    immediate: true
  }
)

onMounted(() => {
  initCloudSettings()
})
</script>

<style scoped lang="stylus">
@import "cloud-settings-bar.styl"
</style>
