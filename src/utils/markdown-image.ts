/**
 * 把 Markdown 渲染成一张图片（纯 canvas 绘制，无第三方依赖）
 * 支持：标题、段落、粗体/斜体/行内代码/链接、无序与有序列表、引用、代码块、分割线、图片
 */

export interface MdPalette {
  bg?: string
  text?: string
  muted?: string
  codeBg?: string
  codeText?: string
  border?: string
  link?: string
  quote?: string
}

export interface MdBackgroundImage {
  image: HTMLImageElement
  opacity: number
  fit: 'cover' | 'contain'
}

export interface MdRenderOptions {
  theme: 'light' | 'dark'
  width: number
  fontSize: number
  padding: number
  scale: number
  palette?: MdPalette
  backgroundImage?: MdBackgroundImage | null
  fontFamily?: string
}

interface Run {
  text: string
  bold?: boolean
  italic?: boolean
  code?: boolean
  link?: boolean
}

interface Block {
  type: 'heading' | 'paragraph' | 'quote' | 'list' | 'code' | 'hr' | 'image'
  level?: number
  ordered?: boolean
  index?: number
  runs?: Run[]
  lines?: string[]
  url?: string
  alt?: string
  image?: HTMLImageElement | null
}

const THEMES = {
  light: {
    bg: '#ffffff',
    text: '#23272f',
    muted: '#6b7280',
    codeBg: '#f5f7fa',
    codeText: '#334155',
    border: '#e5e8ef',
    link: '#4975c6',
    quote: '#4975c6'
  },
  dark: {
    bg: '#16181d',
    text: '#e7e9ee',
    muted: '#98a1ad',
    codeBg: '#1f232b',
    codeText: '#cfd6e0',
    border: '#2b3039',
    link: '#7ea6e6',
    quote: '#7ea6e6'
  }
}

/** 取某个主题的默认配色，供界面回填颜色选择器 */
export const mdPaletteOf = (theme: 'light' | 'dark'): MdPalette => ({ ...THEMES[theme] })

const FONT_FAMILY =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif'
const MONO_FAMILY = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Courier New", monospace'

/** 可供界面选择的字体族 */
export const MD_FONT_PRESETS = [
  { key: 'system', value: FONT_FAMILY },
  { key: 'sans', value: '"Microsoft YaHei", "PingFang SC", "Hiragino Sans GB", sans-serif' },
  { key: 'serif', value: '"Songti SC", SimSun, Georgia, "Times New Roman", serif' },
  { key: 'round', value: '"Yuanti SC", "PingFang SC", "Microsoft YaHei", sans-serif' },
  { key: 'mono', value: MONO_FAMILY }
]

let activeFamily = FONT_FAMILY

const roundRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  if (typeof (ctx as any).roundRect === 'function') {
    ;(ctx as any).roundRect(x, y, w, h, radius)
    return
  }
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

const parseInline = (text: string): Run[] => {
  const runs: Run[] = []
  const pattern = /(\*\*[^*]+\*\*)|(`[^`]+`)|(\*[^*]+\*)|(_[^_]+_)|(\[[^\]]+\]\([^)]+\))/g
  let lastIndex = 0
  let match = pattern.exec(text)

  while (match) {
    if (match.index > lastIndex) {
      runs.push({ text: text.slice(lastIndex, match.index) })
    }
    const token = match[0]
    if (token.startsWith('**')) {
      runs.push({ text: token.slice(2, -2), bold: true })
    } else if (token.startsWith('`')) {
      runs.push({ text: token.slice(1, -1), code: true })
    } else if (token.startsWith('*')) {
      runs.push({ text: token.slice(1, -1), italic: true })
    } else if (token.startsWith('_')) {
      runs.push({ text: token.slice(1, -1), italic: true })
    } else if (token.startsWith('[')) {
      const label = token.slice(1, token.indexOf(']'))
      runs.push({ text: label, link: true })
    }
    lastIndex = match.index + token.length
    match = pattern.exec(text)
  }

  if (lastIndex < text.length) {
    runs.push({ text: text.slice(lastIndex) })
  }
  return runs.length ? runs : [{ text }]
}

