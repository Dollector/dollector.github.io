import assert from 'node:assert/strict'
import test from 'node:test'
import { newCases, openBox } from '../src/game/cases.ts'
import { createGame, encodeCode } from '../src/game/codes.ts'
import { archiveIds, baseFilter } from '../src/game/deck.ts'
import { advance } from '../src/game/engine.ts'
import { listCode, newList, ranks, readList } from '../src/game/lists.ts'
import { encodePrediction } from '../src/game/prediction.ts'
import {
  NAME_LIMIT,
  codeFor,
  compatible,
  isList,
  limitName,
  nameLength,
  readChallenge,
  readSave,
  saveCode,
  tabCode,
  title,
} from '../src/game/share.ts'

const modes = ['wishlist', 'tier']
const name = 'Мои 🖤'
const ranked = [null, ...ranks]

function sample(mode, ids) {
  const list = newList(mode)
  list.items = ids.map((id, i) => ({ id, rank: mode === 'tier' ? ranked[i % ranked.length] : null }))
  return list
}

test('empty and populated V1 lists keep stable codes and all ranks', () => {
  assert.deepEqual(ranks, ['SSS', 'SS', 'S', 'A', 'B', 'C', 'D', 'E', 'F'])
  for (const [mode, label, empty, code] of [
    ['wishlist', 'Вишлист', 'DL-W-622Q9-V', 'DL-W-62E2A-3A22K-ND'],
    ['tier', 'Тир-лист', 'DL-T-6226M-S', 'DL-T-62E27-S3L22-B5N8'],
  ]) {
    const list = newList(mode)
    assert.ok(isList(list))
    assert.equal(title(list), label)
    assert.equal(listCode(list), empty)
    assert.deepEqual(readSave(empty), { game: list, prediction: false })
    list.items = ['BBC43', 'HGK12', 'BBC41'].map((id, i) => ({
      id,
      rank: mode === 'tier' ? ['S', null, 'F'][i] : null,
    }))
    assert.equal(listCode(list), code)
    assert.deepEqual(readList(code.toLowerCase()), list)
    assert.equal(saveCode(list, false, false, name), code + '~N-67X39-8JRVA-DJA9J-MYDCA-4ER')
  }
})

test('both list formats preserve every chosen position and null ranks up to the whole catalogue', () => {
  const ids = archiveIds.slice(0, 949).toReversed()
  for (const mode of modes) {
    for (const count of [1, 2, 10, 48, 437, 438, 693, 948, 949]) {
      const list = sample(mode, ids.slice(0, count))
      const original = structuredClone(list)
      const raw = listCode(list)
      assert.deepEqual(list, original)
      assert.ok(raw.length < (mode === 'wishlist' ? 2100 : 2900))
      assert.deepEqual(readList(raw), original)
      assert.equal(saveCode(list), raw)
      assert.equal(saveCode(list, true, true, '   '), raw)
      const code = saveCode(list, false, false, '  ' + name + '  ')
      for (const value of [
        code,
        code.toLowerCase(),
        code.replaceAll('-', '-\n'),
        '#code=' + code.replace('~', '%7E'),
        'https://example.org/Dollector/#code=' + code,
      ])
        assert.deepEqual(readSave(value), { game: original, name, prediction: false })
      assert.throws(() => readChallenge(code), RangeError)
    }
  }
})

test('unknown, duplicate or unrankable entries and malformed list codes are rejected', () => {
  const id = archiveIds[0]
  const entry = { id, rank: null }
  assert.throws(() => newList('other'), RangeError)
  for (const invalid of [
    { mode: 'other', items: [] },
    { mode: 'tier', items: [entry, entry] },
    { mode: 'tier', items: [{ id, rank: 'AA' }] },
    { mode: 'tier', items: [{ id }] },
    { mode: 'tier', items: [{ id: 'UNKNOWN', rank: 'SSS' }] },
    { mode: 'wishlist', items: [{ id, rank: 'S' }] },
    { mode: 'wishlist', items: Array(950).fill(entry) },
    { mode: 'wishlist', items: [null] },
  ])
    assert.throws(() => listCode(invalid), RangeError)
  const forged = (prefix, count, value, width) =>
    encodeCode(prefix, (out) => {
      out.put(count, 10)
      if (width) out.put(value, width)
    })
  for (const code of [
    'DL-W-622Q9-X',
    'DL-T-622Q9-V',
    forged('DL-W-', 950),
    forged('DL-W-', 1),
    forged('DL-W-', 1, 949, 10),
    forged('DL-T-', 1, 9490, 14),
    forged('DL-T-', 0, 1, 1),
  ])
    assert.throws(() => readList(code), RangeError)
})

test('a title leaves original games, replays, predictions, recordings and compatibility intact', () => {
  const build = createGame('build', baseFilter(), 117)
  const cup = createGame('cup', baseFilter(), 17)
  const play = advance(build, build.current.ids.slice(0, build.current.take))
  const match = advance(cup, [cup.current.ids[1]])
  const box = openBox(newCases([], 0, 84), 0)
  const old = readChallenge('DL-R-8J282-22426-247C9-4E').game
  for (const [game, replay, prediction] of [
    [play, false, false],
    [match, false, false],
    [box, false, false],
    [play, true, false],
    [match, true, false],
    [box, true, false],
    [play, true, true],
    [old, true, false],
  ]) {
    const raw = codeFor(game, replay, prediction)
    const original = readChallenge(raw)
    assert.equal(isList(game), false)
    assert.equal(saveCode(game, replay, prediction), raw)
    assert.deepEqual(readSave(raw), original)
    assert.ok(!Object.hasOwn(original, 'name'))
    const code = saveCode(game, replay, prediction, name)
    const titled = { ...original, name }
    assert.deepEqual(readSave(code), titled)
    assert.deepEqual(readChallenge(code.toLowerCase()), titled)
    assert.deepEqual(readChallenge('https://example.org/#code=' + code), titled)
    assert.equal(codeFor(titled.game, replay, prediction), raw)
    if (game.mode !== 'recording') assert.ok(compatible(original.game, readSave(code).game))
  }
})

