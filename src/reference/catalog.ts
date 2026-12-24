import { computed, ref } from 'vue'
import { brandNames, franchiseOf, tiers } from '../game/deck.ts'
import { aliases, characters, fold, words } from './search.ts'
import { hasPhoto } from './collections.ts'
import { editions } from './library.ts'
import { rarityOf } from './rarity.ts'

const records = computed(() =>
  editions.map((edition) => {
    const names = edition.franchise ? [edition.name] : characters(edition.name)
    const facets = {
      franchise: [franchiseOf(edition)],
      line: [edition.line],
      generation: [edition.generation].filter(Boolean),
      rarity: [tiers[rarityOf(edition.id)]!],
      year: [edition.year, ...(edition.reissues ?? [])].filter(Boolean).map(String),
      format: [edition.set ? 'Набор' : 'Один выпуск'],
      character: names,
    }
    const text = fold(
      [
        edition.id,
        franchiseOf(edition),
        aliases[franchiseOf(edition)],
        edition.name,
        edition.line,
        aliases[edition.line],
        edition.reference,
        edition.variant,
        ...facets.year,
        edition.generation,
        edition.designer,
        ...names.map((name) => aliases[name]),
      ].join(' '),
    )
    return { edition, facets, text }
  }),
)
type Facet = keyof (typeof records.value)[number]['facets']
const titles: Record<Facet, string> = {
  franchise: 'Франшиза',
  generation: 'Поколение',
  rarity: 'Редкость',
  year: 'Год выпуска',
  format: 'Формат',
  line: 'Линейки',
  character: 'Персонажи',
}
const collator = new Intl.Collator('ru', { numeric: true })
export const groups = computed(() =>
  (Object.keys(titles) as Facet[]).map((key) => ({
    key,
    title: titles[key],
    values:
      key === 'rarity'
        ? tiers
        : [...new Set(records.value.flatMap((item) => item.facets[key]))].sort((a, b) =>
            collator.compare(a, b),
          ),
  })),
)

export const blank = (): Record<Facet, string[]> => ({
  franchise: [],
  line: [],
  generation: [],
  rarity: [],
  year: [],
  format: [],
  character: [],
})

function interleave(items: typeof editions) {
  const byBrand = new Map<string, typeof items>(brandNames.map((name) => [name, []]))
  for (const item of items) byBrand.get(franchiseOf(item))!.push(item)
  const sorted: typeof items = []
  let groups = [...byBrand.values()]
  for (let i = 0; groups.length; i++) {
    groups = groups.filter((group) => i < group.length)
    for (const group of groups) sorted.push(group[i]!)
  }
  return sorted
}

export function useCatalog(mixBrands = false, photosFirst = mixBrands) {
  const query = ref('')
  const order = ref('default')
  const filtering = ref<false | 'filters' | 'random'>(false)

  const filters = ref(blank())
  const draft = ref(blank())
  const matching = computed(() => {
    const parts = words(query.value).filter(Boolean)
    return parts.length
      ? records.value.filter(({ text }) => parts.every((word) => text.includes(word)))
      : records.value
  })

  function select(filters: Record<Facet, string[]>) {
    const active = groups.value
      .filter(({ key }) => filters[key].length)
      .map(({ key }) => ({ key, values: new Set(filters[key]) }))
    return matching.value
      .filter(({ facets }) =>
        active.every(({ key, values }) => facets[key].some((value) => values.has(value))),
      )
      .map((item) => item.edition)
  }

  const facetsForBrands = computed(() => {
    const brands = new Set(draft.value.franchise)
    if (!brands.size) return groups.value
    const subset = records.value.filter(({ edition }) => brands.has(franchiseOf(edition)))
    return groups.value.map((group) => {
      if (group.key === 'franchise') return group
      const values = new Set(subset.flatMap((row) => row.facets[group.key]))
      return {
        ...group,
        values: group.values.filter(
          (value) => values.has(value) || draft.value[group.key].includes(value),
        ),
      }
    })
  })
  const pending = computed(() => select(draft.value))

  function hasUnselected(chosen: ReadonlySet<string>) {
    return matching.value.some(({ edition }) => !chosen.has(edition.id))
  }

  function editFilters(mode: 'filters' | 'random') {
    const copy = blank()
    for (const { key } of groups.value) copy[key] = [...filters.value[key]]
    draft.value = copy
    filtering.value = mode
  }

  function applyFilters() {
    filters.value = draft.value
    filtering.value = false
  }

  const shown = computed(() => {
    const items = select(filters.value)
    if (order.value === 'name') items.sort((a, b) => collator.compare(a.name, b.name))
    if (order.value === 'recent') items.sort((a, b) => b.year - a.year)
    if (order.value === 'first') items.sort((a, b) => (a.year || Infinity) - (b.year || Infinity))
    if (order.value !== 'default') return items
    const mix = mixBrands && filters.value.franchise.length !== 1
    if (!photosFirst) return mix ? interleave(items) : items
    const pictured: typeof items = []
    const textOnly: typeof items = []
    for (const item of items) {
      if (hasPhoto(item.id)) pictured.push(item)
      else textOnly.push(item)
    }
    return mix ? interleave(pictured).concat(interleave(textOnly)) : pictured.concat(textOnly)
  })

  function reset() {
    query.value = ''
    filters.value = blank()
    order.value = 'default'
  }

  return {
    mixBrands,
    query,
    order,
    filtering,
    filters,
    draft,
    pending,
    facetsForBrands,
    editFilters,
    applyFilters,
    shown,
    hasUnselected,
    reset,
  }
}
