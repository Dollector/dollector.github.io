import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createGame, gameCode, readGame } from '../src/game/codes.ts'
import {
  archiveIds,
  baseFilter,
  cards,
  casePool,
  filterDeck,
  imagePath,
  lineOptions,
  picturedFilter,
  portraitPath,
  previewSources,
} from '../src/game/deck.ts'
import { brands, hasPhoto, products } from '../src/reference/collections.ts'
import { loadArticle } from '../src/reference/gallery.ts'
import { editions, photoSize } from '../src/reference/library.ts'

test('game previews resolve the matching catalogue photos for every release', async (t) => {
  const requests = new Set()
  t.mock.method(globalThis, 'fetch', async (path) => {
    assert.match(path, /^\/records\/[A-Z]+\/\d+\.json$/)
    assert.ok(!requests.has(path), path)
    requests.add(path)
    return new Response(readFileSync(new URL('../public' + path, import.meta.url)))
  })
  const [first, second] = products
  await Promise.all([loadArticle(first[0]), loadArticle(second[0]), loadArticle(first[0])])
  assert.equal(requests.size, 1)
  for (const item of editions) {
    const { id } = item
    const article = await loadArticle(id)
    assert.equal(article.id, id)
    assert.equal(cards[id].name, item.name, id)
    assert.equal(cards[id].variant, item.variant, id)
    const preview = previewSources(article)
    const portrait = previewSources(article, true)
    assert.equal(Boolean(preview.length), hasPhoto(id), id)
    assert.equal(Boolean(portrait.length), hasPhoto(id), id)
    if (!hasPhoto(id)) continue
    const [photo] = article.photos
    assert.equal(preview[0], photoSize(photo, 480), id)
    assert.equal(imagePath(article), preview[0], id)
    assert.equal(portrait[0], item.franchise ? photoSize(photo, 192) : portraitPath(id), id)
    assert.ok(preview.includes(photo) && portrait.includes(photo), id)
    assert.ok(!preview.some((src) => src.startsWith('data:')), id)
    if (!item.franchise) assert.ok(preview.includes(portraitPath(id)), id)
  }
})

test('games and boxes agree on the pictured pool and retain full-catalogue codes', () => {
  const pictured = archiveIds.filter(hasPhoto)
  assert.ok(pictured.length < archiveIds.length)
  assert.deepEqual(
    filterDeck(picturedFilter()).map(({ id }) => id),
    pictured,
  )
  assert.deepEqual(casePool(archiveIds, [], [], true), pictured)
  assert.deepEqual(new Set(lineOptions([], true)), new Set(pictured.map((id) => cards[id].line)))
  for (const filter of [picturedFilter(), baseFilter()]) {
    const expected = archiveIds.filter(
      (id) => cards[id].franchise === brands.SHP && (!filter.photosOnly || hasPhoto(id)),
    )
    for (const mode of ['build', 'cup']) {
      const game = createGame(mode, { ...filter, franchises: [brands.SHP], size: 0 }, 81)
      assert.deepEqual(new Set(game.pool), new Set(expected))
      assert.deepEqual(readGame(gameCode(game)).pool, game.pool)
    }
  }
})
