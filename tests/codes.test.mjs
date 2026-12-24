import assert from 'node:assert/strict'
import test from 'node:test'
import {
  MAX_CODE_LENGTH,
  createGame,
  decodeCode,
  encodeCode,
  gameCode,
  readGame,
  readSeries,
  restartGame,
  writeSeries,
} from '../src/game/codes.ts'
import { baseFilter, cards, filterDeck } from '../src/game/deck.ts'
import { advance, draw, replayRounds, seededRandom, start } from '../src/game/engine.ts'
import { predictionCodesV1 } from '../src/game/predictionCodes.ts'
import { secureRandom } from '../src/game/random.ts'

const lines = [...new Set(predictionCodesV1.map((id) => cards[id].line))]
const muses = [...new Set(predictionCodesV1.flatMap((id) => cards[id].characters))]
const modes = ['build', 'cup']
const pair = {
  size: 0,
  grouping: 'muse',
  series: ['Haunt Couture'],
  muses: ['Draculaura', 'Frankie Stein'],
}

function play(game, count) {
  for (let i = 0; i < count && game.current; i++) {
    const { ids, take } = game.current
    game = advance(game, (i % 2 ? ids.slice(-take) : ids.slice(0, take)).reverse())
  }
  return game
}

function check(game, original) {
  const base = gameCode(game)
  const replay = gameCode(game, true)
  assert.match(base, /^DL-[2-9A-HJ-NP-Z-]+$/)
  assert.match(replay, /^DL-R-[2-9A-HJ-NP-Z-]+$/)
  assert.deepEqual(readGame(base), original)
  assert.deepEqual(restartGame(game), original)
  const restored = readGame(replay)
  assert.deepEqual(restored, game)
  assert.equal(gameCode(restored, true), replay)
  assert.equal(gameCode(restored), base)
}

test('V1 examples fix the deal, filter dictionary and choice order', () => {
  const game = readGame('DL-62222-22282-2Q7R')
  assert.equal(game.seed, 0)
  assert.deepEqual(game.filter, baseFilter())
  assert.deepEqual(game.pool.slice(0, 6), [
    'MH12DDG3PAB',
    'MHG3CPTW',
    'MHG2FFPKB',
    'MHG2OTOSFS',
    'MHG2SSSCPCL',
    'MHG3PSLBBS',
  ])
  assert.equal(gameCode(game), 'DL-62222-22282-2Q7R')
  for (const [base, replay] of [
    ['DL-62222-2BN2S-2Y76', 'DL-R-62222-2BN2S-223XS-TD7'],
    ['DL-72222-2BN82-2HHE', 'DL-R-72222-2BN82-23HPC-PCPCP-CPAST-5'],
  ]) {
    const result = readGame(replay)
    assert.equal(gameCode(result), base)
    assert.equal(gameCode(result, true), replay)
  }
  assert.deepEqual(readGame('DL-7J262-2248A-Y'), start('cup', ['BBC41', 'BBC42']))
  assert.deepEqual(readGame('  dl-62222222822q7r  '), game)
})

test('old V1 recordings restore the original pairs and choices for viewing only', () => {
  const code = 'DL-R-82222-22224-JJ942-2322J-224NG'
  const recording = readGame(code)
  assert.deepEqual(Object.keys(recording).sort(), ['code', 'history', 'mode', 'pool', 'total'])
  assert.equal(recording.mode, 'recording')
  assert.equal(recording.code, code)
  assert.deepEqual(recording.pool, ['HGK10', 'HGK12'])
  assert.equal(recording.total, 8)
  assert.deepEqual(
    recording.history.map((m) => m.picks[0]),
    ['HGK10', 'HGK12', 'HGK12', 'HGK10', 'HGK10', 'HGK10', 'HGK12', 'HGK12'],
  )
  assert.throws(() => createGame('duel', pair, 0), RangeError)
  assert.throws(() => restartGame(recording), RangeError)
  assert.throws(() => gameCode(recording), RangeError)
  assert.throws(() => gameCode(recording, true), RangeError)
  assert.throws(() => advance(recording, ['HGK10']), RangeError)
})

