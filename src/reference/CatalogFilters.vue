<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { ArrowDownWideNarrow, ChevronDown, Search, SlidersHorizontal, X } from '@lucide/vue'
import Modal from '../components/Modal.vue'
import { tierColors } from '../game/caseReel'
import { tiers } from '../game/deck'
import { aliases, countText, fold, words } from './search'
import { blank, groups, type useCatalog } from './catalog'
const props = defineProps<{ catalog: ReturnType<typeof useCatalog>; compact?: boolean }>()
const { query, order, filtering, filters, draft, pending, shown, editFilters, applyFilters } =
  props.catalog
const vKeepQuery = {
  created(input: HTMLInputElement) {
    const typed = input.value
    if (typed) nextTick(() => (query.value = typed))
  },
}
const terms = ref('')
const limits = ref<Record<string, number>>({})
watch(terms, () => (limits.value = {}))
const panelTitle = computed(() => (filtering.value === 'random' ? 'Случайный выбор' : 'Фильтры'))
const filterCount = computed(() => Object.values(filters.value).flat().length)

const choices = computed(() => {
  const parts = words(terms.value)
  return props.catalog.facetsForBrands.value
    .map((group) => ({
      ...group,
      values: group.values.filter((value) => {
        if (!terms.value.trim()) return true
        const text = fold(value + ' ' + (aliases[value] ?? ''))
        return parts.every((word) => text.includes(word))
      }),
    }))
    .filter((group) => group.values.length)
})

watch(filtering, () => {
  terms.value = ''
})

function resetFilters() {
  terms.value = ''
  draft.value = blank()
}

function toggle(values: string[], item: string) {
  const index = values.indexOf(item)
  if (index < 0) values.push(item)
  else values.splice(index, 1)
}
</script>

<template>
  <div :class="{ compact }">
    <div class="controls">
      <label class="search">
        <Search />
        <input
          v-keep-query
          v-model="query"
          type="search"
          aria-label="Поиск по имени, линейке или артикулу"
          :placeholder="compact ? 'Найти куклу' : 'Имя, линейка или артикул'"
        />
      </label>
      <button
        class="secondary"
        :aria-label="'Фильтры, выбрано ' + filterCount"
        aria-haspopup="dialog"
        @click="editFilters('filters')"
      >
        <SlidersHorizontal /><span class="filter-label">Фильтры</span
        ><span v-if="filterCount">{{ filterCount }}</span>
      </button>
      <label class="order">
        <select v-model="order" aria-label="Порядок выпусков">
          <option value="default">{{ catalog.mixBrands ? 'Вперемешку' : 'По сериям' }}</option>
          <option v-if="catalog.mixBrands" value="series">По сериям</option>
          <option value="recent">Сначала новые</option>
          <option value="first">Сначала ранние</option>
          <option value="name">По имени</option>
        </select>
        <ChevronDown class="chevron" /><ArrowDownWideNarrow v-if="compact" class="sort-icon" />
      </label>
    </div>
    <div class="results">
      <div class="active-filters">
        <span class="hint" role="status">{{ countText(shown.length) }}</span>
        <template v-for="group in groups" :key="group.key">
          <button
            v-for="item in filters[group.key]"
            :key="item"
            :aria-label="'Убрать фильтр ' + item"
            @click="toggle(filters[group.key], item)"
          >
            {{ item }}<X />
          </button>
        </template>
        <button v-if="filterCount > 1 && shown.length" class="erase" @click="filters = blank()">
          Сбросить
        </button>
      </div>
      <slot />
    </div>
  </div>
  <Modal v-if="filtering" :title="panelTitle" @close="filtering = false">
    <section class="filter-panel">
      <h2>{{ panelTitle }}</h2>
      <label class="search">
        <Search />
        <input
          v-model="terms"
          type="search"
          aria-label="Поиск по фильтрам"
          placeholder="Поиск по фильтрам"
        />
      </label>
      <p v-if="!choices.length" role="status">Нет совпадений</p>
      <fieldset v-for="group in choices" :key="group.key">
        <legend>{{ group.title }}</legend>
        <div class="choices">
          <button
            v-for="item in group.values.slice(0, limits[group.key] ?? 64)"
            :key="item"
            :aria-pressed="draft[group.key].includes(item)"
            @click="toggle(draft[group.key], item)"
          >
            <i
              v-if="group.key === 'rarity'"
              :style="{ backgroundColor: tierColors[tiers.indexOf(item)] }"
            />
            {{ item }}
          </button>
          <button
            v-if="group.values.length > (limits[group.key] ?? 64)"
            @click="limits[group.key] = (limits[group.key] ?? 64) + 80"
          >
            Показать ещё
          </button>
        </div>
      </fieldset>
      <div class="filter-actions">
        <button class="erase" @click="resetFilters">Сбросить</button>
        <slot v-if="filtering === 'random'" name="random" />
        <button v-else class="primary" :disabled="!pending.length" @click="applyFilters">
          {{ pending.length ? 'Показать ' + countText(pending.length) : 'Нет совпадений' }}
        </button>
      </div>
    </section>
  </Modal>
