import {
  hasPhoto,
  productIndex,
  legacyNumber,
  itemNumber,
  itemId,
  numberWidth,
} from '../reference/collections.ts'
import { boxes, cards, casePool, brandNames, archiveIds, franchiseOf } from './deck.ts'
import { draw, drawEdition, seededRandom, tierWeights } from './engine.ts'
import { encodeCode, decodeCode, readSeries, writeSeries } from './codes.ts'
import { predictionCodesV1 } from './predictionCodes.ts'
import { rarityV2 } from './rarityV2.ts'
import { rarityOf } from '../reference/rarity.ts'
import { secureRandom } from './random.ts'

export const MAX_OPENINGS = 1024
export const MAX_BATCH = 10
export const CASE_VERSION = 5
function rarityV4(id: string) {
  return productIndex.get(id)?.[8] ?? rarityOf(id)
}
export const caseRarity = { 2: rarityV2, 3: rarityOf, 4: rarityV4, 5: rarityOf }
const markers = { 2: 7, 3: 6 }
const currentMarker = 30
const photosOnlyMarker = 31
const oldCases = [
  {
    name: 'Весь каталог',
    generation: 'Все поколения',
    hue: -161,
    color: '#58bba1',
    pool: predictionCodesV1,
  },
  ...boxes.slice(0, 4).map((box) => ({
    ...box,
    pool: predictionCodesV1.filter((id) => cards[id]?.generation === box.generation),
  })),
]
export const cases = [
  { ...oldCases[0]!, pool: predictionCodesV1.concat(archiveIds.filter((id) => !legacyNumber.has(id))) },
  ...oldCases.slice(1),
  ...boxes.slice(4),
  {
    name: 'Monster High',
    generation: 'Monster High',
    hue: 333,
    color: '#de488c',
    pool: predictionCodesV1,
  },
]
Object.freeze(cases[0]!.pool)
export function casesFor(version: BoxGame['version']) {
  return version >= 4 ? cases : oldCases
}
const lineIds = new Map<string, string>()
for (const id of archiveIds) if (!lineIds.has(cards[id]!.line)) lineIds.set(cards[id]!.line, id)

export type Opening = { box: number; id: string; tier: number }
export type BoxGame = {
  mode: 'cases'
  version: 1 | keyof typeof caseRarity
  seed: number
  first: number
  series: string[]
  franchises?: string[]
  photosOnly?: true
  history: Opening[]
  pity: number
  legacy?: true
}

export function newCases(
  series: string[] = [],
  first = 0,
  seed = crypto.getRandomValues(new Uint32Array(1))[0]!,
  version: BoxGame['version'] = CASE_VERSION,
  franchises: string[] = [],
  photosOnly = false,
): BoxGame {
  const list = casesFor(version)
  if (photosOnly && version < 4) throw new RangeError('Фильтр фотографий недоступен')
  if (
    version >= 4 &&
    (new Set(series).size !== series.length || series.some((line) => !lineIds.has(line)))
  )
    throw new RangeError('Неверные линейки')
  if (
    franchises.length &&
    (version < 4 ||
      new Set(franchises).size !== franchises.length ||
      franchises.some((name) => !brandNames.includes(name as (typeof brandNames)[number])))
  )
    throw new RangeError('Неверные франшизы')
  if (
    !Number.isInteger(first) ||
    !list[first] ||
    !casePool(list[first]!.pool, series, franchises, photosOnly).length
  )
    throw new RangeError('Нет выпусков')
  return {
    mode: 'cases',
    version,
    seed,
    first,
    series,
    ...(franchises.length ? { franchises } : {}),
    ...(photosOnly ? { photosOnly: true } : {}),
    history: [],
    pity: 0,
  }
}

export function picturedCases() {
  return newCases([], 0, undefined, CASE_VERSION, [], true)
}

function groupByTier(pool: string[], version: keyof typeof caseRarity) {
  const rarity = caseRarity[version]
  const groups = tierWeights.map(() => [] as string[])
  for (const id of pool) groups[rarity(id)]!.push(id)
  return groups
}

function editionWeights(version: keyof typeof caseRarity) {
  const catalog = groupByTier(version >= 4 ? archiveIds : predictionCodesV1, version)
  let previous = Infinity
  return tierWeights.map((weight, tier) => {
    const count = catalog[tier]!.length
    if (!count) return 0
    const base = weight / count
    previous = base < previous ? base : previous * 0.9
    return previous
  })
}

