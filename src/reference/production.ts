import { productIndex } from './collections.ts'
import { estimatedRuns } from './estimatedRuns.ts'

export type Production = {
  count: number
  upper?: number
  kind: 'exact' | 'limit' | 'estimate'
  scope?: 'series' | 'first'
  source: string
}

const comicCon: Production = {
  count: 5000,
  kind: 'estimate',
  scope: 'series',
  source:
    'https://monsterhigh-club.ru/klassifikaciya-tovarov-monster-high-shkola-monstrov-kukly-igrushki-figurki-i-mnogoe-drugoe.html',
}

const hauntCouture: Production = {
  count: 10000,
  kind: 'estimate',
  scope: 'series',
  source: 'https://www.reddit.com/r/MonsterHigh/comments/tzoh8q/comment/i41pjvk/',
}

const skullector: Production = {
  count: 20000,
  upper: 30000,
  kind: 'estimate',
  scope: 'series',
  source: 'https://www.reddit.com/r/MonsterHigh/comments/1oj5my4/comment/nm2uge6/',
}

export const production: Record<string, Production> = {
  MHPTMICA: {
    count: 15000,
    kind: 'estimate',
    source: 'https://www.reddit.com/r/MonsterHigh/comments/zuo7r8/an_amazing_christmas_gift/',
  },
  MH10SDCCFS: {
    count: 5000,
    kind: 'limit',
    source: 'https://mhcollector.com/black-white-frankie-stein/',
  },
  MH11SDCCGY: {
    count: 5000,
    kind: 'estimate',
    source: 'https://www.reddit.com/r/MonsterHigh/comments/1sbzs82/comment/oe7abls/',
  },
  MH12SDCC2PHV: comicCon,
  MH12SDCC2PSS: comicCon,
  MH13SDCCFSWS: comicCon,
  MH14SDCC2PIC: comicCon,
  MH14SDCC2PMT: comicCon,
  MH15SDCC2PDG: comicCon,
  MH15SDCC2PKV: comicCon,
  MH16SDCC2PHS: comicCon,
  MH16SDCC2PRS: comicCon,
  MH16SDCCGBFS: comicCon,
  HGK12: hauntCouture,
  HGK11: hauntCouture,
  HGK10: hauntCouture,
  HGY90: hauntCouture,
  HGY91: hauntCouture,
  GWF82: skullector,
  GRW96: {
    count: 5500,
    kind: 'estimate',
    source: 'https://community.creations.mattel.com/forums/topic/126083-how-many/',
  },
  HDW24: skullector,
  HDW25: skullector,
  HLP89: skullector,
  HKY84: skullector,
  HND85: skullector,
  HNF99: skullector,
  HWV26: skullector,
  HRP87: skullector,
  HXJ02: skullector,
  HYV95: skullector,
  HYV96: skullector,
  HRP88: skullector,
  HYV94: skullector,
  HYV99: skullector,
  JDR67: skullector,
  HYV97: skullector,
  JDR69: skullector,
  JHK54: {
    count: 5000,
    kind: 'estimate',
    scope: 'first',
    source: 'https://www.reddit.com/r/MonsterHighDolls/comments/1qd6doa/comment/nzp0gr1/',
  },
  JMG90: {
    count: 20000,
    upper: 40000,
    kind: 'estimate',
    source: 'https://www.reddit.com/r/MonsterHigh/comments/1xb16fl/comment/phxrbtx/',
  },
  JRD92: {
    count: 6000,
    kind: 'limit',
    source:
      'https://collectiblesnews.com/2026/09/01/american-girl-and-monster-high-team-up-for-limited-edition-frankie-stein-doll/',
  },
}

type Run = { label: string; note: string; source?: string }

const hoodies: Run = {
  label: 'Серийно не выпускалась',
  note: 'Toy Sisters',
  source: 'https://www.toysisters.com/monster-high-howling-hoodies-unproduced/',
}
const teaParty: Run = {
  label: 'Серийно не выпускалась',
  note: 'Toy Sisters',
  source: 'https://www.toysisters.com/monster-high-ghostly-tea-party-dolls-unproduced/',
}
const monsterFamily: Run = {
  label: 'Выход не подтверждён',
  note: 'Toy Sisters',
  source: 'https://www.toysisters.com/monster-high-monster-family-draculaura-fangelica-unproduced/',
}
const exceptions: Record<string, Run> = {
  MHG2HHDR: hoodies,
  MHG2HHTW: hoodies,
  MHG2HHVMC: hoodies,
  MHG2GTPAH: teaParty,
  MHG2GTPCW: teaParty,
  MHG2GTPLB: teaParty,
  MHG2MFD2PDR: monsterFamily,
  MHG2MFD2PF: monsterFamily,
}

const quantity = new Intl.NumberFormat('ru-RU', { useGrouping: 'always' })

function estimatedSize(id: string) {
  const estimate = estimatedRuns[id]
  if (!Number.isSafeInteger(estimate) || !estimate || estimate < 0)
    throw new RangeError('Не задан тираж для выпуска ' + id)
  return estimate
}

export function productionSize(id: string) {
  const product = productIndex.get(id)
  if (product) {
    const [channel, , estimate] = product[9]
    if (channel === 'unreleased' || channel === 'unconfirmed') return null
    const upper = product[10]?.[2]
    const count = upper ? (product[7] + upper) / 2 : product[7] || estimate
    if (!Number.isFinite(count) || count <= 0) throw new RangeError('Не задан тираж для выпуска ' + id)
    return count
  }
  if (Object.hasOwn(exceptions, id)) return null
  const entry = production[id]
  if (!entry?.count) return estimatedSize(id)
  return entry.upper ? (entry.count + entry.upper) / 2 : entry.count
}

export function runFor(id: string): Run {
  if (Object.hasOwn(exceptions, id)) return exceptions[id]!
  const product = productIndex.get(id)
  const report = product?.[10]
  const size = productionSize(id)
  if (product?.[9][0] === 'unconfirmed')
    return { label: 'Вне серии', note: 'Прототип или заводской вариант' }
  if (size === null) return { label: 'Серийно не выпускали', note: 'Вне розничного тиража' }
  if (report && product) {
    const [kind, source, upper] = report
    const range = quantity.format(product[7]) + (upper ? '–' + quantity.format(upper) : '')
    const notes = {
      exact: 'Источник',
      limit: 'Лимит выпуска',
      numbered: 'Нумерованные экземпляры',
      catalog: 'По данным каталога',
      estimate: 'Оценка коллекционеров',
    }
    const prefix = kind === 'limit' ? 'До ' : kind === 'estimate' ? '~' : ''
    return { label: prefix + range, note: notes[kind], source }
  }
  const entry = production[id]
  if (!entry?.count) {
    return { label: '~' + quantity.format(size), note: 'Оценка Dollector' }
  }
  const { count, upper, kind, scope, source } = entry
  const value = quantity.format(count) + (upper ? '–' + quantity.format(upper) : '')
  if (kind === 'limit') return { label: 'До ' + value, note: 'Лимит выпуска', source }
  if (kind === 'exact') return { label: value, note: 'Источник', source }
  const note =
    scope === 'series'
      ? 'Оценка фанатов по линейке'
      : scope === 'first'
        ? 'Оценка фанатов для первой партии'
        : 'Оценка коллекционера'
  return { label: '~' + value, note, source }
}
