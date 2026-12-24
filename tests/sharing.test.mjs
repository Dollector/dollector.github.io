import test from 'node:test'
import assert from 'node:assert/strict'
import { codeFor, compatible, editionId, readChallenge, restart, saveCode } from '../src/game/share.ts'
import { advance, collectionRounds } from '../src/game/engine.ts'
import { createGame, encodeCode, writeSeries } from '../src/game/codes.ts'
import { archiveIds, baseFilter, cards, lines } from '../src/game/deck.ts'
import { encodePrediction } from '../src/game/prediction.ts'
import { cases, newCases, openBox, MAX_OPENINGS } from '../src/game/cases.ts'
import { rarityOf } from '../src/reference/rarity.ts'

test('edition codes and archive links resolve only known releases', () => {
  for (const id of archiveIds) {
    assert.equal(editionId('DL-C-' + id.toLowerCase()), id)
    assert.equal(editionId('https://example.org/Dollector/archive/#' + id), id)
    assert.equal(editionId('https://example.org/Dollector/catalog/' + id + '/'), id)
    assert.equal(editionId('/catalog/' + id.toLowerCase()), id)
    assert.equal(editionId('catalog/' + id + '/?from=list'), id)
    assert.equal(editionId('/share/?code=DL-C-' + id), id)
  }
  const [id, other] = archiveIds
  assert.equal(editionId('https://example.org/catalog/archive/#' + id), id)
  for (const input of [
    'DL-C-UNKNOWN',
    '/catalog/UNKNOWN/',
    '/catalog/UNKNOWN/#' + id,
    '/catalog/%/#' + id,
    '/catalog/' + id + '/extra/',
    '/collection/' + id,
    'https://[bad/catalog/' + id,
    'ftp://example.org/catalog/' + id,
    '/share/?code=DL-C-' + id + '&code=DL-C-' + other,
  ])
    assert.equal(editionId(input), undefined)
})

test('one input accepts codes, fragments and full Pages links, with no lookup', () => {
  for (const mode of ['build', 'cup']) {
    const start = createGame(mode, baseFilter(), 61)
    const game = advance(start, start.current.ids.slice(0, start.current.take).reverse())
    const code = codeFor(game, true)
    for (const text of [
      code,
      code.toLowerCase(),
      code.replaceAll('-', '-\n'),
      '#code=' + code,
      'https://example.org/Dollector/#code=' + code,
      'https://example.org/base/Dollector/share/?code=' + code,
      'https://example.org/catalog/share/?code=' + code,
      'http://localhost:4321/collection/?code=' + code,
      '/share/?code=' + code,
      '?code=' + code,
    ]) {
      const incoming = readChallenge(text)
      assert.equal(incoming.prediction, false)
      assert.deepEqual(incoming.game, game)
      assert.ok(compatible(incoming.game, start))
      assert.deepEqual(restart(incoming.game), start)
    }
    assert.equal(codeFor(game), codeFor(start))
    assert.ok(!compatible(game, createGame(mode, baseFilter(), 12)))
  }
})

test('named saves survive URL encoding and additional query parameters', () => {
  const game = openBox(newCases([], 0, 17), 0)
  const name = 'Моя партия № 1'
  const code = saveCode(game, true, false, name)
  const params = new URLSearchParams({ source: 'chat', code })
  const link = 'https://example.org/Dollector/share/?' + params
  assert.deepEqual(readChallenge(link), { game, prediction: false, name })
  assert.equal(editionId(link), undefined)
})

test('a retired mode can only be viewed and shared as the original recording', () => {
  const code = 'DL-R-8J282-22426-247C9-4E'
  const { game, prediction } = readChallenge('https://example.org/Dollector/#code=' + code)
  assert.equal(game.mode, 'recording')
  assert.equal(game.history.length, 8)
  assert.equal(prediction, false)
  assert.equal(codeFor(game, true), code)
  assert.throws(() => codeFor(game), RangeError)
  assert.throws(() => codeFor(game, true, true), RangeError)
  assert.throws(() => restart(game), RangeError)
  assert.throws(() => readChallenge('DL-8J282-22426-FW5'), RangeError)
  assert.throws(() => readChallenge(code.replace('DL-R-', 'DL-P-')), RangeError)
  assert.ok(!compatible(game, game))
})