test('recordings with an odd number of cards retain the last unpaired card', () => {
  const explicit = readGame('DL-R-8J282-22426-247C9-4E')
  assert.deepEqual(explicit.pool, ['BBC41', 'BBC42', 'BBC43'])
  assert.deepEqual(explicit.history.slice(0, 3), [
    { ids: ['BBC41', 'BBC42'], picks: ['BBC42'] },
    { ids: ['BBC43', 'BBC41'], picks: ['BBC43'] },
    { ids: ['BBC42', 'BBC43'], picks: ['BBC43'] },
  ])
  const filtered = readGame('DL-R-82222-39682-JJ823-4P2FN-H')
  assert.deepEqual(filtered.pool, ['HGK12', 'HGK11', 'HGY91', 'HGY90', 'HGK10'])
  assert.deepEqual(
    filtered.history.map((m) => m.picks[0]),
    ['HGK11', 'HGY91', 'HGY90', 'HGK11', 'HGK10', 'HGY91', 'HGK12', 'HGY90'],
  )
})

test('a full V1 recording keeps all 4096 choices and no empty record can start a game', () => {
  const code = 'DL-R-82222-2BN83-622PC-' + 'PCPCP-CPCPC-'.repeat(81) + 'PCPCP-CP279-L'
  const recording = readGame(code)
  assert.equal(recording.total, 4096)
  assert.equal(recording.history.length, 4096)
  assert.equal(recording.pool.length, predictionCodesV1.length)
  for (const [i, { ids, picks }] of recording.history.entries()) {
    assert.notEqual(ids[0], ids[1])
    assert.deepEqual(picks, [ids[i % 2 ? 0 : 1]])
  }
  for (const empty of [
    'DL-8J282-22426-FW5',
    'DL-R-8J282-22426-222HN-N',
    'DL-82222-39682-JJ8BD-3',
    'DL-R-82222-39682-JJ822-2WYE',
  ])
    assert.throws(() => readGame(empty), RangeError)
})

test('old V1 collection replays keep the original ordered shelf and discard later matches', () => {
  for (const [current, legacy] of [
    ['DL-R-62222-2LE2S-223D2-BAD', 'DL-R-62222-2LE2S-224D6-C8J'],
    ['DL-R-62222-2LE2W-22492-4HM', 'DL-R-62222-2LE2W-22592-5FN'],
    ['DL-R-62222-2LE3N-225D7-JUNL', 'DL-R-62222-2LE3N-227D7-MN7UV'],
    ['DL-R-6J2E2-22426-282A2-C22CS-BL5', 'DL-R-6J2E2-22426-282A2-C22LT-2K3R'],
    ['DL-R-62222-2LE82-22AD9-GQGXE-XUTVJ-8YA', 'DL-R-62222-2LE82-22BD9-GQGXE-XUTVL-JBUZ'],
    ['DL-R-62222-2LE82-22AD9-GQGXE-XUTVJ-8YA', 'DL-R-62222-2LE82-22MD9-GQGXE-XUTVL-YLYPA-R23'],
  ]) {
    const imported = readGame(legacy)
    assert.deepEqual(imported, readGame(current))
    assert.equal(imported.current, null)
    assert.equal(imported.winner, null)
    assert.equal(imported.history.length, Math.ceil(imported.pool.length / 6))
    assert.equal(gameCode(imported, true), current)
    assert.deepEqual(
      imported.collected,
      imported.history.flatMap((m) => m.picks),
    )
  }
})

test('legacy runoff counts and ranks must be valid even when the checksum is correct', () => {
  function legacy(size, count, extra, width) {
    return encodeCode('DL-R-', (out) => {
      out.put(0, 2)
      out.put(0, 1)
      out.put(147, 32)
      out.put(size, 10)
      out.put(0, 4)
      out.put(count, 13)
      out.put(0, size === 2 ? 1 : size === 6 ? 7 : 14)
      out.put(extra, width)
    })
  }
  for (const code of [
    legacy(2, 2, 0, 1),
    legacy(6, 2, 3, 2),
    legacy(6, 3, 0, 3),
    legacy(12, 3, 30, 5),
    legacy(12, 5, 0, 7),
  ])
    assert.throws(() => readGame(code), RangeError)
})

