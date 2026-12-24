import assert from 'node:assert/strict'
import test from 'node:test'
import { openBox, newCases, caseCode, cases, readCases, MAX_OPENINGS } from '../src/game/cases.ts'
import { baseFilter, cards } from '../src/game/deck.ts'
import { newList } from '../src/game/lists.ts'
import { advance } from '../src/game/engine.ts'
import { createGame, encodeCode, writeSeries } from '../src/game/codes.ts'
import { saveCode } from '../src/game/share.ts'
import {
  alreadySaved,
  openTransfer,
  sealSave,
  storedBody,
  checkStoredSaves,
} from '../src/game/transfer.ts'
import { signingKey } from '../src/game/signingKey.ts'
import { keep, restore } from '../src/game/tabs.ts'
import { createProfile, readProfile, unlockProfile } from '../src/profile/code.ts'
import { rarityOf } from '../src/reference/rarity.ts'

test('browser key is private and a signed transfer preserves every kind of save', async () => {
  const keys = await signingKey()
  assert.equal(keys.privateKey.extractable, false)
  assert.equal(keys.privateKey, (await signingKey()).privateKey)
  const build = createGame('build', baseFilter())
  const played = advance(build, build.current.ids.slice(0, build.current.take))
  const cup = createGame('cup', baseFilter())
  const chest = openBox(newCases(), 0, 10)
  const samples = [
    [build, false, false],
    [played, true, true],
    [played, true, false],
    [advance(cup, [cup.current.ids[1]]), true, false],
    [chest, true, false],
    [newList('tier'), false, false],
    [newList('wishlist'), false, false],
  ]
  for (const [game, replay, prediction] of samples) {
    const name = 'Название 🌙'
    const body = saveCode(game, replay, prediction, name)
    const code = await sealSave(body)
    assert.equal(storedBody(code), body)
    assert.equal(await sealSave(body), code)
    assert.ok(alreadySaved([code], body))
    for (const input of [
      code,
      code.replaceAll('.', '.\n'),
      '/share/?code=' + encodeURIComponent(code),
    ]) {
      const transfer = await openTransfer(input)
      assert.equal(transfer.source, 'local')
      assert.equal(transfer.imported, 0)
      assert.equal(transfer.code, code)
      assert.deepEqual(transfer.save, { game, prediction, name })
    }
  }
})

test('signature binds the payload, title, source and imported length before accepting a save', async () => {
  const run = openBox(newCases(), 0, 3)
  const body = saveCode(run, true, false, 'Три')
  const code = await sealSave(body, 2)
  assert.equal((await openTransfer(code)).imported, 2)
  const other = await sealSave(saveCode(run, true, false, 'Другой'), 2)
  const parts = code.split('.')
  for (const text of [
    body,
    '/share/?code=' + encodeURIComponent(body),
    code.slice(0, -2),
    code + 'A',
    code.replace('DL-S1-', 'DL-S2-'),
    parts.with(1, '0').join('.'),
    parts.with(2, other.split('.')[2]).join('.'),
    parts.with(3, other.split('.')[3]).join('.'),
    parts.with(0, parts[0].slice(0, -3)).join('.'),
    code + '.',
    '/share/?code=' + code + '&code=' + code,
  ])
    await assert.rejects(openTransfer(text))
  await assert.rejects(checkStoredSaves([body]))
  await assert.rejects(checkStoredSaves([code.slice(0, -4)]))
  await assert.rejects(sealSave(body, -1))
})

test('old histories are imported as copies, not attributed to this browser after another opening', async () => {
  const legacy = await openTransfer('DL-B-62222-3CW22-N4MJJ-C6')
  assert.equal(legacy.source, 'legacy')
  assert.equal(legacy.imported, 5)
  const run = openBox(legacy.save.game, 0)
  const continued = await sealSave(caseCode(run, true), legacy.imported)
  const copy = await openTransfer(continued)
  assert.equal(copy.imported, 5)
  assert.equal(copy.save.game.history.length, 6)
  assert.deepEqual(copy.save.game.history.slice(0, 5), legacy.save.game.history)
})

