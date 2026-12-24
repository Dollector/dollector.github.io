import { MAX_TRANSFER_LENGTH } from './codes.ts'
import { signingKey } from './signingKey.ts'
import { isList, readSave, sharedInput, tabCode, type SharedSave } from './share.ts'

const prefix = 'DL-S1-'
const algorithm = { name: 'ECDSA', hash: 'SHA-256' }
const encoder = new TextEncoder()
const shape =
  /^DL-S1-([A-Za-z0-9_-]{87})\.(0|[1-9]\d{0,4})\.([2-9A-Z-]+(?:~N-[2-9A-Z-]+)?)\.([A-Za-z0-9_-]{86})$/

function invalid(): never {
  throw new RangeError('Код сохранения не прошёл проверку.')
}

function pack(value: ArrayBuffer) {
  return btoa(String.fromCharCode(...new Uint8Array(value)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

function unpack(text: string) {
  const raw = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
  const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0))
  if (pack(bytes.buffer) !== text) invalid()
  return bytes
}

function parse(code: string) {
  const parts = code.length <= MAX_TRANSFER_LENGTH && code.match(shape)
  if (!parts) invalid()
  const [, key, count, payload, signature] = parts
  return {
    key: key!,
    imported: Number(count),
    body: 'DL-' + payload,
    signature: signature!,
    message: code.slice(0, code.lastIndexOf('.')),
  }
}

export function storedBody(code: string) {
  return code.startsWith(prefix) ? parse(code).body : code
}

export function alreadySaved(codes: string[], value: string) {
  const body = storedBody(value)
  return codes.some((code) => storedBody(code) === body)
}

async function publicPart(pair: CryptoKeyPair) {
  return pack(await crypto.subtle.exportKey('raw', pair.publicKey))
}

function historyLength({ game }: SharedSave) {
  return isList(game) ? 0 : game.history.length
}

const recent = new Map<string, string>()

function remember(message: string, code: string) {
  recent.delete(message)
  if (recent.size >= 24) recent.delete(recent.keys().next().value!)
  recent.set(message, code)
  return code
}

export async function sealSave(body: string, imported = 0) {
  if (
    !/^DL-[2-9A-Z-]+(?:~N-[2-9A-Z-]+)?$/.test(body) ||
    body.length > MAX_TRANSFER_LENGTH - 1000 ||
    !Number.isInteger(imported) ||
    imported < 0 ||
    imported > 65535
  )
    invalid()
  const pair = await signingKey()
  const key = await publicPart(pair)
  const message = prefix + key + '.' + imported + '.' + body.slice(3)
  const saved = recent.get(message)
  if (saved) return saved
  const signature = await crypto.subtle.sign(algorithm, pair.privateKey, encoder.encode(message))
  return remember(message, message + '.' + pack(signature))
}

async function verify(code: string) {
  const parts = parse(code)
  const raw = unpack(parts.key)
  if (raw[0] !== 4) invalid()
  const verifier = await crypto.subtle.importKey(
    'raw',
    raw,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['verify'],
  )
  if (
    !(await crypto.subtle.verify(
      algorithm,
      verifier,
      unpack(parts.signature),
      encoder.encode(parts.message),
    ))
  )
    invalid()
  return parts
}

export type Transfer = {
  code: string
  save: SharedSave
  source: 'local' | 'external' | 'legacy'
  imported: number
  signer?: string
}

function decodeBody(body: string, signed: boolean) {
  const save = readSave(body)
  if (!signed && save.game.mode === 'cases' && save.game.history.length && !save.game.legacy) invalid()
  return save
}

export async function checkStoredSaves(codes: string[]) {
  await Promise.all(
    codes.map(async (code) => {
      if (!code.startsWith(prefix)) {
        decodeBody(code, false)
        return
      }
      const parts = await verify(code)
      if (parts.imported > historyLength(readSave(parts.body))) invalid()
    }),
  )
}

export async function openTransfer(value: string): Promise<Transfer> {
  if (typeof value !== 'string' || value.length > MAX_TRANSFER_LENGTH) invalid()
  const code = sharedInput(value).replace(/\s+/g, '')
  if (!code.startsWith(prefix)) {
    const save = decodeBody(value, false)
    const { game, prediction, name } = save
    const replay = !isList(game) && (prediction || game.history.length > 0)
    return {
      code: tabCode(game, replay, prediction, name),
      save,
      source: 'legacy',
      imported: historyLength(save),
    }
  }
  const { key, body, imported, message } = await verify(code)
  const save = decodeBody(body, true)
  const total = historyLength(save)
  if (imported > total) invalid()
  const local = key === (await publicPart(await signingKey()))
  if (local) remember(message, code)
  const hash = await crypto.subtle.digest('SHA-256', unpack(key))
  const signer = Array.from(new Uint8Array(hash, 0, 12), (n) => n.toString(16).padStart(2, '0')).join('')
  return { code, save, source: local ? 'local' : 'external', imported: local ? imported : total, signer }
}
