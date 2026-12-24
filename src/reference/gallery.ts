import { ref, shallowRef, watch } from 'vue'
import { brandCode } from './collections.ts'
import { articles, type Article } from './library.ts'

type Entry = [url: string, photos: string[], detail: string, sources: string[], evidence?: string]
type Chunk = Record<string, Entry>
const chunks = new Map<string, Chunk>()
const pending = new Map<string, Promise<Chunk>>()

async function loadChunk(key: string) {
  const cached = chunks.get(key)
  if (cached) return cached
  const current = pending.get(key)
  if (current) return current

  const base = (import.meta.env?.BASE_URL ?? '/').replace(/\/$/, '')
  const task = fetch(base + '/records/' + key + '.json').then(async (response) => {
    if (!response.ok) throw new RangeError('Не удалось загрузить каталог')
    return (await response.json()) as Chunk
  })
  pending.set(key, task)
  try {
    const data = await task
    chunks.set(key, data)
    if (chunks.size > 48) chunks.delete(chunks.keys().next().value!)
    return data
  } finally {
    pending.delete(key)
  }
}

export async function loadArticle(id: string): Promise<Article> {
  const item = articles.get(id)
  if (!item) throw new RangeError('Неизвестный выпуск')
  if (!item.franchise) return item
  const key = brandCode(id) + '/' + Math.floor((Number(id.split('-')[1]) - 1) / 256)
  const row = (await loadChunk(key))[id]
  if (!Array.isArray(row?.[1])) {
    chunks.delete(key)
    throw new RangeError('Выпуск не найден')
  }
  const [url, photos, detail, sources, evidence] = row
  return { ...item, url, photos, detail, sources, evidence }
}

export function useArticle(id: () => string) {
  const active = shallowRef<Article>()
  const failed = ref(false)
  const retry = ref(0)
  watch(
    [id, retry],
    ([value], _, cleanup) => {
      const article = articles.get(value)
      failed.value = false
      if (!article?.franchise) {
        active.value = article
        return
      }
      active.value = undefined
      if (import.meta.env?.SSR) return
      let abandoned = false
      cleanup(() => {
        abandoned = true
      })
      loadArticle(value)
        .then((item) => {
          if (!abandoned) active.value = item
        })
        .catch(() => {
          if (!abandoned) failed.value = true
        })
    },
    { immediate: true },
  )
  return { active, failed, retry }
}
