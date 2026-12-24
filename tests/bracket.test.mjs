import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { medal } from '../src/art/medals.ts'
import { archiveIds } from '../src/game/deck.ts'
import { bracketTree } from '../src/game/bracket.ts'
import { canSavePng } from '../src/game/bracketExport.ts'
import { bracketImage } from '../src/game/bracketImage.ts'
import { advance, start } from '../src/game/engine.ts'

function championship(size) {
  const pool = Array.from({ length: size }, (_, i) => `id-${i}`)
  let game = start('cup', pool)
  while (game.current) game = advance(game, [game.current.ids[game.step % 2]])
  return game
}

test('bracket image: every played match appears once, including uneven and full brackets', () => {
  for (const size of [2, 3, 7, 32, 949]) {
    const game = championship(size)
    const { svg, width, height, heading } = bracketImage(game, (id) => ({
      name: id,
      caption: 'Весна · 2026',
      color: '#c4b5fd',
    }))
    const matches = [...svg.matchAll(/data-match="(\d+)"/g)].map((match) => Number(match[1]))
    assert.deepEqual(
      matches.sort((a, b) => a - b),
      game.history.map((_, i) => i),
    )
    assert.ok(heading.includes(game.winner))
    assert.ok(svg.includes(`viewBox="0 0 ${width} ${height}"`))
    assert.doesNotMatch(svg, /NaN|Infinity|undefined/)
    assert.equal(canSavePng(width, height), size !== 949)
  }
})

function portrait(id) {
  return readFileSync(new URL('../public/portraits/' + id + '.jpg', import.meta.url))
}

test('bracket image: every original catalog entry has a local JPEG portrait', () => {
  for (const id of archiveIds.slice(0, 949)) {
    const file = portrait(id)
    assert.equal(file.readUInt16BE(0), 0xffd8, id)
    assert.equal(file.readUInt16BE(file.length - 2), 0xffd9, id)
  }
})

test('bracket image: portraits are embedded once and reused in matches and for the champion', () => {
  const game = championship(8)
  const photos = game.pool.map(
    (_, i) => 'data:image/jpeg;base64,' + portrait(archiveIds[i]).toString('base64'),
  )
  const { svg } = bracketImage(game, (id) => ({
    name: id,
    caption: '',
    color: '#c4b5fd',
    photo: photos[game.pool.indexOf(id)],
  }))
  const images = [...svg.matchAll(/<image id="(photo\d+)" [^>]+href="([^"]+)"/g)]
  assert.deepEqual(
    images.map((entry) => entry[2]),
    [...new Set(photos)],
  )
  const refs = [...svg.matchAll(/<use href="#(photo\d+)"/g)].map((entry) => entry[1])
  const expected = [...game.history.flatMap((match) => match.ids), game.winner].map(
    (id) => images.find((entry) => entry[2] === photos[game.pool.indexOf(id)])[1],
  )
  assert.equal(refs.at(-1), expected.at(-1))
  assert.deepEqual(refs.sort(), expected.sort())
})

test('bracket image: group winners keep the square portrait instead of a circular crop', () => {
  const game = championship(2)
  const photo = 'data:image/jpeg;base64,' + portrait(archiveIds[0]).toString('base64')
  for (const group of [false, true]) {
    const { svg } = bracketImage(game, (id) => ({
      name: id,
      caption: '',
      color: '#c4b5fd',
      photo,
      group: id === game.winner && group,
    }))
    assert.equal(svg.match(/<image id=/g).length, 1)
    assert.equal(svg.match(/clip-path="url\(#portrait\)"/g).length, group ? 3 : 2)
    assert.equal(svg.includes('clip-path="url(#medallion)"'), !group)
  }
})

test('bracket image: a new edition only accepts its own generated artwork', () => {
  const ids = archiveIds.slice(949, 951)
  const game = advance(start('cup', ids), [ids[0]])
  const { svg } = bracketImage(game, (id) => ({
    name: id,
    caption: id,
    color: '#ffffff',
    photo: id === ids[0] ? medal(id) : medal(id) + 'bad',
  }))
  assert.ok(svg.includes(medal(ids[0])))
  assert.ok(!svg.includes(medal(ids[1])))
})

test('bracket image: broken and external photo sources fall back to initials', () => {
  const { svg } = bracketImage(championship(2), (id) => ({
    name: 'Наоми Сторм',
    caption: '',
    color: '#c4b5fd',
    photo: id === 'id-0' ? 'https://example.com/image.jpg' : 'data:image/jpeg;base64,abc" onload="bad',
  }))
  assert.doesNotMatch(svg, /<image|onload=|example\.com/)
  assert.equal(svg.match(/>НС<\/text>/g).length, 3)
})

