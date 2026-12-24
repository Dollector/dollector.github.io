import { MAX_CODE_LENGTH } from '../game/codes.ts'
import { listCode, readList } from '../game/lists.ts'
import { sharedInput } from '../game/share.ts'
import { checkStoredSaves } from '../game/transfer.ts'
import { checkData, checkPassword, type ProfileData, type ProfileSection } from './model.ts'

const prefix = 'DL-P1-'
export const maxProfileLength = 4_000_000
const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true })
const curve = { name: 'ECDSA', namedCurve: 'P-256' }
const algorithm = { name: 'ECDSA', hash: 'SHA-256' }

export type Snapshot = { code: string; id: string; revision: number; data: ProfileData }
type Credentials = { signing: CryptoKey; key: CryptoKey; salt: string; publicKey: string }
export type Owner = Credentials & { snapshot: Snapshot; data: ProfileData }

function invalid(): never {
  throw new Error('Код профиля повреждён или скопирован не полностью.')
}

export function profileInput(input: string) {
  const code = sharedInput(input)
  return code.startsWith(prefix) ? code : undefined
}

function bytes(value: ArrayBuffer | Uint8Array) {
  const array = new Uint8Array(value)
  let result = ''
  for (let offset = 0; offset < array.length; offset += 8192)
    result += String.fromCharCode(...array.subarray(offset, offset + 8192))
  return btoa(result).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function decode(value: string, size?: number) {
  const raw = atob(value.replace(/-/g, '+').replace(/_/g, '/'))
  if (!raw.length || (size && raw.length !== size)) invalid()
  const array = Uint8Array.from(raw, (c) => c.charCodeAt(0))
  if (bytes(array) !== value) invalid()
  return array
}

function parse(code: string) {
  if (code.length > maxProfileLength || !code.startsWith(prefix)) invalid()
  const parts = code.slice(prefix.length).split('.')
  if (parts.length !== 6) invalid()
  const [publicKey, content, salt, iv, encrypted, signature] = parts as [
    string,
    string,
    string,
    string,
    string,
    string,
  ]
  const header = prefix + [publicKey, content, salt].join('.')
  const signed = encoder.encode(header + '.' + iv + '.' + encrypted)
  return { publicKey, content, salt, iv, encrypted, signature, header, signed }
}

function pack(items: string[]) {
  return items.length
    ? listCode({ mode: 'wishlist', items: items.map((id) => ({ id, rank: null })) })
    : ''
}

function unpack(code: string) {
  if (code === '') return []
  if (typeof code !== 'string' || !code.startsWith('DL-W-') || code.length > MAX_CODE_LENGTH) invalid()
  return readList(code).items.map(({ id }) => id)
}

function shelves(data: ProfileData, secret: boolean) {
  const include = (section: ProfileSection) => data.hidden.includes(section) === secret
  return {
    owned: include('owned') ? pack(data.owned) : '',
    wishlist: include('wishlist') ? pack(data.wishlist) : '',
    characters: include('favorites') ? data.characters : [],
    lines: include('favorites') ? data.lines : [],
    saves: include('saves') ? data.saves : [],
  }
}

function readData(data: ProfileData, lists: ReturnType<typeof shelves>): ProfileData {
  const { name, avatar, theme, hidden } = data
  const { owned, wishlist, characters, lines, saves } = lists
  const result = {
    name,
    avatar,
    theme,
    hidden,
    owned: unpack(owned),
    wishlist: unpack(wishlist),
    characters,
    lines,
    saves,
  }
  checkData(result)
  return result
}

function webCrypto() {
  if (!globalThis.crypto?.subtle)
    throw new Error('Открой сайт по HTTPS или на localhost для работы с профилем.')
  return crypto.subtle
}

async function derive(password: string, existingSalt?: string) {
  checkPassword(password, existingSalt === undefined ? 'new' : 'unlock')
  const subtle = webCrypto()
  const salt = existingSalt ?? bytes(crypto.getRandomValues(new Uint8Array(16)))
  const source = await subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey'])
  const key = await subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt: decode(salt, 16) },
    source,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
  return { key, salt }
}

async function identifier(publicKey: string) {
  const hash = await webCrypto().digest('SHA-256', decode(publicKey, 65))
  return Array.from(new Uint8Array(hash, 0, 16), (b) => b.toString(16).padStart(2, '0')).join('')
}

