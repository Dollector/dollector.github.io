<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronDown, Search, X } from '@lucide/vue'
import { aliases, fold, words } from '../reference/search'

const props = defineProps<{
  title: string
  placeholder: string
  options: string[]
  emptyLabel?: string
}>()
const selected = defineModel<string[]>({ required: true })
const expanded = defineModel<boolean>('expanded', { default: false })
const query = ref('')
const limit = ref(80)
const chosen = computed(() => new Set(selected.value))
const shownLimit = ref(80)
watch(expanded, () => (shownLimit.value = 80))
watch([query, expanded], () => (limit.value = 80))
const matches = computed(() => {
  if (!query.value.trim()) return props.options
  const terms = words(query.value)
  return props.options.filter((tag) => {
    const text = fold(tag + ' ' + (aliases[tag] ?? ''))
    return terms.every((term) => text.includes(term))
  })
})
const removable = computed(() => {
  if (!expanded.value) return selected.value
  const matching = new Set(matches.value.slice(0, limit.value))
  return selected.value.filter((tag) => !matching.has(tag))
})

function toggle(tag: string) {
  selected.value = selected.value.includes(tag)
    ? selected.value.filter((value) => value !== tag)
    : [...selected.value, tag]
}

function expand() {
  query.value = ''
  expanded.value = !expanded.value
}
</script>
<template>
  <section class="facet">
    <button class="facet-toggle" :aria-expanded="expanded" @click="expand">
      {{ title }}
      <span>{{ selected.length || emptyLabel || 'Все' }}</span>
      <ChevronDown />
    </button>
    <div v-if="expanded">
      <label class="search">
        <Search />
        <input v-model="query" type="search" :aria-label="placeholder" :placeholder="placeholder" />
      </label>
      <div class="chips" :key="query">
        <button
          v-for="tag in matches.slice(0, limit)"
          :key="tag"
          :aria-pressed="chosen.has(tag)"
          @click="toggle(tag)"
        >
          {{ tag }}
        </button>
        <button v-if="matches.length > limit" type="button" class="link" @click="limit += 80">
          Показать ещё
        </button>
        <p v-if="!matches.length" class="hint" role="status">Нет совпадений</p>
      </div>
    </div>
    <div v-if="removable.length || selected.length > 1" class="chips selected">
      <button v-if="selected.length > 1" @click="selected = []">Снять все</button>
      <button
        v-for="tag in removable.slice(0, shownLimit)"
        :key="tag"
        :aria-label="'Убрать ' + tag"
        @click="toggle(tag)"
      >
        {{ tag }} <X />
      </button>
      <button v-if="removable.length > shownLimit" type="button" class="link" @click="shownLimit += 80">
        Показать ещё
      </button>
    </div>
  </section>
</template>
<style scoped>
.facet {
  border-bottom: 1px solid var(--line);
}
.facet-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 48px;
  font-size: 15px;
  font-weight: 800;
}
.facet-toggle span {
  margin-left: auto;
  color: var(--accent);
  font-size: 14px;
}
.facet-toggle[aria-expanded='true'] svg {
  transform: rotate(180deg);
}
.search {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 14px;
  border: 1px solid var(--line);
  border-radius: 22px;
  background: var(--paper);
}
.search:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent);
}
.search input {
  flex: 1;
  min-width: 0;
  height: 42px;
  border: 0;
  outline: none;
  background: transparent;
}
.facet .chips {
  max-height: clamp(110px, 24dvh, 204px);
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  padding: 6px;
  margin: 6px -6px;
  overflow-wrap: anywhere;
}
.facet .chips button {
  max-width: 100%;
}
.selected button {
  color: var(--accent);
  background: var(--soft);
}
</style>
