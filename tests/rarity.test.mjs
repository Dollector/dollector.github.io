import assert from 'node:assert/strict'
import test from 'node:test'
import { archiveIds, cards, tiers } from '../src/game/deck.ts'
import { groups, useCatalog } from '../src/reference/catalog.ts'
import { calculateRarity, rarityDetails, rarityOf, raritySources } from '../src/reference/rarity.ts'
import { assessments, distribution } from '../src/reference/rarityData.ts'
import { estimatedRuns } from '../src/reference/estimatedRuns.ts'
import { production, productionSize, runFor } from '../src/reference/production.ts'

test('catalog filters by one or more rarities within the selected generation', () => {
  const catalog = useCatalog()
  const ids = () => catalog.shown.value.map((edition) => edition.id)
  const generation = groups.value.findIndex(({ key }) => key === 'generation')
  const rarity = groups.value[generation + 1]
  assert.equal(rarity.key, 'rarity')
  assert.deepEqual(rarity.values, tiers)
  for (const [tier, name] of tiers.entries()) {
    catalog.filters.value.rarity = [name]
    assert.deepEqual(
      ids(),
      archiveIds.filter((id) => rarityOf(id) === tier),
    )
  }
  catalog.filters.value.rarity = [tiers[2], tiers[4]]
  catalog.filters.value.generation = ['G1']
  assert.deepEqual(
    ids(),
    archiveIds.filter((id) => cards[id].generation === 'G1' && [2, 4].includes(rarityOf(id))),
  )
  catalog.reset()
  assert.deepEqual(ids(), archiveIds)
})

test('random draws share catalog filters and only commit changes on confirmation', () => {
  const catalog = useCatalog()
  catalog.editFilters('filters')
  catalog.draft.value.rarity.push('Мифическая')
  catalog.applyFilters()
  const original = catalog.shown.value
  catalog.editFilters('random')
  assert.deepEqual(catalog.pending.value, original)
  catalog.draft.value.generation.push('G3')
  assert.equal(catalog.pending.value.length, 0)
  assert.deepEqual(catalog.shown.value, original)
  catalog.filtering.value = false
  catalog.editFilters('random')
  assert.deepEqual(catalog.pending.value, original)
  catalog.draft.value.line.push('Skullector')
  const selected = catalog.pending.value
  assert.ok(selected.length > 0 && selected.length < original.length)
  assert.ok(selected.every(({ line, id }) => line === 'Skullector' && rarityOf(id) === 5))
  catalog.applyFilters()
  assert.deepEqual(catalog.shown.value, selected)
  const chosen = new Set(selected.map(({ id }) => id))
  assert.ok(catalog.hasUnselected(chosen))
  catalog.query.value = selected[0].id
  assert.equal(catalog.hasUnselected(chosen), false)
  assert.ok(catalog.hasUnselected(new Set()))
})

test('all editions use the same scale, based on their own value, distribution and run', () => {
  assert.deepEqual(new Set(Object.keys(assessments)), new Set(archiveIds))
  const counts = tiers.map(() => 0)
  for (const id of archiveIds) {
    const input = assessments[id]
    const grade = rarityDetails(id)
    const size = productionSize(id)
    assert.equal(grade.exclusivity, distribution[input.channel])
    assert.equal(grade.circulation === null, size === null)
    for (const factor of [grade.value, grade.exclusivity, grade.circulation]) {
      if (factor !== null) assert.ok(Number.isInteger(factor) && factor >= 0 && factor <= 100, id)
    }
    const { value, exclusivity, circulation } = grade
    const total =
      size === null ? 65 * value + 35 * exclusivity : 55 * value + 30 * exclusivity + 15 * circulation
    assert.equal(grade.score, total / 100, id)
    assert.equal(grade.tier, [22, 35, 46, 65, 87].filter((n) => grade.score >= n).length, id)
    assert.equal(rarityOf(id), grade.tier)
    counts[grade.tier]++
  }
  assert.deepEqual(counts, [159, 318, 247, 157, 55, 13])
})

