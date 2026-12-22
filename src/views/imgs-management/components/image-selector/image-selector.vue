<template>
  <div class="selector-wrapper" v-if="getImageCardCheckedNum">
    <div class="selector-left-box">
      <el-checkbox
        :label="allChecked ? $t('management_page.deselectAll') : $t('management_page.selectAll')"
        v-model="allChecked"
        @change="allCheckChange"
      ></el-checkbox>
      <div class="item">
        {{ $t('management_page.selectTotal', { total: getImageCardCheckedNum }) }}
      </div>
      <div class="item cancel-select-btn" @click="cancelPick">
        {{ $t('management_page.unselect') }}
      </div>
    </div>
    <div class="selector-right-box">
      <el-tooltip
        placement="top"
        :content="$t('management_page.move_to')"
        :show-arrow="false"
        :offset="6"
      >
        <el-icon class="btn-icon" @click="openDirDialog('move')"><IEpFolderAdd /></el-icon>
      </el-tooltip>
      <el-tooltip
        placement="top"
        :content="$t('management_page.copy_to')"
        :show-arrow="false"
        :offset="6"
      >
        <el-icon class="btn-icon" @click="openDirDialog('copy')"><IEpFolderChecked /></el-icon>
      </el-tooltip>
      <el-tooltip
        placement="top"
        :content="$t('management_page.batchCopy')"
        :show-arrow="false"
        :offset="6"
      >
        <el-icon class="btn-icon" @click="batchCopy"><IEpCopyDocument /></el-icon>
      </el-tooltip>
      <el-tooltip
        placement="top"
        :content="$t('management_page.batchDelete')"
        :show-arrow="false"
        :offset="6"
      >
        <el-icon class="btn-icon" @click="batchDeleteImage"><IEpDelete /></el-icon>
      </el-tooltip>
    </div>

    <el-dialog
      v-model="dirDialogVisible"
      :title="
        dirDialogMode === 'move'
          ? $t('management_page.move_title')
          : $t('management_page.copy_title')
      "
      width="420"
      class="dir-target-dialog"
      :close-on-click-modal="false"
    >
      <div class="dir-target-tip">
        {{
          dirDialogMode === 'move'
            ? $t('management_page.move_tip', { total: getImageCardCheckedNum })
            : $t('management_page.copy_tip', { total: getImageCardCheckedNum })
        }}
      </div>

      <div class="dir-target-label">{{ $t('management_page.dir_target') }}</div>
      <repo-dir-picker v-model="targetDir" />

      <template #footer>
        <el-button @click="dirDialogVisible = false">{{ $t('cancel') }}</el-button>
        <el-button type="primary" :loading="dirWorking" @click="confirmDirDialog">
          {{ $t('confirm') }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>
<script lang="ts" setup>
import { computed, onMounted, watch, ref, getCurrentInstance } from 'vue'
import { useStore } from '@/stores'
import { UploadedImageModel, DeleteStatusEnum } from '@/common/model'
import { batchCopyImageLinks, deleteImageOfGitHub, copyImageToDir, moveImageToDir } from '@/utils'
import { getRepoPathContent } from '@/common/api'

const props = defineProps({
  currentDirImageList: {
    type: Array,
    default: () => []
  }
})

defineEmits(['updateInitImageList'])

const store = useStore()
const allChecked = ref(false)
const instance = getCurrentInstance()

const getImageCardCheckedArr = computed(() => store.getters.getImageCardCheckedArr)
const userConfigInfo = computed(() => store.getters.getUserConfigInfo).value
const getImageCardCheckedNum = computed(() => getImageCardCheckedArr.value.length || 0)

watch(
  () => getImageCardCheckedNum.value,
  (newVal) => {
    const newValCheckedNum = props.currentDirImageList.length
    allChecked.value = newVal === newValCheckedNum
  }
)

const batchCopy = () => {
  batchCopyImageLinks(getImageCardCheckedArr.value)
}

const dirDialogVisible = ref(false)
const dirDialogMode = ref<'move' | 'copy'>('move')
const dirWorking = ref(false)
const targetDir = ref('')

const openDirDialog = (mode: 'move' | 'copy') => {
  dirDialogMode.value = mode
  targetDir.value = ''
  dirDialogVisible.value = true
}

const reloadCurrentDir = async () => {
  const { viewDir } = userConfigInfo
  await store.dispatch('DIR_IMAGE_LIST_INIT_DIR', viewDir)
  await getRepoPathContent(userConfigInfo, viewDir)
}

const cancelPick = () => {
  props.currentDirImageList.forEach((item: any) => {
    if (item.checked) {
      item.checked = false
    }
  })
}

const confirmDirDialog = async () => {
  const currentDir = (userConfigInfo.viewDir || '').replace(/^\/+|\/+$/g, '')

  if (!targetDir.value) {
    ElMessage.warning(instance?.proxy?.$t('management_page.target_empty'))
    return
  }

  if (targetDir.value === currentDir) {
    ElMessage.warning(instance?.proxy?.$t('management_page.target_same'))
    return
  }

  const imgs = [...getImageCardCheckedArr.value]
  if (!imgs.length) {
    return
  }

  dirWorking.value = true

  let failed = 0
  // eslint-disable-next-line no-restricted-syntax
  for (const img of imgs) {
    const handler = dirDialogMode.value === 'move' ? moveImageToDir : copyImageToDir
    // eslint-disable-next-line no-await-in-loop
    const res = await handler(userConfigInfo, img as UploadedImageModel, targetDir.value)
    if (!res) {
      failed += 1
    }
  }

  dirWorking.value = false
  dirDialogVisible.value = false

  const total = imgs.length - failed

  if (total > 0) {
    ElMessage.success(
      instance?.proxy?.$t(
        dirDialogMode.value === 'move' ? 'management_page.move_done' : 'management_page.copy_done',
        { total }
      )
    )
  }

  if (failed > 0) {
    ElMessage.error(instance?.proxy?.$t('management_page.op_partial', { total: failed }))
  }

  cancelPick()
  await reloadCurrentDir()
}

const batchDeleteImage = () => {
  if (getImageCardCheckedArr.value?.length > 0) {
    ElMessageBox.confirm(
      instance?.proxy?.$t('management_page.delTips2', {
        total: getImageCardCheckedArr.value?.length
      }),
      instance?.proxy?.$t('tip'),
      {
        type: 'warning'
      }
    )
      .then(async () => {
        const res = await deleteImageOfGitHub(getImageCardCheckedArr.value, userConfigInfo)
        if (res === DeleteStatusEnum.deleted) {
          ElMessage.success({ message: instance?.proxy?.$t('management_page.message5') })
        }
        if (res === DeleteStatusEnum.allDeleted) {
          ElMessage.success({ message: instance?.proxy?.$t('management_page.message6') })
        }
        if (res === DeleteStatusEnum.deleteFail) {
          ElMessage.error({ message: instance?.proxy?.$t('management_page.message7') })
        }
        // 成功或失败都跟仓库对一次账：批量提交可能只成功了一部分
        await reloadCurrentDir()
      })
      .catch(() => {
        console.log('Cancel')
      })
  }
}

const allCheckChange = () => {
  let checkedImgArr: Array<UploadedImageModel> = []
  props.currentDirImageList.forEach((item: any) => {
    item.checked = allChecked.value
  })
  checkedImgArr = props.currentDirImageList as any
  store.commit('REPLACE_IMAGE_CARD', { checkedImgArr })
}

onMounted(() => {
  allCheckChange()
})
</script>

<style scoped lang="stylus">
@import 'image-selector.styl'
</style>

<style lang="stylus">
.dir-target-dialog {
  .dir-target-tip {
    margin-bottom 12rem
    color var(--text-color-3)
    font-size 13rem
    line-height 1.6
  }

  .dir-target-label {
    margin-bottom 8rem
    color var(--text-color-2)
    font-size 13rem
  }
}
</style>
