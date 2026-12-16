<template>
  <el-cascader
    :key="cascaderKey"
    :style="{ width: elWidth }"
    :size="elSize"
    :props="cascaderProps"
    :model-value="innerValue"
    filterable
    clearable
    :placeholder="placeholder || $t('dir_info_bar.pick')"
    @change="onChange"
  />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { store } from '@/stores'
import { getDirInfoList } from '@/common/api'
import { ElementPlusSizeEnum } from '@/common/model'
import { NEW_DIR_COUNT_MAX } from '@/common/constant'

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  elSize: {
    type: String as () => ElementPlusSizeEnum,
    default: ElementPlusSizeEnum.default
  },
  elWidth: {
    type: String,
    default: '100%'
  },
  placeholder: {
    type: String,
    default: ''
  }
})

const emits = defineEmits(['update:modelValue'])

const userConfigInfo = computed(() => store.getters.getUserConfigInfo).value

const cascaderKey = ref(`dir-picker-${Date.now()}`)

const innerValue = computed(() =>
  props.modelValue ? props.modelValue.split('/').filter((x) => x) : []
)

const cascaderProps = {
  lazy: true,
  checkStrictly: true,
  expandTrigger: 'hover',
  async lazyLoad(node: any, resolve: any) {
    const { level, pathLabels } = node
    let dirs: any[] = []

    if (level === 0) {
      dirs = userConfigInfo.dirList
    } else {
      dirs = await getDirInfoList(userConfigInfo, pathLabels.join('/'))
    }

    if (dirs && dirs.length) {
      resolve(
        dirs.map((x: any) => ({
          value: x.value,
          label: x.label,
          leaf: level >= NEW_DIR_COUNT_MAX - 1
        }))
      )
    } else {
      resolve([])
    }
  }
}

const onChange = (value: string[] | null) => {
  emits('update:modelValue', Array.isArray(value) ? value.join('/') : '')
}

const refresh = () => {
  cascaderKey.value = `dir-picker-${Date.now()}`
}

defineExpose({ refresh })
</script>
