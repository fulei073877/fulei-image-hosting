<template>
  <main class="main-container">
    <aside class="side-panel" :class="{ folded: globalSettings.folded }">
      <nav-content />
    </aside>

    <section class="content-area">
      <div class="content-head border-box">
        <div class="head-text">
          <h1 class="head-title">{{ $t(currentTitle) }}</h1>
          <p class="head-desc" v-if="currentDesc">{{ $t(currentDesc) }}</p>
        </div>

        <div class="head-side">
          <site-count class="head-count" :showPV="true" :showUV="true" />
        </div>
      </div>

      <div class="content-body border-box">
        <router-view />
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import NavContent from '@/components/nav-content/nav-content.vue'
import themeModeHandle from '@/utils/set-theme-mode'
import { store } from '@/stores'
import {
  getCloudDeployInfo,
  setCloudDeployInfo
} from '@/components/deploy-status-bar/deploy-status-bar.util'

const route = useRoute()
const globalSettings = computed(() => store.getters.getGlobalSettings)

const currentTitle = computed(() => (route.meta.title as string) || 'nav.config')
const currentDesc = computed(() => (route.meta.desc as string) || '')

const initDeployStatus = async () => {
  const res = await getCloudDeployInfo()
  if (res) {
    await setCloudDeployInfo(res.content)
  }
}

onMounted(() => {
  themeModeHandle()
  initDeployStatus()
})
</script>

<style scoped lang="stylus">
@import "./main-container.styl"
</style>
