import { editions, photoSize, type Article } from '../reference/library.ts'
import { characters } from '../reference/search.ts'
import { shuffle, type Mode } from './engine.ts'

import {
  brandCode,
  brands,
  brandCodes,
  colors as brandColors,
  hasPhoto,
  lineTitle,
  productsByBrand,
} from '../reference/collections.ts'

export { shuffle }

const colors = ['#ea6196', '#60a7cd', '#9b74d3', '#d79b51', '#d94a64', '#3ba797', '#98a3b8', '#ef997a']

type Card = Article & { color: string; characters: string[] }
const playable: Card[] = editions.map((item, index) => {
  const { id, franchise } = item
  if (!franchise)
    return { ...item, color: colors[index % colors.length]!, characters: characters(item.name) }
  return {
    ...item,
    line: lineTitle(franchise, item.line),
    color: brandColors[brandCodes.indexOf(brandCode(id))]!,
    characters: [franchise],
  }
})
export const cards: Record<string, Card> = Object.fromEntries(playable.map((item) => [item.id, item]))
export const cardCount = playable.length
export const caption = (card: Article) =>
  [card.franchise ? card.line.replace(card.franchise + ' · ', '') : card.line, card.year, card.variant]
    .filter(Boolean)
    .join(' · ')
export function imagePath(item: string | Article, view = 0, width = 480) {
  const article = typeof item === 'string' ? cards[item] : item
  const src = article?.photos[view]
  return src ? photoSize(src, width) : undefined
}

export function portraitPath(id: string) {
  return (
    (import.meta.env?.BASE_URL ?? '/').replace(/\/$/, '') +
    '/portraits/' +
    encodeURIComponent(id) +
    '.jpg'
  )
}

export function previewSources(item: Article, portrait = false) {
  const sources = new Set<string>()
  if (portrait && !item.franchise) sources.add(portraitPath(item.id))
  for (const photo of item.photos.slice(0, 3)) {
    sources.add(photoSize(photo, portrait ? 192 : 480))
    sources.add(photo)
  }
  if (!portrait && !item.franchise) sources.add(portraitPath(item.id))
  return [...sources]
}

export function largeImageSet(item: Article) {
  const normal = imagePath(item)
  const large = imagePath(item, 0, 960)
  return normal && large && normal !== large ? normal + ' 1x, ' + large + ' 2x' : undefined
}

const unique = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b, 'ru'))
export const lines = unique(playable.map((item) => item.line))
export const muses = unique(playable.flatMap((item) => item.characters))
export const archiveIds = playable.map((item) => item.id)
export const franchiseOf = (card: Article) => card.franchise ?? brands.MH
export const brandNames = brandCodes.map((key) => brands[key])
export const lineOptions = (selected: string[], photosOnly = false) => {
  if (!selected.length && !photosOnly) return lines
  return unique(
    playable
      .filter(
        (item) =>
          (!photosOnly || hasPhoto(item.id)) &&
          (!selected.length || selected.includes(franchiseOf(item))),
      )
      .map((item) => item.line),
  )
}
export const namesFor = (selected: string[]) =>
  selected.length
    ? unique(
        playable
          .filter((item) => selected.includes(franchiseOf(item)))
          .flatMap((item) => item.characters),
      )
    : muses

