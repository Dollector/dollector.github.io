import { archiveIds, cards } from './deck.ts'
import { replayRounds, start, batchSize, collectionRounds } from './engine.ts'
import { predictionCodesV1 } from './predictionCodes.ts'

type Prediction = { ids: string[]; picks: string[][] }
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const codes = new Map(predictionCodesV1.map((id, index) => [id, index]))

export function encodePrediction({ ids, picks }: Prediction) {
  const ranks = new Map(picks.flatMap((group) => group.map((id, i) => [id, i + 1] as const)))
  const parts = ids.map((id) => {
    const index = codes.get(id)
    const rank = ranks.get(id) ?? 0
    if (index === undefined) return '~' + rank + id + '.'
    return alphabet[Math.floor(index / 16)]! + alphabet[(index % 16) * 4 + rank]!
  })
  return '1.' + parts.join('')
}

export function decodePrediction(value: string): unknown {
  if (!value.startsWith('1.')) return JSON.parse(atob(value))
  const ids: string[] = []
  const ranks: number[] = []
  let offset = 2
  while (offset < value.length) {
    if (value[offset] === '~') {
      const end = value.indexOf('.', offset + 2)
      const tag = value.slice(offset + 1, end)
      if (end < 0 || !/^[0-3][A-Z0-9-]{2,18}$/.test(tag)) throw new Error('Неверный артикул')
      ids.push(tag.slice(1))
      ranks.push(Number(tag[0]))
      offset = end + 1
      continue
    }
    const a = alphabet.indexOf(value[offset++]!)
    const b = alphabet.indexOf(value[offset++]!)
    const id = predictionCodesV1[a * 16 + Math.floor(b / 4)]
    if (a < 0 || b < 0 || !id) throw new Error('Неверный код выпуска')
    ids.push(id)
    ranks.push(b % 4)
  }
  const picks: string[][] = []
  let start = 0
  for (let i = 0; i < collectionRounds(ids.length); i++) {
    const end = start + batchSize(ids.length, i)
    const group: string[] = []
    for (let j = start; j < end; j++) {
      const rank = ranks[j]!
      if (!rank) continue
      if (group[rank - 1]) throw new Error('Повтор выбора')
      group[rank - 1] = ids[j]!
    }
    picks.push(group)
    start = end
  }
  return { ids, picks }
}

export function predictionGame(value: string) {
  if (value.length > 1_500_000) throw new RangeError()
  const { ids, picks } = decodePrediction(value) as Prediction
  if (
    !Array.isArray(ids) ||
    !Array.isArray(picks) ||
    ids.length > archiveIds.length ||
    !ids.every((id) => typeof id === 'string' && Object.hasOwn(cards, id)) ||
    picks.length !== collectionRounds(ids.length)
  )
    throw new RangeError()
  return replayRounds(start('build', ids), picks.length, (_, i) => {
    const selected = picks[i]
    if (!Array.isArray(selected)) throw new RangeError()
    return selected
  })
}
