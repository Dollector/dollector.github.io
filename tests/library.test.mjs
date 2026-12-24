import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { editions } from '../src/data/archive.ts'
import unpictured from '../src/data/unpictured.json' with { type: 'json' }
import { useCatalog } from '../src/reference/catalog.ts'
import { photos } from '../src/reference/photos.ts'
import { articles, editions as archive, originalEditions, photoSize } from '../src/reference/library.ts'
import {
  brands,
  brandCodes,
  hasPhoto,
  itemId,
  itemNumber,
  legacyNumber,
  lineTitle,
  maxEditions,
  numberWidth,
  products,
} from '../src/reference/collections.ts'
import { decodePrediction, encodePrediction, predictionGame } from '../src/game/prediction.ts'
import { predictionCodesV1 } from '../src/game/predictionCodes.ts'
import { advance, collectionRounds, draw, seededRandom, start } from '../src/game/engine.ts'
import { characters } from '../src/reference/search.ts'
import {
  archiveIds,
  baseFilter,
  boxes,
  caption,
  cardCount,
  cards,
  casePool,
  deal,
  drawCoverIds,
  filterDeck,
  franchiseOf,
  gamePool,
  imagePath,
  lines,
  lineOptions,
  muses,
  namesFor,
} from '../src/game/deck.ts'

const originalIds = originalEditions.map(({ id }) => id)
const gameLines = Map.groupBy(archiveIds, (id) => cards[id].line)
const franchises = Map.groupBy(archive, (item) => item.franchise ?? brands.MH)