export function drawCoverIds(
  count: number,
  previous: readonly string[] = [],
  random = Math.random,
): string[] {
  if (!Number.isInteger(count) || count < 1) return []
  const dolls = playable.filter(
    ({ line, franchise }) => !franchise && line !== 'Create-a-Monster' && line !== 'Monster Maker',
  )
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

const caseLines = new WeakMap<string[], Map<string, string[]>>()

export function casePool(
  pool: string[],
  series: string[],
  franchises: string[] = [],
  photosOnly = false,
): string[] {
  if (photosOnly) return casePool(pool, series, franchises).filter(hasPhoto)
  if (!series.length && !franchises.length) return pool
  if (
    series.length === 1 &&
    (pool === archiveIds || Object.isFrozen(pool) || boxes.some((box) => box.pool === pool))
  ) {
    let index = caseLines.get(pool)
    if (!index) {
      index = new Map()
      for (const id of pool) {
        const line = cards[id]!.line
        const group = index.get(line)
        if (group) group.push(id)
        else index.set(line, [id])
      }
      caseLines.set(pool, index)
    }
    const matches = index.get(series[0]!) ?? []
    return franchises.length
      ? matches.filter((id) => franchises.includes(franchiseOf(cards[id]!)))
      : matches.slice()
  }
  const selected = new Set(series)
  return pool.filter(
    (id) =>
      (!selected.size || selected.has(cards[id]!.line)) &&
      (!franchises.length || franchises.includes(franchiseOf(cards[id]!))),
  )
}

export const boxes = [
  { generation: 'G1', hue: 0, color: '#e65b91' },
  { generation: 'G2', hue: -108, color: '#5bacc3' },
  { generation: 'G3', hue: -55, color: '#9a73e1' },
  { generation: 'Коллекционные', hue: 54, color: '#e6a14b' },
].map((box) => ({
  ...box,
  name: box.generation,
  pool: playable
    .filter((item) => !item.franchise && item.generation === box.generation)
    .map((item) => item.id),
}))
boxes.push(
  ...brandCodes.slice(1).map((key, i) => ({
    name: brands[key],
    generation: brands[key],
    hue: (i + 1) * 137.508,
    color: brandColors[i + 1]!,
    pool: productsByBrand.get(key)!,
  })),
)

export const modes: Record<Mode, string> = { build: 'Собери коллекцию', cup: 'Чемпионат' }
export const tiers = ['Обычная', 'Необычная', 'Редкая', 'Эпическая', 'Легендарная', 'Мифическая']
export const sizes: Record<Mode, number[]> = { build: [48, 24, 12, 6], cup: [32, 16, 8, 4, 2] }
export type Filter = {
  photosOnly?: boolean
  franchises?: string[]
  series: string[]
  muses: string[]
  grouping: 'random' | 'series' | 'muse'
  size: number
}
export const baseFilter = (): Filter => ({ series: [], muses: [], grouping: 'random', size: 48 })

export const picturedFilter = (): Filter => ({ ...baseFilter(), photosOnly: true })

export function filterDeck(filter: Filter, source = playable) {
  const series = new Set(filter.series)
  const characters = new Set(filter.muses)
  return source.filter(
    (item) =>
      (!filter.photosOnly || hasPhoto(item.id)) &&
      (!filter.franchises?.length || filter.franchises.includes(franchiseOf(item))) &&
      (!series.size || series.has(item.line)) &&
      (!characters.size || item.characters.some((name) => characters.has(name))),
  )
}

function sample(filter: Filter, size: number, random: () => number, source: typeof playable) {
  const shuffled = shuffle(filterDeck(filter, source), random)
  if (!size || size >= shuffled.length) return shuffled
  const mixBrands = filter.series.length < 2 && (filter.franchises?.length ?? 0) > 1
  if (filter.series.length < 2 && !mixBrands) return shuffled.slice(0, size)
  const first = new Map<string, (typeof shuffled)[number]>()
  const rest = []
  for (const item of shuffled) {
    const key = mixBrands ? franchiseOf(item) : item.line
    if (first.has(key)) rest.push(item)
    else first.set(key, item)
  }
  const included = shuffle([...first.values()], random).slice(0, size)
  return shuffle(included.concat(rest.slice(0, size - included.length)), random)
}

export function deal(filter: Filter, size = 0, random = Math.random, source = playable) {
  const list = sample(filter, size, random, source)
  const order: string[] = []
  if (filter.grouping === 'random') {
    const groups = new Map<string | number, number[]>()
    for (let i = list.length - 1; i >= 0; i--) {
      const names = list[i]!.characters
      const key = names.length === 1 ? names[0]! : i
      const positions = groups.get(key)
      if (positions) positions.push(i)
      else groups.set(key, [i])
    }
    const first = (positions: number[]) => positions[positions.length - 1]!
    const pending = [...groups.values()].sort((a, b) => first(a) - first(b))
    const seen = new Set<string>()
    const available = (name: string) => !seen.has(name)
    const eligible = (positions: number[]) => list[first(positions)]!.characters.every(available)
    while (pending.length) {
      if (order.length % 6 === 0) seen.clear()
      const index = Math.max(0, pending.findIndex(eligible))
      const positions = pending.splice(index, 1)[0]!
      const next = list[positions.pop()!]!
      order.push(next.id)
      for (const name of next.characters) seen.add(name)
      if (!positions.length) continue
      let low = index
      let high = pending.length
      while (low < high) {
        const mid = (low + high) >>> 1
        if (first(pending[mid]!) < first(positions)) low = mid + 1
        else high = mid
      }
      pending.splice(low, 0, positions)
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
  let active = batches.filter((group) => group.length >= 6)
  for (let offset = 0; active.length; offset += 6) {
    for (const group of active) order.push(...group.slice(offset, offset + 6))
    active = active.filter((group) => group.length >= offset + 12)
  }
  for (const group of batches) order.push(...group.slice(group.length - (group.length % 6)))
  return order
}

export function gamePool(filter: Filter, random = Math.random, source = playable) {
  if (!filter.size) return deal(filter, 0, random, source)
  if (
    filter.grouping === 'random' &&
    filter.series.length < 2 &&
    !filter.franchises?.length &&
    source.length <= 1024
  )
    return deal(filter, 0, random, source).slice(0, filter.size)
  return deal(filter, filter.size, random, source)
}
