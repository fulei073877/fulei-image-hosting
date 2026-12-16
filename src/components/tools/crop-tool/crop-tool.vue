<template>
  <div class="crop-tool-container" :class="{ 'no-img': !imgSource }">
    <div class="crop-tool-left">
      <template v-if="imgSource">
        <div class="crop-stage border-box">
          <div class="crop-wrap" ref="wrapRef">
            <img class="crop-img" :src="imgSource" ref="imgRef" alt="" @load="onImageLoad" />
            <div
              class="crop-box"
              :style="cropStyle"
              @pointerdown.stop.prevent="startDrag('move', $event)"
            >
              <span class="crop-line top"></span>
              <span class="crop-line bottom"></span>
              <span class="crop-line left"></span>
              <span class="crop-line right"></span>
              <span
                v-for="handle in handles"
                :key="handle"
                class="crop-handle"
                :class="handle"
                @pointerdown.stop.prevent="startDrag(handle, $event)"
              ></span>
            </div>
          </div>
        </div>
        <div class="crop-tip">{{ $t('tool.crop_tip') }}</div>
      </template>

      <tool-image-picker v-else @pick="onPick" />
    </div>

    <div class="crop-tool-right">
      <div class="side-title">{{ $t('toolbox.tool_4') }}</div>

      <template v-if="imgSource">
        <tool-image-picker class="side-repick" compact @pick="onPick" />

        <div class="option-row">
          <span class="option-label">{{ $t('tool.crop_ratio') }}</span>
        </div>
        <el-radio-group v-model="ratioKey" size="small" class="ratio-group" @change="applyRatio">
          <el-radio-button v-for="item in ratioList" :key="item.key" :label="item.key">
            {{ item.label }}
          </el-radio-button>
        </el-radio-group>

        <div class="option-row">
          <span class="option-label">{{ $t('tool.output_format') }}</span>
          <el-select v-model="format" size="small" style="width: 110rem">
            <el-option label="PNG" value="image/png"></el-option>
            <el-option label="JPG" value="image/jpeg"></el-option>
            <el-option label="WebP" value="image/webp"></el-option>
          </el-select>
        </div>

        <div class="size-info">{{ cropWidth }} × {{ cropHeight }} {{ $t('tool.pixel') }}</div>

        <div class="side-actions">
          <el-button plain type="primary" :disabled="exporting" @click="exportCrop">
            {{ $t('tool.crop') }}
          </el-button>
          <el-button plain @click="resetRect">
            {{ $t('reset') }}
          </el-button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { ImageHandleResult } from '@/common/model'
import { canvasToBlob, blobToFile, downloadImage, loadImage } from '@/utils'
import i18n from '@/plugins/vue/i18n'

type HandleKey = 'move' | 'nw' | 'ne' | 'sw' | 'se'

const imgSource = ref<string>('')
const originalFile = ref<File | null>(null)
const imgRef = ref<any>(null)
const wrapRef = ref<any>(null)

const naturalW = ref<number>(0)
const naturalH = ref<number>(0)

const rect = ref({ x: 0, y: 0, w: 0, h: 0 })

const ratioKey = ref<string>('free')
const format = ref<string>('image/png')
const exporting = ref<boolean>(false)

const handles: HandleKey[] = ['nw', 'ne', 'sw', 'se']

const ratioList = computed(() => [
  { key: 'free', label: i18n.global.t('tool.free'), value: 0 },
  { key: '1:1', label: '1:1', value: 1 },
  { key: '4:3', label: '4:3', value: 4 / 3 },
  { key: '3:4', label: '3:4', value: 3 / 4 },
  { key: '16:9', label: '16:9', value: 16 / 9 },
  { key: '9:16', label: '9:16', value: 9 / 16 }
])

const currentRatio = () => ratioList.value.find((x) => x.key === ratioKey.value)?.value || 0

const cropWidth = computed(() => Math.max(1, Math.round(rect.value.w)))
const cropHeight = computed(() => Math.max(1, Math.round(rect.value.h)))

const cropStyle = computed(() => {
  if (!naturalW.value || !naturalH.value) {
    return { display: 'none' }
  }
  return {
    left: `${(rect.value.x / naturalW.value) * 100}%`,
    top: `${(rect.value.y / naturalH.value) * 100}%`,
    width: `${(rect.value.w / naturalW.value) * 100}%`,
    height: `${(rect.value.h / naturalH.value) * 100}%`
  }
})

