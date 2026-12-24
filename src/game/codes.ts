import { brandNames, baseFilter, filterDeck, gamePool, type Filter } from './deck.ts'
import {
  batchSize,
  collectionRounds,
  replayRounds,
  seededRandom,
  shuffle,
  start,
  type Game,
  type Match,
  type Mode,
} from './engine.ts'
import { predictionCodesV1 } from './predictionCodes.ts'
import { secureRandom } from './random.ts'

import { itemNumber, itemId, numberWidth, maxEditions } from '../reference/collections.ts'
export type Recording = {
  mode: 'recording'
  code: string
  pool: string[]
  history: Game['history']
  total: number
}

export const MAX_CODE_LENGTH = 410000
export const MAX_TRANSFER_LENGTH = MAX_CODE_LENGTH + 10000
const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const modes: Mode[] = ['build', 'cup']
const groups: Filter['grouping'][] = ['random', 'series', 'muse']
const index = new Map(predictionCodesV1.map((id, i) => [id, i]))
const cards = new Map(filterDeck(baseFilter()).map((card) => [card.id, card]))
const v1 = predictionCodesV1.map((id) => cards.get(id)!)
const additions = [...cards.keys()].filter((id) => !index.has(id)).sort()
const latest = additions.length ? v1.concat(additions.map((id) => cards.get(id)!)) : v1
const seriesV1 = [...new Set(v1.map((item) => item.line))]
const musesV1 = [...new Set(v1.flatMap((item) => item.characters))]

function invalid(): never {
  throw new RangeError('Неверный код игры')
}

function widthOf(value: number) {
  return Math.ceil(Math.log2(value))
}

function checkWidth(width: number) {
  if (!Number.isInteger(width) || width < 1 || width > 32) invalid()
}

export class BitWriter {
  private bits = ''

  put(value: number, width: number) {
    checkWidth(width)
    if (!Number.isInteger(value) || value < 0 || value >= 2 ** width) invalid()
    if (this.bits.length + width > MAX_CODE_LENGTH * 5) invalid()
    this.bits += value.toString(2).padStart(width, '0')
  }

  finish() {
    let text = ''
    for (let i = 0; i < this.bits.length; i += 5) {
      text += alphabet[Number.parseInt(this.bits.slice(i, i + 5).padEnd(5, '0'), 2)]
    }
    return text
  }
}

export class BitReader {
  private bits = ''
  private offset = 0

  constructor(text: string) {
    if (text.length > MAX_CODE_LENGTH) invalid()
    for (const char of text) {
      const digit = alphabet.indexOf(char)
      if (digit < 0) invalid()
      this.bits += digit.toString(2).padStart(5, '0')
    }
  }

  take(width: number) {
    checkWidth(width)
    const start = this.offset
    this.offset += width
    if (this.offset > this.bits.length) invalid()
    return Number.parseInt(this.bits.slice(start, this.offset), 2)
  }

  finish() {
    if (this.bits.length - this.offset >= 5 || this.bits.indexOf('1', this.offset) >= 0) invalid()
  }
}

function checksum(text: string) {
  let sum = 0
  for (let i = 0; i < text.length; i++) sum = (sum * 31 + text.charCodeAt(i)) & 0x7fff
  return alphabet[sum >> 10]! + alphabet[(sum >> 5) & 31]! + alphabet[sum & 31]!
}

function grouped(text: string) {
  return text.match(/.{1,5}/g)!.join('-')
}

export function encodeCode(prefix: string, write: (out: BitWriter) => void): string {
  const out = new BitWriter()
  out.put(1, 3)
  write(out)
  const data = out.finish()
  const code = prefix + grouped(data + checksum(prefix + data))
  if (code.length > MAX_CODE_LENGTH) invalid()
  return code
}

export function decodeCode<T>(prefix: string, value: string, read: (bits: BitReader) => T): T {
  if (typeof value !== 'string' || value.length > MAX_CODE_LENGTH) invalid()
  if (!/^[a-zA-Z2-9-]+$/.test(value.trim())) invalid()
  const code = value.trim().toUpperCase()
  if (!code.startsWith(prefix)) invalid()
  const body = code.slice(prefix.length)
  const compact = body.replaceAll('-', '')
  if (compact.length < 4 || (body !== compact && body !== grouped(compact))) invalid()
  const data = compact.slice(0, -3)
  if (checksum(prefix + data) !== compact.slice(-3)) invalid()
  const bits = new BitReader(data)
  if (bits.take(3) !== 1) invalid()
  const result = read(bits)
  bits.finish()
  return result
}

function ordered(values: string[], dictionary: string[]) {
  if (!Array.isArray(values) || values.length > dictionary.length) invalid()
  const selected = new Set(values)
  const result = dictionary.filter((name) => selected.has(name))
  if (result.length !== values.length) invalid()
  return result
}

