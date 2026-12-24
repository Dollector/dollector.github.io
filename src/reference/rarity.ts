import { productIndex, products } from './collections.ts'
import { productionSize } from './production.ts'
import { assessments, distribution, stores, type Valuation } from './rarityData.ts'

const rarityWeights = { value: 55, exclusivity: 30, circulation: 15 } as const
const weightsWithoutSize = { value: 65, exclusivity: 35, circulation: 0 } as const
const thresholds = [22, 35, 46, 65, 87]

function collectibleValue(entry: Valuation) {
  if ('market' in entry) return Math.round((4 * entry.market + (entry.interest ?? entry.market)) / 5)
  if ('comparable' in entry)
    return Math.round((3 * entry.comparable + 2 * (entry.interest ?? entry.comparable)) / 5)
  return entry.interest
}

function circulationScore(size: number) {
  const scarce = 5_000
  const widespread = 1_000_000
  const count = Math.min(widespread, Math.max(scarce, size))
  return Math.round((100 * Math.log(widespread / count)) / Math.log(widespread / scarce))
}

export function calculateRarity(value: number, exclusivity: number, size: number | null) {
  const circulation = size === null ? null : circulationScore(size)
  const weights = circulation === null ? weightsWithoutSize : rarityWeights
  const score =
    (value * weights.value +
      exclusivity * weights.exclusivity +
      (circulation ?? 0) * weights.circulation) /
    100
  const tier = thresholds.filter((limit) => score >= limit).length
  return { value, exclusivity, circulation, weights, score, tier } as const
}

const ratings = new Map<string, ReturnType<typeof calculateRarity>>()

function rate(id: string, channel: keyof typeof distribution, valuation: Valuation) {
  ratings.set(
    id,
    calculateRarity(collectibleValue(valuation), distribution[channel], productionSize(id)),
  )
}

for (const [id, entry] of Object.entries(assessments)) rate(id, entry.channel, entry)

for (const product of products) {
  const [channel, interest, , comparison, value] = product[9]
  if (comparison === 'market') rate(product[0], channel, { interest, market: value })
  else if (comparison === 'comparable') rate(product[0], channel, { interest, comparable: value })
  else rate(product[0], channel, { interest })
}

export function rarityDetails(id: string) {
  const rating = ratings.get(id)
  if (!rating) throw new RangeError('Не задана редкость для выпуска ' + id)
  return rating
}

export function rarityOf(id: string) {
  return rarityDetails(id).tier
}

export function raritySources(id: string) {
  if (!ratings.has(id)) throw new RangeError('Не задана редкость для выпуска ' + id)
  const product = productIndex.get(id)
  if (product) {
    const report = product[10]
    return report ? [{ label: 'Тираж выпуска', url: report[1] }] : []
  }
  const { sales, collectors, store } = assessments[id]!
  const links: { label: string; url: string }[] = []
  if (sales)
    links.push({
      label: 'Сравнимые продажи',
      url: sales.startsWith('https://') ? sales : 'https://checkmystuff.com/monster-high/' + sales,
    })
  if (collectors)
    links.push({
      label: 'Данные MH Merch',
      url: 'https://mh-merch.com/dolls/details/' + collectors + '/',
    })
  if (store)
    links.push({
      label: 'Эксклюзивы ' + stores[store],
      url: 'https://mhcollector.com/category/exclusives/' + store + '/',
    })
  return links
}
