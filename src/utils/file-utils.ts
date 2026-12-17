import { ElMessage } from 'element-plus'
import { ImageHandleResult } from '@/common/model'
import { getUuid } from '@/utils/common-utils'
import { imgFileToBase64 } from '@/utils/image-utils'
import { IMG_UPLOAD_MAX_SIZE } from '@/common/constant'
import i18n from '@/plugins/vue/i18n'

/**
 * 获取文件名
 * @param filename
 */
export const getFilename = (filename: string) => {
  const splitIndex = filename.lastIndexOf('.')
  return filename.substring(0, splitIndex).trim().replace(/\s+/g, '-')
}

/**
 * 获取文件名后缀格式
 * @param filename
 */
export const getFileSuffix = (filename: string) => {
  const idx = filename.lastIndexOf('.')
  return filename.slice(idx + 1)
}

/**
 * 判断文件类型是否为图片格式
 * @param fileType
 */
export const isImage = (fileType: string): boolean => {
  fileType = fileType.toLowerCase()
  return /(png|jpg|jpeg|gif|webp|awebp|avif|svg\+xml|svg|x-icon|vnd.microsoft.icon|ico)$/.test(
    fileType
  )
}

/**
 * 判断是否需要压缩的图片格式
 * @param imageType
 */
export const isNeedCompress = (imageType: string): boolean => {
  imageType = imageType.toLowerCase()
  return /(png|jpg|jpeg|webp|avif)$/.test(imageType)
}

/**
 * 判断是否需要添加水印的图片格式
 * @param imageType
 */
export const isNeedWatermark = (imageType: string): boolean => {
  imageType = imageType.toLowerCase()
  return /(png|jpg|jpeg|webp|avif)$/.test(imageType)
}

/**
 * 获取文件大小 (KB)
 * @param size
 */
export const getFileSize = (size: number) => {
  if (size) {
    return Number((size / 1024).toFixed(0))
  }
  return size
}

/**
 * 处理获取的图片文件
 * @param file
 */
export const gettingFilesHandle = async (file: File): Promise<ImageHandleResult | null> => {
  if (!file) {
    return null
  }

  // 非图片格式直接跳过，不再把它读成 base64（拖拽、粘贴都可能带进视频等大文件）
  if (!isImage(file.type)) {
    ElMessage.error(i18n.global.t('upload_page.tip_9', { name: file.name }))
    return null
  }

  // 先用文件自身的大小拦截，超限的文件不进 FileReader，避免白白占用一份 base64 内存
  if (file.size > IMG_UPLOAD_MAX_SIZE * 1024 * 1024) {
    ElMessage.error(
      i18n.global.t('upload_page.tip_10', { name: file.name, size: IMG_UPLOAD_MAX_SIZE })
    )
    return null
  }

  const base64 = await imgFileToBase64(file)
  if (!base64) {
    return null
  }

  return {
    uuid: getUuid(),
    base64,
    file
  }
}