</template>

<style scoped>
.controls,
.active-filters,
.search,
.choices,
.filter-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}
.filter-actions {
  flex-wrap: wrap;
  justify-content: space-between;
}

.active-filters button,
.choices button,
.erase {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  gap: 6px;
  font: inherit;
  font-size: 0.86rem;
  font-weight: 700;
  border: 0;
  color: var(--muted);
  background: transparent;
  border-radius: 30px;
  padding: 9px 16px;
  cursor: pointer;
  min-height: 38px;
}
.active-filters svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}
.choices button[aria-pressed='true'] {
  background: var(--soft);
  color: var(--accent);
  border-color: var(--accent);
}
.controls {
  margin-top: clamp(20px, 3vw, 34px);
  flex-wrap: wrap;
}
.controls > * {
  min-height: 46px;
  min-width: 0;
}
.search,
.order select {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 24px;
}
.search {
  flex: 1 1 240px;
  padding: 0 18px;
  color: var(--muted);
}
.search:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--soft);
}
.search input,
.order select {
  min-width: 0;
  width: 100%;
  color: var(--ink);
  font: inherit;
}
.search input {
  border: none;
  outline: none;
  background: transparent;
  font-size: 16px;
  padding: 10px 0;
}
.search input::placeholder {
  color: var(--muted);
}
.order {
  position: relative;
}
.order select {
  padding: 0 36px 0 17px;
  height: 46px;
  font-size: 0.88rem;
  font-weight: 700;
  cursor: pointer;
  appearance: none;
}
.controls svg {
  width: 18px;
  height: 18px;
  flex: none;
}
.order svg {
  position: absolute;
  right: 12px;
  top: 14px;
  pointer-events: none;
}
.active-filters {
  gap: 6px;
  padding-block: 12px;
  min-height: 54px;
  flex-wrap: wrap;
}
.active-filters .hint {
  margin: 0 9px 0 0;
}
.active-filters button {
  padding: 6px 12px;
  font-size: 0.8rem;
  min-height: 30px;
  background: var(--soft);
  color: var(--ink);
}
.active-filters .erase,
.erase {
  color: var(--accent);
  background: none;
  text-decoration: underline;
  text-underline-offset: 0.22em;
}

