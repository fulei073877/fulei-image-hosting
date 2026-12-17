<template>
  <div class="site-count border-box">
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
import { computed, onMounted, ref } from 'vue'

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
const BUSUANZI_API = '//busuanzi.ibruce.info/busuanzi'
const BUSUANZI_TIMEOUT = 10000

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

// 不蒜子：用自定义回调名走 JSONP 直取数据
// 官方 mini.js 只会往页面里已存在的 #busuanzi_value_* 元素写值，不会自己创建，
// 所以这里不再加载那个脚本，也不依赖任何占位 DOM。
const loadFromBusuanzi = () =>
  new Promise<void>((resolve, reject) => {
    const cbName = `__bsz_${Date.now()}_${Math.floor(Math.random() * 1000)}`
    const globalWin = window as unknown as Record<string, unknown>
    let timer: number | undefined
    let settled = false

    const cleanup = (error?: Error) => {
      if (settled) {
        return
      }
      settled = true
      window.clearTimeout(timer)
      try {
        delete globalWin[cbName]
      } catch (e) {
        globalWin[cbName] = undefined
      }
      script.remove()
      if (error) {
        reject(error)
      } else {
        resolve()
      }
    }

    globalWin[cbName] = (data: { site_pv?: number; site_uv?: number }) => {
      if (typeof data?.site_pv === 'number') {
        pv.value = data.site_pv
      }
      if (typeof data?.site_uv === 'number') {
        uv.value = data.site_uv
      }
      cleanup()
    }

    const script = document.createElement('script')
    script.async = true
    script.src = `${BUSUANZI_API}?jsonpCallback=${cbName}`
    script.onerror = () => cleanup(new Error('busuanzi request failed'))
    timer = window.setTimeout(() => cleanup(new Error('busuanzi request timeout')), BUSUANZI_TIMEOUT)
    document.head.appendChild(script)
  })

onMounted(async () => {
  if (isLocalHost() && !HITS_API) {
    return
  }
  enabled.value = true

  if (HITS_API) {
    try {
      await loadFromApi(HITS_API)
    } catch (e) {
      enabled.value = false
    }
    return
  }

  try {
    await loadFromBusuanzi()
  } catch (e) {
    // 计数服务不可用时保持「—」，不阻塞页面
  }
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
