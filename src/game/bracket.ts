import type { Game } from './engine.ts'

export type BracketMatch = {
  index: number
  ids: [string, string]
  winner: string
  sources: [BracketMatch | null, BracketMatch | null]
}

export function bracketTree(game: Game): BracketMatch {
  if (game?.mode !== 'cup' || game.current !== null || !game.winner) {
    throw new RangeError('Для сетки нужен завершённый чемпионат')
  }
  const { pool, history, winner, pending, collected } = game
  if (
    !Array.isArray(pool) ||
    pool.length < 2 ||
    !Array.isArray(history) ||
    history.length !== pool.length - 1 ||
    game.total !== history.length ||
    game.step !== history.length + 1 ||
    !Array.isArray(pending) ||
    pending.length !== 1 ||
    pending[0] !== winner ||
    !Array.isArray(collected) ||
    collected.length !== 1 ||
    collected[0] !== winner
  ) {
    throw new RangeError('Итоги чемпионата не совпадают с историей')
  }

  const active = new Map<string, BracketMatch | null>()
  for (const id of pool) {
    if (typeof id !== 'string' || !id || active.has(id)) {
      throw new RangeError('Неверный список участников чемпионата')
    }
    active.set(id, null)
  }
  for (const [index, round] of history.entries()) {
    if (
      !Array.isArray(round?.ids) ||
      round.ids.length !== 2 ||
      !Array.isArray(round.picks) ||
      round.picks.length !== 1
    ) {
      throw new RangeError('В матче нужны два участника и один победитель')
    }
    const [left, right] = round.ids
    const pick = round.picks[0]
    if (!left || !right || left === right || (pick !== left && pick !== right)) {
      throw new RangeError('Неверный результат матча')
    }
    const a = active.get(left)
    const b = active.get(right)
    if (a === undefined || b === undefined) {
      throw new RangeError('Участник не входит в состав чемпионата или уже выбыл')
    }
    active.delete(pick === left ? right : left)
    active.set(pick, { index, ids: [left, right], winner: pick, sources: [a, b] })
  }
  const final = active.get(winner)
  if (!final) throw new RangeError('Победитель не совпадает с результатом финала')
  return final
}
