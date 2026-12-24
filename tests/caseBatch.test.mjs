import assert from 'node:assert/strict'
import test from 'node:test'
import { caseReel, caseReels } from '../src/game/caseReel.ts'
import {
  CASE_VERSION,
  caseCode,
  caseOdds,
  caseRarity,
  cases,
  casesFor,
  MAX_BATCH,
  MAX_OPENINGS,
  newCases,
  openBox,
  picturedCases,
  readCases,
} from '../src/game/cases.ts'
import { cards, casePool, lineOptions } from '../src/game/deck.ts'
import { compatible, restart } from '../src/game/share.ts'
import { brands, hasPhoto } from '../src/reference/collections.ts'
import { rarityOf } from '../src/reference/rarity.ts'

function compareBatch(t, before, box, count) {
  const initial = structuredClone(before)
  const pool = casePool(
    casesFor(before.version)[box].pool,
    before.series,
    before.franchises,
    before.photosOnly,
  )
  let cursor = 0
  const random = t.mock.method(crypto, 'getRandomValues', (words) =>
    words.fill((cursor++ * 0x9e3779b9) >>> 0),
  )
  const batch = openBox(before, box, count)
  assert.equal(cursor, count * 2)
  cursor = 0
  const rewards = batch.history.slice(before.history.length)
  const reels = caseReels(pool, before, rewards)
  assert.deepEqual(reels, caseReels(pool, before, rewards))
  let game = before
  assert.equal(reels.length, count)
  for (const reel of reels) {
    const next = openBox(game, box)
    const reward = next.history.at(-1)
    if (count === 1 || game.pity >= 9) assert.deepEqual(reel, caseReel(pool, game, reward))
    assert.ok(reel.slots.every(({ id }) => pool.includes(id)))
    assert.deepEqual(reel.slots[reel.target], { id: reward.id, tier: reward.tier })
    game = next
  }
  assert.equal(cursor, count * 2)
  random.mock.restore()
  assert.deepEqual(before, initial)
  assert.deepEqual(batch, game)
  assert.match(caseCode(batch, true), /^DL-X-/)
  assert.equal(caseCode(batch, true), caseCode(game, true))
  assert.deepEqual(readCases(caseCode(batch, true)), game)
  return { batch, reels }
}

test('case batch: identical rolls match single openings, reels and replay codes in each version', (t) => {
  assert.equal(MAX_BATCH, 10)
  for (const version of [1, 2, 3, 4, 5]) {
    let game = newCases([], 0, 0xabcdef01, version)
    for (let count = 1; count <= MAX_BATCH; count++) {
      game = compareBatch(t, game, (count - 1) % casesFor(version).length, count).batch
    }
  }
})

test('old multi-brand codes retain the original rarity scale and guarantee counter', () => {
  const code = 'DL-X-62222-2CRS2-22222-G2428-R272H-P28J2-2A4JM-YW2A2-K22Y2-232B2-9JJEF-F'
  const game = readCases(code)
  assert.equal(game.version, 4)
  assert.equal(game.photosOnly, true)
  assert.deepEqual(
    game.history.map((item) => item.tier),
    [4, 1, 0, 0, 5, 5, 4],
  )
  assert.equal(game.pity, 0)
  assert.equal(caseCode(game, true), code)
  assert.notEqual(game.history[3].tier, rarityOf('MLP-5111'))
})

test('new boxes, filtered odds and replays agree with every current rating', () => {
  for (const { pool } of cases) {
    const current = new Set(pool.map(rarityOf))
    const { normal, guaranteed } = caseOdds(pool)
    assert.ok(Math.abs(normal.reduce((sum, p) => sum + p, 0) - 1) < 1e-10)
    for (const [tier, chance] of normal.entries()) {
      assert.equal(chance > 0, current.has(tier))
      assert.equal((guaranteed?.[tier] ?? 0) > 0, current.has(tier) && tier >= 2)
    }
    for (const id of pool) assert.equal(caseRarity[CASE_VERSION](id), rarityOf(id), id)
  }
  const changed = ['MLP-5111']
  assert.equal(caseOdds(changed, 4).normal[0], 1)
  assert.equal(caseOdds(changed).normal[5], 1)
  assert.equal(caseOdds(changed, 4).guaranteed, null)
  assert.equal(caseOdds(changed).guaranteed[5], 1)
})

