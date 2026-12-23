import assert from 'node:assert/strict'
import test from 'node:test'
import { stageTitle } from '../src/game/comparison.ts'
import { advance, collectionRounds, cupStage, draw, start } from '../src/game/engine.ts'

const ids = Array.from({ length: 1024 }, (_, id) => `SKU${id}`)
const chooseFirst = (game) => advance(game, game.current.ids.slice(0, game.current.take))

for (const [size, rounds, collected] of [
  [2, 1, 1],
  [3, 1, 1],
  [6, 1, 3],
  [7, 2, 3],
  [12, 2, 6],
  [24, 4, 12],
  [48, 8, 24],
  [949, 159, 474],
]) {
  test(`build: ${size} candidates in ${rounds} rounds`, () => {
    let game = start('build', ids, size)
    assert.equal(game.total, rounds)
    const expected = []
    let position = 0
    for (let step = 1; step <= rounds; step++) {
      assert.equal(game.step, step)
      assert.equal(game.winner, null)
      const { ids: batch, take } = game.current
      assert.equal(new Set(batch).size, batch.length)
      assert.deepEqual(batch, ids.slice(position, position + batch.length))
      position += batch.length
      const picks = batch.slice(-take).reverse()
      expected.push(...picks)
      game = advance(JSON.parse(JSON.stringify(game)), picks)
      assert.deepEqual(game.collected, expected)
      assert.equal(game.history.length, step)
    }
    assert.equal(position, size)
    assert.equal(game.collected.length, collected)
    assert.deepEqual(
      game.collected,
      game.history.flatMap((m) => m.picks),
    )
    assert.deepEqual(game.pending, [])
    assert.equal(game.current, null)
    assert.equal(game.winner, null)
    assert.equal(game.step, rounds + 1)
    assert.throws(() => advance(game, [ids[0]]), RangeError)
  })
}

test('build: each candidate appears once and every chosen card stays on the shelf', () => {
  for (const size of [...Array.from({ length: 95 }, (_, i) => i + 2), 949]) {
    const pool = ids.slice(0, size)
    let game = start('build', pool)
    const seen = []
    const selected = []
    assert.equal(collectionRounds(size), Math.ceil(size / 6))
    assert.equal(game.total, collectionRounds(size))
    while (game.current) {
      assert.ok(game.step <= game.total)
      const { ids: batch, take, label } = game.current
      assert.ok(batch.length >= 2 && batch.length <= 6)
      assert.equal(new Set(batch).size, batch.length)
      assert.ok(take >= 1 && take < batch.length)
      const picks = batch.slice(-take)
      assert.equal(label, 'Сбор коллекции')
      assert.equal(take, Math.floor(batch.length / 2))
      seen.push(...batch)
      selected.push(...picks)
      game = advance(game, picks)
      assert.deepEqual(game.collected, selected)
    }
    assert.deepEqual(seen, pool)
    assert.equal(selected.length, Math.floor(size / 2))
    assert.equal(game.history.length, game.total)
    assert.equal(game.step, game.total + 1)
    assert.equal(game.winner, null)
  }
})

test('build: seven remaining entries make a group of four and a group of three', () => {
  for (const size of [7, 13, 19, 949]) {
    let game = start('build', ids, size)
    for (let i = 0; i < collectionRounds(size) - 2; i++) game = chooseFirst(game)
    assert.deepEqual(game.current.ids, ids.slice(size - 7, size - 3))
    assert.equal(game.current.take, 2)
    game = chooseFirst(game)
    assert.deepEqual(game.current.ids, ids.slice(size - 3, size))
    assert.equal(game.current.take, 1)
  }
})

test('cup: live matches and replays change stages only at bracket boundaries', () => {
  const labels = [
    '1/512 финала',
    '1/256 финала',
    '1/128 финала',
    '1/64 финала',
    '1/32 финала',
    '1/16 финала',
    '1/8 финала',
    'Четвертьфинал',
    'Полуфинал',
    'Финал',
  ]
  for (const [size, matches] of [
    [2, [1]],
    [6, [2, 2, 1]],
    [8, [4, 2, 1]],
    [9, [1, 4, 2, 1]],
    [949, [437, 256, 128, 64, 32, 16, 8, 4, 2, 1]],
  ]) {
    let game = start('cup', ids, size)
    const total = matches.length
    const expected = []
    for (const [stage, count] of matches.entries()) {
      const label = labels.at(stage - total)
      for (let i = 0; i < count; i++) {
        assert.deepEqual(cupStage(size, game.pending.length), { label, index: stage + 1, total })
        assert.equal(game.current.label, label)
        expected.push(label)
        game = chooseFirst(game)
      }
    }
    assert.equal(game.current, null)
    assert.deepEqual(
      game.history.map((_, i) => stageTitle(game, i)),
      expected,
    )
  }
})

test('cup: an active stage requires a valid number of remaining entrants', () => {
  for (const [size, remaining] of [
    [1, 1],
    [4, 1],
    [4, 5],
    [4, 2.5],
    [NaN, 2],
    [4, Infinity],
  ]) {
    assert.throws(() => cupStage(size, remaining), RangeError)
  }
})

test('cup: each candidate faces one opponent per stage and only the winner is collected', () => {
  for (const size of [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024]) {
    let game = start('cup', ids, size)
    let candidates = ids.slice(0, size)
    while (candidates.length > 1) {
      const winners = []
      for (let i = 0; i < candidates.length; i += 2) {
        assert.deepEqual(game.current.ids, candidates.slice(i, i + 2))
        assert.deepEqual(game.collected, [])
        assert.equal(game.current.take, 1)
        const pick = candidates[i + 1]
        winners.push(pick)
        game = advance(game, [pick])
      }
      candidates = winners
    }
    assert.equal(game.total, size - 1)
    assert.equal(game.step, size)
    assert.deepEqual(game.collected, [ids[size - 1]])
    assert.equal(game.winner, ids[size - 1])
    assert.equal(game.current, null)
  }
})

