<template>
  <div class="site-count border-box" ref="siteCountDom">
    <span class="count-item border-box" v-show="showPV">
      访问量 <span class="pv" id="busuanzi_value_site_pv"></span>
    </span>
    <span class="count-item border-box" v-show="showUV">
      访客数 <span class="uv" id="busuanzi_value_site_uv"></span>
    </span>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, Ref } from 'vue'

defineProps({
  showUV: {
    type: Boolean,
    default: false
  },
  showPV: {
    type: Boolean,
    default: false
  }
})

const siteCountDom: Ref = ref<null | HTMLElement>(null)

onMounted(() => {
  if (!siteCountDom.value) {
    return
  }

  const script: any = document.createElement('script')
  script.async = true
  script.src = '//busuanzi.ibruce.info/busuanzi/2.3/busuanzi.pure.mini.js'
  siteCountDom.value.appendChild(script)
})
</script>
<style lang="stylus">
.site-count {
  display flex
  flex-direction column
  gap 4rem
  align-items flex-start
  justify-content center
  color var(--text-color-4)
  font-size 12rem
  transition all 0.2s ease-in


  .count-item {
    line-height 18rem
  }

  .pv:empty::before
  .uv:empty::before {
    margin-left 4rem
    content "—"
  }
}
</style>
