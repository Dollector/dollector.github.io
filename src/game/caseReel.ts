import { caseRarity, nextPity, type BoxGame, type Opening } from './cases.ts'
import { drawTier, seededRandom, shuffle } from './engine.ts'

export const tierColors = ['#8392ab', '#20b591', '#398ef7', '#ae62ec', '#ed448b', '#f4aa21']
const sharedPortraits = 48

function guaranteed(game: BoxGame, reward: Opening) {
  return game.pity >= 9 && reward.tier >= 2
}

export function caseReel(pool: string[], before: BoxGame, reward: Opening) {
  const seed = before.seed ^ Math.imul(before.history.length + 1, 0x85ebca6b) ^ reward.box
  const random = seededRandom(seed >>> 0)
  const rarity = before.version === 1 ? undefined : caseRarity[before.version]
  const order = shuffle(
    guaranteed(before, reward) && rarity ? pool.filter((id) => rarity(id) >= 2) : pool,
    random,
  )
  const prize = order.indexOf(reward.id)
  if (prize === -1) throw new RangeError('Выпуск не входит в шкатулку')

  const start = 5
  const target = start + 26 + Math.floor(random() * 7)
  const offset = (random() < 0.5 ? -1 : 1) * (0.12 + random() * 0.24)
  const first = (prize - (target % order.length) + order.length) % order.length
  const slots = Array.from({ length: target + start + 1 }, (_, index) => {
    const id = order[(first + index) % order.length]!
    const tier = rarity ? rarity(id) : index === target ? reward.tier : drawTier(before.pity, random)
    return { id, tier }
  })
  return { slots, start, target, offset }
}

export function caseReels(pool: string[], before: BoxGame, rewards: Opening[]) {
  const game = { ...before, history: before.history.slice() }
  const sample =
    rewards.length > 1 && pool.length > sharedPortraits
      ? shuffle(pool, seededRandom((before.seed + before.history.length) >>> 0)).slice(
          0,
          sharedPortraits,
        )
      : pool
  return rewards.map((reward) => {
    let portraits = guaranteed(game, reward) ? pool : sample
    if (portraits !== pool && !portraits.includes(reward.id) && pool.includes(reward.id)) {
      portraits = [...portraits, reward.id]
    }
    const reel = caseReel(portraits, game, reward)
    game.history.push(reward)
    game.pity = nextPity(game.pity, reward.tier)
    return reel
  })
}
