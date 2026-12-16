<template>
  <div class="markdown-tool-container">
    <div class="markdown-tool-left">
      <div class="panel-head">
        <span class="panel-name">{{ $t('tool.md_source') }}</span>
        <el-button link type="primary" size="small" @click="resetSample">
          {{ $t('tool.md_sample') }}
        </el-button>
      </div>

      <el-input
        v-model="markdown"
        type="textarea"
        resize="none"
        class="md-input"
        :placeholder="$t('tool.md_placeholder')"
      />

      <div class="md-tip">{{ $t('tool.md_tip') }}</div>
    </div>

    <div class="markdown-tool-preview">
      <div class="panel-head">
        <span class="panel-name">{{ $t('tool.live_preview') }}</span>
        <div class="head-right">
          <span class="preview-meta">{{ previewMeta }}</span>
          <el-popover
            placement="bottom-end"
            :width="248"
            trigger="click"
            popper-class="md-style-popper"
          >
            <template #reference>
              <el-button link type="primary" size="small" class="style-btn">
                {{ $t('tool.style') }}
              </el-button>
            </template>

            <div class="style-panel">
              <div class="style-row">
                <span class="style-label">{{ $t('tool.md_theme') }}</span>
                <el-radio-group v-model="theme" size="small" @change="applyTheme">
                  <el-radio-button label="light">{{ $t('tool.light') }}</el-radio-button>
                  <el-radio-button label="dark">{{ $t('tool.dark') }}</el-radio-button>
                </el-radio-group>
              </div>

              <div class="style-row">
                <span class="style-label">{{ $t('tool.bg_color') }}</span>
                <el-color-picker v-model="colors.bg" size="small" />
              </div>

              <div class="style-row">
                <span class="style-label">{{ $t('tool.text_color') }}</span>
                <el-color-picker v-model="colors.text" size="small" />
              </div>

              <div class="style-row">
                <span class="style-label">{{ $t('tool.code_color') }}</span>
                <el-color-picker v-model="colors.codeText" size="small" />
              </div>

              <div class="style-row">
                <span class="style-label">{{ $t('tool.code_bg_color') }}</span>
                <el-color-picker v-model="colors.codeBg" size="small" />
              </div>

              <div class="style-row">
                <span class="style-label">{{ $t('tool.font') }}</span>
                <el-select v-model="fontFamily" size="small" class="style-select">
                  <el-option
                    v-for="item in fontOptions"
                    :key="item.key"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </div>

              <div class="style-row">
                <span class="style-label">{{ $t('tool.font_size') }}</span>
                <el-input-number
                  v-model="fontSize"
                  :min="12"
                  :max="28"
                  :step="1"
                  size="small"
                  controls-position="right"
                  class="style-number"
                />
              </div>
            </div>
          </el-popover>
        </div>
      </div>

      <div class="preview-body border-box">
        <img
          v-if="previewUrl"
          class="preview-img"
          :src="previewUrl"
          alt="markdown preview"
          @click="zoom = true"
        />
        <div v-else class="preview-empty">
          <el-icon class="preview-empty-icon"><IEpPicture /></el-icon>
          <span>{{ $t('tool.md_empty_tip') }}</span>
        </div>
      </div>

      <div v-if="previewUrl" class="preview-tip">{{ $t('tool.zoom_tip') }}</div>
    </div>

    <div class="markdown-tool-right">
      <div class="side-title">{{ $t('toolbox.tool_8') }}</div>

      <div class="option-row">
        <span class="option-label">{{ $t('tool.bg_image') }}</span>
        <div class="bg-image-actions">
          <el-button
            class="bg-pick-btn"
            size="small"
            plain
            :title="bgImageName || $t('tool.pick')"
            @click="pickBgImage"
          >
            <el-icon class="bg-pick-icon"><IEpPictureFilled /></el-icon>
            <span class="bg-pick-name">{{ bgImageName || $t('tool.pick') }}</span>
          </el-button>
          <el-button v-if="bgImageUrl" size="small" plain @click="clearBgImage">
            {{ $t('reset') }}
          </el-button>
        </div>
      </div>

      <div v-if="bgImageUrl" class="option-row">
        <span class="option-label">{{ $t('tool.bg_image_opacity') }}</span>
        <el-slider v-model="bgImageOpacity" :min="5" :max="100" :step="5" class="option-slider" />
        <span class="option-value">{{ bgImageOpacity }}</span>
      </div>

      <el-divider class="option-divider" />

      <div class="option-row">
        <span class="option-label">{{ $t('tool.width') }}</span>
        <el-input-number v-model="width" :min="320" :max="1600" :step="20" size="small" />
      </div>

      <div class="option-row">
        <span class="option-label">{{ $t('tool.padding') }}</span>
        <el-input-number v-model="padding" :min="12" :max="120" :step="4" size="small" />
      </div>

      <div class="option-row">
        <span class="option-label">{{ $t('tool.export_scale') }}</span>
        <el-radio-group v-model="scale" size="small">
          <el-radio-button :label="1">1x</el-radio-button>
          <el-radio-button :label="2">2x</el-radio-button>
          <el-radio-button :label="3">3x</el-radio-button>
        </el-radio-group>
      </div>

      <div class="side-actions">
        <el-button plain type="primary" :disabled="rendering || !previewUrl" @click="download">
          {{ $t('tool.download') }}
        </el-button>
        <el-button plain :disabled="rendering" @click="() => refreshPreview(true)">
          {{ $t('tool.refresh') }}
        </el-button>
      </div>

      <input
        ref="bgFileInput"
        class="bg-file-input"
        type="file"
        accept="image/*"
        @change="onBgImageChange"
      />
    </div>

    <div v-if="zoom && previewUrl" class="preview-mask" @click="zoom = false">
      <img class="preview-zoom-img" :src="previewUrl" alt="markdown preview" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref, watch, computed } from 'vue'
