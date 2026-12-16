<template>
  <div class="convert-tool-container">
    <div v-if="imgList.length" class="convert-tool-left">
      <img-process-state-card
        v-for="img in imgList"
        :img-obj="img"
        :key="img.uuid"
        card-type="compress"
        @remove="remove"
      />
    </div>

    <div class="convert-tool-right" :class="{ 'no-img': !imgList.length }">
      <getting-images ref="gettingImagesRef" @getImgList="getImgList" />

      <div class="option-box border-box">
        <div class="option-row">
          <span class="option-label">{{ $t('tool.output_format') }}</span>
          <el-radio-group v-model="format" size="small" @change="markDirty">
            <el-radio-button label="image/png">PNG</el-radio-button>
            <el-radio-button label="image/jpeg">JPG</el-radio-button>
            <el-radio-button label="image/webp">WebP</el-radio-button>
          </el-radio-group>
        </div>

        <div class="option-row" v-if="format !== 'image/png'">
          <span class="option-label">{{ $t('tool.quality') }}</span>
          <el-slider
            class="option-slider"
            v-model="quality"
            :min="10"
            :max="100"
            :step="5"
            :format-tooltip="(v: number) => `${v}%`"
            @change="markDirty"
          />
          <span class="option-value">{{ quality }}%</span>
        </div>

        <div class="option-row">
          <span class="option-label">{{ $t('tool.width') }}</span>
          <el-input-number
            v-model="targetWidth"
            :min="0"
            :step="50"
            :controls="false"
            size="small"
            class="option-number"
            @change="markDirty"
          />
          <span class="option-hint">{{ $t('tool.keep_ratio') }}</span>
        </div>
      </div>

      <div class="user-operate" :class="{ converted: converted && imgList.length > 1 }">
        <el-button v-if="converted && imgList.length > 1" plain type="success" @click="download">
          {{ $t('toolbox.batch_download') }}
        </el-button>
        <div>
          <el-button v-if="imgList.length" plain type="warning" @click="reset">
            {{ $t('reset') }}
          </el-button>
          <el-button
            v-if="imgList.length"
            :disabled="converting"
            plain
            type="primary"
            @click="convert"
          >
            {{ $t('tool.convert') }}
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { ImageHandleResult, ImgProcessStateModel } from '@/common/model'
import { convertImageFile, downloadImage, imgFileToBase64 } from '@/utils'
import { useStore } from '@/stores'

const store = useStore()

const gettingImagesRef = ref<any>(null)

const imgList = ref<ImgProcessStateModel[]>([])
const format = ref<string>('image/png')
const quality = ref<number>(90)
const targetWidth = ref<number>(0)

const converting = ref<boolean>(false)
const converted = ref<boolean>(false)

const markDirty = () => {
  converted.value = false
}

const getImgList = (imgs: ImageHandleResult[]) => {
  converted.value = false
  imgs.forEach((x) => {
    store.dispatch('TOOLBOX_IMG_LIST_ADD', {
      uuid: x.uuid,
      originalName: x.file.name,
      originalSize: x.file.size,
      originalBase64: x.base64,
      originalFile: x.file
    })
  })
}

const reset = () => {
  store.dispatch('TOOLBOX_IMG_LIST_RESET')
  converted.value = false
  gettingImagesRef.value?.reset()
}

const convert = async () => {
  converting.value = true
  // eslint-disable-next-line no-restricted-syntax
  for (const img of imgList.value) {
    img.processing = true
    try {
      img.finialFile = await convertImageFile(
        img.originalBase64,
        img.originalName,
        format.value,
        quality.value / 100,
        targetWidth.value
      )
      img.finialBase64 = (await imgFileToBase64(img.finialFile)) || ''
      img.finialSize = img.finialFile.size
      img.finialName = img.finialFile.name
    } finally {
      img.processing = false
    }
  }
  converted.value = true
  converting.value = false
}

const download = () => {
  imgList.value.forEach((v: ImgProcessStateModel) => {
    downloadImage(v.finialFile as File)
  })
}

const remove = (uuid: string) => {
  store.dispatch('TOOLBOX_IMG_LIST_REMOVE', uuid)
  gettingImagesRef.value?.remove(uuid)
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
@import "./convert-tool.styl"
</style>
