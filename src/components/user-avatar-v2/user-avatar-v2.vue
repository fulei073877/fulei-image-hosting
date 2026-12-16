<template>
  <el-popover
    placement="top-start"
    trigger="click"
    width="240rem"
    :show-arrow="false"
    :popper-style="{
      padding: '0',
      'border-radius': '10rem',
      overflow: 'hidden'
    }"
  >
    <template #reference>
      <div
        class="user-avatar-v2 border-box"
        :class="{ folded: store.getters.getGlobalSettings.folded }"
      >
        <div class="avatar flex-center">
          <img
            :src="userConfigInfo?.avatarUrl"
            v-if="userConfigInfo?.avatarUrl"
            :alt="userConfigInfo?.owner"
          />
          <el-icon class="user-filled-icon" v-else><IEpUserFilled /></el-icon>
        </div>
      </div>
    </template>
    <ul class="personal-center-popover border-box">
      <li class="user-info border-box" v-if="userConfigInfo.logined">
        <div class="info-item owner" v-if="userConfigInfo.owner">
          <el-link
            style="font-size: 16rem"
            :underline="false"
            :href="getGitHubOwnerURL(userConfigInfo)"
            target="_blank"
          >
            {{ userConfigInfo.owner }}
          </el-link>
        </div>
        <div class="info-item name" v-if="userConfigInfo.email">{{ userConfigInfo.email }}</div>
      </li>
      <el-divider v-if="userConfigInfo.logined" />
      <li
        class="content-item border-box"
        v-if="userConfigInfo.name || userConfigInfo.owner"
        @click="onLogout"
      >
        {{ $t('logout') }}
      </li>
      <li class="content-item border-box" v-else @click="onLogin">
        {{ $t('login') }}
      </li>
    </ul>
  </el-popover>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from '@/stores'
import { getGitHubOwnerURL } from '@/utils'

const router = useRouter()
const store = useStore()

const userConfigInfo = computed(() => store.getters.getUserConfigInfo).value

const onLogin = () => {
  router.push({ path: '/', query: { jump: '0' } })
  document.body.click()
}

// 退出登录
const onLogout = () => {
  store.dispatch('LOGOUT')
  router.push({ path: '/', query: { jump: '0' } })
  document.body.click()
  setTimeout(() => {
    window.location.reload()
  })
}
</script>

<style scoped lang="stylus">
@import "user-avatar-v2.styl"
</style>
