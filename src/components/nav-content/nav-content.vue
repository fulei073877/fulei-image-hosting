<template>
  <aside
    class="nav-content-container border-box"
    :class="{ folded: store.getters.getGlobalSettings.folded }"
  >
    <div class="brand-box" @click="router.push('/')">
      <img class="brand-logo" :src="logoUrl" alt="拾光图床" />
      <div class="brand-text">
        <div class="brand-name">拾光图床</div>
        <div class="brand-sub">拾光小记 · 图床</div>
      </div>
    </div>

    <div class="top-box border-box">
      <div class="nav-group" v-for="group in navGroups" :key="group.key">
        <div class="group-head">
          <span class="group-name">{{ $t(group.name) }}</span>
          <span class="group-line"></span>
        </div>

        <ul class="nav-menu-list border-box">
          <el-tooltip
            placement="left"
            :content="$t(nav.name)"
            v-for="(nav, idx) in group.items"
            :key="idx + nav.uuid"
            :show-arrow="false"
            :disabled="!store.getters.getGlobalSettings.folded"
          >
            <li
              class="nav-menu-item border-box"
              :class="{ active: nav.isActive }"
              @click="onNavClick(nav)"
              v-show="nav.isShow"
            >
              <el-icon class="nav-icon" :size="navIconSize">
                <component :is="nav.icon"></component>
              </el-icon>
              <span class="nav-name">{{ $t(nav.name) }}</span>
            </li>
          </el-tooltip>
        </ul>
      </div>
    </div>

    <div class="bottom-box border-box">
      <site-count class="site-count" :showPV="true" :showUV="true" />
      <div class="user-box border-box">
        <user-avatar-v2 />
        <side-settings />
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, onMounted, triggerRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from '@/stores'
import { ElementPlusSizeEnum } from '@/common/model'
import { navInfoList, navGroupList } from './nav-content.data'
import i18n from '@/plugins/vue/i18n'
import logoUrl from '@/assets/logo.png'

const router = useRouter()
const store = useStore()

const userConfigInfo = computed(() => store.getters.getUserConfigInfo).value
const globalSettings = computed(() => store.getters.getGlobalSettings).value

const navIconSize = computed(() => {
  switch (globalSettings.elementPlusSize) {
    case ElementPlusSizeEnum.small:
      return 20
    case ElementPlusSizeEnum.large:
      return 23
    default:
      return 22
  }
})

const navGroups = computed(() =>
  navGroupList
    .map((group) => ({
      key: group.key,
      name: group.name,
      items: navInfoList.value.filter((nav) => nav.group === group.key && nav.isShow)
    }))
    .filter((group) => group.items.length > 0)
)

const onNavClick = (e: any) => {
  const { path } = e

  if (path === '/management') {
    if (userConfigInfo.repo === '') {
      ElMessage.warning(i18n.global.t('upload_page.message2'))
      router.push('/config')
      return
    }

    if (userConfigInfo.selectedDir === '') {
      ElMessage.warning(i18n.global.t('upload_page.message3'))
      router.push('/config')
      return
    }
  }
  router.push(path)
}

const changeNavActive = (currentPath: string) => {
  navInfoList.value.forEach((v) => {
    const temp = v
    temp.isActive = v.path === currentPath || currentPath.includes(v.path)
    return temp
  })

  triggerRef(navInfoList)
}

watch(
  () => router.currentRoute.value,
  (_n) => {
    changeNavActive(_n.path)
  }
)

watch(
  () => userConfigInfo.logined,
  (_n) => {
    navInfoList.value.forEach((v: any) => {
      // eslint-disable-next-line default-case
      switch (v.path) {
        case '/management':
        case '/settings':
          // eslint-disable-next-line no-param-reassign
          v.isShow = _n
      }
    })
  },
  {
    deep: true,
    immediate: true
  }
)

onMounted(() => {
  router.isReady().then(() => {
    changeNavActive(router.currentRoute.value.path)
  })
})
</script>

<style scoped lang="stylus">
@import "nav-content.styl"
</style>
