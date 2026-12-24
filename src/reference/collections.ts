import bl from '../data/products/bl.json' with { type: 'json' }
import br from '../data/products/br.json' with { type: 'json' }
import bz from '../data/products/bz.json' with { type: 'json' }
import eah from '../data/products/eah.json' with { type: 'json' }
import eqg from '../data/products/eqg.json' with { type: 'json' }
import it from '../data/products/it.json' with { type: 'json' }
import lol from '../data/products/lol.json' with { type: 'json' }
import lps1 from '../data/products/lps1.json' with { type: 'json' }
import lps2 from '../data/products/lps2.json' with { type: 'json' }
import mg from '../data/products/mg.json' with { type: 'json' }
import mlp1 from '../data/products/mlp1.json' with { type: 'json' }
import mlp2 from '../data/products/mlp2.json' with { type: 'json' }
import ns from '../data/products/ns.json' with { type: 'json' }
import pu from '../data/products/pu.json' with { type: 'json' }
import px from '../data/products/px.json' with { type: 'json' }
import rh from '../data/products/rh.json' with { type: 'json' }
import sh from '../data/products/sh.json' with { type: 'json' }
import shp from '../data/products/shp.json' with { type: 'json' }
import wx from '../data/products/wx.json' with { type: 'json' }
import unpictured from '../data/unpictured.json' with { type: 'json' }
import type { distribution } from './rarityData.ts'
import { predictionCodesV1 } from '../game/predictionCodes.ts'

export const brands = {
  MH: 'Monster High',
  EAH: 'Ever After High',
  RH: 'Rainbow High',
  SH: 'Shadow High',
  LOL: 'L.O.L. Surprise!',
  LPS: 'Littlest Pet Shop',
  BR: 'Bratz',
  BZ: 'Bratzillaz',
  NS: 'Novi Stars',
  WX: 'Winx Club',
  MLP: 'My Little Pony',
  EQG: 'Equestria Girls',
  MG: 'Moxie Girlz',
  SHP: 'Shopkins',
  PX: 'Magic Mixies Pixlings',
  IT: 'Integrity Toys',
  PU: 'Pullip',
  BL: 'Blythe',
} as const
export type Brand = keyof typeof brands
export const brandCodes = Object.keys(brands) as Brand[]
export const franchises = Object.values(brands)
export const colors = [
  '#d65d97',
  '#bc5056',
  '#e38d37',
  '#7655a1',
  '#f86ca3',
  '#48bda0',
  '#c64787',
  '#a03568',
  '#446ddb',
  '#ce5ea2',
  '#9c76d7',
  '#3a95bd',
  '#d67757',
  '#76b64a',
  '#8e67b9',
  '#af8856',
  '#628696',
  '#ca715a',
]
export const numberWidth = 21
export const maxEditions = 65535
export const legacyNumber = new Map(predictionCodesV1.map((id, i) => [id, i]))

export type Appraisal = [
  channel: keyof typeof distribution,
  interest: number,
  estimatedRun: number,
  ...comparison: [] | [kind: 'market' | 'comparable', value: number],
]

type RunReference = [
  kind: 'exact' | 'limit' | 'estimate' | 'numbered' | 'catalog',
  source: string,
  upper?: number,
]

type Product = [
  id: string,
  name: string,
  line: string,
  year: number,
  generation: string,
  variant: string,
  set: number,
  run: number,
  tierV4: number,
  appraisal: Appraisal,
  report?: RunReference,
]
export const products = [
  bl,
  br,
  bz,
  eah,
  eqg,
  it,
  lol,
  lps1,
  lps2,
  mg,
  mlp1,
  mlp2,
  ns,
  pu,
  px,
  rh,
  sh,
  shp,
  wx,
].flat() as unknown as Product[]
export const productIndex = new Map(products.map((row) => [row[0], row]))
const withoutPhotos = new Set<string>(unpictured)
export function hasPhoto(id: string) {
  return !withoutPhotos.has(id)
}

export function brandCode(id: string): Brand {
  return productIndex.has(id) ? (id.split('-')[0] as Brand) : 'MH'
}

export function itemNumber(id: string) {
  const legacy = legacyNumber.get(id)
  if (legacy !== undefined) return legacy
  if (!productIndex.has(id)) throw new RangeError('Неизвестный выпуск')
  return brandCodes.indexOf(brandCode(id)) * 65536 + Number(id.split('-')[1])
}

export function itemId(value: number) {
  const index = value >>> 16
  if (!index && predictionCodesV1[value]) return predictionCodesV1[value]!
  const id = brandCodes[index] + '-' + (value & 65535)
  if (!productIndex.has(id)) throw new RangeError('Неизвестный выпуск')
  return id
}

export function lineTitle(franchise: string, line: string) {
  return line === franchise ? franchise : franchise + ' · ' + line
}

export const productsByBrand = new Map(brandCodes.map((key) => [key, [] as string[]]))
for (const [id] of products) productsByBrand.get(brandCode(id))!.push(id)
