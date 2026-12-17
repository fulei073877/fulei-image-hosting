import { computed } from 'vue'
import i18n from '@/plugins/vue/i18n'
import { store } from '@/stores'
import { getRepoPathContent } from '@/common/api'
import {
  copyText,
  createRepoDir,
  deleteRepoDirDeep,
  isValidDirName,
  listRepoFilesDeep,
  renameRepoDir
} from '@/utils'

const userConfigInfo = computed(() => store.getters.getUserConfigInfo).value

const t = (key: string, params?: any) => (params ? i18n.global.t(key, params) : i18n.global.t(key))

/** 去掉首尾斜杠，根目录返回空字符串 */
const cleanPath = (path: string) => (path || '').replace(/^\/+|\/+$/g, '')

/** 统一去掉首尾空白，目录名不允许空格（GitHub 路径里的空格会变成 %20，容易出问题） */
const normalizeDirName = (name: string) => (name || '').trim()

interface FolderLike {
  dir: string
  dirPath: string
}

/**
 * 目录内容变动后刷新当前目录的卡片列表
 * 先清掉本地缓存里当前目录的子目录和图片，再从 GitHub 重新拉一次，避免出现已删除/旧名称的文件夹
 */
export const refreshCurrentDir = async () => {
  const viewDir = userConfigInfo.viewDir || '/'
  await store.dispatch('DIR_IMAGE_LIST_INIT_DIR', viewDir)
  await getRepoPathContent(userConfigInfo, viewDir)
}

/**
 * 重命名文件夹
 * GitHub 没有目录重命名接口，底层是一次 Git Trees 提交：文件整体挪到新路径并删除旧路径，
 * 目录里的图片地址会一起变，旧链接会失效，所以提示语里要说明清楚
 */
export const onRenameFolder = async (folder: FolderLike) => {
  const oldName = folder.dir
  const dirPath = cleanPath(folder.dirPath || folder.dir)

  if (!dirPath) {
    ElMessage.warning(t('management_page.folderNotFound'))
    return
  }

  try {
    await ElMessageBox.prompt(
      t('management_page.folderRenameTip'),
      t('management_page.folderRenameTitle'),
      {
        draggable: true,
        autofocus: true,
        inputValue: oldName,
        confirmButtonText: t('confirm'),
        cancelButtonText: t('cancel'),
        inputValidator: (value: string) => {
          const name = (value || '').trim()
          if (!name) {
            return t('management_page.folderNameEmpty')
          }
          if (!isValidDirName(name)) {
            return t('management_page.folderNameInvalid')
          }
          if (name === oldName) {
            return t('management_page.folderNameUnchanged')
          }
          return true
        },
        beforeClose: async (action, instance, done) => {
          if (action !== 'confirm') {
            done()
            return
          }

          const newName = normalizeDirName(instance.inputValue)

          if (!newName || !isValidDirName(newName)) {
            ElMessage.warning(t('management_page.folderNameInvalid'))
            return
          }

          if (newName === oldName) {
            ElMessage.warning(t('management_page.folderNameUnchanged'))
            return
          }

          instance.confirmButtonLoading = true
          instance.confirmButtonText = t('management_page.loadingTxt2')

          const res = await renameRepoDir(userConfigInfo, dirPath, newName)

          instance.confirmButtonLoading = false
          instance.confirmButtonText = t('confirm')

          // 失败时保持弹窗打开，方便用户改个名字重试
          if (!res.ok) {
            if (res.code === 'target-exists') {
              ElMessage.error(t('management_page.folderExists'))
            } else if (res.code === 'not-found') {
              ElMessage.error(t('management_page.folderNotFound'))
            } else if (res.code === 'invalid') {
              ElMessage.error(t('management_page.folderNameInvalid'))
            } else if (res.code === 'too-large') {
              ElMessage.error(t('management_page.folderTooLarge'))
            } else {
              ElMessage.error(t('management_page.folderRenameFail'))
            }
            return
          }

          // 顶层目录还要同步配置里的目录列表，避免下拉框里残留旧名称
          if (!dirPath.includes('/')) {
            store.dispatch('USER_CONFIG_INFO_REMOVE_DIR', oldName)
            store.dispatch('USER_CONFIG_INFO_ADD_DIR', newName)
          }

          ElMessage.success(t('management_page.folderRenameDone'))

          done()
          await refreshCurrentDir()
        }
      }
    )
  } catch (error) {
    // 用户点了取消，什么都不做
  }
}