const resetRect = () => {
  const margin = 0.1
  const w = naturalW.value * (1 - margin * 2)
  const h = naturalH.value * (1 - margin * 2)
  const ratio = currentRatio()
  if (ratio) {
    const targetH = w / ratio
    if (targetH <= h) {
      rect.value = { x: naturalW.value * margin, y: (naturalH.value - targetH) / 2, w, h: targetH }
      return
    }
    const targetW = h * ratio
    rect.value = { x: (naturalW.value - targetW) / 2, y: naturalH.value * margin, w: targetW, h }
    return
  }
  rect.value = { x: naturalW.value * margin, y: naturalH.value * margin, w, h }
}

const onPick = async (res: ImageHandleResult) => {
  imgSource.value = res.base64
  originalFile.value = res.file || null
  const loaded = await loadImage(res.base64)
  naturalW.value = loaded.width
  naturalH.value = loaded.height
  resetRect()
}

const onImageLoad = () => {
  // 图片渲染完成后再校正一次，兼容首次加载
  if (!rect.value.w) {
    resetRect()
  }
}

const applyRatio = () => {
  if (!naturalW.value) {
    return
  }
  const ratio = currentRatio()
  if (!ratio) {
    return
  }
  const centerX = rect.value.x + rect.value.w / 2
  const centerY = rect.value.y + rect.value.h / 2
  let { w } = rect.value
  let h = w / ratio
  if (h > naturalH.value) {
    h = naturalH.value
    w = h * ratio
  }
  if (w > naturalW.value) {
    w = naturalW.value
    h = w / ratio
  }
  let x = Math.min(Math.max(0, centerX - w / 2), naturalW.value - w)
  let y = Math.min(Math.max(0, centerY - h / 2), naturalH.value - h)
  x = Math.max(0, x)
  y = Math.max(0, y)
  rect.value = { x, y, w, h }
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

const startDrag = (mode: HandleKey, event: PointerEvent) => {
  const imgEl = imgRef.value as HTMLImageElement
  if (!imgEl) {
    return
  }
  const box = imgEl.getBoundingClientRect()
  const scaleX = naturalW.value / box.width
  const scaleY = naturalH.value / box.height

  const startX = event.clientX
  const startY = event.clientY
  const origin = { ...rect.value }
  const ratio = currentRatio()
  const minSize = 20

  const onMove = (e: PointerEvent) => {
    const dx = (e.clientX - startX) * scaleX
    const dy = (e.clientY - startY) * scaleY

    if (mode === 'move') {
      rect.value = {
        ...origin,
        x: clamp(origin.x + dx, 0, naturalW.value - origin.w),
        y: clamp(origin.y + dy, 0, naturalH.value - origin.h)
      }
      return
    }

    let { x } = origin
    let { y } = origin
    let { w } = origin
    let { h } = origin

    if (mode.includes('w')) {
      const newX = clamp(origin.x + dx, 0, origin.x + origin.w - minSize)
      w = origin.x + origin.w - newX
      x = newX
    }
    if (mode.includes('e')) {
      w = clamp(origin.w + dx, minSize, naturalW.value - origin.x)
    }
    if (mode.includes('n')) {
      const newY = clamp(origin.y + dy, 0, origin.y + origin.h - minSize)
      h = origin.y + origin.h - newY
      y = newY
    }
    if (mode.includes('s')) {
      h = clamp(origin.h + dy, minSize, naturalH.value - origin.y)
    }

    if (ratio) {
      const targetH = w / ratio
      if (mode.includes('n')) {
        y = origin.y + origin.h - targetH
        if (y < 0) {
          y = 0
          h = origin.y + origin.h
          w = h * ratio
        } else {
          h = targetH
        }
      } else {
        h = targetH
        if (y + h > naturalH.value) {
          h = naturalH.value - y
          w = h * ratio
        }
      }
    }

    rect.value = { x, y, w, h }
  }

  const onUp = () => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
  }

  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
}

const exportCrop = async () => {
  const loaded = await loadImage(imgSource.value)
  exporting.value = true
  try {
    const { x, y, w, h } = rect.value
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(w))
    canvas.height = Math.max(1, Math.round(h))
    const ctx = canvas.getContext('2d')
    if (ctx) {
      if (format.value === 'image/jpeg') {
        ctx.fillStyle = '#fff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }
      ctx.drawImage(loaded.image, x, y, w, h, 0, 0, canvas.width, canvas.height)
    }
    const blob = await canvasToBlob(canvas, format.value, 0.94)
    const suffix = format.value.split('/')[1].replace('jpeg', 'jpg')
    const base = (originalFile.value?.name || 'crop').replace(/\.[^.]+$/, '')
    downloadImage(blobToFile(blob, `${base}-crop.${suffix}`))
  } finally {
    exporting.value = false
  }
}
</script>

<style scoped lang="stylus">
@import "./crop-tool.styl"
</style>
