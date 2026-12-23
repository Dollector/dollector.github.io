import { boxes, cards, casePool } from './deck.ts'
import { draw, drawEdition, seededRandom, tierWeights } from './engine.ts'
import { encodeCode, decodeCode, readSeries, writeSeries } from './codes.ts'
import { predictionCodesV1 } from './predictionCodes.ts'
import { rarityV2 } from './rarityV2.ts'
import { rarityOf } from '../reference/rarity.ts'

export const MAX_OPENINGS = 1024
export const MAX_BATCH = 10
export const CASE_VERSION = 3
export const caseRarity = { 2: rarityV2, 3: rarityOf }
const markers = { 2: 7, 3: 6 }
export const cases = [
  {
    name: 'Весь каталог',
    generation: 'Все поколения',
    hue: -161,
    color: '#58bba1',
    pool: predictionCodesV1,
  },
  ...boxes.map((box) => ({
    ...box,
    pool: predictionCodesV1.filter((id) => cards[id]?.generation === box.generation),
  })),
]
export type Opening = { box: number; id: string; tier: number }
export type BoxGame = {
  mode: 'cases'
  version: 1 | keyof typeof caseRarity
  seed: number
  first: number
  series: string[]
  history: Opening[]
  pity: number
}

export function newCases(
  series: string[] = [],
  first = 0,
  seed = crypto.getRandomValues(new Uint32Array(1))[0]!,
  version: BoxGame['version'] = CASE_VERSION,
): BoxGame {
  if (!cases[first] || !casePool(cases[first]!.pool, series).length) throw new RangeError('Нет выпусков')
  return { mode: 'cases', version, seed, first, series, history: [], pity: 0 }
}

function groupByTier(pool: string[], version: keyof typeof caseRarity) {
  const rarity = caseRarity[version]
  const groups = tierWeights.map(() => [] as string[])
  for (const id of pool) groups[rarity(id)]!.push(id)
  return groups
}

function editionWeights(version: keyof typeof caseRarity) {
  const catalog = groupByTier(predictionCodesV1, version)
  let previous = Infinity
  return tierWeights.map((weight, tier) => {
    const count = catalog[tier]!.length
    if (!count) return 0
    const base = weight / count
    previous = base < previous ? base : previous * 0.9
    return previous
  })
}

const perEdition = { 2: editionWeights(2), 3: editionWeights(3) }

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

function pick(game: BoxGame, box: number, selection: ReturnType<typeof prepare>, seen: string[]) {
  const random = seededRandom((game.seed + Math.imul(game.history.length, 0x9e3779b9)) >>> 0)
  const { pool, groups, normal, guaranteed } = selection
  if (!pool.length) throw new RangeError('Нет выпусков')
  if (game.version === 1) {
    game.history.push({ box, ...draw(pool, seen, game.pity, random) })
  } else {
    const odds = game.pity >= 9 && guaranteed ? guaranteed : normal
    const ticket = random()
    let threshold = 0
    const tier = odds.findIndex((chance) => ticket < (threshold += chance))
    const id = drawEdition(groups[tier]!, seen, random)
    game.history.push({ box, id, tier })
  }
  const reward = game.history.at(-1)!
  seen.push(reward.id)
  game.pity = nextPity(game.pity, reward.tier)
}

export function openBox(game: BoxGame, box: number, count = 1) {
  const chest = cases[box]
  if (!Number.isInteger(box) || !chest) throw new RangeError('Неверная шкатулка')
  const limit = Math.min(MAX_BATCH, MAX_OPENINGS - game.history.length)
  if (!Number.isInteger(count) || count < 1 || count > limit)
    throw new RangeError('Неверное количество шкатулок')
  const next = { ...game, history: game.history.slice() }
  const selection = prepare(casePool(chest.pool, game.series), game.version)
  const seen = game.history.map((item) => item.id)
  for (let i = 0; i < count; i++) pick(next, box, selection, seen)
  return next
}

export function caseCode(game: BoxGame, replay = false) {
  return encodeCode('DL-B-', (out) => {
    out.put(game.seed, 32)
    if (game.version !== 1) out.put(markers[game.version], 3)
    out.put(game.first, 3)
    writeSeries(out, game.series)
    const length = replay ? game.history.length : 0
    out.put(length, 11)
    if (length) for (const entry of game.history) out.put(entry.box, 3)
  })
}

export function readCases(code: string) {
  return decodeCode('DL-B-', code, (bits) => {
    const seed = bits.take(32)
    const marker = bits.take(3)
    const version = marker === markers[3] ? 3 : marker === markers[2] ? 2 : 1
    const first = version === 1 ? marker : bits.take(3)
    const run = newCases(readSeries(bits), first, seed, version)
    const count = bits.take(11)
    if (count > MAX_OPENINGS) throw new RangeError()
    const pools = cases.map((item) => prepare(casePool(item.pool, run.series), version))
    const seen: string[] = []
    for (let i = 0; i < count; i++) {
      const index = bits.take(3)
      if (!pools[index]) throw new RangeError()
      pick(run, index, pools[index]!, seen)
    }
    return run
  })
}
