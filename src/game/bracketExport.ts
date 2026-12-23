const maxEdge = 8192
const maxPixels = 12_000_000
const svgType = 'image/svg+xml;charset=utf-8'
type Format = 'png' | 'svg'

export function canSavePng(width: number, height: number): boolean {
  return (
    width >= 1 &&
    height >= 1 &&
    width <= maxEdge &&
    height <= maxEdge &&
    Math.ceil(width) * Math.ceil(height) <= maxPixels
  )
}

function download(blob: Blob, format: Format) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  try {
    link.href = url
    link.download = `dollector-cup.${format}`
    document.body.append(link)
    link.click()
  } finally {
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }
}

async function rasterize(root: Element, width: number, height: number): Promise<Blob> {
  root.setAttribute('width', String(width))
  root.setAttribute('height', String(height))
  const source = new Blob([new XMLSerializer().serializeToString(root)], { type: svgType })
  const canvas = document.createElement('canvas')
  const url = URL.createObjectURL(source)
  try {
    const image = new Image()
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = reject
      image.src = url
    })
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Холст недоступен')
    context.drawImage(image, 0, 0, width, height)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob?.size) throw new Error('Пустой PNG')
    return blob
  } finally {
    canvas.width = 1
    canvas.height = 1
    URL.revokeObjectURL(url)
  }
}

export async function saveBracket(
  svg: string,
  width: number,
  height: number,
  format: Format,
): Promise<void> {
  if (format === 'svg') {
    download(new Blob([svg], { type: svgType }), format)
    return
  }

  if (!canSavePng(width, height)) {
    throw new RangeError('Сетка слишком большая для PNG. Выбери SVG, чтобы текст остался чётким.')
  }

  const root = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement
  if (root.localName !== 'svg') throw new Error('Не удалось прочитать изображение сетки.')
  const scale = Math.min(2, maxEdge / width, maxEdge / height, Math.sqrt(maxPixels / (width * height)))
  for (const factor of new Set([scale, 1])) {
    let png: Blob
    try {
      png = await rasterize(root, Math.floor(width * factor), Math.floor(height * factor))
    } catch {
      continue
    }
    download(png, format)
    return
  }
  throw new Error('Не удалось создать PNG на этом устройстве. Сохрани сетку в SVG.')
}
