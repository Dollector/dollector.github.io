import assert from 'node:assert/strict'
import test from 'node:test'
import { editions } from '../src/data/archive.ts'
import { photos } from '../src/reference/photos.ts'
import { editions as archive, photoSize } from '../src/reference/library.ts'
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
  gamePool,
  imagePath,
  lines,
  muses,
} from '../src/game/deck.ts'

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

test('the archive exposes all eras, distinct variants and stable identifiers', () => {
  const keys = archive.map((item) => item.id)
  assert.equal(keys.length, 949)
  assert.equal(new Set(keys).size, keys.length)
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

test('games and boxes cover the full archive using the same photos and text', () => {
  const keys = archive.map((item) => item.id)
  assert.equal(cardCount, keys.length)
  assert.deepEqual(Object.keys(cards).sort(), [...keys].sort())
  assert.deepEqual(boxes.flatMap((box) => box.pool).sort(), [...keys].sort())
  for (const box of boxes) {
    assert.ok(box.pool.length)
    assert.ok(box.pool.every((id) => cards[id].generation === box.generation))
  }
  for (const item of archive) {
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
  const eligible = archive.filter(({ line }) => !['Create-a-Monster', 'Monster Maker'].includes(line))
  const ids = eligible.map(({ id }) => id)
  assert.ok(ids.length < archiveIds.length)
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
  const ids = deal(baseFilter())
  assert.equal(ids.length, archive.length)
  assert.deepEqual(new Set(ids), new Set(archive.map((item) => item.id)))
  for (let i = 0; i < 48; i += 6) {
    const names = ids.slice(i, i + 6).flatMap((id) => cards[id].characters)
    assert.equal(new Set(names).size, names.length)
  }
})

test('presets include sets and group releases by character or line', () => {
  assert.deepEqual(new Set(lines), new Set(archive.map((item) => item.line)))
  assert.deepEqual(new Set(muses), new Set(archive.flatMap((item) => characters(item.name))))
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
  const ids = deal(baseFilter()).slice(0, 48)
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

test('all modes and boxes use the exact archive selection for every line', () => {
  const all = new Set(archive.map(({ id }) => id))
  assert.deepEqual(new Set(archiveIds), all)
  assert.equal(archiveIds.length, all.size)
  for (const series of [[], ...lines.map((name) => [name]), lines.slice(-5), lines]) {
    const filter = { ...baseFilter(), series, size: 0 }
    const expected = new Set(
      archive.filter((item) => !series.length || series.includes(item.line)).map((item) => item.id),
    )
    const pool = casePool(archiveIds, series)
    assert.deepEqual(new Set(pool), expected)
    assert.deepEqual(new Set(boxes.flatMap((box) => casePool(box.pool, series))), expected)
    assert.ok(expected.has(draw(pool, [], 0).id))
    const ids = gamePool(filter)
    assert.deepEqual(new Set(ids), expected)
    assert.equal(ids.length, expected.size)
    for (const mode of ['build', 'cup']) {
      if (ids.length === 1) assert.throws(() => start(mode, ids), RangeError)
      else assert.deepEqual(start(mode, ids).pool, ids)
    }
  }
})

test('short games include each chosen line when possible, even a singleton', () => {
  const counts = lines.map((name) => [name, archive.filter((item) => item.line === name).length])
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
  for (const size of [2, 3, 5, 7, 13, 49, archive.length]) {
    const ids = archiveIds.slice(0, size)
    let build = start('build', ids)
    for (let i = 0; i < collectionRounds(size); i++) {
      build = advance(build, build.current.ids.slice(0, build.current.take))
    }
    const predictions = { ids, picks: build.history.map((round) => round.picks.slice().reverse()) }
    const token = encodePrediction(predictions)
    assert.deepEqual(decodePrediction(token), predictions)
    assert.match(token, /^[A-Za-z0-9._~-]+$/)
    if (ids.every((id) => predictionCodesV1.includes(id))) assert.equal(token.length, 2 * size + 2)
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