test('personal forecasts and legacy links reproduce the same ordered choices', () => {
  let game = createGame('build', baseFilter(), 117)
  for (let i = 0; i < collectionRounds(game.pool.length); i++)
    game = advance(game, game.current.ids.slice(-game.current.take))
  const old = encodePrediction({ ids: game.pool, picks: game.history.map((round) => round.picks) })
  const code = codeFor(game, true, true)
  for (const input of [code, 'https://example.org/#together=' + old]) {
    const challenge = readChallenge(input)
    assert.equal(challenge.prediction, true)
    assert.deepEqual(challenge.game.history, game.history)
    assert.ok(compatible(game, challenge.game))
  }
})

test('box codes keep selected lines, order and guarantees at the maximum game length', (t) => {
  assert.deepEqual(new Set(cases[0].pool), new Set(archiveIds))
  const game = newCases([], 3, 0xffffffff)
  assert.equal(game.version, 5)
  let current = game
  for (let i = 0; i < MAX_OPENINGS; i++) {
    const box = (i + 3) % cases.length
    const before = current
    current = openBox(current, box)
    const reward = current.history.at(-1)
    assert.equal(before.history.length, i)
    assert.ok(cases[box].pool.includes(reward.id))
    assert.equal(reward.tier, rarityOf(reward.id))
    assert.ok(current.pity < 10)
    if (i === 15) {
      const imported = readChallenge(codeFor(current, true)).game
      assert.deepEqual(imported, current)
      const fixed = t.mock.method(crypto, 'getRandomValues', (words) => words.fill(0))
      assert.deepEqual(openBox(current, 1), openBox(imported, 1))
      fixed.mock.restore()
    }
  }
  assert.equal(codeFor(game), codeFor(current))
  assert.deepEqual(restart(current), game)
  assert.deepEqual(readChallenge(codeFor(current, true)).game, current)
  assert.throws(() => openBox(current, 0))
  const series = lines.slice(0, 40)
  const filtered = openBox(newCases(series, 0, 500), 0)
  const copy = readChallenge(codeFor(filtered, true)).game
  assert.ok(series.includes(cards[copy.history[0].id].line))
  assert.deepEqual(new Set(copy.series), new Set(series))
  assert.ok(compatible(filtered, copy))
  assert.ok(!compatible(filtered, game))
})

test('new openings always use fresh draws after import, continuation and restart', (t) => {
  let word = 0
  const random = t.mock.method(crypto, 'getRandomValues', (words) => words.fill(word))
  const game = newCases([], 0, 17)
  const modern = codeFor(openBox(game, 0), true)
  assert.match(modern, /^DL-X-/)
  assert.equal(random.mock.callCount(), 2)
  for (const code of [codeFor(game), modern, 'DL-B-62222-3DE27-G2CST-7', 'DL-B-62222-3CW22-N4MJJ-C6']) {
    const calls = random.mock.callCount()
    const source = readChallenge(code).game
    const start = restart(source)
    assert.equal(start.legacy, undefined)
    assert.equal(random.mock.callCount(), calls)
    for (const before of [source, start]) {
      const original = structuredClone(before)
      const previous = random.mock.callCount()
      word = 0
      const first = openBox(before, 0)
      assert.equal(random.mock.callCount(), previous + 2)
      word = 0xe0000000
      const second = openBox(before, 0)
      assert.equal(random.mock.callCount(), previous + 4)
      assert.notDeepEqual(first.history.at(-1), second.history.at(-1))
      assert.deepEqual(before, original)
      for (const next of [first, second]) {
        assert.equal(next.legacy, undefined)
        assert.deepEqual(next.history.slice(0, -1), before.history)
        assert.equal(codeFor(next), codeFor(source))
        assert.ok(compatible(next, source))
        const replay = codeFor(next, true)
        assert.match(replay, /^DL-X-/)
        assert.deepEqual(readChallenge(replay).game, next)
      }
      assert.equal(random.mock.callCount(), previous + 4)
    }
  }
})

test('replays work without fresh randomness but new openings cannot silently fall back', (t) => {
  const modern = codeFor(openBox(newCases([], 0, 13), 0), true)
  const unavailable = new Error('Randomness unavailable')
  t.mock.method(crypto, 'getRandomValues', () => {
    throw unavailable
  })
  for (const code of [modern, 'DL-B-62222-3CW22-N4MJJ-C6']) {
    const { game } = readChallenge(code)
    const previous = structuredClone(game)
    assert.throws(() => openBox(game, 0), unavailable)
    assert.deepEqual(game, previous)
    assert.equal(codeFor(game, true), code)
  }
})

function checkLegacyContinuation(game, code, reward) {
  assert.equal(game.legacy, true)
  const next = readChallenge(code).game
  assert.equal(next.legacy, true)
  assert.deepEqual(next.history, [...game.history, reward])
  assert.equal(codeFor(next, true), code)
  assert.ok(compatible(game, next))
}

