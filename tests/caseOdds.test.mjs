import assert from 'node:assert/strict'
import test from 'node:test'
import { caseOdds, cases, newCases, openBox } from '../src/game/cases.ts'
import { cards, casePool, tiers } from '../src/game/deck.ts'
import { seededRandom } from '../src/game/engine.ts'
import { rarityV2 } from '../src/game/rarityV2.ts'
import { rarityOf } from '../src/reference/rarity.ts'

const catalog = cases[0].pool
const groups = tiers.map((_, tier) => catalog.filter((id) => rarityOf(id) === tier))

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} ≠ ${expected}`)
}

test('case odds: rarer editions have strictly lower base weights across all filtered pools', () => {
  assert.ok(groups.every((group) => group.length))
  const full = caseOdds(catalog)
  full.normal.forEach((chance, i) => close(chance, [0.55, 0.27, 0.12, 0.05, 0.0095, 0.0005][i]))
  const base = groups.map((group, tier) => full.normal[tier] / group.length)
  assert.ok(base.every((weight, i) => weight > 0 && (!i || weight < base[i - 1])))
  for (const pool of [...cases.map((box) => box.pool), groups.map((group) => group[0])]) {
    const weights = base.map((weight, i) => weight * pool.filter((id) => rarityOf(id) === i).length)
    const { normal, guaranteed } = caseOdds(pool)
    const sum = weights.reduce((s, w) => s + w, 0)
    const rareSum = weights.slice(2).reduce((s, w) => s + w, 0)
    normal.forEach((chance, tier) => close(chance, weights[tier] / sum))
    if (rareSum) {
      guaranteed.forEach((chance, tier) => close(chance, tier < 2 ? 0 : weights[tier] / rareSum))
    } else assert.equal(guaranteed, null)
  }
})

test('case odds: empty pools, single tiers and original independent odds', () => {
  assert.deepEqual(caseOdds([]), { normal: tiers.map(() => 0), guaranteed: null })
  for (const [tier, group] of groups.entries()) {
    const only = tiers.map((_, i) => Number(i === tier))
    assert.deepEqual(caseOdds(group), { normal: only, guaranteed: tier < 2 ? null : only })
  }
  const original = caseOdds([catalog[0]], 1)
  assert.deepEqual(original.normal, [0.55, 0.27, 0.12, 0.05, 0.0095, 0.0005])
  assert.deepEqual(
    original.guaranteed,
    [0, 0, 1200, 500, 95, 5].map((n) => n / 1800),
  )
})

test('case odds: V2 keeps its own edition counts and previous probabilities', () => {
  assert.deepEqual(
    tiers.map((_, tier) => catalog.filter((id) => rarityV2(id) === tier).length),
    [158, 338, 255, 140, 47, 11],
  )
  assert.throws(() => rarityV2('UNKNOWN'), RangeError)
  const old = caseOdds(['MHG216BBCW', 'JDR71', 'MH10SDCCFS'], 2)
  const weights = [5500 / 158, 2700 / 338, 0, 0, 0, 5 / 11]
  const sum = weights.reduce((s, weight) => s + weight, 0)
  old.normal.forEach((value, i) => close(value, weights[i] / sum))
  assert.deepEqual(old.guaranteed, [0, 0, 0, 0, 0, 1])
})

test('case odds: each line honors the displayed odds and preserves unavailable guarantees', () => {
  let deferred = 0
  for (const [box, { pool }] of cases.entries()) {
    for (const line of new Set(pool.map((id) => cards[id].line))) {
      const eligible = casePool(pool, [line])
      const { normal, guaranteed } = caseOdds(eligible)
      const available = eligible.some((id) => rarityOf(id) >= 2)
      assert.equal(Boolean(guaranteed), available)
      if (!available) deferred++
      for (const pity of [0, 8, 9]) {
        const game = { ...newCases([line], box, eligible.length + pity), pity }
        const next = openBox(game, box)
        const { id, tier } = next.history[0]
        assert.ok(eligible.includes(id))
        assert.equal(tier, rarityOf(id))
        const odds = pity === 9 && available ? guaranteed : normal
        const lower = odds.slice(0, tier).reduce((sum, p) => sum + p, 0)
        const ticket = seededRandom(game.seed)()
        assert.ok(ticket >= lower && ticket < lower + odds[tier])
        assert.equal(next.pity, tier >= 2 ? 0 : Math.min(pity + 1, 9))
        if (pity === 9 && !available) {
          assert.equal(openBox(next, box).pity, 9)
        }
      }
    }
  }
  assert.ok(deferred > 0)
})
