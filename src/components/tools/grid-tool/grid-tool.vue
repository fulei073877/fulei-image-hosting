<template>
  <div class="grid-tool-container">
    <div class="grid-tool-left" :class="{ 'no-img': !imgSource }">
      <template v-if="imgSource">
        <div class="preview-box border-box">
          <div class="preview-inner">
            <img class="preview-img" :src="imgSource" alt="" />
            <svg class="grid-overlay" viewBox="0 0 100 100" preserveAspectRatio="none">
              <line
                v-for="i in cols - 1"
                :key="`c${i}`"
                :x1="(100 / cols) * i"
                y1="0"
                :x2="(100 / cols) * i"
                y2="100"
              />
              <line
                v-for="i in rows - 1"
                :key="`r${i}`"
                x1="0"
                :y1="(100 / rows) * i"
                x2="100"
                :y2="(100 / rows) * i"
              />
            </svg>
          </div>
        </div>

        <div v-if="slices.length" class="slice-box">
          <div class="slice-head">
            <span>{{ $t('tool.result') }}</span>
            <span class="slice-tip">{{ $t('tool.slice_tip') }}</span>
          </div>
          <ul class="slice-list">
            <li class="slice-item" v-for="item in slices" :key="item.name">
              <img :src="item.url" :alt="item.name" />
              <div class="slice-name text-ellipsis">{{ item.name }}</div>
              <el-button size="small" text type="primary" @click="downloadOne(item)">
                {{ $t('tool.download') }}
              </el-button>
            </li>
          </ul>
        </div>
      </template>

      <tool-image-picker v-else @pick="onPick" />
    </div>

    <div class="grid-tool-right">
      <div class="side-title">{{ $t('toolbox.tool_6') }}</div>

      <template v-if="imgSource">
        <tool-image-picker class="side-repick" compact @pick="onPick" />

        <div class="option-row">
          <span class="option-label">{{ $t('tool.rows') }}</span>
          <el-input-number v-model="rows" :min="1" :max="6" size="small" @change="clearSlices" />
        </div>

        <div class="option-row">
          <span class="option-label">{{ $t('tool.cols') }}</span>
          <el-input-number v-model="cols" :min="1" :max="6" size="small" @change="clearSlices" />
        </div>

        <div class="side-actions">
          <el-button plain type="primary" :disabled="slicing" @click="slice">
            {{ $t('tool.slice') }}
          </el-button>
          <el-button v-if="slices.length" plain type="success" @click="downloadAll">
            {{ $t('tool.download_all') }}
          </el-button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ImageHandleResult } from '@/common/model'
import { downloadImage, loadImage, sliceCanvas, blobToFile } from '@/utils'

interface SliceItem {
  name: string
  url: string
  file: File
}

const imgSource = ref<string>('')
const baseName = ref<string>('slice')
const imgElement = ref<HTMLImageElement | null>(null)

const rows = ref<number>(3)
const cols = ref<number>(3)

const slices = ref<SliceItem[]>([])
const slicing = ref<boolean>(false)

const clearSlices = () => {
  slices.value = []
}

const onPick = async (res: ImageHandleResult) => {
  imgSource.value = res.base64
  baseName.value = res.file.name.replace(/\.[^.]+$/, '').replace(/\s+/g, '-') || 'slice'
  clearSlices()
  const loaded = await loadImage(res.base64)
  imgElement.value = loaded.image
}

const slice = async () => {
  if (!imgElement.value || !imgSource.value) {
    return
  }
  slicing.value = true
  try {
    const chunks = sliceCanvas(imgElement.value, rows.value, cols.value)
    const results: SliceItem[] = []
    const prefix = baseName.value

    // eslint-disable-next-line no-restricted-syntax
    for (let index = 0; index < chunks.length; index += 1) {
      const canvas = chunks[index]
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((b) => resolve(b), 'image/png')
      })
      if (!blob) {
        // eslint-disable-next-line no-continue
        continue
      }
      const name = `${prefix}-${index + 1}.png`
      results.push({
        name,
        url: URL.createObjectURL(blob),
        file: blobToFile(blob, name)
      })
    }
    slices.value = results
  } finally {
    slicing.value = false
  }
}

const downloadOne = (item: SliceItem) => {
  downloadImage(item.file)
}

const downloadAll = async () => {
  // eslint-disable-next-line no-restricted-syntax
  for (const item of slices.value) {
    downloadImage(item.file)
    // eslint-disable-next-line no-await-in-loop
    await new Promise((resolve) => setTimeout(resolve, 260))
  }
}
</script>

<style scoped lang="stylus">
@import "./grid-tool.styl"
</style>
