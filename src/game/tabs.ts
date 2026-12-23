import { compatible, isList, readChallenge, readSave, tabCode, type Party, type Save } from './share'
import { collectionRounds } from './engine'

export type Entry = {
  game: Save
  name?: string
  other?: Party
  otherName?: string
  prediction?: boolean
}
export const tabs = ['build', 'cup', 'guess', 'cases', 'replay', 'wishlist', 'tier'] as const
export type Tab = (typeof tabs)[number]

function key(tab: Tab) {
  return 'dollector:' + import.meta.env.BASE_URL + ':' + tab
}

export function keep(tab: Tab, entry: Entry) {
  try {
    const { game, name, other, otherName, prediction } = entry
    sessionStorage.setItem(
      key(tab),
      JSON.stringify({
        game: tabCode(game, !isList(game) && !!game.history.length, false, name),
        other: other && tabCode(other, true, prediction, otherName),
      }),
    )
  } catch {
    return false
  }
  return true
}

export function restore(tab: Tab): Entry | undefined {
  try {
    const stored = sessionStorage.getItem(key(tab))
    if (!stored) return
    const saved = JSON.parse(stored)
    const { game, name } = readSave(saved.game)
    if (isList(game)) return game.mode === tab ? { game, name } : undefined
    if (
      tab === 'guess' &&
      (game.mode !== 'build' || game.history.length > collectionRounds(game.pool.length))
    )
      return
    if (tab === 'replay' && !game.history.length) return
    if (tab !== 'guess' && tab !== 'replay' && game.mode !== tab) return
    const other = saved.other && game.mode !== 'recording' ? readChallenge(saved.other) : undefined
    if (other && !compatible(game, other.game)) return
    return {
      game,
      name,
      other: other?.game,
      otherName: other?.name,
      prediction: other?.prediction,
    }
  } catch {
    return
  }
}