export async function readProfile(code: string): Promise<Snapshot> {
  const subtle = webCrypto()
  const { publicKey, content, signed, salt, iv, encrypted, signature } = parse(code)
  const verifier = await subtle.importKey('raw', decode(publicKey, 65), curve, false, ['verify'])
  if (!(await subtle.verify(algorithm, verifier, decode(signature, 64), signed))) invalid()
  decode(salt, 16)
  decode(iv, 12)
  if (decode(encrypted).length < 16) invalid()
  const raw = JSON.parse(decoder.decode(decode(content)))
  if (!Number.isSafeInteger(raw.revision) || raw.revision < 1) invalid()
  const data = readData(raw, raw)
  await checkStoredSaves(data.saves)
  for (const section of data.hidden) {
    if (section === 'favorites' ? data.characters.length || data.lines.length : data[section].length)
      invalid()
  }
  return { id: await identifier(publicKey), code, revision: raw.revision, data }
}

async function write(credentials: Credentials, data: ProfileData, revision: number): Promise<Owner> {
  checkData(data)
  await checkStoredSaves(data.saves)
  const subtle = webCrypto()
  const { publicKey, salt, key, signing } = credentials
  const { name, avatar, theme, hidden } = data
  const plain = { revision, name, avatar, theme, hidden, ...shelves(data, false) }
  const header = prefix + [publicKey, bytes(encoder.encode(JSON.stringify(plain))), salt].join('.')
  const secret = { signing: bytes(await subtle.exportKey('pkcs8', signing)), ...shelves(data, true) }
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const encrypted = await subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: encoder.encode(header) },
    key,
    encoder.encode(JSON.stringify(secret)),
  )
  const signed = header + '.' + bytes(iv) + '.' + bytes(encrypted)
  const signature = await subtle.sign(algorithm, signing, encoder.encode(signed))
  const code = signed + '.' + bytes(signature)
  if (code.length > maxProfileLength)
    throw new Error('Код профиля слишком большой. Удали одно из сохранений.')
  const snapshot = { id: await identifier(publicKey), code, revision, data: readData(data, plain) }
  return { publicKey, salt, key, signing, data, snapshot }
}

export async function createProfile(data: ProfileData, password: string) {
  checkData(data)
  const subtle = webCrypto()
  const keys = await subtle.generateKey(curve, true, ['sign', 'verify'])
  const publicKey = bytes(await subtle.exportKey('raw', keys.publicKey))
  const credentials = await derive(password)
  return write({ ...credentials, publicKey, signing: keys.privateKey }, data, 1)
}

export async function unlockProfile(code: string, password: string): Promise<Owner> {
  const snapshot = await readProfile(code)
  const { publicKey, salt, header, iv, encrypted } = parse(code)
  const subtle = webCrypto()
  const { key } = await derive(password, salt)
  const clear = await subtle
    .decrypt(
      { name: 'AES-GCM', iv: decode(iv, 12), additionalData: encoder.encode(header) },
      key,
      decode(encrypted),
    )
    .catch(() => {
      throw new Error('Неверный пароль.')
    })
  const secret = JSON.parse(decoder.decode(clear))
  const signing = await subtle.importKey('pkcs8', decode(secret.signing), curve, true, ['sign'])
  const jwk = await subtle.exportKey('jwk', signing)
  const raw = decode(publicKey, 65)
  if (jwk.x !== bytes(raw.slice(1, 33)) || jwk.y !== bytes(raw.slice(33))) invalid()
  const visible = snapshot.data
  const lists = shelves(visible, false)
  const data = readData(visible, {
    owned: visible.hidden.includes('owned') ? secret.owned : lists.owned,
    wishlist: visible.hidden.includes('wishlist') ? secret.wishlist : lists.wishlist,
    characters: visible.hidden.includes('favorites') ? secret.characters : lists.characters,
    lines: visible.hidden.includes('favorites') ? secret.lines : lists.lines,
    saves: visible.hidden.includes('saves') ? secret.saves : lists.saves,
  })
  if (visible.hidden.includes('saves')) await checkStoredSaves(data.saves)
  return { publicKey, key, salt, signing, snapshot, data }
}

export async function updateProfile(owner: Owner, data: ProfileData, newPassword?: string) {
  const credentials = newPassword === undefined ? owner : { ...owner, ...(await derive(newPassword)) }
  return write(credentials, data, owner.snapshot.revision + 1)
}