function writeSelection(out: BitWriter, values: string[], dictionary: string[]) {
  const selected = ordered(values, dictionary)
  out.put(Number(selected.length > 0), 1)
  if (!selected.length) return
  const width = widthOf(dictionary.length)
  if (selected.length * width >= dictionary.length) {
    out.put(0, 5)
    const names = new Set(selected)
    for (const name of dictionary) out.put(Number(names.has(name)), 1)
  } else {
    out.put(selected.length, 5)
    for (const name of selected) out.put(dictionary.indexOf(name), width)
  }
}

function readSelection(bits: BitReader, dictionary: string[]) {
  if (!bits.take(1)) return []
  const count = bits.take(5)
  const width = widthOf(dictionary.length)
  if (!count) {
    const selected = dictionary.filter(() => bits.take(1))
    if (selected.length * width < dictionary.length) invalid()
    return selected
  }
  if (count * width >= dictionary.length) invalid()
  let previous = -1
  return Array.from({ length: count }, () => {
    const i = bits.take(width)
    if (i <= previous || i >= dictionary.length) invalid()
    previous = i
    return dictionary[i]!
  })
}

export function writeSeries(out: BitWriter, series: string[]) {
  writeSelection(out, series, seriesV1)
}

export function readSeries(bits: BitReader) {
  return readSelection(bits, seriesV1)
}

function same(ids: string[], other: string[]) {
  return ids.length === other.length && ids.every((id, i) => id === other[i])
}

function dealGame(mode: Mode, filter: Filter, source: typeof v1, seed?: number): Game {
  const { size, grouping } = filter
  if (!Number.isInteger(size) || size < 0 || size === 1 || size > source.length) invalid()
  if (!modes.includes(mode) || !groups.includes(grouping)) invalid()
  const series = source === v1 ? seriesV1 : [...new Set(source.map((item) => item.line))]
  const muses = source === v1 ? musesV1 : [...new Set(source.flatMap((item) => item.characters))]
  const settings = {
    size,
    grouping,
    series: ordered(filter.series, series),
    muses: ordered(filter.muses, muses),
    ...(filter.photosOnly && source !== v1 ? { photosOnly: true } : {}),
    ...(filter.franchises?.length ? { franchises: ordered(filter.franchises, brandNames) } : {}),
  }
  const random = seed === undefined ? secureRandom : seededRandom(seed)
  const game = start(mode, gamePool(settings, random, source))
  if (seed === undefined) return game
  return source === v1 ? { ...game, seed, filter: settings } : { ...game, seed }
}

export function createGame(mode: Mode, filter: Filter, seed?: number): Game {
  const legacy =
    seed !== undefined &&
    !filter.franchises?.length &&
    (filter.series.length > 0 || filter.muses.length > 0) &&
    filter.size <= v1.length &&
    filter.series.every((line) => seriesV1.includes(line)) &&
    filter.muses.every((muse) => musesV1.includes(muse))
  return dealGame(mode, filter, legacy ? v1 : latest, seed)
}

export function restartGame(game: Game): Game {
  const { mode, pool, seed, filter } = game
  if (filter !== undefined) {
    if (seed === undefined) invalid()
    const restored = dealGame(mode, filter, v1, seed)
    if (!same(pool, restored.pool)) invalid()
    return restored
  }
  const restored = start(mode, pool)
  if (seed === undefined) return restored
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) invalid()
  return { ...restored, seed }
}

const skuAlphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-'
const maxPool = 2048

function writePool(out: BitWriter, game: Game) {
  if (game.pool.length > maxEditions) invalid()
  out.put(Number(game.seed !== undefined), 1)
  if (game.seed !== undefined) out.put(game.seed, 32)
  if (game.pool.some((id) => !index.has(id)) || game.pool.length > maxPool) {
    out.put(0, 12)
    out.put(game.pool.length, 16)
    for (const id of game.pool) out.put(itemNumber(id), numberWidth)
    return true
  }
  out.put(game.pool.length, 12)
  for (const id of game.pool) out.put(index.get(id)!, 10)
  return false
}

function readPool(bits: BitReader) {
  const seed = bits.take(1) ? bits.take(32) : undefined
  const size = bits.take(12)
  if (size === 0) {
    const count = bits.take(16)
    if (count < 2 || count > cards.size) invalid()
    return {
      seed,
      pool: Array.from({ length: count }, () => itemId(bits.take(numberWidth))),
      extended: true,
    }
  }
  if (size < 2 || size > maxPool) invalid()
  const pool = Array.from({ length: size }, () => {
    const ordinal = bits.take(10)
    if (ordinal !== 1023) return predictionCodesV1[ordinal] ?? invalid()
    const length = bits.take(5)
    if (length < 2 || length > 18) invalid()
    let id = ''
    for (let i = 0; i < length; i++) id += skuAlphabet[bits.take(6)] ?? invalid()
    if (!cards.has(id) || index.has(id)) invalid()
    return id
  })
  return { pool, seed, extended: false }
}

function permutations(size: number, take: number) {
  let count = 1
  for (let i = 0; i < take; i++) count *= size - i
  return count
}

