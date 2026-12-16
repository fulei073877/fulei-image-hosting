<template>
  <div class="mosaic-tool-container" :class="{ 'no-img': !imgSource }">
    <div class="mosaic-tool-left">
      <template v-if="imgSource">
        <div class="stage border-box">
          <div class="canvas-wrap" ref="wrapRef">
            <canvas
              ref="canvasRef"
              class="edit-canvas"
              @pointerdown.prevent="onPointerDown"
              @pointermove.prevent="onPointerMove"
              @pointerup.prevent="onPointerUp"
              @pointerleave.prevent="onPointerUp"
            ></canvas>
            <div v-if="rectPreview" class="rect-preview" :style="rectPreview"></div>
          </div>
        </div>
        <div class="stage-tip">{{ $t('tool.mosaic_tip') }}</div>
      </template>

      <tool-image-picker v-else @pick="onPick" />
    </div>

    <div class="mosaic-tool-right">
      <div class="side-title">{{ $t('toolbox.tool_7') }}</div>

      <template v-if="imgSource">
        <tool-image-picker class="side-repick" compact @pick="onPick" />

        <el-radio-group v-model="mode" size="small" class="mode-group">
          <el-radio-button label="brush">{{ $t('tool.brush') }}</el-radio-button>
          <el-radio-button label="rect">{{ $t('tool.rect') }}</el-radio-button>
          <el-radio-button label="text">{{ $t('tool.text') }}</el-radio-button>
          <el-radio-button label="arrow">{{ $t('tool.arrow') }}</el-radio-button>
        </el-radio-group>

        <template v-if="mode === 'brush'">
          <div class="option-row">
            <span class="option-label">{{ $t('tool.brush_size') }}</span>
            <el-input-number v-model="brushSize" :min="8" :max="200" size="small" />
          </div>
        </template>

        <template v-if="mode === 'brush' || mode === 'rect'">
          <div class="option-row">
            <span class="option-label">{{ $t('tool.block_size') }}</span>
            <el-slider v-model="blockSize" :min="8" :max="64" :step="4" class="option-slider" />
            <span class="option-value">{{ blockSize }}</span>
          </div>
        </template>

        <template v-if="mode === 'text'">
          <el-input
            v-model="textValue"
            type="textarea"
            :rows="2"
            size="small"
            :placeholder="$t('tool.text_placeholder')"
            class="text-input"
          />
          <div class="option-row">
            <span class="option-label">{{ $t('tool.text_size') }}</span>
            <el-input-number v-model="fontSize" :min="12" :max="200" size="small" />
          </div>
        </template>

        <template v-if="mode === 'text' || mode === 'arrow'">
          <div class="option-row">
            <span class="option-label">{{ $t('tool.color') }}</span>
            <el-color-picker v-model="color" size="small" />
          </div>
        </template>

        <div class="side-actions">
          <el-button plain :disabled="!ops.length" @click="undo">{{ $t('tool.undo') }}</el-button>
          <el-button plain :disabled="!ops.length" @click="clearAll">{{
            $t('tool.clear')
          }}</el-button>
          <el-button plain type="primary" :disabled="!ops.length" @click="exportImage">
            {{ $t('tool.download') }}
          </el-button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { ImageHandleResult } from '@/common/model'
import { blobToFile, canvasToBlob, downloadImage, loadImage, pixelateCanvas } from '@/utils'
import i18n from '@/plugins/vue/i18n'

const i18nText = (key: string) => i18n.global.t(key)

type Mode = 'brush' | 'rect' | 'text' | 'arrow'

interface Point {
  x: number
  y: number
}

interface Op {
  type: Mode
  points?: Point[]
  start?: Point
  end?: Point
  size?: number
  block?: number
  text?: string
  fontSize?: number
  color?: string
}

const imgSource = ref<string>('')
const baseName = ref<string>('mosaic')

const canvasRef = ref<any>(null)
const wrapRef = ref<any>(null)

const mode = ref<Mode>('brush')
const brushSize = ref<number>(36)
const blockSize = ref<number>(24)
const textValue = ref<string>('')
const fontSize = ref<number>(36)
const color = ref<string>('#ff3b30')

const ops = ref<Op[]>([])

const baseCanvas = ref<HTMLCanvasElement | null>(null)
const pixelCanvas = ref<HTMLCanvasElement | null>(null)

const naturalW = ref<number>(0)
const naturalH = ref<number>(0)

let drawing = false
let currentOp: Op | null = null
const draftRect = ref<{ x: number; y: number; w: number; h: number } | null>(null)