const perEdition = {
  2: editionWeights(2),
  3: editionWeights(3),
  4: editionWeights(4),
  5: editionWeights(5),
}

function normalize(weights: number[]) {
  const sum = weights.reduce((n, weight) => n + weight, 0)
  return weights.map((weight) => (sum ? weight / sum : 0))
}

function prepare(pool: string[], version: BoxGame['version']) {
  const groups = version === 1 ? tierWeights.map(() => pool) : groupByTier(pool, version)
  const weights = groups.map((group, tier) => {
    if (!group.length) return 0
    return version === 1 ? tierWeights[tier]! : group.length * perEdition[version][tier]!
  })
  const normal = normalize(weights)
  const rare = weights.map((weight, tier) => (tier < 2 ? 0 : weight))
  const guaranteed = rare.some(Boolean) ? normalize(rare) : null
  return { pool, groups, normal, guaranteed }
}

export function caseOdds(pool: string[], version: BoxGame['version'] = CASE_VERSION) {
  const { normal, guaranteed } = prepare(pool, version)
  return { normal, guaranteed }
}

export function nextPity(pity: number, tier: number) {
  return tier >= 2 ? 0 : Math.min(pity + 1, 9)
}

function pick(
  game: BoxGame,
  box: number,
  selection: ReturnType<typeof prepare>,
  seen: string[],
  random: () => number,
) {
  const { pool, groups, normal, guaranteed } = selection
  if (!pool.length) throw new RangeError('Нет выпусков')
  if (game.version === 1) {
    game.history.push({ box, ...draw(pool, seen, game.pity, random) })
  } else {
    const odds = game.pity >= 9 && guaranteed ? guaranteed : normal
    const ticket = random()
    let threshold = 0
    let tier = odds.findIndex((chance) => ticket < (threshold += chance))
    if (tier < 0) tier = odds.findLastIndex((chance) => chance > 0)
    const id = drawEdition(groups[tier]!, seen, random)
    game.history.push({ box, id, tier })
  }
  const reward = game.history.at(-1)!
  seen.push(reward.id)
  game.pity = nextPity(game.pity, reward.tier)
}

export function openBox(game: BoxGame, box: number, count = 1) {
  const chest = casesFor(game.version)[box]
  if (!Number.isInteger(box) || !chest) throw new RangeError('Неверная шкатулка')
  const limit = Math.min(MAX_BATCH, MAX_OPENINGS - game.history.length)
  if (!Number.isInteger(count) || count < 1 || count > limit)
    throw new RangeError('Неверное количество шкатулок')
  const next = { ...game, history: game.history.slice() }
  delete next.legacy
  const selection = prepare(
    casePool(chest.pool, game.series, game.franchises, game.photosOnly),
    game.version,
  )
  const seen = game.history.map((item) => item.id)
  for (let i = 0; i < count; i++) pick(next, box, selection, seen, secureRandom)
  return next
}

const positions = new Map(predictionCodesV1.map((id, i) => [id, i]))
const legacyMembership = oldCases.map((box) => new Set(box.pool))
const membership = cases.map((box) => new Set(box.pool))

function checkedHistory(run: BoxGame, count: number, next: (i: number) => Opening) {
  if (!Number.isInteger(count) || count < 1 || count > MAX_OPENINGS)
    throw new RangeError('Неверное число открытий')
  const allowed = new Set(run.series)
  const catalog = casesFor(run.version)
  const members = run.version >= 4 ? membership : legacyMembership
  const allowedBrands = new Set(run.franchises)
  const guarantees = new Map<number, boolean>()
  function guaranteed(box: number) {
    if (!guarantees.has(box))
      guarantees.set(
        box,
        prepare(casePool(catalog[box]!.pool, run.series, run.franchises, run.photosOnly), run.version)
          .guaranteed !== null,
      )
    return guarantees.get(box)
  }
  let pity = 0
  for (let i = 0; i < count; i++) {
    const { box, id, tier } = next(i)
    if (
      !Number.isInteger(box) ||
      !members[box]?.has(id) ||
      (run.photosOnly && !hasPhoto(id)) ||
      (allowedBrands.size && !allowedBrands.has(franchiseOf(cards[id]!))) ||
      (allowed.size && !allowed.has(cards[id]!.line)) ||
      !Number.isInteger(tier) ||
      tier < 0 ||
      tier >= tierWeights.length ||
      (run.version !== 1 && caseRarity[run.version](id) !== tier) ||
      (pity >= 9 && guaranteed(box) && tier < 2)
    )
      throw new RangeError('Неверная история открытий')
    pity = nextPity(pity, tier)
  }
  return pity
}

