/**
 * 上传列表的缩略图生成
 *
 * 直接把原图 base64 交给 <img src="data:..."> 时，浏览器会把整张大图解码成位图，
 * 一张 1200 万像素的照片解码后约 48MB，列表里同时存在几十张就会把渲染进程撑爆。
 * 这里统一缩到 320px 以内在 canvas 里重新编码成 webp，并限制同时解码的任务数，
 * 保证任何时刻只占用一两张大图的内存。
 */

const THUMB_MAX_SIDE = 320
const THUMB_CONCURRENCY = 2

type QueueTask = () => Promise<void>

const taskQueue: QueueTask[] = []
let runningCount = 0

const runNext = () => {
  while (runningCount < THUMB_CONCURRENCY && taskQueue.length) {
    const task = taskQueue.shift()
    if (!task) {
      return
    }
    runningCount += 1
    task().finally(() => {
      runningCount -= 1
      runNext()
    })
  }
}

const canvasToBlob = (
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob | null> =>
  new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality)
  })

const drawThumbBlob = async (file: File): Promise<Blob | null> => {
  if (typeof createImageBitmap !== 'function') {
    return null
  }

  let bitmap: ImageBitmap | null = null
  try {
    bitmap = await createImageBitmap(file)
    const { width, height } = bitmap
    const maxSide = Math.max(width, height)
    const scale = maxSide > THUMB_MAX_SIDE ? THUMB_MAX_SIDE / maxSide : 1

    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      return null
    }
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

    // 不支持 webp 的浏览器 toBlob 会自动回退成 png
    return await canvasToBlob(canvas, 'image/webp', 0.8)
  } finally {
    bitmap?.close()
  }
}

/**
 * 生成图片缩略图的 blob url，按并发上限排队执行
 * 返回 null 表示当前环境无法生成缩略图，调用方自行降级
 * @param file 原始图片文件
 */
export function createThumbUrl(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    taskQueue.push(async () => {
      try {
        const blob = await drawThumbBlob(file)
        resolve(blob ? URL.createObjectURL(blob) : null)
      } catch (err) {
        console.error('createThumbUrl error >> ', err)
        resolve(null)
      }
    })
    runNext()
  })
}
