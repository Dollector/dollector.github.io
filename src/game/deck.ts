import { editions, photoSize } from '../reference/library.ts'
import { characters } from '../reference/search.ts'
import { shuffle, type Mode } from './engine.ts'

export { shuffle }

const colors = ['#ea6196', '#60a7cd', '#9b74d3', '#d79b51', '#d94a64', '#3ba797', '#98a3b8', '#ef997a']

const playable = editions.map((item, index) => ({
  ...item,
  color: colors[index % colors.length]!,
  characters: characters(item.name),
}))
type Card = (typeof playable)[number]
export const cards: Record<string, Card> = Object.fromEntries(playable.map((item) => [item.id, item]))
export const cardCount = playable.length
export const caption = (card: Card) => [card.line, card.year, card.variant].filter(Boolean).join(' · ')
export function imagePath(id: string, view = 0) {
  return photoSize(cards[id]!.photos[view]!, 480)
}

export function portraitPath(id: string) {
  return import.meta.env.BASE_URL.replace(/\/$/, '') + '/portraits/' + encodeURIComponent(id) + '.jpg'
}

export function largeImageSet(id: string) {
  return imagePath(id) + ' 1x, ' + photoSize(cards[id]!.photos[0], 960) + ' 2x'
}

const unique = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b, 'ru'))
export const lines = unique(playable.map((item) => item.line))
export const muses = unique(playable.flatMap((item) => item.characters))
export const archiveIds = playable.map((item) => item.id)

export function drawCoverIds(
  count: number,
  previous: readonly string[] = [],
  random = Math.random,
): string[] {
  if (!Number.isInteger(count) || count < 1) return []
  const dolls = playable.filter(({ line }) => line !== 'Create-a-Monster' && line !== 'Monster Maker')
  const order = shuffle(dolls, random)
  const recent = new Set(previous)
  const selected = new Set<string>()
  const names = new Set<string>()
  const photos = new Set<string>()

  function take(reuse: boolean, accept: (item: (typeof playable)[number]) => boolean) {
    for (const item of order) {
      if (selected.size === count) break
      if (recent.has(item.id) !== reuse || selected.has(item.id) || !accept(item)) continue
      selected.add(item.id)
      photos.add(item.photos[0]!)
      for (const name of item.characters) names.add(name)
    }
  }

  for (const reuse of [false, true]) {
    take(
      reuse,
      (item) => !photos.has(item.photos[0]!) && item.characters.every((name) => !names.has(name)),
    )
    take(reuse, (item) => !photos.has(item.photos[0]!))
    take(reuse, () => true)
  }
  return [...selected]
}

export function casePool(pool: string[], series: string[]): string[] {
  if (!series.length) return pool
  const selected = new Set(series)
  return pool.filter((id) => selected.has(cards[id]!.line))
}

export const boxes = [
  { generation: 'G1', hue: 0, color: '#e65b91' },
  { generation: 'G2', hue: -108, color: '#5bacc3' },
  { generation: 'G3', hue: -55, color: '#9a73e1' },
  { generation: 'Коллекционные', hue: 54, color: '#e6a14b' },
].map((box) => ({
  ...box,
  name: box.generation,
  pool: playable.filter((item) => item.generation === box.generation).map((item) => item.id),
}))

export const modes: Record<Mode, string> = { build: 'Собери коллекцию', cup: 'Чемпионат' }
export const tiers = ['Обычная', 'Необычная', 'Редкая', 'Эпическая', 'Легендарная', 'Мифическая']
export const sizes: Record<Mode, number[]> = { build: [48, 24, 12, 6], cup: [32, 16, 8, 4, 2] }
export type Filter = {
  series: string[]
  muses: string[]
  grouping: 'random' | 'series' | 'muse'
  size: number
}
export const baseFilter = (): Filter => ({ series: [], muses: [], grouping: 'random', size: 48 })

export function filterDeck(filter: Filter, source = playable) {
  const series = new Set(filter.series)
  const characters = new Set(filter.muses)
  return source.filter(
    (item) =>
      (!series.size || series.has(item.line)) &&
      (!characters.size || item.characters.some((name) => characters.has(name))),
  )
}

function sample(filter: Filter, size: number, random: () => number, source: typeof playable) {
  const shuffled = shuffle(filterDeck(filter, source), random)
  if (!size || size >= shuffled.length) return shuffled
  if (filter.series.length < 2) return shuffled.slice(0, size)
  const first = new Map<string, (typeof shuffled)[number]>()
  const rest = []
  for (const item of shuffled) {
    if (first.has(item.line)) rest.push(item)
    else first.set(item.line, item)
  }
  const included = shuffle([...first.values()], random).slice(0, size)
  return shuffle(included.concat(rest.slice(0, size - included.length)), random)
}

export function deal(filter: Filter, size = 0, random = Math.random, source = playable) {
  const list = sample(filter, size, random, source)
  const order: string[] = []
  if (filter.grouping === 'random') {
    const seen = new Set<string>()
    while (list.length) {
      if (order.length % 6 === 0) seen.clear()
      const index = list.findIndex((item) => item.characters.every((name) => !seen.has(name)))
      const next = list.splice(Math.max(0, index), 1)[0]!
      order.push(next.id)
      for (const name of next.characters) seen.add(name)
    }
    return order
  }

  const groups = new Map<string, string[]>()
  for (const item of list) {
    const character = item.characters.find((name) => filter.muses.includes(name)) ?? item.characters[0]!
    const key = filter.grouping === 'series' ? item.line : character
    const group = groups.get(key)
    if (group) group.push(item.id)
    else groups.set(key, [item.id])
  }
  const batches = shuffle([...groups.values()], random)
  while (batches.some((group) => group.length >= 6)) {
    for (const group of batches) if (group.length >= 6) order.push(...group.splice(0, 6))
  }
  return order.concat(...batches)
}

export function gamePool(filter: Filter, random = Math.random, source = playable) {
  if (!filter.size) return deal(filter, 0, random, source)
  if (filter.grouping === 'random' && filter.series.length < 2)
    return deal(filter, 0, random, source).slice(0, filter.size)
  return deal(filter, filter.size, random, source)
}
