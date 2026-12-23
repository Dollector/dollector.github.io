import { cupStage, type Game } from './engine.ts'
import type { Recording } from './codes.ts'

export type ReplayGame = Game | Recording

export function stageTitle(game: ReplayGame, index: number) {
  if (game.mode === 'recording') return 'Выбор из пары'
  if (game.mode === 'build') return 'Сбор коллекции'
  return cupStage(game.pool.length, game.pool.length - index).label
}

export function favorites(game: ReplayGame) {
  if (game.mode === 'build') return game.collected
  const counts = new Map<string, number>()
  for (const { picks } of game.history) {
    for (const id of picks) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)!)
}

type Status = 'same' | 'different' | 'unrelated' | 'missing'

export function compareGames(game: ReplayGame, other: ReplayGame) {
  const steps: Status[] = []
  const differences: number[] = []
  const left = new Set<string>()
  const right = new Set<string>()
  let matches = 0
  let total = 0
  let unrelated = 0
  let missing = 0
  const count = Math.max(game.history.length, other.history.length)
  for (let index = 0; index < count; index++) {
    const a = game.history[index]
    const b = other.history[index]
    if (!a || !b) {
      steps.push('missing')
      missing++
      continue
    }
    if (
      a.ids.length !== b.ids.length ||
      a.picks.length !== b.picks.length ||
      a.ids.some((id) => !b.ids.includes(id))
    ) {
      steps.push('unrelated')
      unrelated++
      continue
    }
    for (const id of a.picks) left.add(id)
    for (const id of b.picks) right.add(id)
    const shared = a.picks.filter((id) => b.picks.includes(id)).length
    matches += shared
    total += a.picks.length
    const same = shared === a.picks.length
    steps.push(same ? 'same' : 'different')
    if (!same) differences.push(index)
  }
  return {
    steps,
    differences,
    unrelated,
    missing,
    comparable: count - unrelated - missing,
    matches,
    total,
    common: [...left].filter((id) => right.has(id)),
    yours: [...left].filter((id) => !right.has(id)),
    theirs: [...right].filter((id) => !left.has(id)),
  }
}
