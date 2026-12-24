import assert from 'node:assert/strict'
import { pbkdf2Sync } from 'node:crypto'
import test from 'node:test'
import { archiveIds, lines, muses } from '../src/game/deck.ts'
import { newList } from '../src/game/lists.ts'
import { saveCode } from '../src/game/share.ts'
import {
  createProfile,
  maxProfileLength,
  profileInput,
  readProfile,
  unlockProfile,
  updateProfile,
} from '../src/profile/code.ts'
import { checkData, checkPassword, generatePassword, maxSaves, sections } from '../src/profile/model.ts'

const password = crypto.randomUUID()
const save = saveCode(newList('tier'), false, false, 'Мой тир-лист')

function profile(overrides = {}) {
  return {
    name: 'Луна 🌙',
    avatar: archiveIds[0],
    theme: 5,
    owned: archiveIds.slice(1, 4),
    wishlist: archiveIds.slice(4, 8),
    characters: muses.slice(0, 2),
    lines: lines.slice(0, 2),
    saves: [save],
    hidden: [],
    ...overrides,
  }
}

test('one code opens a public profile or unlocks its editor, and a new profile gets its own ID', async () => {
  const data = profile()
  const { snapshot } = await createProfile(data, password)
  const { code, id } = snapshot
  assert.match(code, /^DL-P1-/)
  assert.match(id, /^[0-9a-f]{32}$/)
  assert.deepEqual(await readProfile(code), { code, id, revision: 1, data })
  const unlocked = await unlockProfile(code, password)
  assert.deepEqual(unlocked.snapshot, snapshot)
  assert.deepEqual(unlocked.data, data)
  assert.notEqual((await createProfile(data, password)).snapshot.id, id)
  assert.equal(profileInput('  ' + code + '\n'), code)
  assert.equal(profileInput('https://example.org/share/?code=' + code), code)
  assert.equal(profileInput('?code=' + code + '&code=' + code), undefined)
  assert.equal(profileInput(save), undefined)
})

test('private shelves are absent from both guest data and the public part of the code', async () => {
  let owner = await createProfile(profile(), password)
  for (const hidden of [['owned', 'favorites'], ['wishlist', 'saves'], [...sections], []]) {
    const data = profile({ hidden })
    owner = await updateProfile(owner, data)
    const { code } = owner.snapshot
    const guest = await readProfile(code)
    const visible = profile({ hidden })
    if (hidden.includes('owned')) visible.owned = []
    if (hidden.includes('wishlist')) visible.wishlist = []
    if (hidden.includes('favorites')) {
      visible.characters = []
      visible.lines = []
    }
    if (hidden.includes('saves')) visible.saves = []
    assert.deepEqual(guest.data, visible)
    assert.deepEqual(owner.snapshot, guest)
    const content = JSON.parse(Buffer.from(code.split('.')[1], 'base64url').toString('utf8'))
    assert.deepEqual(Object.keys(content).sort(), [...Object.keys(visible), 'revision'].sort())
    if (hidden.includes('owned')) assert.equal(content.owned, '')
    if (hidden.includes('wishlist')) assert.equal(content.wishlist, '')
    assert.deepEqual(content.characters, visible.characters)
    assert.deepEqual(content.lines, visible.lines)
    assert.deepEqual(content.saves, visible.saves)
    owner = await unlockProfile(code, password)
    assert.deepEqual(owner.data, data)
  }
})

test('all 949 releases keep their order in a private collection and a public wishlist', async () => {
  const ids = archiveIds.toReversed()
  assert.ok(ids.length >= 949)
  const collection = profile({ owned: ids, wishlist: [], hidden: ['owned'] })
  const { snapshot } = await createProfile(collection, password)
  assert.deepEqual((await readProfile(snapshot.code)).data.owned, [])
  const owner = await unlockProfile(snapshot.code, password)
  assert.deepEqual(owner.data, collection)
  const wishlist = profile({ owned: [], wishlist: ids })
  const { snapshot: next } = await updateProfile(owner, wishlist)
  assert.deepEqual((await readProfile(next.code)).data, wishlist)
  assert.deepEqual((await unlockProfile(next.code, password)).data, wishlist)
})

test('edits and password changes preserve identity without changing earlier codes', async () => {
  const first = profile({ hidden: ['wishlist'] })
  const { snapshot } = await createProfile(first, password)
  const owner = await unlockProfile(snapshot.code, password)
  const edited = profile({ name: 'Лина', theme: 0, avatar: '', wishlist: [], hidden: ['owned'] })
  const second = await updateProfile(owner, edited)
  assert.equal(second.snapshot.revision, 2)
  assert.equal(second.snapshot.id, snapshot.id)
  assert.notEqual(second.snapshot.code, snapshot.code)
  const nextPassword = crypto.randomUUID()
  const restored = await unlockProfile(second.snapshot.code, password)
  const { snapshot: latest } = await updateProfile(restored, restored.data, nextPassword)
  assert.equal(latest.revision, 3)
  assert.equal(latest.id, snapshot.id)
  assert.notEqual(latest.code, second.snapshot.code)
  assert.deepEqual((await unlockProfile(latest.code, nextPassword)).data, edited)
  await assert.rejects(unlockProfile(latest.code, password), /Неверный пароль/)
  await assert.rejects(unlockProfile(snapshot.code, nextPassword), /Неверный пароль/)
  assert.deepEqual((await unlockProfile(snapshot.code, password)).data, first)
  assert.deepEqual((await unlockProfile(second.snapshot.code, password)).data, edited)
  assert.deepEqual(await readProfile(snapshot.code), snapshot)
})