test('bracket image: labels are plain text and colors cannot add SVG attributes', () => {
  const { svg } = bracketImage(championship(2), () => ({
    name: 'A & <B>',
    caption: '<image href="https://example.com"/>',
    color: '#bbbbbb" onload="bad',
  }))
  assert.ok(svg.includes('A &amp; &lt;B&gt;'))
  assert.doesNotMatch(svg, /<image|onload=/)
})

test('bracket: two entrants play only the final', () => {
  const game = advance(start('cup', ['__proto__', 'constructor']), ['constructor'])
  assert.deepEqual(bracketTree(game), {
    index: 0,
    ids: ['__proto__', 'constructor'],
    winner: 'constructor',
    sources: [null, null],
  })
})

test('bracket: history determines the two paths to the final, regardless of seed order', () => {
  const game = championship(6)
  game.pool.reverse()
  const before = structuredClone(game)
  const final = bracketTree(game)
  assert.deepEqual(game, before)
  assert.deepEqual(final.ids, ['id-1', 'id-5'])
  assert.equal(final.index, 4)
  assert.equal(final.winner, 'id-5')
  const [left, right] = final.sources
  assert.deepEqual(left.ids, ['id-4', 'id-1'])
  assert.deepEqual(right.ids, ['id-5', 'id-2'])
  assert.equal(left.sources[0], null)
  assert.equal(right.sources[0], null)
  assert.equal(left.sources[1].index, 0)
  assert.equal(right.sources[1].index, 1)
  game.history.at(-1).ids.reverse()
  assert.deepEqual(final.ids, ['id-1', 'id-5'])
})

test('bracket: each match feeds its winner into exactly one later game until the final', () => {
  for (const size of [3, 4, 5, 6, 7, 8, 9, 15, 16, 17, 26, 63, 128, 513, 949]) {
    const game = JSON.parse(JSON.stringify(championship(size)))
    const final = bracketTree(game)
    assert.equal(final.index, size - 2)
    assert.equal(final.winner, game.winner)
    const matches = new Set()
    const leaves = []
    function visit(node) {
      assert.ok(!matches.has(node.index))
      matches.add(node.index)
      const { ids, picks } = game.history[node.index]
      assert.deepEqual(node.ids, ids)
      assert.equal(node.winner, picks[0])
      for (const [side, previous] of node.sources.entries()) {
        const id = ids[side]
        const lastWin = game.history.slice(0, node.index).findLastIndex((m) => m.picks[0] === id)
        if (previous === null) {
          assert.equal(lastWin, -1)
          leaves.push(id)
        } else {
          assert.equal(previous.winner, id)
          assert.equal(previous.index, lastWin)
          visit(previous)
        }
      }
    }
    visit(final)
    assert.equal(matches.size, game.history.length)
    assert.equal(leaves.length, size)
    assert.deepEqual(new Set(leaves), new Set(game.pool))
  }
})

test('bracket: only a completed championship with consistent results is accepted', () => {
  const ids = ['a', 'b']
  const complete = championship(4)
  for (const invalid of [
    { mode: 'recording', pool: ids, history: [], total: 0 },
    advance(start('build', ids), ['b']),
    start('cup', ids),
    { ...complete, current: { ids, take: 1, label: 'Финал' } },
    { ...complete, winner: null },
    { ...complete, winner: 'id-1', pending: ['id-1'], collected: ['id-1'] },
    { ...complete, collected: [] },
    { ...complete, pending: ['id-1'] },
    { ...complete, total: 4 },
    { ...complete, step: 3 },
    { ...complete, pool: ['id-0', 'id-0', 'id-2', 'id-3'] },
    { ...complete, history: complete.history.slice(1) },
  ]) {
    assert.throws(() => bracketTree(invalid), RangeError)
  }
})

test('bracket: malformed matches, eliminated contenders and unknown entrants are rejected', () => {
  for (const match of [
    null,
    { ids: ['id-1'], picks: ['id-1'] },
    { ids: ['id-1', 'id-2'], picks: [] },
    { ids: ['id-1', 'id-2'], picks: ['id-1', 'id-2'] },
    { ids: ['id-1', 'id-2'], picks: ['id-3'] },
    { ids: ['id-1', 'id-1'], picks: ['id-1'] },
    { ids: ['id-0', 'id-2'], picks: ['id-2'] },
    { ids: ['unknown', 'id-2'], picks: ['id-2'] },
  ]) {
    const game = championship(4)
    game.history[2] = match
    assert.throws(() => bracketTree(game), RangeError)
  }
})
