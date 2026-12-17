<template>
  <el-dialog
    v-model="visible"
    class="setup-guide-dialog"
    width="520px"
    align-center
    :close-on-click-modal="false"
    :show-close="true"
    :title="$t('setup_guide.title')"
  >
    <div class="setup-guide-body">
      <div class="step-indicator">
        <span
          v-for="(_, idx) in totalSteps"
          :key="idx"
          class="dot"
          :class="{ active: idx === step, done: idx < step }"
        ></span>
        <span class="step-text">{{ step + 1 }} / {{ totalSteps }}</span>
      </div>

      <!-- 第 1 步：图片链接规则 -->
      <template v-if="step === 0">
        <h3 class="step-title">{{ $t('setup_guide.step1_title') }}</h3>
        <p class="step-desc">{{ $t('setup_guide.step1_desc') }}</p>
        <el-select
          v-model="selectedRule"
          class="rule-select"
          size="large"
          :placeholder="$t('settings_page.link_rule.select_placeholder')"
          @change="saveRule"
        >
          <el-option
            v-for="item in ruleOptions"
            :key="item.name + '-' + item.id"
            :label="item.name"
            :value="item.name"
          >
            <span class="rule-name">{{ item.name }}</span>
            <span class="rule-path">{{ item.rule }}</span>
          </el-option>
        </el-select>
      </template>

      <!-- 第 2 步：图床仓库 -->
      <template v-else-if="step === 1">
        <h3 class="step-title">{{ $t('setup_guide.step2_title') }}</h3>
        <p class="step-desc">{{ $t('setup_guide.step2_desc') }}</p>
        <ul class="repo-info">
          <li>
            <span>Owner</span><b>{{ userConfigInfo.owner || $t('setup_guide.unset') }}</b>
          </li>
          <li>
            <span>Repo</span><b>{{ userConfigInfo.repo || $t('setup_guide.unset') }}</b>
          </li>
          <li>
            <span>Branch</span><b>{{ userConfigInfo.branch || $t('setup_guide.unset') }}</b>
          </li>
        </ul>
        <el-button v-if="!repoReady" plain type="primary" @click="gotoConfig">
          {{ $t('setup_guide.goto_config') }}
        </el-button>
      </template>

      <!-- 第 3 步：完成 -->
      <template v-else>
        <h3 class="step-title">{{ $t('setup_guide.step3_title') }}</h3>
        <p class="step-desc">{{ $t('setup_guide.step3_desc') }}</p>
      </template>
    </div>

    <template #footer>
      <div class="setup-guide-footer">
        <el-button text @click="later">{{ $t('setup_guide.later') }}</el-button>
        <div class="right">
          <el-button v-if="step > 0" plain @click="step--">{{ $t('setup_guide.prev') }}</el-button>
          <el-button
            v-if="step < totalSteps - 1"
            type="primary"
            :disabled="!canNext"
            @click="step++"
          >
            {{ $t('setup_guide.next') }}
          </el-button>
          <el-button v-else type="primary" @click="finish">{{
            $t('setup_guide.finish')
          }}</el-button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { store } from '@/stores'
import router from '@/router'
import { ImageLinkTypeEnum } from '@/common/model'

// 走完引导后置 1，下次登录不再弹；点「稍后再说」只在本次会话内静音
const DONE_KEY = 'FULEI_SETUP_GUIDE_DONE'
const LATER_KEY = 'FULEI_SETUP_GUIDE_LATER'

const totalSteps = 3

const visible = ref(false)
const step = ref(0)
const selectedRule = ref('')

// 注意：这里不能用 .value 取快照，否则登录后新对象进不来，watch 永远不会触发
const userConfigInfo = computed(() => store.getters.getUserConfigInfo)
const userSettings = computed(() => store.getters.getUserSettings)
const ruleOptions = computed(() => Object.values(userSettings.value.imageLinkType.presetList))
const repoReady = computed(() => Boolean(userConfigInfo.value.owner && userConfigInfo.value.repo))
const canNext = computed(() => step.value !== 0 || Boolean(selectedRule.value))

const saveRule = () => {
  userSettings.value.imageLinkType.selected = selectedRule.value as ImageLinkTypeEnum
  store.dispatch('SET_USER_SETTINGS', { ...userSettings.value })
}

const close = () => {
  visible.value = false
}

const later = () => {
  sessionStorage.setItem(LATER_KEY, '1')
  close()
}

const finish = () => {
  localStorage.setItem(DONE_KEY, '1')
  close()
  router.push('/upload')
}

const gotoConfig = () => {
  close()
  router.push('/config')
}

const openIfNeeded = () => {
  if (!userConfigInfo.value.logined) return
  if (localStorage.getItem(DONE_KEY) === '1') return
  if (sessionStorage.getItem(LATER_KEY) === '1') return

  const { selected } = userSettings.value.imageLinkType
  const needsRule =
    !selected || !Object.hasOwn(userSettings.value.imageLinkType.presetList, selected)
  const needsRepo = !repoReady.value

  // 都已经配好就不打扰，直接记成已完成
  if (!needsRule && !needsRepo) {
    localStorage.setItem(DONE_KEY, '1')
    return
  }

  selectedRule.value = selected || ''
  step.value = needsRule ? 0 : 1
  visible.value = true
}

watch(
  () => userConfigInfo.value.logined,
  (logined) => {
    if (logined) {
      // 等配置读取完成再判断，避免误弹
      window.setTimeout(openIfNeeded, 800)
    }
  },
  { immediate: true }
)

defineExpose({ open: openIfNeeded })
</script>

<style scoped lang="stylus">
.setup-guide-body {
  min-height 168px
}

.step-indicator {
  display flex
  gap 8px
  align-items center
  margin-bottom 18px

  .dot {
    width 8px
    height 8px
    background #dfe5ee
    border-radius 50%
    transition background 0.2s

    &.active {
      background #4975c6
}

    &.done {
      background #9db7e4
}
}

  .step-text {
    margin-left 6px
    color #8b98a8
    font-size 12px
}
}

.step-title {
  margin 0 0 8px
  color #22303f
  font-weight 600
  font-size 16px
}

.step-desc {
  margin 0 0 16px
  color #6b7b8c
  font-size 13px
  line-height 1.7
}

.rule-select {
  width 100%
}

.rule-name {
  margin-right 12px
}

.rule-path {
  color #a0acbb
  font-size 12px
}

.repo-info {
  margin 0 0 16px
  padding 0
  list-style none

  li {
    display flex
    justify-content space-between
    padding 7px 0
    font-size 13px
    border-bottom 1px dashed #eef1f5

    span {
      color #8b98a8
}

    b {
      max-width 68%
      overflow hidden
      color #22303f
      font-weight 500
      white-space nowrap
      text-overflow ellipsis
}
}
}

.setup-guide-footer {
  display flex
  align-items center
  justify-content space-between

  .right {
    display flex
    gap 8px
}
}
</style>