test(
  'the latest tab snapshot keeps both signatures and the original imported count',
  { timeout: 5000 },
  async (t) => {
    const previous = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
    const signed = Promise.withResolvers()
    const storage = new Map()
    Object.defineProperty(globalThis, 'sessionStorage', {
      configurable: true,
      value: {
        getItem: (key) => storage.get(key) ?? null,
        setItem(key, value) {
          storage.set(key, value)
          const saved = JSON.parse(value)
          if (saved.game.startsWith('DL-S1-')) signed.resolve({ key, saved })
        },
      },
    })
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, 'sessionStorage', previous)
      else delete globalThis.sessionStorage
    })
    const other = openBox(newCases(), 0, 2)
    const game = openBox(other, 0)
    assert.ok(keep('cases', { game: other }))
    assert.ok(keep('cases', { game, other, imported: 2, name: 'Моя партия' }))
    const pending = await restore('cases')
    assert.deepEqual(pending.game, game)
    assert.equal(pending.imported, 3)
    const { key, saved } = await signed.promise
    assert.ok(saved.other.startsWith('DL-S1-'))
    const restored = await restore('cases')
    assert.equal(restored.imported, 2)
    assert.deepEqual(restored.game, game)
    assert.deepEqual(restored.other, other)
    assert.equal(restored.name, 'Моя партия')
    assert.equal(
      await sealSave(saveCode(game, true, false, restored.name), restored.imported),
      saved.game,
    )
    for (const field of ['game', 'other']) {
      storage.set(key, JSON.stringify({ ...saved, [field]: saved[field].slice(0, -2) }))
      assert.equal(await restore('cases'), undefined)
    }
  },
)

test('profile snapshots check embedded saves including private replays', async () => {
  const pass = crypto.randomUUID()
  const code = await sealSave(caseCode(openBox(newCases(), 0), true))
  const profile = {
    name: 'Мира',
    avatar: '',
    theme: 0,
    owned: [],
    wishlist: [],
    characters: [],
    lines: [],
    saves: [code],
    hidden: ['saves'],
  }
  const { snapshot } = await createProfile(profile, pass)
  assert.deepEqual((await readProfile(snapshot.code)).data.saves, [])
  const user = await unlockProfile(snapshot.code, pass)
  assert.deepEqual(user.data.saves, [code])
  await assert.rejects(createProfile({ ...profile, saves: [code.slice(0, -1)] }, pass))
  await assert.rejects(createProfile({ ...profile, saves: [storedBody(code)] }, pass))
})

test('recorded box results validate catalog, lines, generations, tiers and guarantee', () => {
  const pool = cases[0].pool
  const id = pool.find((value) => rarityOf(value) < 2)
  const item = { id, tier: rarityOf(id), box: 0 }
  const other = pool.find((value) => cards[value].line !== cards[id].line)
  const box = cases.findIndex((chest) => !chest.pool.includes(id))
  const one = { ...newCases(), history: [item], pity: 1 }
  assert.deepEqual(readCases(caseCode(one, true)), one)
  for (const run of [
    { ...one, history: [{ ...item, id: 'UNKNOWN' }] },
    { ...one, history: [{ ...item, tier: 4 }] },
    { ...one, history: [{ ...item, box }] },
    { ...one, pity: 9 },
    { ...one, series: [cards[other].line] },
    { ...one, history: Array(10).fill(item), pity: 9 },
  ])
    assert.throws(() => caseCode(run, true), RangeError)
  function sample(version, count, ordinal, index = 0) {
    return encodeCode('DL-X-', (out) => {
      out.put(version, 2)
      out.put(0, 32)
      out.put(0, 3)
      writeSeries(out, [])
      out.put(count, 11)
      for (let i = 0; i < Math.min(10, count); i++) {
        out.put(index, 3)
        out.put(ordinal, 10)
      }
    })
  }
  for (const bad of [
    sample(0, 1, 1),
    sample(3, 0, 1),
    sample(3, 1, 1023),
    sample(3, 1, 0, 7),
    sample(3, MAX_OPENINGS + 1, 0),
    sample(3, 10, pool.indexOf(id)),
    sample(3, 1, pool.indexOf(id), box),
  ])
    assert.throws(() => readCases(bad), RangeError)
})
