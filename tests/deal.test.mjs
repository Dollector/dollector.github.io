import assert from 'node:assert/strict'
import test from 'node:test'
import { archiveIds, baseFilter, cards, casePool, deal } from '../src/game/deck.ts'
import { seededRandom, shuffle } from '../src/game/engine.ts'
import { predictionCodesV1 } from '../src/game/predictionCodes.ts'

function originalOrder(source, random) {
  const remaining = shuffle(source, random)
  const seen = new Set()
  const order = []
  while (remaining.length) {
    if (order.length % 6 === 0) seen.clear()
    const index = remaining.findIndex((card) => card.characters.every((name) => !seen.has(name)))
    const [next] = remaining.splice(Math.max(index, 0), 1)
    order.push(next.id)
    next.characters.forEach((name) => seen.add(name))
  }
  return order
}

test('deals preserve seeded choices, fallback order and the next random draw', () => {
  const original = predictionCodesV1.map((id) => cards[id])
  const repeated = archiveIds.slice(-40).map((id) => cards[id])
  const pairs = original.filter((card) => card.characters.length > 1)
  const mixed = [
    ...pairs,
    ...repeated,
    ...original.filter((card) => card.characters.length === 1).slice(0, 70),
  ]
  for (const source of [original, repeated, mixed]) {
    for (const seed of [0, 1, 5678, 0xffffffff]) {
      const before = seededRandom(seed)
      const after = seededRandom(seed)
      assert.deepEqual(deal(baseFilter(), 0, after, source), originalOrder(source, before))
      assert.equal(after(), before())
    }
  }
})

test('a single line keeps its source order and does not expose the cached array', () => {
  const pool = Object.freeze([...archiveIds].reverse())
  const card = cards[pool[0]]
  const selected = [card.line]
  const expected = pool.filter((id) => cards[id].line === card.line)
  const result = casePool(pool, selected)
  assert.deepEqual(result, expected)
  result.pop()
  assert.deepEqual(casePool(pool, selected), expected)
  assert.deepEqual(casePool(pool, selected, [card.franchise]), expected)
  assert.deepEqual(casePool(pool, selected, ['Monster High']), [])
  const custom = [...expected]
  assert.deepEqual(casePool(custom, selected), expected)
  custom[0] = predictionCodesV1[0]
  assert.deepEqual(casePool(custom, selected), expected.slice(1))
})
