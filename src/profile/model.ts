import { archiveIds, muses, lines } from '../game/deck.ts'
import { products } from '../reference/collections.ts'
import { readSave } from '../game/share.ts'
import { storedBody } from '../game/transfer.ts'

const collator = new Intl.Collator('ru', { numeric: true })
export const profileCharacters = [...new Set([...muses, ...products.map((row) => row[1])])].sort(
  collator.compare,
)
export const sections = ['owned', 'wishlist', 'favorites', 'saves'] as const
export type ProfileSection = (typeof sections)[number]
export type ProfileData = {
  name: string
  avatar: string
  theme: number
  owned: string[]
  wishlist: string[]
  characters: string[]
  lines: string[]
  saves: string[]
  hidden: ProfileSection[]
}

export const maxSaves = 20
export const minPasswordLength = 20
export const maxPasswordLength = 128
const passwordAlphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

export function nameIssue(value: string) {
  if (value.length > 64 || [...value].length > 32) return 'Сократи никнейм до 32 символов.'
  if (!/[^\p{Cf}\p{M}\p{Z}\p{Default_Ignorable_Code_Point}\u2800]/u.test(value)) return 'Введи никнейм.'
  if (value !== value.trim() || /[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\p{Bidi_Control}]/u.test(value))
    return 'В никнейме есть недопустимые символы.'
  return ''
}

export function generatePassword() {
  const bytes = crypto.getRandomValues(new Uint8Array(minPasswordLength))
  return Array.from(bytes, (byte) => passwordAlphabet[byte % passwordAlphabet.length]).join('')
}

export function checkPassword(value: string, purpose: 'new' | 'unlock' = 'new') {
  const min = purpose === 'unlock' ? 12 : minPasswordLength
  const size = value.length > maxPasswordLength * 2 ? value.length : [...value].length
  if (size < min || size > maxPasswordLength || !value.trim() || /[\uD800-\uDFFF]/u.test(value)) {
    if (purpose === 'unlock') throw new Error('Неверный пароль.')
    throw new Error('В пароле должно быть от ' + min + ' до ' + maxPasswordLength + ' символов.')
  }
}

export function checkData(data: ProfileData) {
  function valid(ok: boolean) {
    if (!ok) throw new Error('Проверь данные профиля.')
  }
  function selection(items: string[], choices: readonly string[]) {
    const allowed = new Set(choices)
    valid(
      Array.isArray(items) &&
        items.length <= choices.length &&
        new Set(items).size === items.length &&
        items.every((item) => allowed.has(item)),
    )
  }
  valid(typeof data.name === 'string' && !nameIssue(data.name))
  valid(data.avatar === '' || archiveIds.includes(data.avatar))
  valid(Number.isInteger(data.theme) && data.theme >= 0 && data.theme < 6)
  selection(data.owned, archiveIds)
  selection(data.wishlist, archiveIds)
  selection(data.characters, profileCharacters)
  selection(data.lines, lines)
  selection(data.hidden, sections)
  valid(
    Array.isArray(data.saves) &&
      data.saves.length <= maxSaves &&
      new Set(data.saves).size === data.saves.length,
  )
  for (const code of data.saves)
    valid(
      typeof code === 'string' &&
        code.startsWith('DL-') &&
        readSave(storedBody(code)).game.mode !== 'wishlist',
    )
}
