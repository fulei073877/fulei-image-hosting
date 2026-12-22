import { UploadedImageModel, UserConfigInfoModel, UploadImageModel } from '@/common/model'
import { store } from '@/stores'
import {
  createCommit,
  createRef,
  createTree,
  uploadSingleImage,
  getFileBlob,
  getBranchInfo
} from '@/common/api'
import {
  UPLOAD_IMG_DESC,
  UPLOAD_BATCH_SIZE,
  UPLOAD_BLOB_CONCURRENCY,
  UPLOAD_BLOB_RETRY,
  UPLOAD_COMMIT_RETRY
} from '@/common/constant'
import i18n from '@/plugins/vue/i18n'

/**
 * 图片上传成功之后的处理
 * @param res
 * @param img
 * @param userConfigInfo
 */
const uploadedHandle = (
  res: { name: string; sha: string; path: string; size: number },
  img: UploadImageModel,
  userConfigInfo: UserConfigInfoModel
) => {
  let dir = userConfigInfo.selectedDir

  if (img?.reUploadInfo?.isReUpload) {
    dir = img.reUploadInfo.dir
  }

  // 上传状态处理
  img.uploadStatus.progress = 100
  img.uploadStatus.uploading = false

  const uploadedImg: UploadedImageModel = {
    checked: false,
    type: 'image',
    uuid: img.uuid,
    dir,
    name: res.name,
    sha: res.sha,
    path: res.path,
    deleting: false,
    size: res.size,
    deployed: true
  }

  img.uploadedImg = uploadedImg

  // 图片已经在仓库里了，这几份 base64 没有继续保留的必要
  // 不释放的话，连续多批上传会把几十上百张大图一直压在一个标签页里，最终同样会 OOM
  img.base64.originalBase64 = ''
  img.base64.watermarkBase64 = null
  img.base64.compressBase64 = null

  // dirImageList 增加目录
  store.dispatch('DIR_IMAGE_LIST_ADD_DIR', dir)

  // dirImageList 增加图片
  store.dispatch('DIR_IMAGE_LIST_ADD_IMAGE', uploadedImg)
}

/**
 * 上传图片的 URL 处理
 * @param config
 * @param imgObj
 */
export const uploadUrlHandle = (config: UserConfigInfoModel, imgObj: UploadImageModel): string => {
  const { owner, repo, selectedDir: dir } = config
  const filename: string = imgObj.filename.final

  let path = filename

  if (dir !== '/') {
    path = `${dir}/${filename}`
  }

  if (imgObj?.reUploadInfo?.isReUpload) {
    path = imgObj.reUploadInfo.path
  }

  return `/repos/${owner}/${repo}/contents/${path}`
}

/**
 * 并行上传一批图片的 blob（受并发上限约束），单张失败会按次数重试
 * @param imgs
 * @param userConfigInfo
 */
async function uploadBlobsOfBatch(
  imgs: UploadImageModel[],
  userConfigInfo: UserConfigInfoModel,
  onOneDone?: () => void
): Promise<Array<{ img: UploadImageModel; sha: string }>> {
  const { owner, repo } = userConfigInfo
  const pending = [...imgs]
  const blobs: Array<{ img: UploadImageModel; sha: string }> = []

  imgs.forEach((img) => {
    img.uploadStatus.uploading = true
  })

  const uploadOne = async (img: UploadImageModel) => {
    const tempBase64 = (
      img.base64.compressBase64 ||
      img.base64.watermarkBase64 ||
      img.base64.originalBase64
    ).split(',')[1]

    // 网络抖动时单独重试这张，不要因为一张图把整批重来
    // eslint-disable-next-line no-plusplus
    for (let i = 0; i < UPLOAD_BLOB_RETRY; i++) {
      // eslint-disable-next-line no-await-in-loop
      const blobRes = await getFileBlob(tempBase64, owner, repo)
      if (blobRes?.sha) {
        blobs.push({ img, sha: blobRes.sha })
        // 一张图的数据传完就报一次进度，不等整批 commit
        onOneDone?.()
        return
      }
    }

    img.uploadStatus.uploading = false
    ElMessage.error(i18n.global.t('upload_page.tip_11', { name: img.filename.final }))
  }

  const worker = async () => {
    // eslint-disable-next-line no-constant-condition
    while (pending.length) {
      const img = pending.shift()
      if (!img) {
        break
      }
      // eslint-disable-next-line no-await-in-loop
      await uploadOne(img)
    }
  }

  const workerCount = Math.min(UPLOAD_BLOB_CONCURRENCY, imgs.length)
  await Promise.all(Array.from({ length: workerCount }, () => worker()))

  return blobs
}

/**
 * 把一批 blob 合并成一次 commit 并推进分支，失败时整批重试
 * @param userConfigInfo
 * @param blobs
 */