function historyCode(game: BoxGame) {
  return encodeCode('DL-X-', (out) => {
    out.put(game.version >= 4 ? 0 : game.version, 2)
    out.put(game.seed, 32)
    const wide = game.version >= 4
    if (game.version === 5) {
      out.put(currentMarker, 5)
      out.put(Number(!!game.photosOnly), 1)
    } else if (wide && game.photosOnly) out.put(photosOnlyMarker, 5)
    out.put(game.first, wide ? 5 : 3)
    if (wide) {
      out.put(game.franchises?.length ?? 0, 5)
      for (const name of game.franchises ?? [])
        out.put(brandNames.indexOf(name as (typeof brandNames)[number]), 5)
      out.put(game.series.length, 16)
      for (const line of game.series) out.put(itemNumber(lineIds.get(line)!), numberWidth)
    } else writeSeries(out, game.series)
    out.put(game.history.length, 11)
    if (!game.history.length) return
    const pity = checkedHistory(game, game.history.length, (i) => {
      const item = game.history[i]!
      out.put(item.box, wide ? 5 : 3)
      out.put(wide ? itemNumber(item.id) : positions.get(item.id)!, wide ? numberWidth : 10)
      if (game.version === 1) out.put(item.tier, 3)
      return item
    })
    if (pity !== game.pity) throw new RangeError('Неверный счётчик открытий')
  })
}

function readHistory(code: string) {
  return decodeCode('DL-X-', code, (bits) => {
    const marker = bits.take(2)
    if (marker !== 0 && marker !== 1 && marker !== 2 && marker !== 3) throw new RangeError()
    const wide = marker === 0
    const seed = bits.take(32)
    const header = bits.take(wide ? 5 : 3)
    const version = marker || (header === currentMarker ? 5 : 4)
    const photosOnly = version === 5 ? !!bits.take(1) : wide && header === photosOnlyMarker
    const first = version === 5 || photosOnly ? bits.take(5) : header
    const franchises = wide ? Array.from({ length: bits.take(5) }, () => brandNames[bits.take(5)]!) : []
    const series = wide
      ? Array.from({ length: bits.take(16) }, () => cards[itemId(bits.take(numberWidth))]!.line)
      : readSeries(bits)
    if (new Set(series).size !== series.length) throw new RangeError()
    const run = newCases(series, first, seed, version, franchises, photosOnly)
    const count = bits.take(11)
    if (wide && !count) return run
    run.pity = checkedHistory(run, count, () => {
      const box = bits.take(wide ? 5 : 3)
      const id = wide ? itemId(bits.take(numberWidth)) : predictionCodesV1[bits.take(10)]
      if (!id) throw new RangeError()
      const tier = version === 1 ? bits.take(3) : caseRarity[version](id)
      const item = { box, id, tier }
      run.history.push(item)
      return item
    })
    return run
  })
}

export function caseCode(game: BoxGame, replay = false) {
  if (game.version >= 4) return historyCode(replay ? game : { ...game, history: [], pity: 0 })
  if (replay && game.history.length && !game.legacy) return historyCode(game)
  return encodeCode('DL-B-', (out) => {
    out.put(game.seed, 32)
    if (game.version === 2 || game.version === 3) out.put(markers[game.version], 3)
    out.put(game.first, 3)
    writeSeries(out, game.series)
    const length = replay ? game.history.length : 0
    out.put(length, 11)
    if (length) for (const entry of game.history) out.put(entry.box, 3)
  })
}

export function readCases(code: string) {
  if (/^\s*DL-X-/i.test(code)) return readHistory(code)
  return decodeCode('DL-B-', code, (bits) => {
    const seed = bits.take(32)
    const marker = bits.take(3)
    const version = marker === markers[3] ? 3 : marker === markers[2] ? 2 : 1
    const first = version === 1 ? marker : bits.take(3)
    const run = newCases(readSeries(bits), first, seed, version)
    const count = bits.take(11)
    if (count > MAX_OPENINGS) throw new RangeError()
    if (!count) return run
    run.legacy = true
    const pools = oldCases.map((item) => prepare(casePool(item.pool, run.series), version))
    const seen: string[] = []
    for (let i = 0; i < count; i++) {
      const index = bits.take(3)
      if (!pools[index]) throw new RangeError()
      pick(run, index, pools[index]!, seen, seededRandom((seed + Math.imul(i, 0x9e3779b9)) >>> 0))
    }
    return run
  })
}