import {
  canvasToBlob,
  blobToFile,
  downloadImage,
  mdPaletteOf,
  renderMarkdownToCanvas
} from '@/utils'
import { MD_FONT_PRESETS, MdPalette } from '@/utils/markdown-image'

import i18n from '@/plugins/vue/i18n'

const SAMPLE = [
  '# 拾光小记',
  '',
  '把 **Markdown** 直接渲染成一张图片，适合发朋友圈或贴到笔记里。',
  '',
  '## 支持的语法',
  '',
  '- 标题、段落、**加粗**、*斜体*、`行内代码`',
  '- 有序列表、引用、代码块、分割线',
  '- 链接与图片（远程图片需要允许跨域）',
  '',
  '> 所有渲染都在你的浏览器里完成，不会上传任何内容。',
  '',
  '```js',
  'const img = await renderMarkdownToCanvas(md, options)',
  'downloadImage(img)',
  '```',
  '',
  '---',
  '',
  '最新文章：[blog.073877.xyz](https://blog.073877.xyz/)'
].join('\n')

const markdown = ref<string>(SAMPLE)
const theme = ref<'light' | 'dark'>('light')
const width = ref<number>(760)
const fontSize = ref<number>(16)
const padding = ref<number>(40)
const scale = ref<number>(2)

const colors = reactive<MdPalette>(mdPaletteOf('light'))

const fontFamily = ref<string>(MD_FONT_PRESETS[0].value)

const fontOptions = computed(() =>
  MD_FONT_PRESETS.map((item) => ({
    key: item.key,
    value: item.value,
    label: i18n.global.t(`tool.font_${item.key}`)
  }))
)

const bgImageUrl = ref<string>('')
const bgImageName = ref<string>('')
const bgImageEl = ref<HTMLImageElement | null>(null)
const bgImageOpacity = ref<number>(25)

const bgFileInput = ref<HTMLInputElement | null>(null)

const rendering = ref<boolean>(false)
const previewUrl = ref<string>('')
const previewMeta = ref<string>('')
const resultScale = ref<number>(0)
const zoom = ref<boolean>(false)

