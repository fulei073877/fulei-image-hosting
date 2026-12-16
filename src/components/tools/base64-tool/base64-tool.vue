<template>
  <div class="base64-tool-container">
    <div v-if="tab === 'toBase64' && imgList.length" class="base64-tool-left">
      <img-process-state-card
        card-type="base64"
        v-for="img in imgList"
        :img-obj="img"
        :key="img.uuid"
        @remove="remove"
      />
    </div>

    <div class="base64-tool-right" :class="{ 'no-img': !(tab === 'toBase64' && imgList.length) }">
      <div class="base64-inner">
        <el-radio-group v-model="tab" size="small" class="tab-group">
          <el-radio-button label="toBase64">{{ $t('tool.img_to_base64') }}</el-radio-button>
          <el-radio-button label="toImage">{{ $t('tool.base64_to_img') }}</el-radio-button>
        </el-radio-group>

        <template v-if="tab === 'toBase64'">
          <getting-images ref="gettingImagesRef" @getImgList="getImgList"></getting-images>

          <div class="user-operate">
            <el-button v-if="imgList.length" plain type="warning" @click="reset">
              {{ $t('reset') }}
            </el-button>
          </div>
        </template>

        <template v-else>
          <el-input
            v-model="base64Input"
            type="textarea"
            resize="none"
            class="base64-input"
            :placeholder="$t('tool.base64_input')"
            @input="parseBase64"
          />

          <div class="base64-operate">
            <el-button plain @click="clearBase64">{{ $t('tool.clear') }}</el-button>
            <el-button v-if="resultFile" plain type="primary" @click="download">
              {{ $t('tool.download') }}
            </el-button>
          </div>

          <div v-if="resultUrl" class="base64-preview border-box">
            <img :src="resultUrl" alt="base64" />
          </div>
          <div v-else-if="base64Input && parseFailed" class="base64-error">
            {{ $t('tool.base64_invalid') }}
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { ImageHandleResult, ImgProcessStateModel } from '@/common/model'
import { base64ToBlob, blobToFile, downloadImage } from '@/utils'
import { useStore } from '@/stores'

const store = useStore()

const gettingImagesRef = ref<any>(null)
const imgList = ref<ImgProcessStateModel[]>([])

const tab = ref<string>('toBase64')

const base64Input = ref<string>('')
const resultUrl = ref<string>('')
const resultFile = ref<File | null>(null)
const parseFailed = ref<boolean>(false)

const getImgList = (imgs: ImageHandleResult[]) => {
  imgs.forEach((x) => {
    store.dispatch('TOOLBOX_IMG_LIST_ADD', {
      uuid: x.uuid,
      originalName: x.file.name,
      originalSize: x.file.size,
      originalBase64: x.base64
    })
  })
}

const reset = () => {
  store.dispatch('TOOLBOX_IMG_LIST_RESET')
  gettingImagesRef.value?.reset()
}

const remove = (uuid: string) => {
  store.dispatch('TOOLBOX_IMG_LIST_REMOVE', uuid)
  gettingImagesRef.value?.remove(uuid)
}

const parseBase64 = () => {
  parseFailed.value = false

  if (resultUrl.value) {
    URL.revokeObjectURL(resultUrl.value)
    resultUrl.value = ''
    resultFile.value = null
  }

  const raw = base64Input.value.trim()
  if (!raw) {
    return
  }

  const blob = base64ToBlob(raw)
  if (!blob) {
    parseFailed.value = true
    return
  }

  const mime = blob.type || 'image/png'
  if (!mime.startsWith('image/')) {
    parseFailed.value = true
    return
  }

  const suffix = mime.split('/')[1].replace('jpeg', 'jpg').split('+')[0]
  resultFile.value = blobToFile(blob, `base64-image.${suffix}`)
  resultUrl.value = URL.createObjectURL(blob)
}

const download = () => {
  if (resultFile.value) {
    downloadImage(resultFile.value)
  }
}

const clearBase64 = () => {
  base64Input.value = ''
  parseBase64()
}

watch(
  () => store.state.toolboxImageListModule.toolboxImageList,
  (newValue) => {
    imgList.value = newValue
  },
  {
    immediate: true,
    deep: true
  }
)
</script>

<style scoped lang="stylus">
@import "./base64-tool.styl"
</style>
