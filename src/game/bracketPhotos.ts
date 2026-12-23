import { portraitPath } from './deck'

function dataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export async function bracketPhotos(
  pool: readonly string[],
  signal: AbortSignal,
  onProgress: () => void,
) {
  const photos = new Map<string, string>()
  const entrants = pool.values()

  async function load() {
    for (const id of entrants) {
      if (signal.aborted) return
      try {
        const response = await fetch(portraitPath(id), { signal })
        if (!response.ok) continue
        const blob = await response.blob()
        if (blob.type === 'image/jpeg' && blob.size) photos.set(id, await dataUrl(blob))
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
