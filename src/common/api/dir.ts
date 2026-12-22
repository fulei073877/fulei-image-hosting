import { store } from '@/stores'
import { getFileSuffix, isImage, createManagementImageObject } from '@/utils'
import request from '@/utils/request'
import { UserConfigInfoModel } from '@/common/model'

/**
 * 获取指定路径 Path 下的目录列表
 * @param userConfigInfo
 * @param path 路径
 */
export const getDirInfoList = (
  userConfigInfo: UserConfigInfoModel,
  path: string = ''
): Promise<[]> => {
  const { owner, repo, branch } = userConfigInfo
  // eslint-disable-next-line no-async-promise-executor
  return new Promise(async (resolve) => {
    const tmpList = await request({
      url: `/repos/${owner}/${repo}/contents/${path}`,
      method: 'GET',
      noShowErrMsg: true,
      params: {
        ref: branch
      }
    })

    if (tmpList && tmpList.length) {
      resolve(
        tmpList
          .filter((v: any) => v.type === 'dir')
          .map((x: any) => ({
            value: x.name,
            label: x.name
          }))
      )
    } else {
      resolve([])
    }
  })
}

/**
 * 获取指定路径 Path 下的目录和图片
 * 以 GitHub 返回为准覆盖本地缓存：远端删掉的图片/目录会一起消失
 * @param userConfigInfo
 * @param path
 */
export const getRepoPathContent = (userConfigInfo: UserConfigInfoModel, path: string = '') => {
  const { owner, repo, branch } = userConfigInfo

  // eslint-disable-next-line no-async-promise-executor
  return new Promise(async (resolve) => {
    const res = await request({
      url: `/repos/${owner}/${repo}/contents/${path}`,
      method: 'GET',
      noCache: true,
      params: {
        ref: branch
      }
    })

    // 空目录也要同步（这时 res 是空数组），只有请求失败才是 null
    if (Array.isArray(res)) {
      const dirPaths: string[] = res
        .filter((v: any) => v.type === 'dir')
        .map((x: any) => x.path)

      const imageList = res
        .filter((v: any) => v.type === 'file' && isImage(getFileSuffix(v.name)))
        .map((x: any) => createManagementImageObject(x, path))

      await store.dispatch('DIR_IMAGE_LIST_SYNC_DIR', {
        dirPath: path || '/',
        childrenDirs: dirPaths,
        imageList
      })

      // 目录下拉/上传页用的目录清单照旧补一遍
      dirPaths.forEach((dp: string) => {
        store.dispatch('DIR_IMAGE_LIST_ADD_DIR', dp)
      })

      resolve(true)
    } else {
      resolve(null)
    }
  })
}
