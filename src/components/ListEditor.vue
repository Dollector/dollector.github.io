<script setup lang="ts">
import { computed, ref } from 'vue'
import { Plus, Search, Trash2 } from '@lucide/vue'
import type { DollList } from '../game/lists'
import { title } from '../game/share'
import { countText } from '../reference/search'
import { useCatalog } from '../reference/catalog'
import CatalogPicker from './CatalogPicker.vue'
import CollectionShelf from './CollectionShelf.vue'
import ModeCover from './ModeCover.vue'
import Modal from './Modal.vue'
import TierBoard from './TierBoard.vue'

const emptyCovers = { wishlist: ['HKY83'], tier: ['HYV93', 'HGY91', 'JHK54'] }
const props = defineProps<{ list: DollList; name?: string }>()
const emit = defineEmits<{ update: [list: DollList]; detail: [id: string] }>()
const picking = ref(!props.list.items.length && !props.name)
const clearing = ref(false)
const { query, shown } = useCatalog()
const wishlist = computed(() => props.list.mode === 'wishlist')
const ids = computed(() => props.list.items.map((item) => item.id))
const filtered = computed(() => {
  if (!query.value.trim()) return ids.value
  const found = new Set(shown.value.map((item) => item.id))
  return ids.value.filter((id) => found.has(id))
})
const pickerTitle = computed(() => (wishlist.value ? 'Куклы для вишлиста' : 'Куклы для тир-листа'))

function update(items: DollList['items']) {
  if (!items.length) query.value = ''
  emit('update', { mode: props.list.mode, items })
}
function select(selected: string[]) {
  picking.value = false
  query.value = ''
  if (!selected.length && ids.value.length) {
    clearing.value = true
    return
  }
  const previous = new Map(props.list.items.map((item) => [item.id, item]))
  update(selected.map((id) => previous.get(id) ?? { id, rank: null }))
}
function remove(id: string) {
  update(props.list.items.filter((item) => item.id !== id))
}
function clear() {
  clearing.value = false
  update([])
}
</script>
<template>
  <section class="list-editor" :class="{ empty: !ids.length }">
    <header>
      <ModeCover v-if="!ids.length" :kind="list.mode" :photos="emptyCovers[list.mode]" />
      <div class="list-title">
        <h1>
          {{ title(list) }}<bdi v-if="name"> · {{ name }}</bdi>
        </h1>
        <p v-if="ids.length" class="hint">{{ countText(ids.length) }}</p>
        <p v-else class="hint">
          {{
            wishlist
              ? 'Выбери в каталоге кукол, которые хочешь получить.'
              : 'Выбери кукол в каталоге и расставь их по рангам от SSS до F.'
          }}
        </p>
      </div>
      <div class="row list-actions">
        <label v-if="wishlist && (ids.length > 24 || query)" class="list-search">
          <Search />
          <input
            v-model="query"
            type="search"
            aria-label="Поиск в вишлисте"
            placeholder="Поиск в вишлисте"
          />
        </label>
        <button class="primary pick-dolls" @click="picking = true" aria-haspopup="dialog">
          <Plus />Выбрать кукол
        </button>
        <button
          v-if="ids.length"
          class="circle"
          aria-label="Очистить список"
          title="Очистить список"
          @click="clearing = true"
        >
          <Trash2 />
        </button>
      </div>
    </header>
    <template v-if="ids.length">
      <TierBoard
        v-if="!wishlist"
        :items="list.items"
        @update="update"
        @detail="emit('detail', $event)"
      />
      <CollectionShelf
        v-else-if="filtered.length"
        :ids="filtered"
        wishlist
        @detail="emit('detail', $event)"
        @remove="remove"
      />
      <div v-else class="empty-search">
        <p>В вишлисте нет таких кукол.</p>
        <button class="link" @click="query = ''">Сбросить поиск</button>
      </div>
    </template>
    <CatalogPicker
      v-if="picking"
      :selected="ids"
      :title="pickerTitle"
      :allow-random="!wishlist"
      @apply="select"
      @close="picking = false"
      @detail="emit('detail', $event)"
    />
    <Modal v-if="clearing" title="Очистить список?" @close="clearing = false">
      <div class="notice">
        <h2>Очистить список?</h2>
        <p>
          {{
            wishlist
              ? 'Все куклы будут убраны из вишлиста.'
              : 'Из тир-листа будут удалены все куклы и их ранги.'
          }}
        </p>
        <div class="row">
          <button class="secondary" @click="clearing = false">Отмена</button>
          <button class="primary" @click="clear">Очистить</button>
        </div>
      </div>
    </Modal>
  </section>
</template>

<style scoped>
.list-editor > header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 18px;
  margin: clamp(14px, 2vw, 26px) 0;
}
.list-title {
  min-width: 0;
  flex: 1 1 300px;
}
h1 {
  font-size: clamp(30px, 3.6vw, 46px);
  overflow-wrap: anywhere;
}
h1 bdi {
  font-weight: 550;
  font-style: italic;
  color: var(--accent);
}
.hint {
  margin: 7px 0 0;
}
.list-actions {
  max-width: 100%;
}
.list-search {
  display: flex;
  align-items: center;
  width: min(230px, 100%);
  gap: 8px;
  color: var(--muted);
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 30px;
  padding: 11px 15px;
}
.list-search:focus-within {
  border-color: var(--accent);
}
.list-search input {
  flex: 1;
  padding: 0;
  background: none;
  border: none;
  outline: none;
  color: var(--ink);
}
.list-actions .circle {
  color: var(--muted);
  width: 44px;
}
.list-actions svg {
  width: 18px;
}
.empty > header {
  flex-direction: column;
  text-align: center;
  margin-block: clamp(28px, 6vh, 76px);
}
.empty .list-title {
  flex: none;
  max-width: min(40ch, 100%);
}
.empty .mode-cover {
  width: min(74%, 240px);
  margin-bottom: 12px;
}
.empty-search {
  padding-block: 36px;
  text-align: center;
}
@media (max-width: 750px) {
  .list-editor > header {
    flex-direction: column;
    text-align: center;
  }
  .list-title {
    flex: none;
    max-width: 100%;
  }
  .list-actions {
    justify-content: center;
    gap: 10px;
  }
  .list-search {
    width: min(100%, 340px);
  }
}
</style>