const rectPreview = computed(() => {
  if (!draftRect.value || !naturalW.value) {
    return null
  }
  const { x, y, w, h } = draftRect.value
  return {
    left: `${(x / naturalW.value) * 100}%`,
    top: `${(y / naturalH.value) * 100}%`,
    width: `${(w / naturalW.value) * 100}%`,
    height: `${(h / naturalH.value) * 100}%`
  }
})

const getCtx = () => (canvasRef.value ? canvasRef.value.getContext('2d') : null)

const toNatural = (event: PointerEvent): Point => {
  const canvas = canvasRef.value as HTMLCanvasElement
  const box = canvas.getBoundingClientRect()
  return {
    x: ((event.clientX - box.left) / box.width) * naturalW.value,
    y: ((event.clientY - box.top) / box.height) * naturalH.value
  }
}

const drawMosaicPoint = (ctx: CanvasRenderingContext2D, point: Point, size: number) => {
  if (!pixelCanvas.value) {
    return
  }
  ctx.save()
  ctx.beginPath()
  ctx.arc(point.x, point.y, size / 2, 0, Math.PI * 2)
  ctx.clip()
  ctx.drawImage(pixelCanvas.value, 0, 0, naturalW.value, naturalH.value)
  ctx.restore()
}

const drawMosaicRect = (
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number }
) => {
  if (!pixelCanvas.value) {
    return
  }
  ctx.save()
  ctx.beginPath()
  ctx.rect(rect.x, rect.y, rect.w, rect.h)
  ctx.clip()
  ctx.drawImage(pixelCanvas.value, 0, 0, naturalW.value, naturalH.value)
  ctx.restore()
}

const drawArrow = (ctx: CanvasRenderingContext2D, op: Op) => {
  if (!op.start || !op.end) {
    return
  }
  const { start, end } = op
  const lineColor = op.color || '#ff3b30'
  const width = Math.max(3, (op.size || 36) / 8)
  const angle = Math.atan2(end.y - start.y, end.x - start.x)
  const headLen = Math.max(16, width * 4)

  ctx.save()
  ctx.strokeStyle = lineColor
  ctx.fillStyle = lineColor
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(start.x, start.y)
  ctx.lineTo(end.x, end.y)
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(end.x, end.y)
  ctx.lineTo(
    end.x - headLen * Math.cos(angle - Math.PI / 7),
    end.y - headLen * Math.sin(angle - Math.PI / 7)
  )
  ctx.lineTo(
    end.x - headLen * Math.cos(angle + Math.PI / 7),
    end.y - headLen * Math.sin(angle + Math.PI / 7)
  )
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

const drawText = (ctx: CanvasRenderingContext2D, op: Op) => {
  if (!op.start || !op.text) {
    return
  }
  const size = op.fontSize || 36
  ctx.save()
  ctx.font = `600 ${size}px -apple-system, "Segoe UI", "PingFang SC", sans-serif`
  ctx.textBaseline = 'top'
  ctx.lineWidth = Math.max(2, size / 12)
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)'
  ctx.fillStyle = op.color || '#ff3b30'
  const lines = op.text.split('\n')
  lines.forEach((line, index) => {
    const y = op.start!.y + index * size * 1.25
    ctx.strokeText(line, op.start!.x, y)
    ctx.fillText(line, op.start!.x, y)
  })
  ctx.restore()
}

const render = () => {
  const ctx = getCtx()
  if (!ctx || !baseCanvas.value) {
    return
  }
  ctx.clearRect(0, 0, naturalW.value, naturalH.value)
  ctx.drawImage(baseCanvas.value, 0, 0)

  ops.value.forEach((op) => {
    if (op.type === 'brush' && op.points) {
      op.points.forEach((point) => drawMosaicPoint(ctx, point, op.size || 36))
    } else if (op.type === 'rect' && op.start && op.end) {
      drawMosaicRect(ctx, {
        x: Math.min(op.start.x, op.end.x),
        y: Math.min(op.start.y, op.end.y),
        w: Math.abs(op.end.x - op.start.x),
        h: Math.abs(op.end.y - op.start.y)
      })
    } else if (op.type === 'text') {
      drawText(ctx, op)
    } else if (op.type === 'arrow') {
      drawArrow(ctx, op)
    }
  })
}

const rebuildPixel = () => {
  if (baseCanvas.value) {
    pixelCanvas.value = pixelateCanvas(baseCanvas.value, blockSize.value)
  }
}

