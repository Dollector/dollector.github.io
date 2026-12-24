import { compatible, isList, readSave, tabCode, type Party, type Save } from './share.ts'
import { collectionRounds } from './engine.ts'
import { openTransfer, sealSave } from './transfer.ts'

export type Entry = {
  game: Save
  name?: string
  other?: Party
  otherName?: string
  prediction?: boolean
  imported?: number
}
export const tabs = ['build', 'cup', 'guess', 'cases', 'replay', 'wishlist', 'tier'] as const
export type Tab = (typeof tabs)[number]

function key(tab: Tab) {
  return 'dollector:' + (import.meta.env?.BASE_URL ?? '/') + ':' + tab
}

export function keep(tab: Tab, entry: Entry) {
  try {
    const { game, name, other, otherName, prediction } = entry
    const snapshot = {
      game: tabCode(game, !isList(game) && !!game.history.length, false, name),
      other: other && tabCode(other, true, prediction, otherName),
    }
    const slot = key(tab)
    const pending = JSON.stringify({ ...snapshot, pending: true, imported: entry.imported })
    sessionStorage.setItem(slot, pending)
    void Promise.all([
      sealSave(snapshot.game, entry.imported),
      snapshot.other && other ? sealSave(snapshot.other, other.history.length) : undefined,
    ])
      .then(([game, other]) => {
        if (sessionStorage.getItem(slot) === pending)
          sessionStorage.setItem(slot, JSON.stringify({ game, other }))
      })
      .catch(() => {})
  } catch {
    return false
  }
  return true
}

async function restoredSave(code: string) {
  if (code.startsWith('DL-S1-')) return openTransfer(code)
  const save = readSave(code)
  return { save, imported: isList(save.game) ? 0 : save.game.history.length }
}

export async function restore(tab: Tab): Promise<Entry | undefined> {
  try {
    const stored = sessionStorage.getItem(key(tab))
    if (!stored) return
    const saved = JSON.parse(stored)
    const {
      save: { game, name },
      imported,
    } = await restoredSave(saved.game)
    if (isList(game)) return game.mode === tab ? { game, name } : undefined
    if (
      tab === 'guess' &&
      (game.mode !== 'build' || game.history.length > collectionRounds(game.pool.length))
    )
      return
    if (tab === 'replay' && !game.history.length) return
    if (tab !== 'guess' && tab !== 'replay' && game.mode !== tab) return
    const other =
      saved.other && game.mode !== 'recording' ? (await restoredSave(saved.other)).save : undefined
    const peer = other?.game
    if (peer && (isList(peer) || !compatible(game, peer))) return
    return {
      game,
      imported,
      name,
      other: peer,
      otherName: other?.name,
      prediction: other?.prediction,
    }
  } catch {
    return
  }
}
