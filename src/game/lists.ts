import { decodeCode, encodeCode } from './codes.ts'
import { predictionCodesV1 } from './predictionCodes.ts'

import { legacyNumber, itemNumber, itemId, numberWidth, maxEditions } from '../reference/collections.ts'

export const ranks = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'D', 'E', 'F'] as const
export type Rank = (typeof ranks)[number]
export type DollList = {
  mode: 'wishlist' | 'tier'
  items: { id: string; rank: Rank | null }[]
}

function invalid(): never {
  throw new RangeError('Неверный список кукол')
}

export function newList(mode: DollList['mode']): DollList {
  format(mode)
  return { mode, items: [] }
}

function format(mode: DollList['mode']) {
  if (mode === 'wishlist') return { prefix: 'DL-W-', options: 1 }
  if (mode === 'tier') return { prefix: 'DL-T-', options: ranks.length + 1 }
  return invalid()
}

export function listCode(list: DollList): string {
  const { prefix, options } = format(list?.mode)
  const remaining = predictionCodesV1.slice()
  if (!Array.isArray(list.items) || list.items.length > maxEditions) invalid()
  if (list.items.some((item) => !legacyNumber.has(item?.id))) {
    return encodeCode(prefix, (out) => {
      out.put(1023, 10)
      out.put(list.items.length, 16)
      const seen = new Set<string>()
      for (const item of list.items) {
        if (!item || seen.has(item.id)) invalid()
        seen.add(item.id)
        out.put(itemNumber(item.id), numberWidth)
        const rank = item.rank === null ? 0 : ranks.indexOf(item.rank) + 1
        if (item.rank !== null && (!rank || list.mode === 'wishlist')) invalid()
        if (list.mode === 'tier') out.put(rank, 4)
      }
    })
  }
  if (list.items.length > remaining.length) invalid()
  return encodeCode(prefix, (out) => {
    out.put(list.items.length, 10)
    for (const item of list.items) {
      const position = remaining.indexOf(item?.id)
      if (position < 0) invalid()
      let rank = 0
      if (item.rank !== null) {
        rank = ranks.indexOf(item.rank) + 1
        if (list.mode === 'wishlist' || !rank) invalid()
      }
      const width = Math.ceil(Math.log2(remaining.length * options))
      if (width) out.put(position * options + rank, width)
      remaining.splice(position, 1)
    }
  })
}

export function readList(code: string): DollList {
  const list: DollList = { mode: /^\s*DL-W-/i.test(code) ? 'wishlist' : 'tier', items: [] }
  const { prefix, options } = format(list.mode)
  return decodeCode(prefix, code, (bits) => {
    const remaining = predictionCodesV1.slice()
    const count = bits.take(10)
    if (count === 1023) {
      const size = bits.take(16)
      const seen = new Set<string>()
      for (let i = 0; i < size; i++) {
        const id = itemId(bits.take(numberWidth))
        if (seen.has(id)) invalid()
        seen.add(id)
        const rank = list.mode === 'tier' ? bits.take(4) : 0
        if (rank > ranks.length) invalid()
        list.items.push({ id, rank: ranks[rank - 1] ?? null })
      }
      if (!list.items.some((item) => !legacyNumber.has(item.id))) invalid()
      return list
    }
    if (count > remaining.length) invalid()
    for (let i = 0; i < count; i++) {
      const width = Math.ceil(Math.log2(remaining.length * options))
      const value = width ? bits.take(width) : 0
      const position = Math.floor(value / options)
      const id = remaining.splice(position, 1)[0]
      if (!id) invalid()
      list.items.push({ id, rank: ranks[(value % options) - 1] ?? null })
    }
    return list
  })
}
