<template>
  <div class="page-container feedback-page-container" ref="pageDom">
    <div class="guide-head">
      <h1 class="guide-title">{{ guideIntro.title }}</h1>
      <p class="guide-sub">{{ guideIntro.desc }}</p>
    </div>

    <div class="guide-body">
      <div class="guide-main">
        <section
          class="guide-card"
          v-for="section in guideSections"
          :key="section.key"
          :id="`guide-${section.key}`"
        >
          <h3 class="card-title">
            <span class="title-bar"></span>
            <span class="title-text">{{ section.title }}</span>
          </h3>

          <p class="card-desc" v-if="section.desc">{{ section.desc }}</p>

          <ol class="card-steps" v-if="section.steps">
            <li v-for="(step, sIdx) in section.steps" :key="sIdx">{{ step }}</li>
          </ol>

          <ul class="card-tips" v-if="section.tips">
            <li v-for="(tip, tIdx) in section.tips" :key="tIdx">{{ tip }}</li>
          </ul>

          <div class="card-qa" v-if="section.qa">
            <div class="qa-item" v-for="(item, qIdx) in section.qa" :key="qIdx">
              <div class="qa-q">{{ item.q }}</div>
              <div class="qa-a">{{ item.a }}</div>
            </div>
          </div>

          <div class="card-links" v-if="section.links">
            <el-link
              type="primary"
              v-for="(link, lIdx) in section.links"
              :key="lIdx"
              :href="link.url"
              target="_blank"
            >
              {{ link.text }}
            </el-link>
          </div>
        </section>

        <section class="guide-card disclaimer-card">
          <h3 class="card-title">
            <span class="title-bar"></span>
            <span class="title-text">{{ $t('feedback.disclaimer') }}</span>
          </h3>
          <p class="disclaimer-text">⚠️ {{ $t('feedback.text_4') }}</p>
        </section>
      </div>

      <aside class="guide-side">
        <div class="guide-card toc-card">
          <h3 class="card-title">
            <span class="title-bar"></span>
            <span class="title-text">{{ $t('feedback.toc') }}</span>
          </h3>
          <div class="toc-list">
            <div
              class="toc-item"
              :class="{ active: activeKey === section.key }"
              v-for="section in guideSections"
              :key="section.key"
              @click="scrollToSection(section.key)"
            >
              <span class="toc-icon">{{ section.icon }}</span>
              <span class="toc-text">{{ section.title }}</span>
            </div>
          </div>
        </div>

        <div class="guide-card tip-card">
          <h3 class="card-title">
            <span class="title-bar"></span>
            <span class="title-text">{{ $t('feedback.tip_title') }}</span>
          </h3>
          <p class="tip-text">{{ guideIntro.tip }}</p>
          <p class="tip-text">
            {{ $t('shortcut_key') }}：<code>{{ shortcutKey }}</code>
          </p>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { store } from '@/stores'
import { getOSName } from '@/utils'
import { getGuideContent } from './guide-content'

const route = useRoute()
const shortcutKey = computed(() => (getOSName() === 'win' ? 'Ctrl + D' : 'Command + D'))
const pageDom = ref<HTMLElement | null>(null)

// 使用指南内容跟随界面语言切换
const guideContent = computed(() => getGuideContent(store.getters.getGlobalSettings.language))
const guideIntro = computed(() => guideContent.value.intro)
const guideSections = computed(() => guideContent.value.sections)

const activeKey = ref(guideSections.value[0].key)

const scrollToSection = (key: string) => {
  const target = document.getElementById(`guide-${key}`)
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    activeKey.value = key
  }
}

const onScroll = () => {
  if (!pageDom.value) {
    return
  }
  const baseTop = pageDom.value.getBoundingClientRect().top
  let current = guideSections.value[0].key
  guideSections.value.forEach((section) => {
    const el = document.getElementById(`guide-${section.key}`)
    if (el && el.getBoundingClientRect().top - baseTop <= 120) {
      current = section.key
    }
  })
  activeKey.value = current
}

// 支持从其它页面带 ?section=xxx 直接跳到对应小节
const scrollToQuerySection = () => {
  const section = route.query.section as string
  if (!section || !pageDom.value) {
    return
  }

  nextTick(() => {
    const target = document.getElementById(`guide-${section}`)
    if (target && pageDom.value) {
      pageDom.value.scrollTop = target.offsetTop - 8
      activeKey.value = section
    }
  })
}

onMounted(() => {
  pageDom.value?.addEventListener('scroll', onScroll)
  scrollToQuerySection()
})

onBeforeUnmount(() => {
  pageDom.value?.removeEventListener('scroll', onScroll)
})
</script>

<style scoped lang="stylus">
@import "./feedback-info.styl"
</style>
