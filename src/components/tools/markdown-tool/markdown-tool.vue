<template>
  <div class="markdown-tool-container">
    <div class="markdown-tool-left">
      <el-input
        v-model="markdown"
        type="textarea"
        resize="none"
        class="md-input"
        :placeholder="$t('tool.md_placeholder')"
      />
      <div class="md-tip">{{ $t('tool.md_tip') }}</div>
    </div>

    <div class="markdown-tool-right">
      <div class="side-title">{{ $t('toolbox.tool_8') }}</div>

      <div class="option-row">
        <span class="option-label">{{ $t('tool.md_theme') }}</span>
        <el-radio-group v-model="theme" size="small">
          <el-radio-button label="light">{{ $t('tool.light') }}</el-radio-button>
          <el-radio-button label="dark">{{ $t('tool.dark') }}</el-radio-button>
        </el-radio-group>
      </div>

      <div class="option-row">
        <span class="option-label">{{ $t('tool.width') }}</span>
        <el-input-number v-model="width" :min="320" :max="1600" :step="20" size="small" />
      </div>

      <div class="option-row">
        <span class="option-label">{{ $t('tool.font_size') }}</span>
        <el-input-number v-model="fontSize" :min="12" :max="28" :step="1" size="small" />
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
        <el-button plain type="primary" :disabled="rendering" @click="render">
          {{ $t('tool.render') }}
        </el-button>
        <el-button v-if="resultUrl" plain type="success" @click="download">
          {{ $t('tool.download') }}
        </el-button>
      </div>

      <div v-if="resultUrl" class="result-box">
        <div class="result-title">{{ $t('tool.preview') }}</div>
        <img :src="resultUrl" alt="markdown" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { canvasToBlob, blobToFile, downloadImage, renderMarkdownToCanvas } from '@/utils'

import i18n from '@/plugins/vue/i18n'

const markdown = ref<string>(
  [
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
)

const theme = ref<'light' | 'dark'>('light')
const width = ref<number>(760)
const fontSize = ref<number>(16)
const padding = ref<number>(40)
const scale = ref<number>(2)

const rendering = ref<boolean>(false)
const resultUrl = ref<string>('')
const resultFile = ref<File | null>(null)

const i18nT = (key: string) => i18n.global.t(key)

const render = async () => {
  if (!markdown.value.trim()) {
    ElMessage.warning(i18nT('tool.md_empty'))
    return
  }
  rendering.value = true
  try {
    const canvas = await renderMarkdownToCanvas(markdown.value, {
      theme: theme.value,
      width: width.value,
      fontSize: fontSize.value,
      padding: padding.value,
      scale: scale.value
    })
    const blob = await canvasToBlob(canvas, 'image/png', 1)
    resultFile.value = blobToFile(blob, `markdown-${Date.now()}.png`)
    if (resultUrl.value) {
      URL.revokeObjectURL(resultUrl.value)
    }
    resultUrl.value = URL.createObjectURL(blob)
  } finally {
    rendering.value = false
  }
}

const download = () => {
  if (resultFile.value) {
    downloadImage(resultFile.value)
  }
}
</script>

<style scoped lang="stylus">
@import "./markdown-tool.styl"
</style>
