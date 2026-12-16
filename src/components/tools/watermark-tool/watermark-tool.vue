<template>
  <div class="watermark-tool-container" :class="{ 'no-img': !imgSource }">
    <div class="watermark-tool-left">
      <template v-if="imgSource">
        <div class="stage border-box">
          <div class="stage-wrap" ref="wrapRef">
            <img
              ref="imgRef"
              class="stage-img"
              :src="imgSource"
              alt="watermark"
              @load="onImgLoad"
            />

            <div
              class="wm-box"
              :class="{ dragging: dragMode === 'move' }"
              :style="boxStyle"
              @pointerdown.prevent="startDrag('move', $event)"
            >
              <span class="wm-text" :style="textStyle">{{ displayText }}</span>
              <i class="wm-handle" @pointerdown.stop.prevent="startDrag('resize', $event)"></i>
            </div>
          </div>
        </div>
        <div class="stage-tip">{{ $t('tool.wm_tip') }}</div>
      </template>

      <tool-image-picker v-else @pick="onPick" />
    </div>

    <div class="watermark-tool-right">
      <div class="side-title">{{ $t('toolbox.tool_3') }}</div>

      <template v-if="imgSource">
        <tool-image-picker class="side-repick" compact @pick="onPick" />

        <el-input
          v-model="text"
          size="small"
          :placeholder="$t('tool.wm_placeholder')"
          class="text-input"
        />

        <div class="option-row">
          <span class="option-label">{{ $t('tool.wm_size') }}</span>
          <el-input-number v-model="fontSize" :min="8" :max="maxFontSize" :step="2" size="small" />
        </div>

        <div class="option-row">
          <span class="option-label">{{ $t('tool.color') }}</span>
          <el-color-picker v-model="color" size="small" />
        </div>

        <div class="option-row">
          <span class="option-label">{{ $t('tool.wm_opacity') }}</span>
          <el-slider v-model="opacity" :min="10" :max="100" :step="5" class="option-slider" />
          <span class="option-value">{{ opacity }}</span>
        </div>

        <div class="side-actions">
          <el-button plain type="primary" @click="exportImage">{{ $t('tool.download') }}</el-button>
          <el-button plain @click="reset">{{ $t('reset') }}</el-button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { canvasToBlob, downloadImage, loadImage, blobToFile } from '@/utils'
import { ImageHandleResult } from '@/common/model'

const wrapRef = ref<HTMLElement | null>(null)
const imgRef = ref<HTMLImageElement | null>(null)

const imgSource = ref<string>('')
const baseName = ref<string>('image')
const naturalSize = ref<{ w: number; h: number }>({ w: 0, h: 0 })
const displaySize = ref<{ w: number; h: number }>({ w: 0, h: 0 })

const text = ref<string>('拾光小记')
const color = ref<string>('#ffffff')
const opacity = ref<number>(85)
const fontSize = ref<number>(48)
const posX = ref<number>(0.5)
const posY = ref<number>(0.86)

const dragMode = ref<'none' | 'move' | 'resize'>('none')
let dragStart = { x: 0, y: 0, posX: 0, posY: 0, size: 0 }

const displayText = computed(() => (text.value.trim() ? text.value : '拾光小记'))

const maxFontSize = computed(() => Math.max(24, Math.round((naturalSize.value.w || 800) * 0.4)))

const displayScale = computed(() => {
  if (!naturalSize.value.w || !displaySize.value.w) {
    return 1
  }
  return displaySize.value.w / naturalSize.value.w
})

const boxStyle = computed(() => ({
  left: `${posX.value * 100}%`,
  top: `${posY.value * 100}%`
}))

const textStyle = computed(() => ({
  color: color.value,
  opacity: String(opacity.value / 100),
  fontSize: `${Math.max(8, Math.round(fontSize.value * displayScale.value))}px`
}))

const measureDisplay = () => {
  const el = imgRef.value
  if (!el) {
    return
  }
  const rect = el.getBoundingClientRect()
  displaySize.value = { w: rect.width, h: rect.height }
}

const onImgLoad = () => {
  const el = imgRef.value
  if (!el) {
    return
  }
  naturalSize.value = { w: el.naturalWidth, h: el.naturalHeight }
  measureDisplay()
  if (!fontSize.value || fontSize.value === 48) {
    fontSize.value = Math.max(16, Math.round(el.naturalWidth * 0.05))
  }
}

const reset = () => {
  posX.value = 0.5
  posY.value = 0.86
  dragMode.value = 'none'
}

const onPick = async (res: ImageHandleResult) => {
  imgSource.value = res.base64
  baseName.value = res.file.name.replace(/\.[^.]+$/, '').replace(/\s+/g, '-') || 'watermark'
  reset()
}

const onDragMove = (event: PointerEvent) => {
  const el = imgRef.value
  if (!el || dragMode.value === 'none') {
    return
  }
  const rect = el.getBoundingClientRect()

  if (dragMode.value === 'move') {
    const dx = (event.clientX - dragStart.x) / Math.max(1, rect.width)
    const dy = (event.clientY - dragStart.y) / Math.max(1, rect.height)
    posX.value = Math.min(1, Math.max(0, dragStart.posX + dx))
    posY.value = Math.min(1, Math.max(0, dragStart.posY + dy))
    return
  }

  // 缩放：手柄跟随鼠标移动，按显示比例换算回原图像素
  const scale = Math.max(0.05, displayScale.value)
  const delta = (event.clientX - dragStart.x + (event.clientY - dragStart.y)) / 2
  const next = Math.round(dragStart.size + delta / scale)
  fontSize.value = Math.min(maxFontSize.value, Math.max(8, next))
}

const endDrag = () => {
  dragMode.value = 'none'
  window.removeEventListener('pointermove', onDragMove)
  window.removeEventListener('pointerup', endDrag)
}

const startDrag = (mode: 'move' | 'resize', event: PointerEvent) => {
  const el = imgRef.value
  if (!el) {
    return
  }
  dragMode.value = mode
  dragStart = {
    x: event.clientX,
    y: event.clientY,
    posX: posX.value,
    posY: posY.value,
    size: fontSize.value
  }
  window.addEventListener('pointermove', onDragMove)
  window.addEventListener('pointerup', endDrag)
}

const exportImage = async () => {
  const loaded = await loadImage(imgSource.value)
  const canvas = document.createElement('canvas')
  canvas.width = loaded.naturalWidth
  canvas.height = loaded.naturalHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return
  }

  ctx.drawImage(loaded, 0, 0)

  const lines = displayText.value.split('\n')
  const lh = Math.round(fontSize.value * 1.25)
  ctx.globalAlpha = opacity.value / 100
  ctx.fillStyle = color.value
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `600 ${fontSize.value}px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)'
  ctx.shadowBlur = Math.round(fontSize.value * 0.12)

  const centerX = posX.value * canvas.width
  const centerY = posY.value * canvas.height
  const startY = centerY - ((lines.length - 1) * lh) / 2

  lines.forEach((line, index) => {
    ctx.fillText(line, centerX, startY + index * lh)
  })

  const blob = await canvasToBlob(canvas, 'image/png', 1)
  downloadImage(blobToFile(blob, `${baseName.value}-watermark.png`))
}

watch(imgSource, () => {
  reset()
})

window.addEventListener('resize', measureDisplay)
</script>

<style scoped lang="stylus">
@import "./watermark-tool.styl"
</style>