test('secure draws include zero and exclude one at the entropy boundaries', (t) => {
  let word = 0
  t.mock.method(crypto, 'getRandomValues', (words) => words.fill(word))
  assert.equal(secureRandom(), 0)
  word = 0xffffffff
  assert.equal(secureRandom(), 1 - 2 ** -53)
})

test('new deals use Web Crypto and replay the exact cards without regenerating the deck', (t) => {
  t.mock.method(Math, 'random', () => {
    throw new Error('unexpected Math.random')
  })
  const random = t.mock.method(crypto, 'getRandomValues')
  for (const mode of modes) {
    for (const settings of [baseFilter(), pair, { ...baseFilter(), size: 0 }]) {
      const before = random.mock.callCount()
      const game = createGame(mode, settings)
      const after = random.mock.callCount()
      assert.ok(after > before)
      assert.ok(!('seed' in game))
      const available = filterDeck(settings).map((card) => card.id)
      assert.equal(game.pool.length, settings.size || available.length)
      const allowed = new Set(available)
      assert.ok(game.pool.every((id) => allowed.has(id)))
      check(play(game, 1), game)
      check(
        replayRounds(game, game.total, (match) => match.ids.slice(0, match.take)),
        game,
      )
      assert.equal(random.mock.callCount(), after)
    }
  }
})

test('seeded games do not use global randomness for dealing or draws', (t) => {
  t.mock.method(Math, 'random', () => {
    throw new Error('unexpected random source')
  })
  for (const seed of [0, 42, 0xffffffff]) {
    const one = seededRandom(seed)
    const two = seededRandom(seed)
    for (let i = 0; i < 50; i++) {
      assert.deepEqual(draw(['a', 'b'], ['a'], i % 10, one), draw(['a', 'b'], ['a'], i % 10, two))
    }
    for (const mode of modes) {
      const original = createGame(mode, pair, seed)
      const permuted = createGame(mode, { ...pair, muses: pair.muses.toReversed() }, seed)
      assert.deepEqual(original, permuted)
      assert.equal(gameCode(original), gameCode(permuted))
      check(play(original, 100), original)
    }
  }
  assert.notDeepEqual(
    createGame('build', baseFilter(), 0).pool,
    createGame('build', baseFilter(), 1).pool,
  )
})

test('filters, series coverage, grouping and requested sizes survive a share', () => {
  const distinct = lines.map((name) => [name, filterDeck({ ...baseFilter(), series: [name] }).length])
  const series = [
    distinct.find(([, count]) => count === 1)[0],
    distinct.find(([, count]) => count >= 12)[0],
  ]
  for (const grouping of ['random', 'series', 'muse']) {
    for (const mode of modes) {
      const filter = { ...baseFilter(), grouping, series: [...series], size: 7 }
      const original = createGame(mode, filter, 17)
      assert.equal(original.pool.length, 7)
      assert.deepEqual(new Set(original.pool.map((id) => cards[id].line)), new Set(series))
      filter.series.length = 0
      assert.equal(original.filter.series.length, 2)
      check(play(original, 2), original)
      check(play(original, 67), original)
    }
  }
  const dense = createGame('cup', { size: 0, grouping: 'series', series: lines, muses }, 5)
  assert.ok(gameCode(dense).length < 120)
  check(play(dense, 13), dense)
})

test('all 120 ordered choices from a six-card deal have distinct lossless replays', () => {
  const game = start('build', predictionCodesV1.slice(0, 6))
  const codes = new Set()
  for (const a of game.pool)
    for (const b of game.pool)
      for (const c of game.pool) {
        if (new Set([a, b, c]).size !== 3) continue
        const result = advance(game, [a, b, c])
        const code = gameCode(result, true)
        assert.deepEqual(readGame(code), result)
        codes.add(code)
      }
  assert.equal(codes.size, 120)
})

test('old explicit pools preserve every choice without a seed', () => {
  for (const size of [2, 3, 5, 7, 13, 48, 949]) {
    for (const mode of modes) {
      const original = start(mode, predictionCodesV1.slice(0, size).reverse())
      check(original, original)
      const full = play(original, original.total)
      check(full, original)
    }
  }
})

