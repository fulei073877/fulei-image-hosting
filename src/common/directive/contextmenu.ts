import { Directive } from 'vue'
import router from '@/router'
import { store } from '@/stores'
import { ContextmenuEnum } from './types'
import { DirModeEnum } from '@/common/model'
import { copyImageLink, joinRepoPath } from '@/utils'
import i18n from '@/plugins/vue/i18n'
import {
  checkImgProperty,
  onDeleteImage,
  onRenameImage
} from '@/views/imgs-management/components/image-card/image-card.util'
import {
  onCopyDirPath,
  onCreateFolder,
  onDeleteFolder,
  onRenameFolder
} from '@/views/imgs-management/components/folder-card/folder-card.util'

const menuClass = 'custom-contextmenu-container'
let menuEle: any = null
let closeMenu: (() => void) | null = null

/** 去掉首尾斜杠，根目录得到空字符串 */
const cleanPath = (path: string) => (path || '').replace(/^\/+|\/+$/g, '')

interface MenuContext {
  type: ContextmenuEnum
  dir?: string
  dirPath?: string
  img?: any
  /** 右键所在的目标目录（用于"上传到此目录"/"新建文件夹"） */
  targetDir: string
}

/**
 * 生成右键菜单的 DOM
 * 每个菜单项都在各自的右键类型里决定是否显示，避免图片菜单和目录菜单互相串味
 */
const createMenu = () => {
  const ul = document.createElement('ul')
  ul.setAttribute('class', menuClass)
  ul.style.position = 'fixed'
  ul.style.zIndex = '1000'
  ul.innerHTML = `<li class="custom-contextmenu-item upload-image"></li>
                  <li class="custom-contextmenu-item new-folder">
                    ${i18n.global.t('management_page.newFolder')}
                  </li>
                  <li class="custom-contextmenu-item copy-dir-path">
                    ${i18n.global.t('management_page.copyDirPath')}
                  </li>
                  <li class="custom-contextmenu-item paste-image">
                    ${i18n.global.t('paste_image')}
                  </li>
                  <li class="custom-contextmenu-item copy-link">
                    ${i18n.global.t('copy_link')}
                  </li>
                  <li class="custom-contextmenu-item property">
                    ${i18n.global.t('management_page.property')}
                  </li>
                  <li class="custom-contextmenu-item rename">
                    ${i18n.global.t('rename')}
                  </li>
                  <li class="custom-contextmenu-item remove">
                    ${i18n.global.t('delete')}
                  </li>
                  `
  document.body.appendChild(ul)
  return ul
}