test('incomplete, corrupted, oversized and unrelated codes cannot open profiles', async () => {
  const {
    snapshot: { code },
  } = await createProfile(profile({ hidden: ['saves'] }), password)
  const parts = code.split('.')
  const damaged = parts.map((part, index) => {
    const at = Math.floor(part.length / 2)
    const changed = part.slice(0, at) + (part[at] === 'A' ? 'B' : 'A') + part.slice(at + 1)
    return parts.with(index, changed).join('.')
  })
  for (const value of [
    '',
    save,
    code.slice(0, -1),
    code + '.',
    'DL-P1-' + 'A'.repeat(maxProfileLength),
    ...damaged,
  ]) {
    await assert.rejects(readProfile(value))
    await assert.rejects(unlockProfile(value, password))
  }
})

test('generated passwords use fresh Web Crypto randomness and fail without it', (t) => {
  const first = generatePassword()
  const second = generatePassword()
  assert.ok(first !== second)
  for (const value of [first, second]) {
    assert.ok(/^[A-Za-z0-9_-]{20}$/.test(value))
    assert.doesNotThrow(() => checkPassword(value))
  }
  t.mock.method(crypto, 'getRandomValues', () => {
    throw new Error('Randomness unavailable')
  })
  assert.throws(() => generatePassword())
})

test('legacy passwords still open and edit profiles but cannot be set again', async () => {
  const data = profile({ hidden: ['wishlist'] })
  const owner = await createProfile(data, generatePassword())
  const previous = crypto.randomUUID().slice(-12)
  const salt = Buffer.from(owner.salt, 'base64url')
  const key = await crypto.subtle.importKey(
    'raw',
    pbkdf2Sync(previous, salt, 600000, 32, 'sha256'),
    'AES-GCM',
    false,
    ['encrypt', 'decrypt'],
  )
  const { snapshot } = await updateProfile({ ...owner, key }, data)
  const old = await unlockProfile(snapshot.code, previous)
  assert.deepEqual(old.data, data)
  const edited = { ...data, name: 'Лина' }
  const changed = await updateProfile(old, edited)
  const restored = await unlockProfile(changed.snapshot.code, previous)
  assert.deepEqual(restored.data, edited)
  for (const invalid of [previous, '🌙'.repeat(19), 'я'.repeat(129)]) {
    await assert.rejects(createProfile(data, invalid), /парол/)
    await assert.rejects(updateProfile(restored, edited, invalid), /парол/)
  }
  const next = generatePassword()
  const updated = await updateProfile(restored, edited, next)
  assert.equal(updated.snapshot.id, snapshot.id)
  assert.deepEqual((await unlockProfile(updated.snapshot.code, next)).data, edited)
  await assert.rejects(unlockProfile(updated.snapshot.code, previous), /Неверный пароль/)
})

test('names and passwords count Unicode characters and reject invalid input', async () => {
  const name = '🌙'.repeat(32)
  assert.doesNotThrow(() => checkData(profile({ name })))
  for (const invalid of ['', ' ', ' Лина', 'Лина ', name + 'а', 'А\nБ', 'А\u202eБ', 'А\ud800'])
    await assert.rejects(createProfile(profile({ name: invalid }), password), /Проверь данные профиля/)
  for (const size of [20, 128]) assert.doesNotThrow(() => checkPassword('🌙'.repeat(size)))
  for (const invalid of ['', ' '.repeat(20), '🌙'.repeat(19), 'а'.repeat(129), password + '\ud800'])
    assert.throws(() => checkPassword(invalid), /парол/)
})

test('unknown selections, duplicates, invalid saves and invalid themes are rejected', () => {
  const saves = Array.from({ length: maxSaves + 1 }, (_, index) =>
    saveCode(newList('tier'), false, false, String(index)),
  )
  assert.doesNotThrow(() => checkData(profile({ saves: saves.slice(0, maxSaves) })))
  for (const invalid of [
    { avatar: 'UNKNOWN' },
    { theme: -1 },
    { theme: 1.5 },
    { theme: 6 },
    { owned: [archiveIds[0], archiveIds[0]] },
    { wishlist: ['UNKNOWN'] },
    { characters: ['UNKNOWN'] },
    { lines: ['UNKNOWN'] },
    { hidden: ['other'] },
    { hidden: ['owned', 'owned'] },
    { saves: [save, save] },
    { saves: [saveCode(newList('wishlist'))] },
    { saves: ['DL-invalid'] },
    { saves },
  ])
    assert.throws(() => checkData(profile(invalid)))
})