const parseMarkdown = (markdown: string): Block[] => {
  const blocks: Block[] = []
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    if (trimmed.startsWith('```')) {
      const codeLines: string[] = []
      i += 1
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i])
        i += 1
      }
      i += 1
      blocks.push({ type: 'code', lines: codeLines })
      // eslint-disable-next-line no-continue
      continue
    }

    if (!trimmed) {
      i += 1
      // eslint-disable-next-line no-continue
      continue
    }

    if (/^([-*_])\1{2,}$/.test(trimmed)) {
      blocks.push({ type: 'hr' })
      i += 1
      // eslint-disable-next-line no-continue
      continue
    }

    const heading = trimmed.match(/^(#{1,6})\s+(.*)$/)
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1].length, runs: parseInline(heading[2]) })
      i += 1
      // eslint-disable-next-line no-continue
      continue
    }

    const imageOnly = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/)
    if (imageOnly) {
      blocks.push({ type: 'image', alt: imageOnly[1], url: imageOnly[2], image: null })
      i += 1
      // eslint-disable-next-line no-continue
      continue
    }

    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''))
        i += 1
      }
      blocks.push({ type: 'quote', runs: parseInline(quoteLines.join(' ')) })
      // eslint-disable-next-line no-continue
      continue
    }

    const ulMatch = trimmed.match(/^[-*+]\s+(.*)$/)
    const olMatch = trimmed.match(/^(\d+)[.)]\s+(.*)$/)
    if (ulMatch || olMatch) {
      while (i < lines.length) {
        const current = lines[i].trim()
        const itemUl = current.match(/^[-*+]\s+(.*)$/)
        const itemOl = current.match(/^(\d+)[.)]\s+(.*)$/)
        if (!itemUl && !itemOl) {
          break
        }
        blocks.push({
          type: 'list',
          ordered: Boolean(itemOl),
          index: itemOl ? Number(itemOl[1]) : 0,
          runs: parseInline(itemOl ? itemOl[2] : (itemUl as RegExpMatchArray)[1])
        })
        i += 1
      }
      // eslint-disable-next-line no-continue
      continue
    }

    const paragraph: string[] = [trimmed]
    i += 1
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,6}\s|>|\s*[-*+]\s|\s*\d+[.)]\s|```)/.test(lines[i].trim())
    ) {
      paragraph.push(lines[i].trim())
      i += 1
    }
    blocks.push({ type: 'paragraph', runs: parseInline(paragraph.join(' ')) })
  }

  return blocks
}

const fontOf = (size: number, run?: Run): string => {
  const weight = run?.bold ? 600 : 400
  const style = run?.italic ? 'italic ' : ''
  const family = run?.code ? MONO_FAMILY : activeFamily
  return `${style}${weight} ${size}px ${family}`
}

interface DrawLine {
  runs: { text: string; run: Run }[]
  width: number
}

const wrapRuns = (
  ctx: CanvasRenderingContext2D,
  runs: Run[],
  maxWidth: number,
  size: number
): DrawLine[] => {
  const lines: DrawLine[] = []
  let currentLine: DrawLine = { runs: [], width: 0 }

  const pushChar = (char: string, run: Run) => {
    ctx.font = fontOf(size, run)
    const charWidth = ctx.measureText(char).width
    if (currentLine.width + charWidth > maxWidth && currentLine.width > 0) {
      lines.push(currentLine)
      currentLine = { runs: [], width: 0 }
    }
    const last = currentLine.runs[currentLine.runs.length - 1]
    if (last && last.run === run) {
      last.text += char
    } else {
      currentLine.runs.push({ text: char, run })
    }
    currentLine.width += charWidth
  }

  runs.forEach((run) => {
    Array.from(run.text).forEach((char) => pushChar(char, run))
  })

  if (currentLine.width > 0 || !lines.length) {
    lines.push(currentLine)
  }
  return lines
}

const headingSize = (base: number, level: number) => {
  switch (level) {
    case 1:
      return Math.round(base * 1.85)
    case 2:
      return Math.round(base * 1.5)
    case 3:
      return Math.round(base * 1.26)
    case 4:
      return Math.round(base * 1.12)
    default:
      return base
  }
}

const gapOf = (base: number, index: number) => (index === 0 ? 0 : Math.round(base * 0.55))

const lineHeightOf = (size: number, isHeading: boolean) =>
  Math.round(size * (isHeading ? 1.5 : 1.72))

const preloadImages = async (blocks: Block[]) => {
  // eslint-disable-next-line no-restricted-syntax
  for (const block of blocks) {
    if (block.type === 'image' && block.url) {
      // eslint-disable-next-line no-await-in-loop
      block.image = await new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.onload = () => resolve(img)
        img.onerror = () => resolve(null)
        img.src = block.url as string
        setTimeout(() => resolve(null), 6000)
      })
    }
  }
}

export const renderMarkdownToCanvas = async (
  markdown: string,
  options: MdRenderOptions
): Promise<HTMLCanvasElement> => {
  const theme = { ...THEMES[options.theme], ...(options.palette || {}) }
  activeFamily = options.fontFamily || FONT_FAMILY
  const base = options.fontSize
  const { padding } = options
  const contentWidth = options.width - padding * 2
  const blocks = parseMarkdown(markdown)

  await preloadImages(blocks)

  const measureCanvas = document.createElement('canvas')
  const mctx = measureCanvas.getContext('2d')
  if (!mctx) {
    throw new Error('canvas 2d context unavailable')
  }

  const codeSize = Math.round(base * 0.92)
  const codeLineHeight = Math.round(codeSize * 1.65)
  const codePadding = Math.round(base * 0.4)

  const blockHeight = (block: Block): number => {
    if (block.type === 'hr') {
      return Math.round(base * 0.6) + 1 + Math.round(base * 0.9)
    }
    if (block.type === 'code') {
      const count = (block.lines || []).length
      return count * codeLineHeight + codePadding * 2
    }
    if (block.type === 'image') {
      if (!block.image) {
        return Math.round(base * 5) + Math.round(base * 0.3)
      }
      const ratio = Math.min(1, contentWidth / block.image.naturalWidth)
      return Math.round(block.image.naturalHeight * ratio) + Math.round(base * 0.3)
    }
    const isHeading = block.type === 'heading'
    const size = isHeading ? headingSize(base, block.level || 1) : base
    let indent = 0
    if (block.type === 'quote') {
      indent = 18
    } else if (block.type === 'list') {
      indent = 22
    }
    const lines = wrapRuns(mctx, block.runs || [], contentWidth - indent, size)
    return lines.length * lineHeightOf(size, isHeading) + (isHeading ? Math.round(base * 0.75) : 0)
  }

  let totalHeight = padding * 2
  blocks.forEach((block, index) => {
    totalHeight += gapOf(base, index) + blockHeight(block)
  })
  totalHeight = Math.max(Math.round(base * 6), totalHeight)

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(options.width * options.scale)
  canvas.height = Math.round(totalHeight * options.scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return canvas
  }
  ctx.scale(options.scale, options.scale)

  ctx.fillStyle = theme.bg
  ctx.fillRect(0, 0, options.width, totalHeight)

  const bgImage = options.backgroundImage?.image
  if (bgImage && bgImage.naturalWidth && bgImage.naturalHeight) {
    const fit = options.backgroundImage?.fit || 'cover'
    const fitScale =
      fit === 'cover'
        ? Math.max(options.width / bgImage.naturalWidth, totalHeight / bgImage.naturalHeight)
        : Math.min(options.width / bgImage.naturalWidth, totalHeight / bgImage.naturalHeight)
    const drawW = bgImage.naturalWidth * fitScale
    const drawH = bgImage.naturalHeight * fitScale

    ctx.save()
    ctx.globalAlpha = Math.min(1, Math.max(0, options.backgroundImage?.opacity ?? 0.2))
    ctx.drawImage(bgImage, (options.width - drawW) / 2, (totalHeight - drawH) / 2, drawW, drawH)
    ctx.restore()
  }

  let cursorY = padding

  blocks.forEach((block, index) => {
    if (block.type === 'hr') {
      cursorY += Math.round(base * 0.6)
      ctx.strokeStyle = theme.border
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(padding, cursorY + 0.5)
      ctx.lineTo(options.width - padding, cursorY + 0.5)
      ctx.stroke()
      cursorY += 1 + Math.round(base * 0.9)
      return
    }

    cursorY += gapOf(base, index)

    if (block.type === 'code') {
      const codeLines = block.lines || []
      const boxHeight = codeLines.length * codeLineHeight + codePadding * 2
      ctx.fillStyle = theme.codeBg
      roundRect(ctx, padding, cursorY, contentWidth, boxHeight, 10)
      ctx.fill()

      ctx.textBaseline = 'middle'
      ctx.font = fontOf(codeSize)
      ctx.fillStyle = theme.codeText
      codeLines.forEach((codeLine, lineIndex) => {
        ctx.fillText(
          codeLine,
          padding + 12,
          cursorY + codePadding + lineIndex * codeLineHeight + codeLineHeight / 2
        )
      })
      cursorY += boxHeight
      return
    }

    if (block.type === 'image') {
      if (block.image) {
        const ratio = Math.min(1, contentWidth / block.image.naturalWidth)
        const drawW = Math.round(block.image.naturalWidth * ratio)
        const drawH = Math.round(block.image.naturalHeight * ratio)
        ctx.drawImage(block.image, padding, cursorY, drawW, drawH)
        cursorY += drawH + Math.round(base * 0.3)
      } else {
        const boxH = Math.round(base * 5)
        ctx.fillStyle = theme.codeBg
        roundRect(ctx, padding, cursorY, contentWidth, boxH, 10)
        ctx.fill()
        ctx.fillStyle = theme.muted
        ctx.font = fontOf(Math.round(base * 0.9))
        ctx.textBaseline = 'middle'
        ctx.fillText(block.alt || 'image', padding + 16, cursorY + boxH / 2)
        cursorY += boxH + Math.round(base * 0.3)
      }
      return
    }

    const isHeading = block.type === 'heading'
    const size = isHeading ? headingSize(base, block.level || 1) : base
    const lineHeight = lineHeightOf(size, isHeading)
    let indent = 0
    if (block.type === 'quote') {
      indent = 18
    } else if (block.type === 'list') {
      indent = 22
    }
    const runs = (block.runs || []).map((run) => (isHeading ? { ...run, bold: true } : run))
    const lines = wrapRuns(ctx, runs, contentWidth - indent, size)

    if (isHeading) {
      cursorY += Math.round(base * 0.5)
    }

    lines.forEach((line, lineIndex) => {
      if (block.type === 'quote') {
        ctx.fillStyle = theme.quote
        roundRect(ctx, padding, cursorY + 2, 3, lineHeight - 4, 2)
        ctx.fill()
      }

      if (lineIndex === 0 && block.type === 'list') {
        ctx.font = fontOf(size)
        ctx.fillStyle = theme.muted
        ctx.textBaseline = 'middle'
        const bullet = block.ordered ? `${block.index}.` : '•'
        ctx.fillText(bullet, padding + 4, cursorY + lineHeight / 2)
      }

      ctx.textBaseline = 'middle'
      let offsetX = padding + indent

      line.runs.forEach((segment) => {
        ctx.font = fontOf(size, segment.run)
        const textWidth = ctx.measureText(segment.text).width
        if (segment.run.code) {
          ctx.fillStyle = theme.codeBg
          roundRect(
            ctx,
            offsetX - 3,
            cursorY + lineHeight / 2 - size * 0.72,
            textWidth + 6,
            size * 1.44,
            4
          )
          ctx.fill()
        }
        if (segment.run.code) {
          ctx.fillStyle = theme.codeText
        } else if (segment.run.link) {
          ctx.fillStyle = theme.link
        } else {
          ctx.fillStyle = theme.text
        }
        ctx.fillText(segment.text, offsetX, cursorY + lineHeight / 2)
        offsetX += textWidth
      })

      cursorY += lineHeight
    })

    if (isHeading) {
      cursorY += Math.round(base * 0.25)
    }
  })

  return canvas
}