/** 删除文件夹：先统计文件数量，让用户知道会删掉多少东西，再逐一删除 */
export const onDeleteFolder = async (folder: FolderLike) => {
  const dirPath = cleanPath(folder.dirPath || folder.dir)

  if (!dirPath) {
    ElMessage.warning(t('management_page.folderNotFound'))
    return
  }

  const files = await listRepoFilesDeep(userConfigInfo, dirPath)

  if (!files.length) {
    ElMessage.warning(t('management_page.folderNotFound'))
    return
  }

  try {
    await ElMessageBox.confirm(
      t('management_page.folderDeleteTip', { dir: dirPath, total: files.length }),
      t('management_page.folderDeleteTitle'),
      {
        type: 'warning',
        confirmButtonText: t('delete'),
        cancelButtonText: t('cancel')
      }
    )
  } catch (error) {
    return
  }

  const loading = ElLoading.service({
    lock: true,
    text: t('management_page.loadingTxt3'),
    background: 'rgba(0, 0, 0, 0.3)'
  })

  const res = await deleteRepoDirDeep(userConfigInfo, dirPath)

  loading.close()

  if (!res.ok) {
    if (res.code === 'too-large') {
      ElMessage.error(t('management_page.folderTooLarge'))
    } else if (res.code === 'not-found') {
      ElMessage.warning(t('management_page.folderNotFound'))
    } else {
      ElMessage.error(t('management_page.folderDeleteFail'))
    }
    return
  }

  ElMessage.success(t('management_page.folderDeleteDone'))

  // 顶层目录被删掉时，同步清理配置里的目录列表
  if (!dirPath.includes('/')) {
    store.dispatch('USER_CONFIG_INFO_REMOVE_DIR', folder.dir)
  }

  // 当前所在的目录被删掉时退回根目录，避免停留在不存在的目录里
  const viewDir = cleanPath(userConfigInfo.viewDir)
  if (viewDir === dirPath || viewDir.startsWith(`${dirPath}/`)) {
    await store.dispatch('SET_USER_CONFIG_INFO', {
      viewDir: '/',
      selectedDir: '/',
      selectedDirList: []
    })
  }

  await refreshCurrentDir()
}

/** 复制文件夹在仓库里的完整路径，方便贴到别处引用 */
export const onCopyDirPath = (folder: FolderLike) => {
  const dirPath = cleanPath(folder.dirPath || folder.dir)

  if (!dirPath) {
    ElMessage.warning(t('management_page.folderNotFound'))
    return
  }

  copyText(`/${dirPath}/`, () => {
    ElMessage.success(t('management_page.copyDirPathDone'))
  })
}

/**
 * 在当前目录（或空白处右键时的当前浏览目录）新建文件夹
 * GitHub 保存不了空目录，底层会写入 .gitkeep 占位文件
 */
export const onCreateFolder = async (baseDir: string) => {
  const base = cleanPath(baseDir)

  let inputValue = ''

  try {
    const { value } = await ElMessageBox.prompt(
      `${t('dir_info_bar.create_tip')}\n\n${t('dir')}：${base || '/'}`,
      t('management_page.newFolder'),
      {
        autofocus: true,
        inputValue: '',
        inputPlaceholder: t('dir_info_bar.create_placeholder'),
        confirmButtonText: t('dir_info_bar.create_ok'),
        cancelButtonText: t('cancel')
      }
    )
    inputValue = value || ''
  } catch (error) {
    // 用户取消
    return
  }

  const name = normalizeDirName(inputValue)

  if (!name || !isValidDirName(name)) {
    ElMessage.warning(t('management_page.folderNameInvalid'))
    return
  }

  const fullPath = base ? `${base}/${name}` : name
  const ok = await createRepoDir(userConfigInfo, fullPath)

  if (!ok) {
    ElMessage.error(t('dir_info_bar.create_fail'))
    return
  }

  // 顶层目录要同步进配置里的目录列表，下拉框才能立刻选到
  if (!base) {
    store.dispatch('USER_CONFIG_INFO_ADD_DIR', name)
  }

  ElMessage.success(t('management_page.folderCreateDone'))
  await refreshCurrentDir()
}
