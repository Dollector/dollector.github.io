import type { Filter } from './deck.ts'

export type Mode = 'build' | 'cup'

export type Match = {
  ids: string[]
  take: number
  label: string
}

export type Game = {
  mode: Mode
  seed?: number
  filter?: Filter
  pool: string[]
  current: Match | null
  step: number
  total: number
  collected: string[]
  winner: string | null
  history: { ids: string[]; picks: string[] }[]
  pending: string[]
}

function validatePool(ids: string[]) {
  const distinct = new Set(ids)
  if (
    !ids.length ||
    distinct.size !== ids.length ||
    [...distinct].some((id) => typeof id !== 'string' || !id)
  ) {
    throw new RangeError('В подборке нужны разные выпуски')
  }
}

export function collectionRounds(size: number): number {
  return Math.ceil(size / 6)
}

export function batchSize(size: number, index: number) {
  const remaining = size - index * 6
  if (remaining === 7) return 4
  if (remaining === 1) return 3
  return Math.min(6, remaining)
}

export function cupStage(entrants: number, remaining: number) {
  if (
    !Number.isSafeInteger(entrants) ||
    !Number.isSafeInteger(remaining) ||
    remaining < 2 ||
    remaining > entrants
  )
    throw new RangeError('Неверное число участников чемпионата')
  const total = Math.ceil(Math.log2(entrants))
  const round = Math.ceil(Math.log2(remaining))
  const label = ['', 'Финал', 'Полуфинал', 'Четвертьфинал'][round] ?? `1/${2 ** (round - 1)} финала`
  return { label, index: total - round + 1, total }
}

function match(mode: Mode, size: number, pending: string[], step: number, offset = 0): Match {
  if (mode === 'build') {
    const count = batchSize(size, step - 1)
    return {
      ids: pending.slice(offset, offset + count),
      take: Math.floor(count / 2),
      label: 'Сбор коллекции',
    }
  }
  const { label } = cupStage(size, pending.length - offset)
  return { ids: pending.slice(offset, offset + 2), take: 1, label }
}

export function roundCount(mode: Mode, size: number): number {
  switch (mode) {
    case 'build':
      return collectionRounds(size)
    case 'cup':
      return size - 1
    default:
      throw new RangeError('Неизвестный режим игры')
  }
}

export function start(mode: Mode, ids: string[], size = ids.length): Game {
  if (!Number.isInteger(size) || size < 2 || size > ids.length) {
    throw new RangeError('Недостаточно кукол для игры')
  }
  const total = roundCount(mode, size)
  const pool = ids.slice(0, size)
  validatePool(pool)
  return {
    mode,
    pool,
    current: match(mode, size, pool, 1),
    step: 1,
    total,
    collected: [],
    winner: null,
    history: [],
    pending: pool.slice(),
  }
}

function spreadByes(pending: string[], entrants: number) {
  const bracket = 2 ** Math.floor(Math.log2(entrants))
  if (entrants === bracket || pending.length !== bracket) return pending
  const byes = bracket * 2 - entrants
  let waiting = 0
  let winner = byes
  return pending.map((_, slot) => {
    if (slot === Math.floor((waiting * bracket) / byes)) return pending[waiting++]!
    return pending[winner++]!
  })
}

export function seededRandom(seed: number) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError('Неверный номер раздачи')
  }
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0
    let value = Math.imul(seed ^ (seed >>> 15), seed | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 0x100000000
  }
}

export function shuffle<T>(values: T[], random = Math.random) {
  const cards = values.slice()
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const card = cards[i]!
    cards[i] = cards[j]!
    cards[j] = card
  }
  return cards
}

function playRound(
  game: Game,
  picks: string[],
  history: Game['history'],
  cursor: { offset: number },
): Game {
  const { current, pool, mode } = game
  if (!current) throw new RangeError('Игра завершена')
  if (mode !== 'build' && mode !== 'cup') throw new RangeError('Неизвестный режим игры')
  const chosen = Array.from(picks)
  if (
    chosen.length !== current.take ||
    new Set(chosen).size !== chosen.length ||
    chosen.some((id) => !current.ids.includes(id))
  ) {
    throw new RangeError('Неверный выбор кукол')
  }
  let pending = game.pending
  cursor.offset += current.ids.length
  if (mode === 'cup') {
    pending.push(...chosen)
    const bracket = 2 ** Math.floor(Math.log2(pool.length))
    if (pending.length - cursor.offset === bracket && bracket !== pool.length) {
      pending = spreadByes(pending.slice(cursor.offset), pool.length)
      cursor.offset = 0
    }
  }
  const finished = game.step === game.total
  if (mode === 'build' || finished) game.collected.push(...chosen)
  history.push({ ids: current.ids.slice(), picks: chosen })
  return {
    ...game,
    step: game.step + 1,
    pending,
    current: finished ? null : match(mode, pool.length, pending, game.step + 1, cursor.offset),
    winner: mode === 'cup' && finished ? pending[cursor.offset]! : null,
    history,
  }
}

export function advance(game: Game, picks: string[]): Game {
  return replayRounds(game, 1, () => picks)
}

export function replayRounds(
  game: Game,
  count: number,
  choose: (match: Match, index: number) => string[],
): Game {
  if (count === 0) return game
  if (!game.current) throw new RangeError('Игра завершена')
  const cursor = { offset: 0 }
  const history = game.history.slice()
  game = { ...game, pending: game.pending.slice(), collected: game.collected.slice() }
  for (let i = 0; i < count; i++) {
    if (!game.current) throw new RangeError('Игра завершена')
    game = playRound(game, choose(game.current, i), history, cursor)
  }
  game.pending = game.pending.slice(cursor.offset)
  return game
}

const tierLimits = [5500, 8200, 9400, 9900, 9995, 10000]
export const tierWeights = tierLimits.map((limit, index) => limit - (tierLimits[index - 1] ?? 0))

export function drawTier(sinceRare: number, random: () => number) {
  const floor = sinceRare >= 9 ? tierLimits[1]! : 0
  const ticket = floor + Math.floor(random() * (tierLimits.at(-1)! - floor))
  return tierLimits.findIndex((limit) => ticket < limit)
}

export function drawEdition(pool: string[], owned: string[], random: () => number) {
  const known = new Set(owned)
  const weighted = pool.concat(pool.filter((id) => !known.has(id)))
  return weighted[Math.floor(random() * weighted.length)]!
}

export function draw(
  pool: string[],
  owned: string[],
  sinceRare: number,
  random = Math.random,
): { id: string; tier: number } {
  validatePool(pool)
  if (!Number.isSafeInteger(sinceRare) || sinceRare < 0)
    throw new RangeError('Неверный счётчик открытий')
  const tier = drawTier(sinceRare, random)
  return { id: drawEdition(pool, owned, random), tier }
}
