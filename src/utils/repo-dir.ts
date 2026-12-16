import request from '@/utils/request'
import { deleteSingleImage } from '@/common/api/delete'
import { UserConfigInfoModel, UploadedImageModel } from '@/common/model'

const DIR_PLACEHOLDER = '.gitkeep'

/** 拼接仓库内的完整路径 */
export const joinRepoPath = (dir: string, name: string) => {
  const cleanDir = (dir || '').replace(/^\/+|\/+$/g, '')
  return cleanDir ? `${cleanDir}/${name}` : name
}

/** 列出仓库某个目录下的全部条目（文件与子目录） */
export const listRepoEntries = async (config: UserConfigInfoModel, path: string = '') => {
  const { owner, repo, branch } = config
  const cleanPath = (path || '').replace(/^\/+|\/+$/g, '')

  const res = await request({
    url: `/repos/${owner}/${repo}/contents/${cleanPath}`,
    method: 'GET',
    noShowErrMsg: true,
    noCache: true,
    params: {
      ref: branch
    }
  })

  return Array.isArray(res) ? res : []
}

/**
 * 新建目录：GitHub 不支持空目录，写入一个 .gitkeep 占位文件
 * @returns 是否创建成功
 */
export const createRepoDir = async (config: UserConfigInfoModel, path: string) => {
  const { owner, repo, branch } = config
  const cleanPath = (path || '').replace(/^\/+|\/+$/g, '')

  const res = await request({
    url: `/repos/${owner}/${repo}/contents/${cleanPath}/${DIR_PLACEHOLDER}`,
    method: 'PUT',
    noShowErrMsg: true,
    data: {
      message: `Create folder ${cleanPath}`,
      content: '',
      branch
    }
  })

  return Boolean(res)
}

export interface DirDeleteResult {
  ok: boolean
  /** not-empty：目录里还有文件；not-found：目录不存在；fail：请求失败 */
  code?: 'not-empty' | 'not-found' | 'fail'
  total?: number
}

/**
 * 删除目录：只允许删除空目录或仅含 .gitkeep 占位文件的目录
 */
export const deleteRepoDir = async (
  config: UserConfigInfoModel,
  path: string
): Promise<DirDeleteResult> => {
  const { owner, repo } = config
  const cleanPath = (path || '').replace(/^\/+|\/+$/g, '')

  if (!cleanPath) {
    return { ok: false, code: 'not-found' }
  }

  const entries: any[] = await listRepoEntries(config, cleanPath)

  if (!entries.length) {
    // 目录不存在，或者是没有任何文件的目录（GitHub 侧不会有记录）
    const placeholderUrl = `/repos/${owner}/${repo}/contents/${cleanPath}/${DIR_PLACEHOLDER}`
    const placeholder = await request({ url: placeholderUrl, method: 'GET', noShowErrMsg: true })
    if (!placeholder) {
      return { ok: false, code: 'not-found' }
    }
    const done = await deleteSingleImage(
      owner,
      repo,
      `${cleanPath}/${DIR_PLACEHOLDER}`,
      placeholder.sha
    )
    return done ? { ok: true } : { ok: false, code: 'fail' }
  }

  const files = entries.filter((item: any) => item.type === 'file')
  const dirs = entries.filter((item: any) => item.type === 'dir')

  if (dirs.length || files.some((item: any) => item.name !== DIR_PLACEHOLDER)) {
    return { ok: false, code: 'not-empty', total: entries.length }
  }

  const placeholder = files[0]
  if (!placeholder) {
    return { ok: false, code: 'not-empty', total: entries.length }
  }

  const done = await deleteSingleImage(owner, repo, placeholder.path, placeholder.sha)
  return done ? { ok: true } : { ok: false, code: 'fail' }
}

/**
 * 读取仓库中某个文件的 base64 内容
 * @param path 仓库内完整路径
 */
export const getRepoFileContent = async (config: UserConfigInfoModel, path: string) => {
  const { owner, repo, branch } = config

  const res = await request({
    url: `/repos/${owner}/${repo}/contents/${path}`,
    method: 'GET',
    noShowErrMsg: true,
    noCache: true,
    params: {
      ref: branch
    }
  })

  if (!res || !res.content) {
    return null
  }

  return String(res.content).replace(/\s/g, '')
}

/**
 * 把图片复制到目标目录
 * @returns 新路径，失败返回 null
 */
export const copyImageToDir = async (
  config: UserConfigInfoModel,
  img: UploadedImageModel,
  targetDir: string
) => {
  const { owner, repo, branch } = config
  const content = await getRepoFileContent(config, img.path)

  if (!content) {
    return null
  }

  const newPath = joinRepoPath(targetDir, img.name)

  const res = await request({
    url: `/repos/${owner}/${repo}/contents/${newPath}`,
    method: 'PUT',
    noShowErrMsg: true,
    data: {
      message: `Copy ${img.name}`,
      content,
      branch
    }
  })

  return res ? newPath : null
}

/**
 * 把图片移动到目标目录，先复制成功再删除原文件
 * @returns 是否成功
 */
export const moveImageToDir = async (
  config: UserConfigInfoModel,
  img: UploadedImageModel,
  targetDir: string
) => {
  const { owner, repo } = config
  const newPath = await copyImageToDir(config, img, targetDir)

  if (!newPath) {
    return null
  }

  const deleted = await deleteSingleImage(owner, repo, img.path, img.sha)
  return deleted ? newPath : null
}
