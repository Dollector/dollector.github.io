import assert from 'node:assert/strict'
import test from 'node:test'
import { compareGames, favorites, stageTitle } from '../src/game/comparison.ts'
import { advance, start } from '../src/game/engine.ts'

test('replay labels follow the live game for uneven groups and knockout rounds', () => {
  for (const mode of ['cup', 'build']) {
    for (let size = 2; size <= 50; size++) {
      let game = start(
        mode,
        Array.from({ length: size }, (_, i) => String(i)),
      )
      const titles = []
      while (game.current) {
        titles.push(game.current.label)
        game = advance(game, game.current.ids.slice(0, game.current.take))
      }
      assert.deepEqual(
        game.history.map((_, i) => stageTitle(game, i)),
        titles,
      )
    }
  }
})

test('a different finalist does not turn a later match into a disagreement', () => {
  const game = start('cup', ['a', 'b', 'c', 'd'])
  const yours = advance(advance(advance(game, ['a']), ['c']), ['a'])
  const theirs = advance(advance(advance(game, ['b']), ['c']), ['b'])
  const result = compareGames(yours, theirs)
  assert.deepEqual(result.steps, ['different', 'same', 'unrelated'])
  assert.deepEqual(result.differences, [0])
  assert.equal(result.comparable, 2)
  assert.equal(result.matches, 1)
  assert.equal(result.total, 2)
  assert.equal(result.unrelated, 1)
  assert.deepEqual(result.common, ['c'])
  assert.deepEqual(result.yours, ['a'])
  assert.deepEqual(result.theirs, ['b'])
})

test('collection choices count partial overlap and ignore selection order', () => {
  const game = start('build', ['a', 'b', 'c', 'd', 'e', 'f'])
  const yours = advance(game, ['a', 'b', 'c'])
  const theirs = advance(game, ['c', 'd', 'a'])
  const result = compareGames(yours, theirs)
  assert.equal(result.total, 3)
  assert.equal(result.matches, 2)
  assert.deepEqual(result.steps, ['different'])
  assert.deepEqual(result.common, ['a', 'c'])
  assert.deepEqual(favorites(yours), ['a', 'b', 'c'])
  const reordered = advance(game, ['b', 'a', 'c'])
  assert.deepEqual(compareGames(yours, reordered).steps, ['same'])
  assert.deepEqual(favorites(reordered), ['b', 'a', 'c'])
})

test('collection comparison keeps all eight rounds and the full shelf in choice order', () => {
  let game = start(
    'build',
    Array.from({ length: 48 }, (_, i) => String(i)),
  )
  const shelf = []
  for (let i = 0; i < 8; i++) {
    const picks = game.current.ids.slice(1, 4).reverse()
    shelf.push(...picks)
    game = advance(game, picks)
    assert.equal(stageTitle(game, i), 'Сбор коллекции')
  }
  assert.equal(game.current, null)
  assert.deepEqual(favorites(game), shelf)
  const result = compareGames(game, game)
  assert.equal(result.comparable, 8)
  assert.equal(result.matches, 24)
  assert.equal(result.total, 24)
  assert.deepEqual(result.common, shelf)
})

test('unfinished games count only decisions made by both players', () => {
  const game = start('cup', ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'])
  const first = advance(game, ['a'])
  const longer = advance(advance(first, ['d']), ['e'])
  assert.deepEqual(favorites(longer), ['a', 'd', 'e'])
  const result = compareGames(first, longer)
  assert.deepEqual(result.steps, ['same', 'missing', 'missing'])
  assert.equal(result.comparable, 1)
  assert.equal(result.missing, 2)
  assert.equal(result.matches, 1)
  assert.deepEqual(result.theirs, [])
  assert.equal(compareGames(game, first).total, 0)
  assert.deepEqual(compareGames(game, game).steps, [])
})
