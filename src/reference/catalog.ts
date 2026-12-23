import { computed, ref } from 'vue'
import { tiers } from '../game/deck.ts'
import { aliases, characters, fold, words } from './search.ts'
import { editions } from './library.ts'
import { rarityOf } from './rarity.ts'

const records = computed(() =>
  editions.map((edition) => {
    const names = characters(edition.name)
    const facets = {
      line: [edition.line],
      generation: [edition.generation],
      rarity: [tiers[rarityOf(edition.id)]!],
      year: [edition.year, ...(edition.reissues ?? [])].map(String),
      format: [edition.set ? 'Набор' : 'Одна кукла'],
      character: names,
    }
    const text = fold(
      [
        edition.id,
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
  generation: 'Поколение',
  rarity: 'Редкость',
  year: 'Год выпуска',
  format: 'Формат',
  line: 'Линейки',
  character: 'Персонажи',
}
export const groups = computed(() =>
  (Object.keys(titles) as Facet[]).map((key) => ({
    key,
    title: titles[key],
    values:
      key === 'rarity'
        ? tiers
        : [...new Set(records.value.flatMap((item) => item.facets[key]))].sort((a, b) =>
            a.localeCompare(b, 'ru'),
          ),
  })),
)

export const blank = (): Record<Facet, string[]> => ({
  line: [],
  generation: [],
  rarity: [],
  year: [],
  format: [],
  character: [],
})

export function useCatalog() {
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
    return matching.value
      .filter(({ facets }) =>
        groups.value.every(
          ({ key }) => !filters[key].length || facets[key].some((value) => filters[key].includes(value)),
        ),
      )
      .map((item) => item.edition)
  }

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
    if (order.value === 'name') items.sort((a, b) => a.name.localeCompare(b.name, 'ru'))
    if (order.value === 'recent') items.sort((a, b) => b.year - a.year)
    if (order.value === 'first') items.sort((a, b) => a.year - b.year)
    return items
  })

  function reset() {
    query.value = ''
    filters.value = blank()
    order.value = 'default'
  }

  return {
    query,
    order,
    filtering,
    filters,
    draft,
    pending,
    editFilters,
    applyFilters,
    shown,
    hasUnselected,
    reset,
  }
}