test('cup: preliminary winners and byes are spread across the full bracket', () => {
  for (const size of [3, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 17, 127, 129, 949]) {
    const pool = ids.slice(0, size)
    const bracket = 2 ** Math.floor(Math.log2(size))
    const qualifiers = size - bracket
    const byes = pool.slice(qualifiers * 2)
    const through = []
    let game = start('cup', pool)
    assert.equal(game.total, size - 1)
    for (let i = 0; i < qualifiers; i++) {
      assert.deepEqual(game.current.ids, pool.slice(i * 2, i * 2 + 2))
      through.push(game.current.ids[0])
      game = chooseFirst(game)
    }
    assert.deepEqual(new Set(game.pending), new Set([...byes, ...through]))
    for (let width = 2; width < bracket; width *= 2) {
      const counts = []
      for (let i = 0; i < bracket; i += width) {
        counts.push(game.pending.slice(i, i + width).filter((id) => byes.includes(id)).length)
      }
      assert.ok(Math.max(...counts) - Math.min(...counts) <= 1)
    }
    while (game.current) {
      const round = game.pending
      for (let i = 0; i < round.length; i += 2) {
        assert.deepEqual(game.current.ids, round.slice(i, i + 2))
        assert.deepEqual(game.collected, [])
        game = chooseFirst(game)
      }
    }
    assert.equal(game.history.length, size - 1)
    assert.equal(game.step, size)
    assert.deepEqual(game.collected, [game.winner])
  }
})

test('build and cup: saved choices reproduce the exact game, including unfinished rounds', () => {
  for (const mode of ['build', 'cup']) {
    for (const size of [2, 3, 6, 7, 12, 13, 24, 48, 128, 949]) {
      let game = start(mode, ids, size)
      while (game.current) {
        if (game.step === Math.ceil(game.total / 2)) {
          game = JSON.parse(JSON.stringify(game))
          const restored = game.history.reduce((g, m) => advance(g, m.picks), start(mode, game.pool))
          assert.deepEqual(restored, game)
        }
        game = advance(game, game.current.ids.slice(-game.current.take).reverse())
      }
      const restored = game.history.reduce((g, m) => advance(g, m.picks), start(mode, game.pool))
      assert.deepEqual(restored, game)
    }
  }
})

test('only collections and championships can start or advance', () => {
  const game = start('cup', ids, 4)
  for (const mode of ['duel', 'recording']) {
    assert.throws(() => start(mode, ids, 4), RangeError)
    assert.throws(() => advance({ ...game, mode }, [ids[0]]), RangeError)
  }
})

test('start and advance isolate inputs and reject invalid games or picks', () => {
  for (const args of [
    ['cup', ids, 0],
    ['cup', ids, 3.5],
    ['build', ids, 0],
    ['build', ids, 1],
    ['build', ids, 2.5],
    ['cup', ids, 1],
    ['build', ['A'], 1],
    ['build', ['A'], 12],
    ['cup', ['A', 'A'], 2],
    ['cup', ['A', '']],
    ['bad', ids, 6],
    ['cup', ['A', 2], 2],
    ['build', ['A', NaN]],
    ['cup', Array(2), 2],
  ])
    assert.throws(() => start(...args), RangeError)
  const source = ids.slice(0, 12)
  const game = start('build', source, 12)
  source.reverse()
  const before = structuredClone(game)
  const picks = [ids[1], ids[0], ids[4]]
  const next = advance(game, picks)
  picks.pop()
  assert.deepEqual(next.history, [{ ids: ids.slice(0, 6), picks: [ids[1], ids[0], ids[4]] }])
  for (const invalid of [
    ids.slice(0, 2),
    [ids[1], ids[1], ids[2]],
    [ids[0], ids[3], ids[8]],
    ids.slice(0, 4),
    [ids[0], 1, ids[2]],
    Array(3),
  ]) {
    assert.throws(() => advance(game, invalid), RangeError)
  }
  assert.deepEqual(game, before)
})

test('draw: base odds and tenth-opening guarantee hold across all tickets', (t) => {
  let value = 0
  t.mock.method(Math, 'random', () => value)
  for (const sinceRare of [0, 8, 9, 15]) {
    const expected = sinceRare < 9 ? [5500, 2700, 1200, 500, 95, 5] : [0, 0, 1200, 500, 95, 5]
    const total = expected.reduce((acc, n) => acc + n, 0)
    const counts = Array(6).fill(0)
    for (let i = 0; i < total; i++) {
      value = (i + 0.5) / total
      const { id, tier } = draw([ids[0]], [ids[0]], sinceRare)
      assert.equal(id, ids[0])
      counts[tier]++
    }
    assert.deepEqual(counts, expected)
  }
})

test('draw: new candidates have double weight and duplicates remain possible', (t) => {
  let value = 0
  t.mock.method(Math, 'random', () => value)
  const results = []
  for (value of [0, 0.5, 0.99]) results.push(draw(['A', 'B'], ['A'], 0).id)
  assert.deepEqual(results, ['A', 'B', 'B'])
  assert.throws(() => draw([], [], 0), RangeError)
  assert.throws(() => draw(['A', 'A'], [], 0), RangeError)
  assert.throws(() => draw(['A'], [], -1), RangeError)
})
