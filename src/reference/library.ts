import { editions as features, type Edition } from '../data/archive.ts'
import { legacy } from './legacy.ts'
import { modern } from './modern.ts'
import { photos } from './photos.ts'
import { releases } from './releases.ts'
import { series } from './series.ts'
import { brands, brandCode, products } from './collections.ts'

export interface Article extends Edition {
  franchise?: string
  run?: number
  evidence?: string
  photos: string[]
  variant?: string
  reference?: string
}

const lineNames: Record<string, string> = {
  'Boo-Riginal Creeproductions': 'Boo-riginal Creeproduction',
  'Core Dolls': 'Базовая серия',
  'Freak Du Chic': 'Freak du Chic',
  'G1 Playsets': 'Игровые наборы G1',
  'G2 Playsets': 'Игровые наборы G2',
  'G3 Playsets': 'Игровые наборы G3',
  'G3 Multi-Packs': 'Наборы G3',
  'Horror Movie Dolls': 'Skullector',
  'Scare-Adise Island': 'Scare-adise Island',
  'Пижамная вечеринка': 'Buried Secrets · Cozy Creepover',
  'Scary Sweet Birthday · Cake Kit': 'Scary Sweet Birthday',
  'Scare-adise Island · Snack Shack': 'Scare-adise Island',
  'Skulltimate Secrets, Destination Gore-geous Oasis': 'Skulltimate Secrets · Gore-geous Oasis',
  'Skulltimate Secrets, Destination Cabin Slay-Cation': 'Skulltimate Secrets · Cabin Slay-cation',
}

const title = (line: string) =>
  lineNames[line] ?? line.replace(/^(Skulltimate Secrets|Buried Secrets), /, '$1 · ')

const originals: Record<string, string> = {
  mh10bccw:
    'Короткая куртка Клодин с широким меховым воротником открывает полосатый топ. Из-под фиолетовой юбки видна чёрная сетка.',
  mh10bcdr:
    'Первая Дракулаура носит розовый жилет и высокие сапоги на шнуровке. Вместе с ней вышли зонтик от солнца и летучая мышь с розовым бантом.',
  mh10bcfs:
    'У первой Фрэнки разные глаза, клетчатое платье и туфли в чёрно-белую полоску. На широком поясе висит молния.',
  mh10bcgy:
    'Гулию из базовой серии легко узнать по очкам в белой оправе и красным брюкам. Её питомец — сова Сэр Ух-ух.',
  mh10bchh: 'Вместо волос у Холта языки синего пламени. На шее наушники, а на лице чёрная татуировка.',
  mh10bclb:
    'В волосах Лагуны голубые пряди и розовый цветок. Круглая сумка служит аквариумом для её пираньи Нептуны.',
  mh10bc2pcl: 'У Клео золотистая повязка на лбу и длинная бирюзовая накидка поверх костюма мумии.',
  mh10bc2pld: 'Волосы Дьюса образуют гребень из зелёных змей. Глаза скрыты за красными очками.',
}

const index: Article[] = releases.map(
  ([slug, name, line, year, generation, photo, variant, set, detail]) => ({
    id: slug.toUpperCase(),
    name,
    line: title(line),
    reference: line,
    generation,
    year,
    photos: [photo],
    set,
    variant,
    description: originals[slug] ?? series[line],
    history: originals[slug] ? series[line] : '',
    detail,
    url: 'https://mh-merch.com/dolls/details/' + slug + '/',
  }),
)

const all: Article[] = [
  ...features.map((item) => ({ ...item, photos: photos[item.id] })),
  ...legacy,
  ...modern.map((item) => {
    const line = title(item.line)
    const variant = line !== item.line ? item.line.split(' · ')[1] : undefined
    return { ...item, line, variant }
  }),
  ...index,
]
const lines = new Map<string, Article[]>()
for (const article of all) {
  const item = { ...article, name: article.name.replace(/ и (?=.+ и )/g, ', ') }
  const group = lines.get(item.line)
  if (group) group.push(item)
  else lines.set(item.line, [item])
}

export const originalEditions = Array.from(lines.values()).flatMap((group) =>
  group.sort((a, b) => a.year - b.year),
)

export const editions: Article[] = originalEditions.concat(
  products.map(([id, name, line, year, generation, variant, set, run]) => {
    const franchise = brands[brandCode(id)]
    return {
      id,
      name,
      franchise,
      line,
      year,
      generation,
      variant,
      set: Boolean(set),
      run,
      description: [name, franchise, line === franchise ? '' : line, variant, year]
        .filter(Boolean)
        .join(' · '),
      detail: '',
      history: '',
      photos: [],
      url: '',
    }
  }),
)
export const articles = new Map(editions.map((item) => [item.id, item]))

export function photoSize(src: string, width: number) {
  if (src.includes('service.mattel.com/')) return src
  if (src.startsWith('https://static.wikia.nocookie.net/shopkins/'))
    return src.replace('/revision/latest?', '/revision/latest/scale-to-width-down/' + width + '?')
  if (src.includes('.wp.com/')) return src.split('?')[0] + '?ssl=1&w=' + Math.min(width, 1600)
  if (src.includes('images.squarespace-cdn.com/'))
    return src.split('?')[0] + '?format=' + (width <= 500 ? 500 : width <= 1000 ? 1000 : 1500) + 'w'
  if (src.includes('.mattel.com/')) return src + (src.includes('?') ? '&' : '?') + 'width=' + width
  if (src.includes('.walmartimages.com/'))
    return src + '?odnBg=FFFFFF&odnHeight=' + width + '&odnWidth=' + width
  return src.replace(/\/s(600|1600)\//, (_, max) => '/s' + Math.min(Number(max), width) + '/')
}
