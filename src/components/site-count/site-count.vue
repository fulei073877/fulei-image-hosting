<template>
  <div class="site-count border-box" ref="siteCountDom">
    <span v-show="showPV" class="count-item border-box" :title="pvTitle">
      {{ $t('site_count.pv') }}
      <span class="count-value">{{ pvText }}</span>
    </span>
    <span v-show="showUV" class="count-item border-box" :title="uvTitle">
      {{ $t('site_count.uv') }}
      <span class="count-value">{{ uvText }}</span>
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, Ref } from 'vue'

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

const HITS_API = (import.meta.env.VITE_HITS_API as string) || ''

const siteCountDom: Ref = ref<null | HTMLElement>(null)
const pv = ref<number | null>(null)
const uv = ref<number | null>(null)
const enabled = ref<boolean>(false)

const format = (value: number | null) => {
  if (value === null || Number.isNaN(value)) {
    return '—'
  }
  return value.toLocaleString('en-US')
}

const pvText = computed(() => format(pv.value))
const uvText = computed(() => format(uv.value))

const pvTitle = computed(() => (enabled.value ? '' : '本地预览不计入访问量'))
const uvTitle = computed(() => (enabled.value ? '' : '本地预览不计入访客数'))

const isLocalHost = () => {
  const host = window.location.hostname
  return (
    !host ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host.endsWith('.local') ||
    /^192\.168\./.test(host) ||
    /^10\./.test(host)
  )
}

// 自建计数接口优先：返回 { pv: number, uv?: number }
const loadFromApi = async (api: string) => {
  const res = await fetch(api, { headers: { Accept: 'application/json' } })
  if (!res.ok) {
    throw new Error(`hits api ${res.status}`)
  }
  const data = await res.json()
  if (typeof data.pv === 'number') {
    pv.value = data.pv
  }
  if (typeof data.uv === 'number') {
    uv.value = data.uv
  }
}

const loadFromBusuanzi = async () => {
  const script: any = document.createElement('script')
  script.async = true
  script.src = '//busuanzi.ibruce.info/busuanzi/2.3/busuanzi.pure.mini.js'
  if (siteCountDom.value) {
    siteCountDom.value.appendChild(script)
  }

  for (let i = 0; i < 24; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await new Promise((resolve) => {
      setTimeout(resolve, 500)
    })
    const pvEl = document.getElementById('busuanzi_value_site_pv')
    const uvEl = document.getElementById('busuanzi_value_site_uv')
    const pvNum = Number(pvEl?.textContent)
    const uvNum = Number(uvEl?.textContent)
    if (pvEl?.textContent) {
      pv.value = Number.isNaN(pvNum) ? null : pvNum
    }
    if (uvEl?.textContent) {
      uv.value = Number.isNaN(uvNum) ? null : uvNum
    }
    if (pv.value !== null) {
      return
    }
  }
}

onMounted(async () => {
  if (isLocalHost() && !HITS_API) {
    return
  }
  enabled.value = true

  if (HITS_API) {
    try {
      await loadFromApi(HITS_API)
      return
    } catch (e) {
      enabled.value = false
      return
    }
  }

  await loadFromBusuanzi()
})
</script>
<style lang="stylus">
.site-count {
  display flex
  flex-direction column
  gap 2rem
  align-items flex-start
  justify-content center
  color var(--text-color-4)
  font-size 12rem
  transition all 0.2s ease-in

  .count-item {
    display flex
    gap 4rem
    align-items center
    height 18rem
    line-height 18rem
  }

  .count-value {
    color var(--text-color-3)
    font-variant-numeric tabular-nums
    font-weight 500
  }
}
</style>