.filter-panel {
  --gutter: clamp(16px, 3.8vw, 32px);
  display: flex;
  flex-direction: column;
  min-height: 92dvh;
  padding: var(--gutter) var(--gutter) 0;
}
.filter-panel h2 {
  margin: 0 46px 24px 0;
}
.filter-panel .search {
  flex: none;
  padding-inline: 12px;
  position: sticky;
  top: 0;
  z-index: 1;
}
.filter-panel .search svg {
  width: 18px;
  flex: none;
}
.filter-panel > p {
  margin-block: 22px;
}
.filter-panel fieldset {
  border: 0;
  min-width: 0;
  padding: 0;
  margin: 22px 0;
}
.filter-panel legend {
  font-weight: 700;
  margin-bottom: 10px;
  padding: 0;
}
.choices {
  flex-wrap: wrap;
  gap: 8px;
}
.choices button {
  border: 1px solid var(--line);
  padding: 9px 14px;
  color: var(--ink);
  overflow-wrap: anywhere;
}
.choices i {
  flex: none;
  width: 0.55em;
  height: 0.55em;
  border-radius: 50%;
}
.filter-actions {
  position: sticky;
  bottom: 0;
  margin-top: auto;
  background: var(--panel);
  padding: 16px 0;
  border-top: 1px solid var(--line);
}
.filter-actions .erase {
  padding-inline: 0;
}

@media (hover: hover) and (pointer: fine) {
  .choices button:hover,
  .order select:hover {
    border-color: var(--accent);
  }
}
@media (max-width: 709px) {
  .controls {
    gap: 8px;
  }
  .controls .search {
    flex-basis: 100%;
  }
  .order {
    flex: 1;
  }
  .order select {
    font-size: 0.82rem;
    padding-left: 12px;
    padding-right: 26px;
  }
  .order svg {
    right: 7px;
  }
  .controls .secondary {
    font-size: 0.82rem;
    padding-inline: 12px;
  }
}
@media (max-width: 400px) {
  .filter-actions {
    gap: 5px;
  }
  .filter-actions .primary {
    padding-inline: 14px;
    font-size: 0.85rem;
  }
}

@media (max-width: 339px) {
  .order {
    flex-basis: 100%;
  }
  .controls .secondary {
    width: 100%;
  }
  .filter-actions {
    justify-content: center;
  }
}

.sort-icon {
  display: none;
}
.compact .controls {
  margin-top: 0;
  gap: 8px;
}
.compact .results {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0 12px;
  flex-wrap: wrap;
}
.compact .active-filters {
  flex: 1 1 98px;
  min-width: 0;
  white-space: nowrap;
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: thin;
  min-height: 42px;
  padding-block: 6px;
}
.compact .active-filters button {
  flex: none;
}
.compact .active-filters button:focus-visible {
  outline-offset: -3px;
}
@media (max-width: 709px), (max-height: 500px) and (max-width: 960px) {
  .compact .controls {
    flex-wrap: nowrap;
  }
  .compact .controls > * {
    min-height: 42px;
  }
  .compact .search {
    flex: 1 1 auto;
    padding-inline: 12px;
    gap: 8px;
  }
  .compact .search input {
    padding-block: 7px;
  }
  .compact .secondary {
    width: auto;
    padding: 0 11px;
    gap: 5px;
    flex-shrink: 0;
  }
  .compact .order {
    flex: 0 0 42px;
  }
  .compact .order select {
    height: 42px;
    color: transparent;
    padding: 0;
  }
  .compact .order option {
    color: var(--ink);
    background: var(--panel);
  }
  .compact .order .sort-icon {
    display: block;
    top: 12px;
    right: 12px;
  }
  .compact .order .chevron,
  .compact .filter-label {
    display: none;
  }
}
@media (max-width: 360px) {
  .compact .results {
    gap: 0 6px;
  }
  .compact .active-filters {
    flex-basis: 68px;
  }
  .compact .active-filters .hint {
    font-size: clamp(11px, 3.8vw, 12px);
    margin: 0;
  }
  .compact .search svg {
    display: none;
  }
}
@media (max-width: 530px) and (min-height: 490px) {
  .compact .active-filters:has(button) {
    flex-basis: 100%;
  }
}
@media (max-height: 500px) and (min-width: 490px) {
  .compact {
    flex: 1;
    min-width: 0;
  }
  .compact .active-filters {
    min-height: 36px;
    padding-block: 3px;
  }
}
</style>