const onPick = async (res: ImageHandleResult) => {
  imgSource.value = res.base64
  baseName.value = res.file.name.replace(/\.[^.]+$/, '').replace(/\s+/g, '-') || 'mosaic'
  ops.value = []
  draftRect.value = null

  const loaded = await loadImage(res.base64)
  naturalW.value = loaded.width
  naturalH.value = loaded.height

  const canvas = document.createElement('canvas')
  canvas.width = loaded.width
  canvas.height = loaded.height
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.drawImage(loaded.image, 0, 0)
  }
  baseCanvas.value = canvas
  rebuildPixel()

  await nextTick()
  const view = canvasRef.value as HTMLCanvasElement
  if (view) {
    view.width = loaded.width
    view.height = loaded.height
  }
  render()
}

const onPointerDown = (event: PointerEvent) => {
  if (!imgSource.value) {
    return
  }
  const point = toNatural(event)
  drawing = true

  if (mode.value === 'brush') {
    rebuildPixel()
    currentOp = { type: 'brush', points: [point], size: brushSize.value }
    ops.value.push(currentOp)
    const ctx = getCtx()
    if (ctx) {
      drawMosaicPoint(ctx, point, brushSize.value)
    }
  } else if (mode.value === 'rect') {
    currentOp = { type: 'rect', start: point, end: point }
    draftRect.value = { x: point.x, y: point.y, w: 0, h: 0 }
  } else if (mode.value === 'text') {
    if (!textValue.value.trim()) {
      ElMessage.warning(i18nText('tool.text_placeholder'))
      drawing = false
      return
    }
    ops.value.push({
      type: 'text',
      start: point,
      text: textValue.value,
      fontSize: fontSize.value,
      color: color.value
    })
    render()
    drawing = false
  } else if (mode.value === 'arrow') {
    currentOp = {
      type: 'arrow',
      start: point,
      end: point,
      color: color.value,
      size: brushSize.value
    }
  }
}

const onPointerMove = (event: PointerEvent) => {
  if (!drawing) {
    return
  }
  const point = toNatural(event)

  if (mode.value === 'brush' && currentOp?.points) {
    const last = currentOp.points[currentOp.points.length - 1]
    const distance = Math.hypot(point.x - last.x, point.y - last.y)
    if (distance >= (currentOp.size || 36) / 4) {
      currentOp.points.push(point)
      const ctx = getCtx()
      if (ctx) {
        drawMosaicPoint(ctx, point, currentOp.size || 36)
      }
    }
  } else if (mode.value === 'rect' && currentOp) {
    currentOp.end = point
    draftRect.value = {
      x: Math.min(currentOp.start!.x, point.x),
      y: Math.min(currentOp.start!.y, point.y),
      w: Math.abs(point.x - currentOp.start!.x),
      h: Math.abs(point.y - currentOp.start!.y)
    }
  } else if (mode.value === 'arrow' && currentOp) {
    currentOp.end = point
    render()
    drawArrow(getCtx() as CanvasRenderingContext2D, currentOp)
  }
}

const onPointerUp = () => {
  if (!drawing) {
    return
  }
  drawing = false

  if (currentOp) {
    if (currentOp.type === 'rect') {
      const { start, end } = currentOp
      const w = Math.abs((end?.x || 0) - (start?.x || 0))
      const h = Math.abs((end?.y || 0) - (start?.y || 0))
      if (w < 4 || h < 4) {
        currentOp = null
        draftRect.value = null
        render()
        return
      }
      rebuildPixel()
      ops.value.push(currentOp)
    }
    if (currentOp.type === 'arrow') {
      const { start, end } = currentOp
      const w = Math.abs((end?.x || 0) - (start?.x || 0))
      const h = Math.abs((end?.y || 0) - (start?.y || 0))
      if (w >= 6 || h >= 6) {
        ops.value.push(currentOp)
      }
    }
    if (currentOp.type === 'brush' && (currentOp.points?.length || 0) === 1) {
      // 单击也保留标记点，正常涂抹不受影响
    }
  }

  currentOp = null
  draftRect.value = null
  render()
}

const undo = () => {
  ops.value.pop()
  render()
}

const clearAll = () => {
  ops.value = []
  render()
}

const exportImage = async () => {
  const canvas = canvasRef.value as HTMLCanvasElement
  if (!canvas) {
    return
  }
  const blob = await canvasToBlob(canvas, 'image/png', 1)
  downloadImage(blobToFile(blob, `${baseName.value}-mask.png`))
}
</script>

<style scoped lang="stylus">
@import "./mosaic-tool.styl"
</style>
