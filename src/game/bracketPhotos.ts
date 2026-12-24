import { medal } from '../art/medals.ts'
import { hasPhoto, itemNumber } from '../reference/collections.ts'
import { loadArticle } from '../reference/gallery.ts'
import { cards, portraitPath, previewSources } from './deck.ts'

const side = 192

function dataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

async function thumbnail(url: string, signal: AbortSignal) {
  const response = await fetch(url, {
    mode: 'cors',
    credentials: 'omit',
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
  })
  if (!response.ok) return
  const blob = await response.blob()
  if (!blob.size || !/^image\/(?:jpeg|png|webp|gif|avif)(?:;|$)/i.test(blob.type)) return
  const image = await createImageBitmap(blob, { resizeWidth: side, resizeQuality: 'high' })
  try {
    if (signal.aborted) return
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = side
    const context = canvas.getContext('2d')
    if (!context) return
    context.fillStyle = '#fff'
    context.fillRect(0, 0, side, side)
    const scale = side / Math.max(image.width, image.height)
    const width = image.width * scale
    const height = image.height * scale
    context.drawImage(image, (side - width) / 2, (side - height) / 2, width, height)
    return canvas.toDataURL('image/jpeg', 0.8)
  } finally {
    image.close()
  }
}

export async function bracketPhotos(
  pool: readonly string[],
  signal: AbortSignal,
  onProgress: () => void,
) {
  const photos = new Map<string, string>()
  const entrants = [...pool].sort((a, b) => itemNumber(a) - itemNumber(b)).values()
  const thumbnails = new Map<string, Promise<string | undefined>>()

  async function portrait(id: string) {
    if (!cards[id]?.franchise) {
      const response = await fetch(portraitPath(id), { signal })
      if (!response.ok) return
      const blob = await response.blob()
      return blob.type === 'image/jpeg' && blob.size ? dataUrl(blob) : undefined
    }

    if (!hasPhoto(id)) return medal(id)
    const article = await loadArticle(id)
    for (const url of previewSources(article, true)) {
      if (signal.aborted) return
      let task = thumbnails.get(url)
      if (!task) {
        task = thumbnail(url, signal).catch(() => undefined)
        thumbnails.set(url, task)
      }
      const photo = await task
      if (photo) return photo
    }
  }

  async function load() {
    for (const id of entrants) {
      if (signal.aborted) return
      try {
        const photo = await portrait(id)
        if (photo && !signal.aborted) photos.set(id, photo)
      } catch {
        if (signal.aborted) return
      } finally {
        if (!signal.aborted) onProgress()
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(pool.length, 10) }, load))
  return photos
}