// 右键菜单指令
const contextmenuDirective: Directive = {
  mounted(el: any, binding: any) {
    el.addEventListener('contextmenu', (e: any) => {
      e.preventDefault()
      e.stopPropagation()

      // 先把上一个菜单收掉（同时清掉高亮），再设置本次的右键目标
      if (closeMenu) {
        closeMenu()
      }

      const { type, dir, dirPath, img } = binding.value

      store.commit('SET_UPLOAD_AREA_STATE', { activeInfo: { dir, type, img } })

      const viewDir = store.getters.getUserViewDir || '/'
      const cleanViewDir = cleanPath(viewDir)

      // 右键落在文件夹卡片上时取该文件夹路径，落在空白处时就是当前浏览目录
      const folderPath =
        type === ContextmenuEnum.dir
          ? cleanPath(dirPath || joinRepoPath(cleanViewDir, dir || ''))
          : cleanViewDir

      const context: MenuContext = {
        type,
        dir,
        dirPath: folderPath,
        img,
        targetDir: folderPath || '/'
      }

      menuEle = createMenu()

      const uploadItem = menuEle.querySelector('.upload-image') as HTMLElement
      const newFolderItem = menuEle.querySelector('.new-folder') as HTMLElement
      const copyDirPathItem = menuEle.querySelector('.copy-dir-path') as HTMLElement
      const removeItem = menuEle.querySelector('.remove') as HTMLElement
      const renameItem = menuEle.querySelector('.rename') as HTMLElement
      const copyLinkItem = menuEle.querySelector('.copy-link') as HTMLElement
      const propertyItem = menuEle.querySelector('.property') as HTMLElement
      const pasteImageItem = menuEle.querySelector('.paste-image') as HTMLElement

      const hideAllContextmenu = () => {
        menuEle.querySelectorAll('.custom-contextmenu-item').forEach((d: HTMLElement) => {
          d.style.display = 'none'
        })
      }

      const showContextmenu = (domList: HTMLElement[]) => {
        domList.forEach((d: HTMLElement) => {
          d.style.display = 'flex'
        })
      }

      // 图片：复制链接、重命名、删除、属性
      if (type === ContextmenuEnum.img) {
        hideAllContextmenu()
        showContextmenu([copyLinkItem, removeItem, renameItem, propertyItem])
      }

      // 文件夹：上传到此目录、重命名、删除、复制目录路径
      if (type === ContextmenuEnum.dir) {
        hideAllContextmenu()
        showContextmenu([uploadItem, copyDirPathItem, renameItem, removeItem])
        uploadItem.innerHTML = i18n.global.t('management_page.contextmenu_2', {
          dir: `/${folderPath}`
        })
        renameItem.innerHTML = i18n.global.t('management_page.folderRenameTitle')
        removeItem.innerHTML = i18n.global.t('management_page.folderDeleteTitle')
      }

      // 目录空白区域：上传新图片、新建文件夹
      if (type === ContextmenuEnum.dirArea) {
        hideAllContextmenu()
        showContextmenu([uploadItem, newFolderItem])
        uploadItem.innerHTML = i18n.global.t('management_page.contextmenu_1')
      }

      // 上传区域：粘贴图片
      if (type === ContextmenuEnum.uploadArea) {
        hideAllContextmenu()
        showContextmenu([pasteImageItem])
      }

      let setLeft = e.clientX
      let setTop = e.clientY
      const menuWidth = menuEle.clientWidth
      const menuHeight = menuEle.clientHeight
      const documentWidth = document.documentElement.clientWidth
      const documentHeight = document.documentElement.clientHeight
      const offset = 6

      if (menuWidth + setLeft > documentWidth) {
        setLeft = documentWidth - menuWidth - offset
      }

      if (menuHeight + setTop > documentHeight) {
        setTop = documentHeight - menuHeight - offset
      }

      menuEle.style.top = `${setTop}px`
      menuEle.style.left = `${setLeft}px`

      const closeContextMenu = () => {
        store.commit('SET_UPLOAD_AREA_STATE', { activeInfo: null })
        document.removeEventListener('click', closeContextMenu)
        document.removeEventListener('dblclick', closeContextMenu)
        if (menuEle) {
          document.body.removeChild(menuEle)
          menuEle = null
        }
        closeMenu = null
      }

      closeMenu = closeContextMenu

      // 上传图片到当前/指定目录
      uploadItem.addEventListener('click', async () => {
        const { targetDir } = context
        const dirMode = targetDir === '/' ? DirModeEnum.rootDir : DirModeEnum.repoDir
        const selectedDirList = targetDir === '/' ? [] : targetDir.split('/')
        await store.dispatch('SET_USER_CONFIG_INFO', {
          dirMode,
          selectedDir: targetDir,
          selectedDirList
        })
        await router.push('/upload')
      })

      // 新建文件夹
      newFolderItem.addEventListener('click', async () => {
        await onCreateFolder(context.targetDir === '/' ? '' : context.targetDir)
      })

      // 复制目录路径
      copyDirPathItem.addEventListener('click', () => {
        onCopyDirPath({ dir: context.dir || '', dirPath: context.dirPath || '' })
      })

      // 重命名：图片走图片逻辑，文件夹走文件夹逻辑
      renameItem.addEventListener('click', async () => {
        if (context.type === ContextmenuEnum.img) {
          await onRenameImage(context.img)
        }

        if (context.type === ContextmenuEnum.dir) {
          await onRenameFolder({
            dir: context.dir || '',
            dirPath: context.dirPath || ''
          })
        }
      })

      // 删除：图片走图片逻辑，文件夹走文件夹逻辑
      removeItem.addEventListener('click', async () => {
        if (context.type === ContextmenuEnum.img) {
          onDeleteImage(context.img)
        }

        if (context.type === ContextmenuEnum.dir) {
          await onDeleteFolder({
            dir: context.dir || '',
            dirPath: context.dirPath || ''
          })
        }
      })

      // 复制图片链接
      copyLinkItem.addEventListener('click', async () => {
        copyImageLink(context.img)
      })

      // 查看图片属性
      propertyItem.addEventListener('click', async () => {
        await checkImgProperty(context.img)
      })

      // 上传区域粘贴图片
      pasteImageItem.addEventListener('click', () => {
        store.commit('SET_UPLOAD_AREA_STATE', {
          isPaste: true
        })
      })

      document.addEventListener('click', closeContextMenu)
      document.addEventListener('dblclick', closeContextMenu)
    })
  }
}

export default contextmenuDirective
