import assert from 'node:assert/strict'
import test from 'node:test'
import { caseReel, caseReels } from '../src/game/caseReel.ts'
import {
  caseCode,
  cases,
  MAX_BATCH,
  MAX_OPENINGS,
  newCases,
  openBox,
  readCases,
} from '../src/game/cases.ts'
import { casePool } from '../src/game/deck.ts'

function compareBatch(before, box, count) {
  const initial = structuredClone(before)
  const pool = casePool(cases[box].pool, before.series)
  const batch = openBox(before, box, count)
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
  assert.deepEqual(before, initial)
  assert.deepEqual(batch, game)
  assert.equal(caseCode(batch, true), caseCode(game, true))
  assert.deepEqual(readCases(caseCode(batch, true)), game)
  return { batch, reels }
}

test('case batch: all sizes match single openings, reels and replay codes in each version', () => {
  assert.equal(MAX_BATCH, 10)
  for (const version of [1, 2, 3]) {
    let game = newCases([], 0, 0xabcdef01, version)
    for (let count = 1; count <= MAX_BATCH; count++) {
      game = compareBatch(game, (count - 1) % cases.length, count).batch
    }
  }
})

test('case batch: ten reels share portraits without repeating cards within a large reel', () => {
  const game = newCases([], 0, 7)
  const { reels, batch } = compareBatch(game, 0, 10)
  const portraits = new Set(reels.flatMap(({ slots }) => slots.map(({ id }) => id)))
  assert.ok(portraits.size <= 101)
  for (const { slots } of reels) {
    assert.equal(new Set(slots.map(({ id }) => id)).size, slots.length)
  }
  const filtered = cases[0].pool.filter((id) => id !== batch.history[0].id)
  assert.throws(() => caseReels(filtered, game, batch.history), RangeError)
})

test('case batch: the guarantee applies to the correct reel and then resets', () => {
  const start = openBox(newCases([], 0, 7), 0, 8)
  assert.equal(start.pity, 8)
  const { reels } = compareBatch(start, 0, 10)
  assert.ok(reels[0].slots[reels[0].target].tier < 2)
  assert.ok(reels[1].slots.every(({ tier }) => tier >= 2))
  assert.ok(reels[2].slots.some(({ tier }) => tier < 2))
})

test('case batch: filtered boxes allow repeat editions and defer unavailable guarantees', () => {
  const start = newCases(['Moonspell Magic', 'American Girl'], 3, 0)
  const { batch } = compareBatch(start, 3, 10)
  assert.equal(batch.pity, 9)
  const { batch: next } = compareBatch(batch, 4, 10)
  assert.equal(next.pity, 0)
  assert.equal(new Set(next.history.slice(-10).map(({ id }) => id)).size, 1)
  assert.throws(() => openBox(start, 1, 10), RangeError)
})

test('case batch: invalid inputs and oversized final batches leave the game unchanged', () => {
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
  const { batch } = compareBatch(game, 0, remaining)
  assert.equal(batch.history.length, MAX_OPENINGS)
  assert.throws(() => openBox(batch, 0), RangeError)
})