function writePicks(out: BitWriter, match: Match, picks: string[]) {
  if (picks.length !== match.take) invalid()
  const options = match.ids.slice()
  let rank = 0
  for (const id of picks) {
    const position = options.indexOf(id)
    if (position < 0) invalid()
    rank = rank * options.length + position
    options.splice(position, 1)
  }
  out.put(rank, widthOf(permutations(match.ids.length, match.take)))
}

function readRank(bits: BitReader, size: number, take: number) {
  const count = permutations(size, take)
  const rank = bits.take(widthOf(count))
  if (rank >= count) invalid()
  return rank
}

function readPicks(bits: BitReader, match: Match) {
  let rank = readRank(bits, match.ids.length, match.take)
  const positions: number[] = []
  for (let i = match.take - 1; i >= 0; i--) {
    const remaining = match.ids.length - i
    positions[i] = rank % remaining
    rank = Math.floor(rank / remaining)
  }
  const options = match.ids.slice()
  return positions.map((position) => options.splice(position, 1)[0]!)
}

function readLegacyRunoff(bits: BitReader, selected: number, rounds: number) {
  if (selected <= 3) {
    if (selected < 2 || rounds !== 1) invalid()
    readRank(bits, selected, 1)
    return
  }
  const groups = collectionRounds(selected)
  if (rounds > groups + Math.ceil(selected / 3) - 1) invalid()
  for (let i = 0; i < rounds; i++) {
    if (i < groups) {
      const size = batchSize(selected, i)
      readRank(bits, size, Math.ceil(size / 3))
    } else bits.take(1)
  }
}

function readRecording(bits: BitReader, code: string, pool: string[], seed = 0): Recording {
  const total = bits.take(13)
  if (total < 1 || total > 4096 || pool.length < 2 || new Set(pool).size !== pool.length) invalid()
  const sequence = pool.slice()
  while (sequence.length < total * 2) {
    const step = Math.floor(sequence.length / 2)
    const next = shuffle(pool, seededRandom((seed ^ Math.imul(step, 0x9e3779b9)) >>> 0))
    if (sequence.length % 2 && sequence.at(-1) === next[0]) next.push(next.shift()!)
    sequence.push(...next)
  }
  const history = Array.from({ length: total }, (_, i) => {
    const ids = sequence.slice(i * 2, i * 2 + 2)
    return { ids, picks: [ids[bits.take(1)]!] }
  })
  return { mode: 'recording', code, pool, history, total }
}

export function gameCode(game: Game, replay = false): string {
  const initial = restartGame(game)
  return encodeCode(replay ? 'DL-R-' : 'DL-', (out) => {
    out.put(modes.indexOf(initial.mode), 2)
    out.put(Number(!initial.filter), 1)
    let extended = false
    if (initial.filter) {
      const { size, grouping, series, muses } = initial.filter
      out.put(initial.seed!, 32)
      out.put(size, 10)
      out.put(groups.indexOf(grouping), 2)
      writeSeries(out, series)
      writeSelection(out, muses, musesV1)
    } else extended = writePool(out, initial)
    if (!replay) return
    const count = game.history.length
    if (count > initial.total || game.step !== count + 1) invalid()
    out.put(count, extended ? 16 : 13)
    replayRounds(initial, count, (match, i) => {
      const { ids, picks } = game.history[i]!
      if (!same(match.ids, ids)) invalid()
      writePicks(out, match, picks)
      return picks
    })
  })
}

export function readGame(code: string): Game | Recording {
  if (typeof code !== 'string' || code.length > MAX_CODE_LENGTH) invalid()
  const replay = code.trim().toUpperCase().startsWith('DL-R-')
  return decodeCode(replay ? 'DL-R-' : 'DL-', code, (bits) => {
    const modeIndex = bits.take(2)
    const mode = modes[modeIndex]
    if (!mode && (modeIndex !== 2 || !replay)) invalid()
    let game: Game
    let extended = false
    if (bits.take(1)) {
      const { pool, seed, extended: wide } = readPool(bits)
      extended = wide
      if (wide && !mode) invalid()
      if (!mode) return readRecording(bits, code, pool, seed)
      game = start(mode, pool)
      if (seed !== undefined) game.seed = seed
    } else {
      const seed = bits.take(32)
      const size = bits.take(10)
      const grouping = groups[bits.take(2)] ?? invalid()
      const series = readSeries(bits)
      const muses = readSelection(bits, musesV1)
      if (!mode) {
        if (size === 1 || size > v1.length) invalid()
        const pool = gamePool({ size: 0, grouping, series, muses }, seededRandom(seed), v1)
        return readRecording(bits, code, pool, seed)
      }
      game = dealGame(mode, { size, grouping, series, muses }, v1, seed)
    }
    if (!replay) return game
    const count = bits.take(extended ? 16 : 13)
    const played = Math.min(count, game.total)
    if (count > played && mode !== 'build') invalid()
    const result = replayRounds(game, played, (match) => readPicks(bits, match))
    if (count > played) readLegacyRunoff(bits, result.collected.length, count - played)
    return result
  })
}
