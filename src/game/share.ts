import type { Game } from './engine.ts'
import { collectionRounds } from './engine.ts'
import { cards, modes } from './deck.ts'
import {
  MAX_CODE_LENGTH,
  MAX_TRANSFER_LENGTH,
  decodeCode,
  encodeCode,
  gameCode,
  readGame,
  restartGame,
  type Recording,
} from './codes.ts'
import { caseCode, newCases, readCases, type BoxGame } from './cases.ts'
import { predictionGame } from './prediction.ts'
import { listCode, readList, type DollList } from './lists.ts'

export type Playable = Game | BoxGame
export type Party = Playable | Recording
export type Challenge = { game: Party; prediction: boolean; name?: string }
export type Save = Party | DollList
export type SharedSave = { game: Save; prediction: boolean; name?: string }
export const NAME_LIMIT = 32
const legacyNameLimit = 60
const maxNameBytes = 2047
const utf8 = new TextEncoder()
const segmenter =
  typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('ru', { granularity: 'grapheme' }) : null

function* graphemes(value: string) {
  if (segmenter) {
    for (const { segment } of segmenter.segment(value)) yield segment
  } else {
    for (const [part] of value.matchAll(
      /\p{Regional_Indicator}{2}|.(?:\p{Mark}|\p{Emoji_Modifier}|\u200D.)*/gsu,
    ))
      yield part
  }
}

export function nameLength(value: string) {
  return Array.from(graphemes(value)).length
}

export function limitName(value: string, suffix = '') {
  let count = nameLength(suffix)
  let bytes = utf8.encode(suffix).length
  let end = 0
  for (const part of graphemes(value.slice(0, maxNameBytes + 1))) {
    if (count >= NAME_LIMIT || /[\uD800-\uDFFF]/u.test(part)) break
    bytes += utf8.encode(part).length
    if (bytes > maxNameBytes) break
    end += part.length
    count++
  }
  return value.slice(0, end)
}

export function isList(game: Save): game is DollList {
  return game.mode === 'wishlist' || game.mode === 'tier'
}

export function sharedInput(input: string) {
  const text = input.trim()
  if (text.startsWith('#') || !/[/?]/.test(text)) return text
  let url: URL
  try {
    url = new URL(text, 'https://dollector.invalid/')
  } catch {
    return ''
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return ''
  if (url.hash && (/^#(?:code|together)=/i.test(url.hash) || /\/archive\/?$/i.test(url.pathname)))
    return url.hash
  const codes = url.searchParams.getAll('code')
  if (codes.length) return codes.length === 1 ? codes[0]! : ''
  if (/\/catalog\/?$/i.test(url.pathname) && url.searchParams.has('id'))
    return 'DL-C-' + url.searchParams.get('id')
  const edition = url.pathname.match(/\/catalog\/([^/]+)\/?$/i)
  return edition ? 'DL-C-' + edition[1] : url.hash
}

export function editionId(input: string) {
  const id = sharedInput(input)
    .replace(/^#(?:code=)?/, '')
    .replace(/^DL-C-/i, '')
    .toUpperCase()
  return Object.hasOwn(cards, id) ? id : undefined
}

export function title(game: Save) {
  if (game.mode === 'wishlist') return 'Вишлист'
  if (game.mode === 'tier') return 'Тир-лист'
  if (game.mode === 'recording') return 'Запись партии'
  return game.mode === 'cases' ? 'Шкатулки' : modes[game.mode]
}

export function restart(game: Party) {
  if (game.mode === 'recording') throw new RangeError('Запись доступна только для просмотра')
  return game.mode === 'cases'
    ? newCases(game.series, game.first, game.seed, game.version, game.franchises, game.photosOnly)
    : restartGame(game)
}

export function codeFor(game: Party, replay = false, prediction = false) {
  if (game.mode === 'recording') {
    if (!replay || prediction) throw new RangeError('Запись доступна только для просмотра')
    return game.code
  }
  if (game.mode === 'cases') return caseCode(game, replay)
  const code = gameCode(game, replay)
  return prediction && replay ? 'DL-P-' + code.slice(5) : code
}

function validName(name: string, existing: boolean) {
  if (!name || name !== name.trim() || /[\uD800-\uDFFF]/u.test(name))
    throw new RangeError('Неверное название сохранения')
  if ((!existing || name.length > legacyNameLimit) && limitName(name) !== name)
    throw new RangeError('Слишком длинное название сохранения')
  return name
}

function encodeSave(game: Save, replay: boolean, prediction: boolean, name: string, existing: boolean) {
  const code = isList(game) ? listCode(game) : codeFor(game, replay, prediction)
  const trimmed = name.trim()
  if (!trimmed) return code
  const bytes = utf8.encode(validName(trimmed, existing))
  const suffix = encodeCode('N-', (out) => {
    if (bytes.length <= 255) out.put(bytes.length, 8)
    else {
      out.put(0, 8)
      out.put(bytes.length, 11)
    }
    for (const byte of bytes) out.put(byte, 8)
  })
  return code + '~' + suffix
}

export function saveCode(game: Save, replay = false, prediction = false, name = ''): string {
  return encodeSave(game, replay, prediction, name, false)
}

export function tabCode(game: Save, replay = false, prediction = false, name = ''): string {
  return encodeSave(game, replay, prediction, name, true)
}

function readName(suffix: string) {
  return decodeCode('N-', suffix, (bits) => {
    const short = bits.take(8)
    const size = short || bits.take(11)
    if (!short && size <= 255) throw new RangeError('Неверная длина названия')
    const bytes = Uint8Array.from({ length: size }, () => bits.take(8))
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
    return validName(text, true)
  })
}

export function compatible(a: Party, b: Party) {
  if (a.mode !== b.mode || a.mode === 'recording' || b.mode === 'recording') return false
  if (a.mode === 'cases' || b.mode === 'cases') return codeFor(a) === codeFor(b)
  return a.pool.length === b.pool.length && a.pool.every((id, i) => b.pool[i] === id)
}

function readParty(text: string): Challenge {
  if (text.length > MAX_CODE_LENGTH + 2) throw new RangeError()
  if (/^DL-[BX]-/i.test(text)) return { game: readCases(text), prediction: false }
  const prediction = text.startsWith('DL-P-')
  const game = readGame(prediction ? 'DL-R-' + text.slice(5) : text)
  if (prediction && (game.mode !== 'build' || game.history.length > collectionRounds(game.pool.length)))
    throw new RangeError()
  return { game, prediction }
}

export function readSave(input: string): SharedSave {
  if (typeof input !== 'string' || input.length > MAX_TRANSFER_LENGTH) throw new RangeError()
  let text = sharedInput(input)
  const legacy = /^#together=/i.test(text)
  if (text.startsWith('#')) {
    if (!legacy && !/^#code=/i.test(text)) throw new RangeError()
    text = decodeURIComponent(text.slice(legacy ? 10 : 6))
  }
  text = text.replace(/\s+/g, '')
  const separator = text.search(/~N-/i)
  const name = separator < 0 ? undefined : readName(text.slice(separator + 1))
  if (separator >= 0) text = text.slice(0, separator)
  let save: SharedSave
  if (legacy) save = { game: predictionGame(text), prediction: true }
  else {
    text = text.toUpperCase()
    save = /^DL-[WT]-/.test(text) ? { game: readList(text), prediction: false } : readParty(text)
  }
  return name ? { ...save, name } : save
}

export function readChallenge(input: string): Challenge {
  const { game, ...metadata } = readSave(input)
  if (isList(game)) throw new RangeError('Для сравнения нужна партия')
  return { game, ...metadata }
}
