import assert from 'node:assert/strict'
import test from 'node:test'
import { caseReel, tierColors } from '../src/game/caseReel.ts'
import { caseCode, casesFor, cases, newCases, openBox, readCases } from '../src/game/cases.ts'
import { cards, casePool, tiers } from '../src/game/deck.ts'
import { rarityV2 } from '../src/game/rarityV2.ts'
import { rarityOf } from '../src/reference/rarity.ts'

test('case reel: every stop matches the saved opening and uses only eligible editions', () => {
  assert.equal(tierColors.length, tiers.length)
  for (const [box, chest] of cases.entries()) {
    const series = [...new Set([cards[chest.pool[0]].line, cards[chest.pool.at(-1)].line])]
    const pool = casePool(chest.pool, series)
    let game = newCases(series, box, 0xabcdef01)
    for (let count = 0; count < 12; count++) {
      const initial = structuredClone(game)
      const next = openBox(game, box)
      const reward = next.history.at(-1)
      const reel = caseReel(pool, game, reward)
      const { slots, target, offset } = reel
      assert.deepEqual(slots[target], { id: reward.id, tier: reward.tier })
      assert.ok(Math.abs(offset) < 0.4)
      assert.ok(slots.every(({ id, tier }) => pool.includes(id) && tier === rarityOf(id)))
      if (game.pity >= 9 && pool.some((id) => rarityOf(id) >= 2)) {
        assert.ok(slots.every(({ tier }) => tier >= 2))
      }
      assert.deepEqual(game, initial)
      const restored = readCases(caseCode(game, true))
      const saved = readCases(caseCode(next, true))
      assert.deepEqual(saved, next)
      assert.deepEqual(caseReel(pool, restored, saved.history.at(-1)), reel)
      game = next
    }
  }
})

test('case reel: a single eligible edition and the guaranteed rare opening work together', () => {
  const before = { ...newCases([], 0, 0), pity: 9 }
  const reward = openBox(before, 0).history[0]
  const { slots, target } = caseReel([reward.id], before, reward)
  assert.ok(slots.every(({ id, tier }) => id === reward.id && tier >= 2))
  assert.equal(slots[target].tier, reward.tier)
  assert.throws(() => caseReel([], before, reward), RangeError)
})

test('case reel: a large pool displays distinct cards and leaves room around both ends', () => {
  const game = newCases([], 0, 100)
  const reward = openBox(game, 0).history[0]
  const { slots, start, target } = caseReel(casesFor(game.version)[0].pool, game, reward)
  assert.equal(new Set(slots.map(({ id }) => id)).size, slots.length)
  assert.ok(start >= 4 && slots.length - target > 4)
})

test('case reel: V2 uses the previous grades for all slots, including guaranteed openings', () => {
  const start = readCases('DL-B-62222-3CW22-284K')
  for (const pity of [0, 9]) {
    const game = { ...start, pity }
    const reward = openBox(game, 0).history[0]
    const { slots, target } = caseReel(casesFor(game.version)[0].pool, game, reward)
    assert.deepEqual(slots[target], { id: reward.id, tier: reward.tier })
    assert.ok(slots.every(({ id, tier }) => tier === rarityV2(id)))
    if (pity === 9) assert.ok(slots.every(({ tier }) => tier >= 2))
  }
})

test('case reel: the original version still lands on the original independently rolled tier', () => {
  const game = readCases('DL-B-62222-3DE22-88G')
  const reward = readCases('DL-B-62222-3DE23-E2CQ').history[0]
  const { slots, target } = caseReel(cases[3].pool, game, reward)
  assert.deepEqual(slots[target], { id: 'MHG3CARFFS', tier: 5 })
})
