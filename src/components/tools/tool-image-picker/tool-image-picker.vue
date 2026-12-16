<template>
  <div
    class="tool-image-picker border-box"
    :class="{ dragging, compact }"
    @click="openPicker"
    @dragover.prevent="dragging = true"
    @dragleave="dragging = false"
    @drop.stop.prevent="onDrop"
  >
    <input ref="inputRef" type="file" accept="image/*" hidden @change="onSelect" />
    <div class="picker-icon-box">
      <el-icon class="picker-icon"><IEpUploadFilled /></el-icon>
    </div>
    <div class="picker-text">{{ $t('tool.drop_tip') }}</div>
    <div class="picker-hint">{{ $t('tool.pick_hint') }}</div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { gettingFilesHandle, isImage } from '@/utils'
import { ImageHandleResult } from '@/common/model'

defineProps({
  compact: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['pick'])

const inputRef = ref<any>(null)
const dragging = ref<boolean>(false)

const openPicker = () => {
  inputRef.value?.click()
}

const emitFiles = async (files: File[]) => {
  const target = files.find((file) => file && isImage(file.type))
  if (!target) {
    return
  }
  const res = await gettingFilesHandle(target)
  if (res) {
    emit('pick', res as ImageHandleResult)
  }
}

const onSelect = async (e: any) => {
  const input = e.target
  await emitFiles(Array.from(input.files || []))
  input.value = ''
  input.value = input.defaultValue
}

const onDrop = async (e: DragEvent) => {
  dragging.value = false
  await emitFiles(Array.from(e.dataTransfer?.files || []))
}

const onPaste = async (e: ClipboardEvent) => {
  const items = e.clipboardData?.items
  if (!items) {
    return
  }
  const files = Array.from(items)
    .filter((v: any) => v.kind === 'file' && isImage(v.type))
    .map((x: any) => x.getAsFile())
  await emitFiles(files)
}

onMounted(() => {
  window.addEventListener('paste', onPaste)
})

onUnmounted(() => {
  window.removeEventListener('paste', onPaste)
})
</script>

<style scoped lang="stylus">
@import "./tool-image-picker.styl"
</style>