test('legacy prediction URLs retain case-sensitive data and can be saved with a title', () => {
  const ids = archiveIds.slice(0, 6)
  const picks = [[ids[1], ids[4], ids[0]]]
  const url = 'https://example.org/#together=' + encodePrediction({ ids, picks })
  const legacy = readSave(url)
  assert.equal(legacy.prediction, true)
  assert.deepEqual(legacy.game.history[0].picks, picks[0])
  const code = saveCode(legacy.game, true, true, name)
  assert.deepEqual(readSave('#code=' + code), { ...legacy, name })
  assert.deepEqual(readChallenge(url + code.slice(code.indexOf('~'))), { ...legacy, name })
})

test('all new saves allow 32 graphemes without splitting combined letters, emoji or flags', () => {
  assert.equal(NAME_LIMIT, 32)
  const examples = ['А', '猫', '🖤', 'е\u0308', '👍🏾', '🇵🇱', '👨‍👩‍👧‍👦']
  for (const unit of examples) {
    const text = unit.repeat(NAME_LIMIT)
    assert.equal(nameLength(text), NAME_LIMIT)
    assert.equal(limitName(text + unit), text)
    assert.equal(limitName(text, unit), unit.repeat(NAME_LIMIT - 1))
    for (const game of [
      newList('tier'),
      newList('wishlist'),
      createGame('build', baseFilter(), 117),
      createGame('cup', baseFilter(), 11),
      newCases([], 0, 0),
      readChallenge('DL-R-8J282-22426-247C9-4E').game,
    ]) {
      const code = saveCode(game, true, false, '  ' + text + '  ')
      assert.equal(readSave(code).name, text)
      assert.equal(readSave('https://example.org/#code=' + encodeURIComponent(code)).name, text)
      assert.equal(tabCode(game, true, false, text), code)
      assert.throws(() => saveCode(game, true, false, text + unit), RangeError)
    }
  }
})

test('old long names survive tab updates and can be shortened for a new share', () => {
  const previous = 'Коллекция любимых выпусков за последние пять лет'
  const code =
    'DL-T-6226M-S~N-7FF38-QJRVA-DRN7V-U4UX3-GQKJV-ADKNE-H65AD-RNEGU-4SX3G-8JRMA-SRNE7-65AD7-NEDU4-ZX52Y-KJ9AD-PN7YU-4T43N-7RU4S-43N7Z-U4ZF5-2GJRH-ADDN7-NU4YX-3G8JQ-NJF3H-YKKZA-S7NEE-65ADR-N7PU8-32AZ7'
  const saved = readSave(code)
  assert.equal(saved.name, previous)
  assert.equal(tabCode(saved.game, false, false, saved.name), code)
  saved.game.items.push({ id: archiveIds[0], rank: 'A' })
  const updated = tabCode(saved.game, false, false, saved.name)
  assert.deepEqual(readSave(updated), saved)
  assert.throws(() => saveCode(saved.game, false, false, saved.name), RangeError)
  const short = limitName(saved.name).trim()
  assert.equal(readSave(saveCode(saved.game, false, false, short)).name, short)
  assert.equal(saved.name, previous)
  const game = createGame('build', baseFilter(), 34)
  const forecast = advance(game, game.current.ids.slice(0, 3))
  for (const legacy of ['А'.repeat(60), '🖤'.repeat(30), '猫'.repeat(60)]) {
    const old = tabCode(forecast, true, true, legacy)
    assert.deepEqual(readChallenge(old), { game: forecast, name: legacy, prediction: true })
  }
  assert.throws(() => tabCode(game, false, false, 'a'.repeat(61)), RangeError)
  assert.throws(() => saveCode(forecast, true, true, 'я'.repeat(33)), RangeError)
})

test('the name extension handles the byte boundary and rejects malformed or oversized data', () => {
  const list = newList('tier')
  const raw = listCode(list)
  const titled = (text) => saveCode(list, false, false, text)
  for (const text of [
    'Вместе ~N- / #code=% 👨‍👩‍👧‍👦',
    'a' + '\u0301'.repeat(127),
    '👍🏾'.repeat(32),
    'a' + '\u0301'.repeat(1023),
  ]) {
    const code = titled('  ' + text + '  ')
    assert.equal(readSave(code).name, text)
    assert.equal(readSave('https://example.org/#code=' + encodeURIComponent(code)).name, text)
  }
  for (const text of [
    'a'.repeat(33),
    '🖤'.repeat(32) + 'Я',
    'a' + '\u0301'.repeat(1024),
    '\ud83d',
    '\udc00',
  ]) {
    assert.throws(() => titled(text), RangeError)
  }
  const noncanonical =
    raw +
    '~' +
    encodeCode('N-', (out) => {
      out.put(0, 8)
      out.put(1, 11)
      out.put(65, 8)
    })
  const malformed = (bytes) =>
    raw +
    '~' +
    encodeCode('N-', (out) => {
      out.put(bytes.length, 8)
      for (const byte of bytes) out.put(byte, 8)
    })
  for (const code of [
    raw + '~N-',
    titled(name).slice(0, -1),
    titled(name) + titled(name).slice(raw.length),
    noncanonical,
    malformed([]),
    malformed([0xc3, 0x28]),
    malformed([32]),
    malformed(Array(61).fill(65)),
  ])
    assert.throws(() => readSave(code))
})
