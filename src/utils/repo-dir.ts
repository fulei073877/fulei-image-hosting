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

/** 递归列目录时用到的文件条目 */
export interface RepoFileEntry {
  path: string
  name: string
  sha: string
}

/** 目录名校验：不能为空、不能是 . / .. ，也不能包含空格、路径分隔符和 GitHub 不接受的字符 */
export const isValidDirName = (name: string) => {
  const value = (name || '').trim()
  if (!value || value === '.' || value === '..') {
    return false
  }
  return !/[\s/\\#?%*"<>|:]/.test(value)
}

/**
 * 递归列出目录下的全部文件（只返回文件，不含子目录本身）
 * contents 接口一次只返回一层，这里按层递归，最多下探 8 层防止异常数据死循环
 */
export const listRepoFilesDeep = async (
  config: UserConfigInfoModel,
  path: string = '',
  depth: number = 0
): Promise<RepoFileEntry[]> => {
  if (depth > 8) {
    return []
  }

  const entries: any[] = await listRepoEntries(config, path)
  const files: RepoFileEntry[] = []

  // eslint-disable-next-line no-restricted-syntax
  for (const item of entries) {
    if (item.type === 'file') {
      files.push({ path: item.path, name: item.name, sha: item.sha })
    } else if (item.type === 'dir') {
      // eslint-disable-next-line no-await-in-loop
      const subFiles = await listRepoFilesDeep(config, item.path, depth + 1)
      files.push(...subFiles)
    }
  }

  return files
}

/* ------------------------------------------------------------------
 * 目录（文件夹）级别的重命名 / 删除
 * GitHub 没有"重命名目录"接口，目录本身也不是 git 里的实体，
 * 所以这里统一走 Git Trees 接口：一次性生成新的 tree + 一个提交，
 * 目录里有几十张图片也只消耗几个请求，不会触发内容创建频率限制。
 * ------------------------------------------------------------------ */

/** git tree 里的一个条目 */
interface GitTreeItem {
  path: string
  mode: string
  type: string
  sha: string | null
}

/** 读取分支最新提交的 sha */
const getBranchHeadSha = async (config: UserConfigInfoModel): Promise<string | null> => {
  const { owner, repo, branch } = config

  const res = await request({
    url: `/repos/${owner}/${repo}/git/ref/heads/${branch}`,
    method: 'GET',
    noShowErrMsg: true,
    noCache: true
  })

  return res?.object?.sha || null
}

/** 读取某个提交对应的 tree sha */
const getCommitTreeSha = async (
  config: UserConfigInfoModel,
  commitSha: string
): Promise<string | null> => {
  const { owner, repo } = config

  const res = await request({
    url: `/repos/${owner}/${repo}/git/commits/${commitSha}`,
    method: 'GET',
    noShowErrMsg: true,
    noCache: true
  })

  return res?.tree?.sha || null
}

/** 递归读取整棵 tree，一次拿到仓库里所有文件路径 */
const getRepoTreeItems = async (
  config: UserConfigInfoModel,
  treeSha: string
): Promise<{ items: GitTreeItem[]; truncated: boolean }> => {
  const { owner, repo } = config

  const res = await request({
    url: `/repos/${owner}/${repo}/git/trees/${treeSha}?recursive=1`,
    method: 'GET',
    noShowErrMsg: true,
    noCache: true
  })

  return {
    items: Array.isArray(res?.tree) ? res.tree : [],
    truncated: Boolean(res?.truncated)
  }
}

/**
 * 写入新 tree、生成提交并移动分支
 * @returns 成功返回新提交 sha，失败返回 null
 */
const commitTreeItems = async (
  config: UserConfigInfoModel,
  baseCommitSha: string,
  baseTreeSha: string,
  tree: GitTreeItem[],
  message: string
): Promise<string | null> => {
  const { owner, repo, branch } = config

  const treeRes = await request({
    url: `/repos/${owner}/${repo}/git/trees`,
    method: 'POST',
    noShowErrMsg: true,
    data: {
      base_tree: baseTreeSha,
      tree
    }
  })

  if (!treeRes?.sha) {
    return null
  }

  const commitRes = await request({
    url: `/repos/${owner}/${repo}/git/commits`,
    method: 'POST',
    noShowErrMsg: true,
    data: {
      message,
      tree: treeRes.sha,
      parents: [baseCommitSha]
    }
  })

  if (!commitRes?.sha) {
    return null
  }

  const refRes = await request({
    url: `/repos/${owner}/${repo}/git/refs/heads/${branch}`,
    method: 'PATCH',
    noShowErrMsg: true,
    data: {
      sha: commitRes.sha
    }
  })

  // 分支被保护等原因导致移动失败时，整个提交等于没生效
  return refRes ? commitRes.sha : null
}

/** 从整棵 tree 里挑出某个目录（含子目录）下的文件条目，tree 条目本身不用处理 */
const pickDirTreeItems = (items: GitTreeItem[], cleanPath: string) =>
  items.filter(
    (item) =>
      item.type !== 'tree' && (item.path === cleanPath || item.path.startsWith(`${cleanPath}/`))
  )

export interface DirRenameResult {
  ok: boolean
  /**
   * invalid：名称不合法；not-found：目录里没有文件；
   * target-exists：同级已有同名项；too-large：仓库文件太多没法一次处理；fail：请求失败
   */
  code?: 'invalid' | 'not-found' | 'target-exists' | 'too-large' | 'fail'
  /** 目录内文件总数 */
  total?: number
  /** 重命名后的新路径 */
  newPath?: string
}

/**
 * 重命名目录
 * 1. 校验名称，并检查同级是否已有同名文件或目录
 * 2. 把目录内所有文件（保留子目录结构）映射到新路径，同时删除旧路径，一次提交完成
 */
export const renameRepoDir = async (
  config: UserConfigInfoModel,
  path: string,
  newName: string
): Promise<DirRenameResult> => {
  const cleanPath = (path || '').replace(/^\/+|\/+$/g, '')
  const name = (newName || '').trim()

  if (!cleanPath || !isValidDirName(name)) {
    return { ok: false, code: 'invalid' }
  }

  const segments = cleanPath.split('/')
  const oldName = segments.pop() as string
  const parentPath = segments.join('/')
  const newPath = joinRepoPath(parentPath, name)

  if (name === oldName) {
    return { ok: true, total: 0, newPath }
  }

  // 同级已有同名文件或目录，不再覆盖
  const parentEntries: any[] = await listRepoEntries(config, parentPath)
  if (parentEntries.some((item: any) => item.name === name)) {
    return { ok: false, code: 'target-exists' }
  }

  const commitSha = await getBranchHeadSha(config)
  if (!commitSha) {
    return { ok: false, code: 'fail' }
  }

  const treeSha = await getCommitTreeSha(config, commitSha)
  if (!treeSha) {
    return { ok: false, code: 'fail' }
  }

  const { items, truncated } = await getRepoTreeItems(config, treeSha)

  if (truncated) {
    return { ok: false, code: 'too-large' }
  }

  const moving = pickDirTreeItems(items, cleanPath)
  if (!moving.length) {
    return { ok: false, code: 'not-found' }
  }

  const tree: GitTreeItem[] = []

  // 新路径：保留原来的文件内容（复用 blob sha）和文件权限
  moving.forEach((item) => {
    const relative = item.path.slice(cleanPath.length + 1)
    tree.push({
      path: `${newPath}/${relative}`,
      mode: item.mode,
      type: item.type,
      sha: item.sha
    })
  })

  // 旧路径：sha 传 null 表示删除
  moving.forEach((item) => {
    tree.push({
      path: item.path,
      mode: item.mode,
      type: item.type,
      sha: null
    })
  })

  const done = await commitTreeItems(
    config,
    commitSha,
    treeSha,
    tree,
    `Rename folder ${cleanPath} to ${newPath}`
  )

  if (!done) {
    return { ok: false, code: 'fail' }
  }

  return { ok: true, total: moving.length, newPath }
}

export interface DirDeleteDeepResult {
  ok: boolean
  /** not-found：目录里没有文件；too-large：仓库文件太多没法一次处理；fail：请求失败 */
  code?: 'not-found' | 'too-large' | 'fail'
  total?: number
}

/**
 * 递归删除目录：一次提交把目录内（含子目录）的所有文件从仓库里移除
 * 文件删空后，git 里就没有这个目录了
 */
export const deleteRepoDirDeep = async (
  config: UserConfigInfoModel,
  path: string
): Promise<DirDeleteDeepResult> => {
  const cleanPath = (path || '').replace(/^\/+|\/+$/g, '')

  if (!cleanPath) {
    return { ok: false, code: 'not-found' }
  }

  const commitSha = await getBranchHeadSha(config)
  if (!commitSha) {
    return { ok: false, code: 'fail' }
  }

  const treeSha = await getCommitTreeSha(config, commitSha)
  if (!treeSha) {
    return { ok: false, code: 'fail' }
  }

  const { items, truncated } = await getRepoTreeItems(config, treeSha)

  if (truncated) {
    return { ok: false, code: 'too-large' }
  }

  const targets = pickDirTreeItems(items, cleanPath)
  if (!targets.length) {
    return { ok: false, code: 'not-found' }
  }

  const tree: GitTreeItem[] = targets.map((item) => ({
    path: item.path,
    mode: item.mode,
    type: item.type,
    sha: null
  }))

  const done = await commitTreeItems(config, commitSha, treeSha, tree, `Delete folder ${cleanPath}`)

  if (!done) {
    return { ok: false, code: 'fail' }
  }

  return { ok: true, total: targets.length }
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
