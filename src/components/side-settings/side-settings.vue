<template>
  <el-popover
    ref="popoverRef"
    placement="right-end"
    trigger="click"
    width="220rem"
    :show-arrow="false"
    :popper-style="{
      padding: '0',
      'border-radius': '10rem',
      overflow: 'hidden'
    }"
  >
    <template #reference>
      <div class="side-settings-trigger border-box">
        <el-icon><IEpSetting /></el-icon>
      </div>
    </template>

    <ul class="side-settings-popover border-box">
      <li class="nav-row" @click="go('/config')">
        <el-icon class="nav-row-icon"><IEpEdit /></el-icon>
        <span class="nav-row-name">{{ $t('nav.config') }}</span>
        <el-icon class="nav-row-arrow"><IEpArrowRight /></el-icon>
      </li>

      <li class="nav-row" @click="go('/settings')">
        <el-icon class="nav-row-icon"><IEpSetUp /></el-icon>
        <span class="nav-row-name">{{ $t('nav.settings') }}</span>
        <el-icon class="nav-row-arrow"><IEpArrowRight /></el-icon>
      </li>

      <el-divider />

      <li class="item-row">
        <span class="item-name">{{ $t('language') }}</span>
        <el-select
          size="small"
          style="width: 110rem"
          v-model="globalSettings.language"
          @change="persistGlobalSettings"
        >
          <el-option label="中文简体" :value="LanguageEnum.zhCN"></el-option>
          <el-option label="中文繁體" :value="LanguageEnum.zhTW"></el-option>
          <el-option label="English" :value="LanguageEnum.en"></el-option>
        </el-select>
      </li>

      <el-divider />

      <li class="item-row">
        <span class="item-name">{{ $t('header.theme') }}</span>
        <el-select
          size="small"
          style="width: 110rem"
          v-model="globalSettings.theme"
          @change="persistGlobalSettings"
        >
          <el-option
            :label="$t('settings_page.theme.system')"
            :value="ThemeModeEnum.system"
          ></el-option>
          <el-option
            :label="$t('settings_page.theme.light')"
            :value="ThemeModeEnum.light"
          ></el-option>
          <el-option
            :label="$t('settings_page.theme.dark')"
            :value="ThemeModeEnum.dark"
          ></el-option>
        </el-select>
      </li>

      <template v-if="userConfigInfo.logined">
        <el-divider />
        <li class="switch-row">
          <el-switch
            v-model="userSettings.watermark.enable"
            :active-text="$t('actions.watermark')"
            @change="persistUserSettings"
          />
        </li>
        <li class="switch-row">
          <el-switch
            v-model="userSettings.compress.enable"
            :active-text="$t('actions.compress')"
            @change="persistUserSettings"
          />
        </li>
        <li class="switch-row">
          <el-switch
            v-model="userSettings.imageLinkFormat.enable"
            :active-text="$t('actions.transform') + userSettings.imageLinkFormat.selected"
            @change="persistUserSettings"
          />
        </li>
      </template>
    </ul>
  </el-popover>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { store } from '@/stores'
import { LanguageEnum, ThemeModeEnum } from '@/common/model'

const router = useRouter()

const popoverRef = ref<any>(null)

const userConfigInfo = computed(() => store.getters.getUserConfigInfo).value
const userSettings = computed(() => store.getters.getUserSettings).value
const globalSettings = computed(() => store.getters.getGlobalSettings).value

const persistGlobalSettings = () => {
  store.dispatch('USER_GLOBAL_PERSIST')
}

const persistUserSettings = () => {
  store.dispatch('USER_SETTINGS_PERSIST')
}

const go = (path: string) => {
  popoverRef.value?.hide()
  router.push(path)
}
</script>

<style scoped lang="stylus">
@import "side-settings.styl"
</style>