async function commitBlobsOfBatch(
  userConfigInfo: UserConfigInfoModel,
  blobs: Array<{ img: UploadImageModel; sha: string }>
): Promise<boolean> {
  const { branch, repo, selectedDir, owner } = userConfigInfo
  const finalPath = selectedDir === '/' ? '' : `${selectedDir}/`

  // eslint-disable-next-line no-plusplus
  for (let i = 0; i < UPLOAD_COMMIT_RETRY; i++) {
    // 每一批都要重新取 head，因为上一批已经推进过分支了
    // eslint-disable-next-line no-await-in-loop
    const branchRes: any = await getBranchInfo(owner, repo, branch)
    if (!branchRes) {
      continue
    }

    // eslint-disable-next-line no-await-in-loop
    const treeRes = await createTree(
      owner,
      repo,
      blobs.map((x) => ({
        sha: x.sha,
        path: `${finalPath}${x.img.filename.final}`
      })),
      branchRes
    )
    if (!treeRes) {
      continue
    }

    // eslint-disable-next-line no-await-in-loop
    const commitRes: any = await createCommit(owner, repo, treeRes, branchRes)
    if (!commitRes) {
      continue
    }

    // eslint-disable-next-line no-await-in-loop
    const refRes = await createRef(owner, repo, branch, commitRes.sha)
    if (!refRes) {
      continue
    }

    blobs.forEach((blob) => {
      const name = blob.img.filename.final
      uploadedHandle(
        { name, sha: blob.sha, path: `${finalPath}${name}`, size: 0 },
        blob.img,
        userConfigInfo
      )
    })
    return true
  }

  blobs.forEach((blob) => {
    blob.img.uploadStatus.uploading = false
  })
  return false
}

/**
 * 上传多张图片到 GitHub 仓库
 * 按 UPLOAD_BATCH_SIZE 分批提交，批与批之间互不影响
 * @param userConfigInfo
 * @param imgs
 */
export async function uploadImagesToGitHub(
  userConfigInfo: UserConfigInfoModel,
  imgs: UploadImageModel[]
): Promise<boolean> {
  const batches: UploadImageModel[][] = []
  // eslint-disable-next-line no-plusplus
  for (let i = 0; i < imgs.length; i += UPLOAD_BATCH_SIZE) {
    batches.push(imgs.slice(i, i + UPLOAD_BATCH_SIZE))
  }

  let doneCount = 0
  // 显示用的计数：真实完成数一次跳好几格时，这里按 120ms 一格追上去，
  // 读起来就是“传完一张、数字加一”，不会从 0 直接蹦到 4
  let shownCount = 0
  let rampTimer: any = null
  let failCount = 0
  let unexpectedError = false

  const loadingInstance = ElLoading.service({
    text: i18n.global.t('upload_page.uploading_batch', { done: 0, total: imgs.length })
  })

  const renderCount = () => {
    loadingInstance.setText(
      i18n.global.t('upload_page.uploading_batch', { done: shownCount, total: imgs.length })
    )
  }

  const rampTo = () => {
    if (shownCount < doneCount) {
      shownCount += 1
      renderCount()
      rampTimer = window.setTimeout(rampTo, 120)
      return
    }
    if (shownCount > doneCount) {
      // commit 失败退进度时，显示值跟着回退
      shownCount = doneCount
      renderCount()
    }
    rampTimer = null
  }

  const stepDone = () => {
    doneCount += 1
    if (!rampTimer) {
      rampTo()
    }
  }

  try {
    // eslint-disable-next-line no-restricted-syntax
    for (const batch of batches) {
      // eslint-disable-next-line no-await-in-loop
      const blobs = await uploadBlobsOfBatch(batch, userConfigInfo, stepDone)
      failCount += batch.length - blobs.length

      if (blobs.length) {
        // eslint-disable-next-line no-await-in-loop
        const committed = await commitBlobsOfBatch(userConfigInfo, blobs)
        if (!committed) {
          // 这一批 commit 失败，把刚才先记上的进度退回，并对用户说明
          failCount += blobs.length
          doneCount -= blobs.length
          if (!rampTimer) {
            rampTo()
          }
        }
      }
    }

    // 等显示值把最后几格走完，别让 4/4 一闪而过
    let waitGuard = 0
    while (rampTimer && waitGuard < 20) {
      // eslint-disable-next-line no-await-in-loop
      await new Promise((resolve) => setTimeout(resolve, 60))
      // eslint-disable-next-line no-plusplus
      waitGuard += 1
    }
  } catch (err) {
    console.error('uploadImagesToGitHub error >> ', err)
    unexpectedError = true
  } finally {
    loadingInstance.close()
  }

  if (failCount > 0) {
    ElMessage.warning(i18n.global.t('upload_page.tip_13', { count: failCount }))
  }

  return !unexpectedError && failCount === 0
}

/**
 * 上传一张图片到 GitHub 仓库
 * @param userConfigInfo
 * @param img
 */
export function uploadImageToGitHub(
  userConfigInfo: UserConfigInfoModel,
  img: UploadImageModel
): Promise<Boolean> {
  const { branch, email, owner } = userConfigInfo

  const data: any = {
    message: UPLOAD_IMG_DESC,
    branch,
    content: (
      img.base64.compressBase64 ||
      img.base64.watermarkBase64 ||
      img.base64.originalBase64
    ).split(',')[1]
  }

  if (email) {
    data.committer = {
      name: owner,
      email
    }
  }

  img.uploadStatus.uploading = true

  // eslint-disable-next-line no-async-promise-executor
  return new Promise(async (resolve) => {
    const uploadRes = await uploadSingleImage(uploadUrlHandle(userConfigInfo, img), data)
    console.log('uploadSingleImage >> ', uploadRes)
    img.uploadStatus.uploading = false
    if (uploadRes) {
      const { name, sha, path, size } = uploadRes.content
      uploadedHandle({ name, sha, path, size }, img, userConfigInfo)
      resolve(true)
    } else {
      resolve(false)
    }
  })
}