test('collectible value and exclusivity outweigh the run, which can still decide a grade', () => {
  assert.equal(calculateRarity(100, 0, 1_000_000).score, 55)
  assert.equal(calculateRarity(0, 100, 1_000_000).score, 30)
  assert.equal(calculateRarity(0, 0, 5_000).score, 15)
  assert.ok(calculateRarity(50, 20, 10_000).tier > calculateRarity(50, 20, 500_000).tier)
  assert.ok(calculateRarity(80, 60, 900_000).tier > calculateRarity(20, 10, 5_000).tier)
  assert.equal(productionSize('GWF82'), 25_000)
  assert.equal(productionSize('MH10BCDR'), estimatedRuns.MH10BCDR)
  assert.equal(productionSize('JRD92'), 6_000)
  assert.equal(productionSize('MHG2HHDR'), null)
  assert.equal(productionSize('MHG2MFD2PF'), null)
  assert.throws(() => productionSize('UNKNOWN'), RangeError)
})

test('every release has a fixed grade and either a run size or a documented release status', () => {
  for (const id of archiveIds) {
    assert.ok(tiers[rarityOf(id)], id)
    const run = runFor(id)
    assert.ok(run.note, id)
    if (run.source) assert.equal(new URL(run.source).protocol, 'https:')
    if (production[id] || estimatedRuns[id]) assert.match(run.label, /\d/, id)
    else assert.match(run.label, /^(Серийно не выпускалась|Выход не подтверждён)$/, id)
    for (const { url } of raritySources(id)) assert.equal(new URL(url).protocol, 'https:')
  }
  assert.throws(() => rarityOf('UNKNOWN'), RangeError)
  assert.throws(() => runFor('UNKNOWN'), RangeError)
  assert.equal(rarityOf('MH10SDCCFS'), 5)
  assert.equal(runFor('MHG2HHDR').label, 'Серийно не выпускалась')
  assert.equal(runFor('MHG2MFD2PF').label, 'Выход не подтверждён')
})

test('Dollector estimates are fixed, rounded and attributed separately from published figures', () => {
  for (const [id, count] of Object.entries(estimatedRuns)) {
    assert.ok(archiveIds.includes(id), id)
    assert.equal(production[id], undefined, id)
    assert.ok(Number.isSafeInteger(count) && count > 0 && count % 1000 === 0, id)
    const { label, note, source } = runFor(id)
    assert.equal(label.replace(/\s/g, ''), '~' + count)
    assert.equal(note, 'Оценка Dollector')
    assert.equal(source, undefined)
  }
  assert.deepEqual(runFor('MH10BC2PCL'), runFor('MH10BC2PLD'))
  assert.deepEqual(runFor('MHBRC2PCL'), runFor('MHBRC2PDG'))
})

test('production limits, fan estimates, ranges and first batches stay distinct', () => {
  for (const [id, entry] of Object.entries(production)) {
    assert.ok(archiveIds.includes(id), id)
    assert.ok(Number.isSafeInteger(entry.count) && entry.count > 0)
    if (entry.upper) assert.ok(Number.isSafeInteger(entry.upper) && entry.upper > entry.count)
    const { label, note, source } = runFor(id)
    assert.equal(source, entry.source)
    assert.equal(label.startsWith('~'), entry.kind === 'estimate')
    assert.equal(label.startsWith('До '), entry.kind === 'limit')
    if (entry.scope === 'series') assert.match(note, /линейке/)
    if (entry.scope === 'first') assert.match(note, /первой партии/)
  }
  assert.equal(runFor('GWF82').label.replace(/\s/g, ''), '~20000–30000')
  assert.equal(runFor('HGK12').label.replace(/\s/g, ''), '~10000')
  assert.equal(runFor('JRD92').label.replace(/\s/g, ''), 'До6000')
})