const i18nT = (key: string) => i18n.global.t(key)

let timer: number | undefined

const buildOptions = (renderScale: number) => ({
  theme: theme.value,
  width: width.value,
  fontSize: fontSize.value,
  padding: padding.value,
  scale: renderScale,
  fontFamily: fontFamily.value,
  palette: { ...colors },
  backgroundImage: bgImageEl.value
    ? {
        image: bgImageEl.value,
        opacity: bgImageOpacity.value / 100,
        fit: 'cover' as const
      }
    : null
})

const draw = async (renderScale: number) => {
  if (!markdown.value.trim()) {
    return null
  }
  return renderMarkdownToCanvas(markdown.value, buildOptions(renderScale))
}

const refreshPreview = async (force = false) => {
  if (!markdown.value.trim()) {
    if (previewUrl.value) {
      URL.revokeObjectURL(previewUrl.value)
    }
    previewUrl.value = ''
    previewMeta.value = ''
    resultScale.value = 0
    return
  }

  if (rendering.value && !force) {
    return
  }

  rendering.value = true
  try {
    const canvas = await draw(1)
    if (!canvas) {
      return
    }
    const blob = await canvasToBlob(canvas, 'image/png', 0.92)
    if (previewUrl.value) {
      URL.revokeObjectURL(previewUrl.value)
    }
    previewUrl.value = URL.createObjectURL(blob)
    previewMeta.value = `${canvas.width} × ${canvas.height}`
    resultScale.value = 1
  } finally {
    rendering.value = false
  }
}

const schedulePreview = () => {
  if (timer) {
    window.clearTimeout(timer)
  }
  timer = window.setTimeout(() => refreshPreview(true), 420)
}

const applyTheme = (value: any) => {
  Object.assign(colors, mdPaletteOf((value || theme.value) as 'light' | 'dark'))
}

const resetSample = () => {
  markdown.value = SAMPLE
}

const pickBgImage = () => {
  bgFileInput.value?.click()
}

const clearBgImage = () => {
  if (bgImageUrl.value) {
    URL.revokeObjectURL(bgImageUrl.value)
  }
  bgImageUrl.value = ''
  bgImageName.value = ''
  bgImageEl.value = null
  if (bgFileInput.value) {
    bgFileInput.value.value = ''
  }
}

const onBgImageChange = (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files && input.files[0]
  if (!file) {
    return
  }
  if (!file.type.startsWith('image/')) {
    ElMessage.warning(i18nT('tool.img_invalid'))
    return
  }

  clearBgImage()
  bgImageName.value = file.name
  bgImageUrl.value = URL.createObjectURL(file)

  const img = new Image()
  img.onload = () => {
    bgImageEl.value = img
    schedulePreview()
  }
  img.src = bgImageUrl.value
}

const download = async () => {
  rendering.value = true
  try {
    const canvas = await draw(scale.value)
    if (!canvas) {
      return
    }
    const blob = await canvasToBlob(canvas, 'image/png', 1)
    downloadImage(blobToFile(blob, `fulei-markdown-${Date.now()}.png`))
  } finally {
    rendering.value = false
  }
}

watch(
  () => [
    markdown.value,
    theme.value,
    width.value,
    fontSize.value,
    padding.value,
    bgImageOpacity.value,
    fontFamily.value
  ],
  () => schedulePreview()
)

watch(
  () => ({ ...colors }),
  () => schedulePreview(),
  { deep: true }
)

onMounted(() => {
  refreshPreview(true)
})
</script>

<style scoped lang="stylus">
@import "./markdown-tool.styl"
</style>

<style lang="stylus">
.md-style-popper {
  .style-panel {
    display flex
    flex-direction column
    gap 10rem
  }

  .style-row {
    display flex
    gap 10rem
    align-items center
    justify-content space-between
  }

  .style-label {
    flex-shrink 0
    color #6b7280
    font-size 12rem
    white-space nowrap
  }

  .style-select {
    width 118rem
  }

  .style-number {
    width 92rem
  }
}
</style>
