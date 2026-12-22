import { DirObject } from '@/stores/modules/dir-image-list/types'
import { store } from '@/stores'
import { getRepoPathContent } from '@/common/api'

/**
 * 把当前目录的列表跟 GitHub 对一次账（进页面、切回标签页、删除失败后都调用）
 * 本地缓存只是先渲染用的，最终以远端为准
 */
export const syncCurrentDir = async () => {
  const userConfigInfo = store.getters.getUserConfigInfo
  const viewDir = userConfigInfo.viewDir || '/'
  await getRepoPathContent(userConfigInfo, viewDir)
}

function getContent(targetContent: any, dirList: string[], n: number): any {
  if (targetContent) {
    if (dirList.length === n) {
      return targetContent
    }
    return getContent(
      targetContent.childrenDirs?.find((v: any) => v.dir === dirList[n]),
      dirList,
      // eslint-disable-next-line no-param-reassign,no-plusplus
      ++n
    )
  }
  return null
}

/**
 * 获取当前目录下所有内容（子目录和图片）
 * @param dirPath
 * @param dirObj
 */
export const getDirContent = (dirPath: string, dirObj: DirObject) => {
  if (dirPath === '/') {
    return dirObj
  }
  const dirList: string[] = dirPath.split('/')
  return getContent(dirObj, dirList, 0)
}

/**
 * 过滤当前目录的内容（子目录或图片）
 * @param content
 * @param type
 */
export const filterDirContent = (content: any, type: string): any => {
  if (type === 'dir') {
    return content.childrenDirs?.filter((x: any) => x.type === 'dir')
  }

  if (type === 'image') {
    return content.imageList.filter((x: any) => x.type === 'image')
  }

  return []
}

export const shiftKeyHandle = () => {
  document.addEventListener('keydown', (e) => {
    const keyCode = e.keyCode || e.which || e.charCode
    if (keyCode === 16) {
      store.commit('SET_UPLOAD_AREA_STATE', {
        pressShiftKey: true
      })
    }
  })

  document.addEventListener('keyup', (e) => {
    const keyCode = e.keyCode || e.which || e.charCode
    if (keyCode === 16) {
      store.commit('SET_UPLOAD_AREA_STATE', {
        pressShiftKey: false
      })
    }
  })
}
