/**
 * 纯前端的图片处理小工具：加载、缩放、导出、切片
 * 全部基于 canvas，不上传任何数据
 */

export interface LoadedImage {
  image: HTMLImageElement
  width: number
  height: number
}

/** 从 base64 / blob url 加载图片 */
export const loadImage = (src: string): Promise<LoadedImage> =>
  new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () =>
      resolve({
        image,
        width: image.naturalWidth || image.width,
        height: image.naturalHeight || image.height
      })
    image.onerror = () => reject(new Error('image load failed'))
    image.src = src
  })

/** 把 canvas 导出成 blob */
export const canvasToBlob = (
  canvas: HTMLCanvasElement,
  type: string = 'image/png',
  quality: number = 0.92
): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob)
        } else {
          reject(new Error('canvas to blob failed'))
        }
      },
      type,
      quality
    )
  })

/** blob 转 File，方便复用下载与上传逻辑 */
export const blobToFile = (blob: Blob, name: string): File =>
  new File([blob], name, { type: blob.type || 'image/png' })

/** 缩放绘制到新的 canvas */
export const drawToCanvas = (
  image: HTMLImageElement,
  targetWidth: number,
  targetHeight: number
): HTMLCanvasElement => {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(targetWidth))
  canvas.height = Math.max(1, Math.round(targetHeight))
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  }
  return canvas
}

/** 按指定格式把图片转换成 File */
export const convertImageFile = async (
  src: string,
  fileName: string,
  type: string,
  quality: number,
  targetWidth: number
): Promise<File> => {
  const { image, width, height } = await loadImage(src)
  const finalWidth = targetWidth > 0 ? targetWidth : width
  const finalHeight = Math.max(1, Math.round((finalWidth / width) * height))
  const canvas = drawToCanvas(image, finalWidth, finalHeight)
  const blob = await canvasToBlob(canvas, type, quality)
  const suffix = type.split('/')[1].replace('jpeg', 'jpg')
  const baseName = fileName.replace(/\.[^.]+$/, '')
  return blobToFile(blob, `${baseName}.${suffix}`)
}

/** 按行/列平均切片 */
export const sliceCanvas = (
  image: HTMLImageElement,
  rows: number,
  cols: number
): HTMLCanvasElement[] => {
  const width = image.naturalWidth
  const height = image.naturalHeight
  const cellW = Math.floor(width / cols)
  const cellH = Math.floor(height / rows)
  const chunks: HTMLCanvasElement[] = []

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const canvas = document.createElement('canvas')
      canvas.width = cellW
      canvas.height = cellH
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.drawImage(image, c * cellW, r * cellH, cellW, cellH, 0, 0, cellW, cellH)
      }
      chunks.push(canvas)
    }
  }
  return chunks
}

/** 生成马赛克版本的 canvas（同一份图只算一次，后续按遮罩贴图） */
export const pixelateCanvas = (source: HTMLCanvasElement, blockSize: number): HTMLCanvasElement => {
  const small = document.createElement('canvas')
  small.width = Math.max(1, Math.ceil(source.width / blockSize))
  small.height = Math.max(1, Math.ceil(source.height / blockSize))
  const smallCtx = small.getContext('2d')
  if (smallCtx) {
    smallCtx.drawImage(source, 0, 0, small.width, small.height)
  }

  const result = document.createElement('canvas')
  result.width = source.width
  result.height = source.height
  const ctx = result.getContext('2d')
  if (ctx) {
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(small, 0, 0, result.width, result.height)
  }
  return result
}

/** dataURL 或纯 base64 转 blob */
export const base64ToBlob = (raw: string): Blob | null => {
  const input = raw.trim()
  if (!input) {
    return null
  }

  const matched = input.match(/^data:([^;]+);base64,(.*)$/s)
  const mime = matched ? matched[1] : 'image/png'
  const body = matched ? matched[2] : input

  try {
    const binary = atob(body.replace(/\s/g, ''))
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i)
    }
    return new Blob([bytes], { type: mime })
  } catch {
    return null
  }
}