test('box codes preserve the original draw order, ratings, restarts and continuations', () => {
  const code = 'DL-B-62222-3DE27-G2CST-7'
  const { game } = readChallenge(code)
  assert.equal(game.version, 1)
  assert.deepEqual(game.history, [
    { box: 3, id: 'MHG3CARFFS', tier: 5 },
    { box: 4, id: 'MH13SDCCFSWS', tier: 0 },
    { box: 0, id: 'MH11GMT3PML', tier: 0 },
    { box: 1, id: 'MH13ARTCRS', tier: 0 },
    { box: 2, id: 'MHG2PAGFS', tier: 1 },
  ])
  assert.equal(codeFor(game, true), code)
  const start = restart(game)
  assert.equal(start.version, 1)
  assert.equal(codeFor(start), 'DL-B-62222-3DE22-88G')
  assert.deepEqual(readChallenge('DL-B-62222-3DE23-E2CQ').game.history[0], game.history[0])
  checkLegacyContinuation(game, 'DL-B-62222-3DE28-G2C28-BG', { box: 0, id: 'MH11CAMAOPTEG', tier: 0 })
  const current = newCases(game.series, game.first, game.seed, 3)
  assert.equal(current.version, 3)
  assert.ok(!compatible(game, current))
  assert.deepEqual(readChallenge(codeFor(current)).game, current)
  const filtered = readChallenge('DL-B-62222-29L62-2324S-642AX-Z').game
  assert.equal(filtered.version, 1)
  assert.deepEqual(
    filtered.history.map(({ id }) => id),
    ['HDW24', 'JHK56', 'HYV97', 'BBC41', 'HDW25'],
  )
  checkLegacyContinuation(filtered, 'DL-B-62222-29L62-2325A-64256-L', { box: 0, id: 'HYV94', tier: 1 })
})

test('V2 box codes preserve the previous grades, filtered draws and continuations', () => {
  const code = 'DL-B-62222-3CW22-N4MJJ-C6'
  const { game } = readChallenge(code)
  assert.equal(game.version, 2)
  assert.deepEqual(game.history, [
    { box: 0, id: 'MHG3FBDR2', tier: 1 },
    { box: 1, id: 'MH13GNOSPEC', tier: 1 },
    { box: 2, id: 'MHG216BBCW', tier: 0 },
    { box: 3, id: 'MHG3CDLB', tier: 0 },
    { box: 4, id: 'JDR71', tier: 1 },
  ])
  assert.equal(codeFor(game, true), code)
  assert.equal(codeFor(restart(game)), 'DL-B-62222-3CW22-284K')
  checkLegacyContinuation(game, 'DL-B-62222-3CW22-S4MJ2-R9M', { box: 0, id: 'MHG3GP6PTS', tier: 0 })
  const current = newCases(game.series, game.first, game.seed, 3)
  assert.equal(codeFor(current), 'DL-B-62222-3CS22-2KQP')
  assert.ok(!compatible(game, current))
  const filteredCode = 'DL-B-65PRM-APWBJ-32NBL-CCW52-9JCG2-22222-282G'
  const filtered = readChallenge(filteredCode).game
  assert.deepEqual(
    filtered.history.map(({ id }) => id),
    [
      'HXH83',
      'JDR65',
      'MHG2HHVMC',
      'HXH81',
      'JMG88',
      'HXH80',
      'MH10BCLB',
      'HXH79',
      'HXH82',
      'HXH79',
      'HDW25',
      'MH10BCFS',
      'JHK56',
      'HXH81',
      'HXH80',
    ],
  )
  checkLegacyContinuation(filtered, 'DL-B-65PRM-APWBJ-32NBL-CCW52-A2CG2-22222-26TG', {
    box: 0,
    id: 'HXH81',
    tier: 0,
  })
  assert.equal(codeFor(filtered, true), filteredCode)
})

test('damaged codes, unrelated links and invalid box choices fail before play', () => {
  const box = codeFor(openBox(newCases(), 0), true)
  const missing = encodeCode('DL-B-', (out) => {
    out.put(0, 32)
    out.put(0, 3)
    writeSeries(out, [])
    out.put(1, 11)
    out.put(7, 3)
  })
  for (const text of [
    '',
    '#code=%',
    '#together=bad',
    'https://example.org/#other=' + box,
    'https://example.org/share/?other=' + box,
    '/share/?code=' + box + '&code=bad',
    '/catalog/' + box + '/',
    box.slice(0, -1),
    missing,
    'DL-' + '4'.repeat(10000),
  ])
    assert.throws(() => readChallenge(text))
})