test('full legacy archive games stay compact and never discard earlier moves', () => {
  for (const mode of modes) {
    const original = readGame(mode === 'cup' ? 'DL-72222-53A22-2TZ3' : 'DL-62222-53A22-2FB2')
    assert.equal(original.seed, 778)
    assert.ok(gameCode(original).length <= 20)
    const count = original.total
    const result = play(original, count)
    assert.equal(result.history.length, count)
    assert.ok(gameCode(result, true).length <= 500)
    check(result, original)
  }
})

test('generic envelopes distinguish formats and reject invalid fields or trailing bits', () => {
  const code = encodeCode('DL-B-', (out) => {
    out.put(0xffffffff, 32)
    writeSeries(out, lines)
  })
  const values = decodeCode('DL-B-', code, (bits) => [bits.take(32), readSeries(bits)])
  assert.equal(values[0], 0xffffffff)
  assert.deepEqual(new Set(values[1]), new Set(lines))
  assert.throws(() => readGame(code), RangeError)
  assert.throws(() => decodeCode('DL-B-', code, (bits) => bits.take(1)), RangeError)
  for (const [value, width] of [
    [-1, 1],
    [1, 0],
    [1, 33],
    [2, 1],
    [0.2, 2],
    [2 ** 32, 32],
  ]) {
    assert.throws(() => encodeCode('DL-B-', (out) => out.put(value, width)), RangeError)
  }
})

test('typos, oversized input and malformed games with a valid checksum are rejected', () => {
  const code = gameCode(createGame('cup', baseFilter(), 192))
  for (const [i, char] of [...code].entries()) {
    if (char === '-') continue
    const typo = code.slice(0, i) + (char === '2' ? '3' : '2') + code.slice(i + 1)
    assert.throws(() => readGame(typo), RangeError)
  }
  for (const malformed of [
    '',
    null,
    'DL-',
    'DL---',
    'DL-0O1I',
    code + '-22222',
    code.replace('DL-', 'DL-R-'),
    code.slice(0, -1),
    'DL-' + '2'.repeat(MAX_CODE_LENGTH),
    encodeCode('DL-', (out) => out.put(3, 2)),
    encodeCode('DL-', (out) => out.put(1, 2)),
  ])
    assert.throws(() => readGame(malformed), RangeError)
  const forged = (mode, pool, count, rank) =>
    encodeCode('DL-R-', (out) => {
      out.put(mode, 2)
      out.put(1, 1)
      out.put(0, 1)
      out.put(pool.length, 12)
      for (const id of pool) out.put(id, 10)
      out.put(count, 13)
      if (rank !== undefined) out.put(rank, 7)
    })
  for (const malformed of [
    forged(0, [0, 1, 2, 3, 4, 5], 1, 120),
    forged(1, [1, 1], 0),
    forged(1, [0, 1], 2),
    forged(1, [0, 1], 0, 0),
    forged(1, [0, 950], 0),
    forged(2, [0, 1], 4097),
    forged(2, [0, 1], 64),
    forged(2, [1, 1], 1),
    forged(2, [0, 1], 1, 1),
  ])
    assert.throws(() => readGame(malformed), RangeError)
})

test('invalid inputs never silently change the original deal', () => {
  for (const seed of [-1, 0.5, 0x100000000, NaN]) {
    assert.throws(() => createGame('cup', baseFilter(), seed), RangeError)
  }
  for (const bad of [
    { size: 1 },
    { size: -2 },
    { size: 4.5 },
    { size: 999999 },
    { grouping: 'wrong' },
    { series: ['unknown'] },
    { muses: ['unknown'] },
    { muses: [muses[0], muses[0]] },
  ])
    assert.throws(() => createGame('cup', { ...baseFilter(), ...bad }, 2), RangeError)
  const game = play(readGame('DL-62222-26E82-2QGA'), 2)
  assert.equal(game.seed, 35)
  assert.throws(() => gameCode({ ...game, seed: 36 }), RangeError)
  assert.throws(() => gameCode({ ...game, history: game.history.slice(1) }, true), RangeError)
  game.history[0].ids.reverse()
  assert.throws(() => gameCode(game, true), RangeError)
})
