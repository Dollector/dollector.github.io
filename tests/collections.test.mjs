import assert from 'node:assert/strict'
import test from 'node:test'
import { brands, franchises } from '../src/reference/collections.ts'
import { archiveIds, baseFilter, cards, franchiseOf, casePool, lineOptions } from '../src/game/deck.ts'
import { createGame, gameCode, readGame } from '../src/game/codes.ts'
import { caseCode, cases, newCases, openBox, readCases } from '../src/game/cases.ts'
import { advance, replayRounds, start } from '../src/game/engine.ts'
import { listCode, ranks, readList } from '../src/game/lists.ts'
import { saveCode, editionId } from '../src/game/share.ts'
import { openTransfer, sealSave } from '../src/game/transfer.ts'
import { editionPath } from '../src/game/routes.ts'

test('every release is present in the combined box and the matching franchise box', () => {
  assert.equal(franchises.length, 18)
  assert.equal(cases.length, 23)
  assert.deepEqual(new Set(cases[0].pool), new Set(archiveIds))
  for (const name of franchises) {
    const pool = cases.find((box) => box.name === name).pool
    const ids = archiveIds.filter((id) => franchiseOf(cards[id]) === name)
    assert.ok(ids.length)
    assert.deepEqual(new Set(pool), new Set(ids))
    for (const id of [ids[0], ids.at(-1)]) {
      assert.equal(editionId('https://dollector.github.io' + editionPath(id)), id)
      assert.equal(editionId('DL-C-' + id), id)
    }
  }
})

test('unrestricted seeded deals include the whole current catalogue', () => {
  const game = createGame('build', { ...baseFilter(), size: 0 }, 42)
  assert.deepEqual(new Set(game.pool), new Set(archiveIds))
  assert.deepEqual(readGame(gameCode(game)), game)
})

test('shuffled rounds span selected franchises and preserve their choices in codes', () => {
  for (const mode of ['cup', 'build']) {
    const game = createGame(mode, { ...baseFilter(), franchises, size: franchises.length }, 6)
    assert.deepEqual(new Set(game.pool.map((id) => franchiseOf(cards[id]))), new Set(franchises))
    const complete = replayRounds(game, game.total, (match) => match.ids.slice(-match.take))
    assert.deepEqual(readGame(gameCode(complete, true)), complete)
  }
})

test('box replays preserve mixed filters, latest box and full line selection', () => {
  const selected = [brands.MH, brands.RH, brands.LPS, brands.PU]
  const lines = selected.map((name) => lineOptions([name])[0])
  const allowed = new Set(casePool(cases[0].pool, lines, selected))
  let run = newCases(lines, 0, 42, 4, selected)
  for (const name of selected)
    run = openBox(
      run,
      cases.findIndex((box) => box.name === name),
      2,
    )
  run = openBox(run, 0, 10)
  assert.ok(run.history.every((item) => allowed.has(item.id)))
  assert.deepEqual(readCases(caseCode(run, true)), run)
  const full = newCases(lineOptions([]), 0, 42, 4, franchises)
  assert.deepEqual(readCases(caseCode(full)), full)
})

test('both lists preserve a full catalogue including signed transfer and title', async () => {
  for (const mode of ['wishlist', 'tier']) {
    const list = {
      mode,
      items: archiveIds
        .toReversed()
        .map((id, i) => ({ id, rank: mode === 'tier' ? ranks[i % ranks.length] : null })),
    }
    assert.deepEqual(readList(listCode(list)), list)
    const { save } = await openTransfer(await sealSave(saveCode(list, false, false, 'Все выпуски')))
    assert.equal(save.name, 'Все выпуски')
    assert.deepEqual(save.game, list)
    assert.throws(() => listCode({ ...list, items: [...list.items, list.items[0]] }), RangeError)
  }
})

test('replay of uneven and partial draws is identical to advancing one round at a time', () => {
  for (const mode of ['cup', 'build'])
    for (const count of [2, 3, 7, 13, 31, 32, 33, 128]) {
      const initial = start(mode, archiveIds.slice(-count))
      const play = (match, i) => (i % 2 ? match.ids.slice(-match.take) : match.ids.slice(0, match.take))
      let game = initial
      while (game.current) {
        const offset = game.history.length
        const length = Math.min(9, game.total - offset)
        const replay = replayRounds(game, length, (match, i) => play(match, offset + i))
        for (let i = 0; i < length; i++) game = advance(game, play(game.current, offset + i))
        assert.deepEqual(replay, game)
      }
      assert.deepEqual(initial, start(mode, archiveIds.slice(-count)))
    }
})