test('case batch: the photo filter survives imports, restarts, draws and replays', (t) => {
  const original = newCases([], 0, 42)
  assert.equal(caseCode(newCases([], 0, 42, 4)), 'DL-X-62222-2CJ22-22222-RZP')
  assert.deepEqual(readCases(caseCode(original)), original)
  assert.equal(picturedCases().photosOnly, true)
  for (const version of [1, 2, 3])
    assert.throws(() => newCases([], 0, 42, version, [], true), RangeError)
  const box = cases.findIndex(({ name }) => name === brands.SHP)
  const game = newCases([], box, 42, 5, [brands.SHP], true)
  const full = newCases([], box, 42, 5, [brands.SHP])
  assert.equal(compatible(game, full), false)
  assert.deepEqual(readCases(caseCode(game)), game)
  const { batch, reels } = compareBatch(t, game, box, 10)
  assert.deepEqual(restart(batch), game)
  assert.deepEqual(readCases(caseCode(batch)), game)
  assert.ok(batch.history.every(({ id }) => hasPhoto(id)))
  assert.ok(reels.every(({ slots }) => slots.every(({ id }) => hasPhoto(id))))
  const missing = cases[box].pool.find((id) => !hasPhoto(id))
  if (missing) {
    const tier = rarityOf(missing)
    const history = [{ box, id: missing, tier }]
    const replay = { ...full, history, pity: tier < 2 ? 1 : 0 }
    assert.deepEqual(readCases(caseCode(replay, true)), replay)
    assert.throws(() => caseCode({ ...replay, photosOnly: true }, true), RangeError)
  }
})

test('case batch: photo-only lines exclude empty pools and can defer guarantees', () => {
  const groups = Map.groupBy(cases[0].pool, (id) => cards[id].line)
  const options = new Set(lineOptions([], true))
  for (const [line, ids] of groups) {
    const eligible = ids.filter(hasPhoto)
    assert.equal(options.has(line), !!eligible.length)
    if (!eligible.length) {
      assert.throws(() => newCases([line], 0, 42, CASE_VERSION, [], true), RangeError)
    } else if (ids.some((id) => rarityOf(id) >= 2) && eligible.every((id) => rarityOf(id) < 2)) {
      const batch = openBox(newCases([line], 0, 42, CASE_VERSION, [], true), 0, 10)
      assert.ok(batch.history.every(({ id }) => eligible.includes(id)))
      assert.equal(batch.pity, 9)
      assert.deepEqual(readCases(caseCode(batch, true)), batch)
    }
  }
})

test('case batch: ten reels share portraits without repeating cards within a large reel', (t) => {
  const game = newCases([], 0, 7)
  const { reels, batch } = compareBatch(t, game, 0, 10)
  const portraits = new Set(reels.flatMap(({ slots }) => slots.map(({ id }) => id)))
  assert.ok(portraits.size <= 101)
  for (const { slots } of reels) {
    assert.equal(new Set(slots.map(({ id }) => id)).size, slots.length)
  }
  const filtered = cases[0].pool.filter((id) => id !== batch.history[0].id)
  assert.throws(() => caseReels(filtered, game, batch.history), RangeError)
})

test('case batch: the guarantee applies to the correct reel and then resets', (t) => {
  const low = t.mock.method(crypto, 'getRandomValues', (words) => words.fill(0))
  const start = openBox(newCases([], 0, 7), 0, 8)
  low.mock.restore()
  assert.equal(start.pity, 8)
  const { reels } = compareBatch(t, start, 0, 10)
  assert.ok(reels[0].slots[reels[0].target].tier < 2)
  assert.ok(reels[1].slots.every(({ tier }) => tier >= 2))
  assert.ok(reels[2].slots.some(({ tier }) => tier < 2))
})

test('case batch: filtered boxes allow repeat editions and defer unavailable guarantees', (t) => {
  const start = newCases(['Moonspell Magic', 'American Girl'], 3, 0)
  const { batch } = compareBatch(t, start, 3, 10)
  assert.equal(batch.pity, 9)
  const { batch: next } = compareBatch(t, batch, 4, 10)
  assert.equal(next.pity, 0)
  assert.equal(new Set(next.history.slice(-10).map(({ id }) => id)).size, 1)
  assert.throws(() => openBox(start, 1, 10), RangeError)
})

test('case batch: invalid inputs and oversized final batches leave the game unchanged', (t) => {
  let game = newCases([], 0, 42)
  for (const count of [0, -1, 1.5, NaN, Infinity, '2', null, MAX_BATCH + 1]) {
    assert.throws(() => openBox(game, 0, count), RangeError)
  }
  for (const box of [-1, 0.5, '0', cases.length]) {
    assert.throws(() => openBox(game, box, 10), RangeError)
  }
  while (game.history.length + MAX_BATCH < MAX_OPENINGS) game = openBox(game, 0, MAX_BATCH)
  const remaining = MAX_OPENINGS - game.history.length
  const snapshot = structuredClone(game)
  assert.throws(() => openBox(game, 0, remaining + 1), RangeError)
  assert.deepEqual(game, snapshot)
  const { batch } = compareBatch(t, game, 0, remaining)
  assert.equal(batch.history.length, MAX_OPENINGS)
  assert.throws(() => openBox(batch, 0), RangeError)
})

test('case batch: a failed draw never commits partial rewards or changes the guarantee', (t) => {
  const game = newCases([], 0, 42)
  const before = structuredClone(game)
  const unavailable = new Error('Randomness unavailable')
  let rolls = 0
  t.mock.method(crypto, 'getRandomValues', (words) => {
    if (++rolls === MAX_BATCH * 2) throw unavailable
    return words.fill(0)
  })
  assert.throws(() => openBox(game, 0, MAX_BATCH), unavailable)
  assert.deepEqual(game, before)
})