test('each reference article has unique Mattel studio images and a source', () => {
  assert.equal(new Set(editions.map((e) => e.id)).size, editions.length)
  assert.deepEqual(Object.keys(photos).sort(), editions.map((e) => e.id).sort())
  for (const entry of editions) {
    for (const field of ['name', 'line', 'description', 'detail', 'history'])
      assert.ok(entry[field].length)
    const urls = photos[entry.id]
    assert.ok(urls.length >= 2)
    assert.equal(new Set(urls).size, urls.length)
    for (const url of [...urls, entry.url, ...(entry.sources ?? [])])
      assert.match(url, /^https:\/\/[a-z]+\.mattel\.com\//)
  }
})

test('Monster High exposes all eras, distinct variants and stable identifiers', () => {
  const archive = originalEditions
  const keys = archive.map((item) => item.id)
  assert.equal(keys.length, 949)
  assert.equal(new Set(keys).size, keys.length)
  assert.deepEqual(new Set(keys), new Set(legacyNumber.keys()))
  for (const [index, id] of predictionCodesV1.entries()) {
    assert.equal(itemNumber(id), index)
    assert.equal(itemId(index), id)
  }
  assert.deepEqual(
    new Set(archive.map((item) => item.generation)),
    new Set(['G1', 'G2', 'G3', 'Коллекционные']),
  )
  assert.ok(
    archive.some((item) => item.year === 2010 && item.name === 'Draculaura' && item.line === 'Basic'),
  )
  assert.ok(archive.some((item) => item.year === 2026 && item.set && item.line === 'Ghoul Spirit'))
  assert.equal(archive.filter((item) => item.line === 'Moonspell Magic').length, 5)
  assert.equal(archive.filter((item) => item.line === 'Original Favorites').length, 3)
  const labels = archive.map((item) => [item.name, item.line, item.year, item.variant].join('|'))
  assert.equal(new Set(labels).size, labels.length)
  for (const item of archive) {
    assert.ok(item.description && item.photos.length && item.url.startsWith('https://'), item.id)
    if (item.reference)
      assert.equal(item.url, 'https://mh-merch.com/dolls/details/' + item.id.toLowerCase() + '/')
    else assert.ok(item.history && item.detail, item.id)
    for (const src of item.photos) {
      const preview = new URL(photoSize(src, 480))
      assert.equal(preview.protocol, 'https:')
      if (preview.hostname === 'service.mattel.com') assert.equal(preview.href, src)
      else if (preview.hostname.endsWith('.wp.com')) assert.equal(preview.searchParams.get('w'), '480')
      else if (preview.hostname.endsWith('.mattel.com'))
        assert.equal(preview.searchParams.get('width'), '480')
      else if (preview.hostname.endsWith('.walmartimages.com'))
        assert.equal(preview.searchParams.get('odnWidth'), '480')
      else if (item.reference) assert.ok(preview.pathname.includes('/s480/'))
      else assert.equal(preview.href, src)
    }
  }
})

test('every release belongs to exactly one generation or franchise box', () => {
  const keys = archive.map((item) => item.id)
  assert.equal(cardCount, keys.length)
  assert.deepEqual(Object.keys(cards).sort(), [...keys].sort())
  assert.equal(new Set(keys).size, keys.length)
  assert.deepEqual(archiveIds, keys)
  assert.deepEqual(boxes.flatMap((box) => box.pool).sort(), [...keys].sort())
  assert.deepEqual(
    new Set(boxes.map((box) => box.name)),
    new Set(archive.map((item) => item.franchise ?? item.generation)),
  )
  for (const box of boxes) {
    assert.ok(box.pool.length)
    assert.ok(box.pool.every((id) => (cards[id].franchise ?? cards[id].generation) === box.generation))
  }
})

test('Monster High cards retain their original article, characters and studio photos', () => {
  for (const item of originalEditions) {
    const { color, characters: names, ...article } = cards[item.id]
    assert.deepEqual(article, item)
    assert.deepEqual(names, characters(item.name))
    assert.ok(names.length)
    assert.match(color, /^#[0-9a-f]{6}$/)
    for (const [view, photo] of item.photos.entries()) {
      assert.equal(imagePath(item.id, view), photoSize(photo, 480))
    }
    assert.ok(caption(item).includes(String(item.year)))
    if (item.variant) assert.ok(caption(item).includes(item.variant))
  }
})

test('the expanded catalogue maps each new release to a stable, reversible number and a playable card', () => {
  assert.equal(brandCodes.length, 18)
  assert.deepEqual(new Set(franchises.keys()), new Set(Object.values(brands)))
  assert.equal(articles.size, originalIds.length + products.length)
  assert.equal(archive.length, articles.size)
  for (const [id, name, line, year, generation, variant, set, run] of products) {
    const [brand, n] = id.split('-')
    assert.match(id, /^[A-Z]+-[1-9]\d*$/)
    assert.ok(Number(n) <= maxEditions, id)
    assert.ok(brandCodes.indexOf(brand) > 0, id)
    const number = itemNumber(id)
    assert.equal(number, brandCodes.indexOf(brand) * 65536 + Number(n), id)
    assert.ok(number < 2 ** numberWidth)
    assert.equal(itemId(number), id)
    assert.ok(!legacyNumber.has(id))
    const item = articles.get(id)
    assert.ok(name.trim() && line.trim() && item.description, id)
    assert.equal(item.franchise, brands[brand], id)
    assert.deepEqual(
      [item.name, item.line, item.year, item.generation, item.variant, item.set, item.run],
      [name, line, year, generation, variant, Boolean(set), run],
      id,
    )
    const card = cards[id]
    assert.equal(franchiseOf(card), brands[brand])
    assert.equal(card.id, id)
    assert.equal(card.line, lineTitle(brands[brand], line))
    assert.equal(card.year, year)
    assert.match(card.color, /^#[0-9a-f]{6}$/)
    assert.ok(card.name && card.characters.length && caption(card), id)
  }
  assert.throws(() => itemNumber('UNKNOWN-1'), RangeError)
  assert.throws(() => itemId(65536), RangeError)
})

test('every edition has one sourced gallery record matching its photo availability', () => {
  const folder = new URL('../public/records/', import.meta.url)
  const seen = new Set()
  const missing = new Set()
  for (const key of brandCodes.slice(1)) {
    const dir = new URL(key + '/', folder)
    for (const file of readdirSync(dir)) {
      const chunk = JSON.parse(readFileSync(new URL(file, dir), 'utf8'))
      for (const [id, [url, images, detail, sources, evidence]] of Object.entries(chunk)) {
        assert.equal(articles.get(id)?.franchise, brands[key], id)
        assert.equal(file, Math.floor((Number(id.split('-')[1]) - 1) / 256) + '.json', id)
        assert.ok(!seen.has(id), id)
        seen.add(id)
        assert.ok(Array.isArray(images), id)
        if (!images.length) missing.add(id)
        assert.equal(hasPhoto(id), images.length > 0, id)
        for (const src of images) {
          assert.doesNotMatch(src, /MISSING_DOLL|back-card\./i, id)
          if (key === 'SHP') assert.doesNotMatch(src, /\/shopkins\/(?:full|thumb)\//i, id)
        }
        assert.equal(new Set(images).size, images.length, id)
        assert.equal(typeof detail, 'string', id)
        assert.ok(Array.isArray(sources), id)
        if (evidence !== undefined) {
          assert.equal(typeof evidence, 'string', id)
          assert.ok(evidence.trim(), id)
          assert.doesNotMatch(
            evidence,
            /Игровая оценка Dollector|Нет данных|\b(?:NaN|undefined|null)\b/i,
            id,
          )
        }
        if (!evidence && !articles.get(id).run)
          assert.match(detail, /цена|стоимость|иен|категория в коллекционном списке/i, id)
        for (const src of [url, ...images, ...sources]) assert.equal(new URL(src).protocol, 'https:', id)
      }
    }
  }
  assert.deepEqual(seen, new Set(products.map(([id]) => id)))
  assert.deepEqual(missing, new Set(unpictured))
  assert.equal(unpictured.length, missing.size)
  assert.ok(originalIds.every(hasPhoto))
})

test('Shopkins Health & Beauty covers show the physical variants and include photo sources', () => {
  const chunk = JSON.parse(
    readFileSync(new URL('../public/records/SHP/0.json', import.meta.url), 'utf8'),
  )
  for (let number = 109; number <= 120; number++) {
    const id = 'SHP-' + number
    assert.equal(articles.get(id).variant, '#1-' + number)
    assert.ok(hasPhoto(id) && chunk[id][3].length, id)
  }
  const silky = chunk['SHP-115'][1][0]
  assert.match(silky, /Silkytoy\.JPG/i)
  assert.ok(photoSize(silky, 480).includes('/scale-to-width-down/480?'))
  assert.equal(new URL(photoSize(silky, 480)).search, new URL(silky).search)
})

test('the default catalogue lists photos first and still finds every release without a photo', () => {
  const catalog = useCatalog(true)
  for (const franchise of [[], [brands.SHP]]) {
    catalog.filters.value.franchise = franchise
    const entries = catalog.shown.value.map((item) => item.id)
    const expected = archive.filter((item) => !franchise.length || franchise.includes(item.franchise))
    assert.deepEqual(new Set(entries), new Set(expected.map((item) => item.id)))
    const count = entries.filter(hasPhoto).length
    assert.ok(entries.slice(0, count).every(hasPhoto))
  }
  if (unpictured.length) {
    catalog.reset()
    catalog.query.value = unpictured[0]
    assert.ok(catalog.shown.value.some((item) => item.id === unpictured[0]))
  }
})

test('cover: each new set of eleven uses fresh releases, distinct characters and unique photos', () => {
  const original = archiveIds.slice()
  const first = Object.freeze(drawCoverIds(11, [], seededRandom(42)))
  const next = drawCoverIds(11, first, seededRandom(42))
  assert.deepEqual(drawCoverIds(11, [], seededRandom(42)), first)
  assert.notDeepEqual(drawCoverIds(11, [], seededRandom(43)), first)
  assert.equal(new Set([...first, ...next]).size, 22)
  for (const selection of [first, next]) {
    assert.equal(selection.length, 11)
    assert.ok(selection.every((id) => archiveIds.includes(id)))
    const names = selection.flatMap((id) => cards[id].characters)
    assert.equal(new Set(names).size, names.length)
    assert.equal(new Set(selection.map((id) => cards[id].photos[0])).size, selection.length)
  }
  assert.deepEqual(archiveIds, original)
  assert.deepEqual(
    filterDeck(baseFilter()).map((item) => item.id),
    original,
  )
})

test('cover: leave assembly kits in the catalogue and keep fallback choices distinct', () => {
  const eligible = originalEditions.filter(
    ({ line }) => !['Create-a-Monster', 'Monster Maker'].includes(line),
  )
  const ids = eligible.map(({ id }) => id)
  assert.ok(ids.length < originalIds.length)
  assert.deepEqual(drawCoverIds(0), [])
  assert.deepEqual(
    drawCoverIds(1, [], () => 0.99999),
    [ids[0]],
  )
  let firstSwap = true
  const fromEnd = drawCoverIds(1, [], () => {
    if (!firstSwap) return 0.99999
    firstSwap = false
    return 0
  })
  assert.deepEqual(fromEnd, [ids.at(-1)])
  const sparse = drawCoverIds(11, ids.slice(9), seededRandom(9))
  assert.equal(new Set(sparse).size, 11)
  assert.deepEqual(new Set(sparse.slice(0, 9)), new Set(ids.slice(0, 9)))
  const photos = new Set(eligible.map((item) => item.photos[0]))
  const full = drawCoverIds(archive.length + 1, [], seededRandom(7))
  assert.equal(full.length, ids.length)
  assert.deepEqual(new Set(full), new Set(ids))
  assert.deepEqual(new Set(full.slice(0, photos.size).map((id) => cards[id].photos[0])), photos)
})

test('an unrestricted deal uses all releases once and varies characters in the first 48', () => {
  const ids = gamePool({ ...baseFilter(), size: 0 }, seededRandom(17))
  assert.equal(ids.length, archive.length)
  assert.deepEqual(new Set(ids), new Set(archive.map((item) => item.id)))
  for (let i = 0; i < 48; i += 6) {
    const names = ids.slice(i, i + 6).flatMap((id) => cards[id].characters)
    assert.equal(new Set(names).size, names.length)
  }
})

test('presets include sets and group releases by character or line', () => {
  assert.deepEqual(new Set(lines), new Set(gameLines.keys()))
  assert.deepEqual(
    new Set(muses),
    new Set([
      ...originalEditions.flatMap((item) => characters(item.name)),
      ...Object.values(brands).slice(1),
    ]),
  )
  const spec = { ...baseFilter(), series: ['Haunt Couture'], muses: ['Draculaura', 'Frankie Stein'] }
  assert.deepEqual(new Set(deal(spec)), new Set(['HGK10', 'HGK12']))
  const pair = archive.find((item) => item.name === 'Cleo de Nile и Deuce Gorgon')
  const solo = { ...baseFilter(), muses: ['Deuce Gorgon'] }
  assert.ok(filterDeck(solo).some((item) => item.id === pair.id))
  assert.equal(deal(solo).length, filterDeck(solo).length)
  for (const grouping of ['series', 'muse']) {
    const ids = deal({ ...baseFilter(), grouping })
    assert.deepEqual([...ids].sort(), archive.map((item) => item.id).sort())
    for (let i = 0; i < 48; i += 6) {
      const group = ids.slice(i, i + 6).map((id) => cards[id])
      const key = (card) => (grouping === 'series' ? card.line : card.characters[0])
      assert.equal(new Set(group.map(key)).size, 1)
    }
  }
})

test('a shared prediction has eight legal choices from the right groups', () => {
  const ids = gamePool(baseFilter(), seededRandom(12))
  const picks = Array.from({ length: 8 }, (_, i) => ids.slice(i * 6, i * 6 + 3))
  const token = () => btoa(JSON.stringify({ ids, picks }))
  assert.deepEqual(decodePrediction(token()), { ids, picks })
  assert.deepEqual(
    predictionGame(token()).history.map((m) => m.picks),
    picks,
  )
  picks[0][0] = ids[9]
  assert.throws(() => predictionGame(token()))
})

test('all modes and boxes use the exact selection for every original line and mixed franchise samples', () => {
  const all = new Set(archive.map(({ id }) => id))
  assert.deepEqual(new Set(archiveIds), all)
  assert.equal(archiveIds.length, all.size)
  const samples = new Set(originalEditions.map((item) => item.line))
  for (const rows of franchises.values()) {
    samples.add(cards[rows[0].id].line)
    samples.add(cards[rows.at(-1).id].line)
  }
  for (const series of [[], ...Array.from(samples, (name) => [name]), lines.slice(-5), lines]) {
    const filter = {
      ...baseFilter(),
      series,
      size: 0,
      grouping: series.length === 1 ? 'random' : 'series',
    }
    const expected = series.length ? new Set(series.flatMap((line) => gameLines.get(line))) : all
    const pool = casePool(archiveIds, series)
    assert.deepEqual(new Set(pool), expected)
    assert.deepEqual(new Set(boxes.flatMap((box) => casePool(box.pool, series))), expected)
    assert.ok(expected.has(draw(pool, [], 0).id))
    const ids = gamePool(filter, seededRandom(7))
    assert.deepEqual(new Set(ids), expected)
    assert.equal(ids.length, expected.size)
    for (const mode of ['build', 'cup']) {
      if (ids.length === 1) assert.throws(() => start(mode, ids), RangeError)
      else assert.deepEqual(start(mode, ids).pool, ids)
    }
  }
})

test('each franchise and every one of its lines is selectable in games and boxes', () => {
  for (const [brand, rows] of franchises) {
    const ids = rows.map(({ id }) => id)
    const selected = [brand]
    const spec = { ...baseFilter(), franchises: selected, size: 0 }
    const byBrand = filterDeck(spec)
    assert.deepEqual(
      byBrand.map((item) => item.id),
      ids,
    )
    assert.deepEqual(casePool(archiveIds, [], selected), ids)
    const byLine = Map.groupBy(byBrand, (item) => item.line)
    assert.deepEqual(new Set(lineOptions(selected)), new Set(byLine.keys()))
    assert.deepEqual(new Set(namesFor(selected)), new Set(byBrand.flatMap((item) => item.characters)))
    for (const [line, group] of byLine) {
      const expected = group.map((item) => item.id)
      const pool = gamePool({ ...spec, series: [line] }, seededRandom(19), byBrand)
      assert.deepEqual(new Set(pool), new Set(expected))
      assert.equal(pool.length, expected.length)
      assert.deepEqual(casePool(ids, [line], selected), expected)
    }
    const line = byBrand[0].line
    const expected = byLine.get(line).map((item) => item.id)
    assert.deepEqual(casePool(archiveIds, [line], selected), expected)
    assert.deepEqual(new Set(gamePool({ ...spec, series: [line] })), new Set(expected))
  }
  const selected = [brands.MH, brands.RH, brands.SH]
  const spec = { ...baseFilter(), franchises: selected, size: 6 }
  const ids = gamePool(spec, seededRandom(37))
  assert.equal(ids.length, spec.size)
  assert.deepEqual(new Set(ids.map((id) => franchiseOf(cards[id]))), new Set(selected))
})

test('short games include each chosen line when possible, even a singleton', () => {
  const counts = lines.map((name) => [name, gameLines.get(name).length])
  const series = [counts.find(([, count]) => count === 1)[0], counts.find(([, count]) => count >= 12)[0]]
  for (const grouping of ['random', 'series', 'muse']) {
    for (const size of [4, 6]) {
      const filter = { ...baseFilter(), series, grouping, size }
      const ids = gamePool(filter)
      assert.equal(ids.length, size)
      assert.equal(new Set(ids).size, ids.length)
      assert.deepEqual(new Set(ids.map((id) => cards[id].line)), new Set(series))
    }
  }
})

test('legacy prediction links replay uneven selections and keep choice order', () => {
  const mixed = Array.from(franchises.values(), (rows) => rows.at(-1).id)
  for (const ids of [
    ...[2, 3, 5, 7, 13, 49, originalIds.length].map((size) => originalIds.slice(0, size)),
    mixed,
  ]) {
    const size = ids.length
    let build = start('build', ids)
    for (let i = 0; i < collectionRounds(size); i++) {
      build = advance(build, build.current.ids.slice(0, build.current.take))
    }
    const predictions = { ids, picks: build.history.map((round) => round.picks.slice().reverse()) }
    const token = encodePrediction(predictions)
    assert.deepEqual(decodePrediction(token), predictions)
    assert.match(token, /^[A-Za-z0-9._~-]+$/)
    if (ids.every((id) => legacyNumber.has(id))) assert.equal(token.length, 2 * size + 2)
    assert.deepEqual(
      predictionGame(token).history.map((m) => m.picks),
      predictions.picks,
    )
    const wrong = structuredClone(predictions)
    wrong.picks.at(-1).push(ids[0])
    assert.throws(() => predictionGame(btoa(JSON.stringify(wrong))))
    const missing = structuredClone(predictions)
    missing.picks.pop()
    assert.throws(() => predictionGame(btoa(JSON.stringify(missing))))
  }
})

test('prediction codes stay independent of archive order and accept new identifiers', () => {
  assert.equal(new Set(predictionCodesV1).size, predictionCodesV1.length)
  assert.ok(predictionCodesV1.length <= 1024)
  const pred = { ids: ['NEW-1', 'BBC42', 'BBC41'], picks: [['BBC42']] }
  assert.equal(encodePrediction(pred), '1.~0NEW-1.AFAA')
  assert.deepEqual(decodePrediction(encodePrediction(pred)), pred)
  for (const token of ['1.A', '1._!', '1.~0BAD', '1.ABAB', '1.~~4!']) {
    assert.throws(() => decodePrediction(token))
  }
})
