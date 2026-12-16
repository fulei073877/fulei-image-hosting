<template>
  <div class="page-container tool-page-container border-box">
    <router-view />
  </div>
</template>

<script setup lang="ts">
import { watch } from 'vue'
import { useRoute } from 'vue-router'
import { useStore } from '@/stores'

const route = useRoute()
const store = useStore()

// 切换到另一个工具时清空上一轮选中的图片，避免状态串台
watch(
  () => route.path,
  () => {
    store.dispatch('TOOLBOX_IMG_LIST_RESET')
  },
  { immediate: true }
)
</script>

<style scoped lang="stylus">
@import "./fulei-toolbox.styl"
</style>
