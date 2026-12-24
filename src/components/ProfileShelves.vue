<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  Heart,
  Library,
  Pencil,
  Plus,
  Search,
  Share2,
  Star,
  Trash2,
} from '@lucide/vue'
import { articles } from '../reference/library'
import { hasPhoto } from '../reference/collections'
import { caption, lines } from '../game/deck'
import { profileCharacters, type ProfileData, type ProfileSection } from '../profile/model'
import { useCatalog } from '../reference/catalog'
import Art from './Art.vue'
import CatalogPicker from './CatalogPicker.vue'
import CollectionShelf from './CollectionShelf.vue'
import FacetPicker from './FacetPicker.vue'
import Modal from './Modal.vue'
import ProfileSaves from './ProfileSaves.vue'
import SendGame from './SendGame.vue'

const props = defineProps<{
  data: ProfileData
  editable: boolean
  busy: boolean
}>()
const selected = defineModel<ProfileSection>('section', { required: true })
const emit = defineEmits<{
  update: [patch: Partial<ProfileData>]
  detail: [id: string]
  open: [code: string]
}>()
const sections = [
  { key: 'owned', label: 'Коллекция', icon: Library },
  { key: 'wishlist', label: 'Вишлист', icon: Heart },
  { key: 'favorites', label: 'Избранное', icon: Star },
  { key: 'saves', label: 'Сохранения', icon: Bookmark },
] as const
const groups = [
  {
    key: 'characters',
    label: 'Любимые персонажи',
    search: 'Найти персонажа',
    options: profileCharacters,
  },
  { key: 'lines', label: 'Любимые линейки', search: 'Найти линейку', options: lines },
] as const
const visible = computed(() =>
  sections.filter(({ key }) => props.editable || !props.data.hidden.includes(key)),
)
const favoritePage = ref({ characters: 1, lines: 1 })
const favoritePageSize = 48
const favoriteGroups = computed(() =>
  groups
    .filter(({ key }) => props.editable || props.data[key].length)
    .map((group) => {
      const entries = props.data[group.key]
      const pages = Math.ceil(entries.length / favoritePageSize)
      const page = Math.min(favoritePage.value[group.key], pages)
      const tags = entries.slice((page - 1) * favoritePageSize, page * favoritePageSize)
      return { ...group, tags, page, pages }
    }),
)
const active = computed(
  () => visible.value.find(({ key }) => key === selected.value)?.key ?? visible.value[0]?.key,
)
const shelf = computed(() =>
  active.value === 'owned' || active.value === 'wishlist' ? active.value : undefined,
)
const wishing = computed(() => shelf.value === 'wishlist')
const ids = computed(() => (shelf.value ? props.data[shelf.value] : []))
const picking = ref(false)
const sharing = ref(false)
const sharedItems = computed(() => ids.value.map((id) => ({ id, rank: null })))
const favorites = ref<Pick<ProfileData, 'characters' | 'lines'>>()
const expanded = ref({ characters: false, lines: false })
const action = ref<{ id?: string }>()
const target = computed(() => (action.value?.id ? articles.get(action.value.id) : undefined))
const removeText = computed(() => (wishing.value ? 'Убрать из вишлиста' : 'Убрать из коллекции'))
const searchLabel = computed(() => (wishing.value ? 'Поиск в вишлисте' : 'Поиск в коллекции'))
const { query, shown } = useCatalog()
const filtered = computed(() => {
  if (!query.value.trim()) return ids.value
  const found = new Set(shown.value.map(({ id }) => id))
  return ids.value.filter((id) => found.has(id))
})

watch([active, () => props.editable], () => {
  query.value = ''
  picking.value = false
  sharing.value = false
  action.value = undefined
  favorites.value = undefined
})

function update(patch: Partial<ProfileData>) {
  if (props.editable && !props.busy) emit('update', patch)
}

function apply(chosen: string[]) {
  if (!shelf.value) return
  picking.value = false
  if (!chosen.length && ids.value.length) {
    action.value = {}
    return
  }
  query.value = ''
  update({ [shelf.value]: chosen })
}

function remove(move = false) {
  if (!shelf.value || !action.value) return
  const id = action.value.id
  const remaining = id ? ids.value.filter((item) => item !== id) : []
  const patch: Partial<ProfileData> = { [shelf.value]: remaining }
  if (move && wishing.value && id && !props.data.owned.includes(id)) {
    patch.owned = [...props.data.owned, id]
  }
  if (!remaining.length) query.value = ''
  action.value = undefined
  update(patch)
}

function editFavorites(group: 'characters' | 'lines') {
  favorites.value = { characters: [...props.data.characters], lines: [...props.data.lines] }
  expanded.value = { characters: group === 'characters', lines: group === 'lines' }
}

function saveFavorites() {
  if (favorites.value)
    update({ characters: [...favorites.value.characters], lines: [...favorites.value.lines] })
  favorites.value = undefined
}
</script>

<template>
  <section v-if="active" class="shelves" aria-label="Коллекция и предпочтения">
    <div class="tabs" :class="{ full: visible.length === 4 }" role="group" aria-label="Разделы профиля">
      <button
        v-for="{ key, label, icon } in visible"
        :key="key"
        :aria-pressed="active === key"
        @click="selected = key"
      >
        <component :is="icon" aria-hidden="true" />
        {{ label }}
        <span>{{
          key === 'favorites' ? data.characters.length + data.lines.length : data[key].length
        }}</span>
      </button>
    </div>

    <ProfileSaves
      v-if="active === 'saves'"
      :codes="data.saves"
      :editable="editable"
      :busy="busy"
      @update="update({ saves: $event })"
      @open="emit('open', $event)"
    />
    <div v-else-if="active === 'favorites'" class="groups">
      <p v-if="!favoriteGroups.length" class="empty">В избранном пока ничего нет.</p>
      <section v-for="group in favoriteGroups" :key="group.key">
        <div class="row">
          <h3>{{ group.label }}</h3>
          <button
            v-if="editable"
            class="link"
            aria-haspopup="dialog"
            :aria-label="group.label + (data[group.key].length ? ' · Изменить' : ' · Выбрать')"
            :disabled="busy"
            @click="editFavorites(group.key)"
          >
            <template v-if="data[group.key].length"><Pencil /> <span>Изменить</span></template>
            <template v-else><Plus /> <span>Выбрать</span></template>
          </button>
        </div>
        <ul v-if="group.tags.length" class="chips">
          <li v-for="tag in group.tags" :key="tag">{{ tag }}</li>
        </ul>
        <div v-if="group.pages > 1" class="pages" role="group" :aria-label="group.label">
          <button
            type="button"
            class="circle"
            aria-label="Предыдущая страница"
            :disabled="group.page === 1"
            @click="favoritePage[group.key] = group.page - 1"
          >
            <ChevronLeft />
          </button>
          <span aria-live="polite">{{ group.page }} из {{ group.pages }}</span>
          <button
            type="button"
            class="circle"
            aria-label="Следующая страница"
            :disabled="group.page === group.pages"
            @click="favoritePage[group.key] = group.page + 1"
          >
            <ChevronRight />
          </button>
        </div>
      </section>
    </div>

    <template v-else>
      <div class="row controls" :class="{ empty: !ids.length }">
        <label v-if="ids.length" class="search">
          <Search />
          <input v-model="query" type="search" :aria-label="searchLabel" :placeholder="searchLabel" />
        </label>
        <p v-else-if="editable">
          {{
            wishing ? 'Добавь кукол, которые хочешь получить.' : 'Отметь кукол, которые у тебя уже есть.'
          }}
        </p>
        <p v-else>{{ wishing ? 'Вишлист пока пуст.' : 'В коллекции пока нет кукол.' }}</p>
        <div v-if="editable" class="row shelf-buttons">
          <button
            v-if="wishing && ids.length"
            class="circle"
            aria-label="Поделиться вишлистом"
            title="Поделиться вишлистом"
            :disabled="busy"
            @click="sharing = true"
          >
            <Share2 />
          </button>
          <button class="primary" aria-haspopup="dialog" :disabled="busy" @click="picking = true">
            <Plus /> Выбрать кукол
          </button>
        </div>
      </div>
      <CollectionShelf
        reference
        v-if="filtered.length"
        :key="active + query"
        :ids="filtered"
        keep-page
        @detail="emit('detail', $event)"
      >
        <template #actions="{ id, description }">
          <button
            v-if="editable"
            class="circle actions"
            :aria-label="'Действия · ' + description"
            title="Действия с куклой"
            aria-haspopup="dialog"
            :disabled="busy"
            @click="action = { id }"
          >
            <Ellipsis />
          </button>
        </template>
      </CollectionShelf>
      <div v-else-if="ids.length" class="empty" role="status">
        <p>Таких кукол в списке нет.</p>
        <button class="link" @click="query = ''">Сбросить поиск</button>
      </div>
    </template>

    <template v-if="editable">
      <SendGame
        v-if="sharing"
        :game="{ mode: 'wishlist', items: sharedItems }"
        :prediction="false"
        :results="true"
        @close="sharing = false"
      />
      <CatalogPicker
        v-if="picking && shelf"
        :selected="ids"
        :title="wishing ? 'Куклы для вишлиста' : 'Куклы в коллекции'"
        @apply="apply"
        @close="picking = false"
        @detail="emit('detail', $event)"
      />
      <Modal v-if="action" :title="target?.name ?? 'Очистить список?'" @close="action = undefined">
        <div v-if="target" class="item-actions">
          <Art v-if="hasPhoto(target.id)" :id="target.id" aria-hidden="true" />
          <h3>{{ target.name }}</h3>
          <p class="hint">{{ caption(target) }}</p>
          <button
            v-if="wishing && !data.owned.includes(target.id)"
            class="primary"
            :disabled="busy"
            @click="remove(true)"
          >
            <Library /> Перенести в коллекцию
          </button>
          <button class="secondary" :disabled="busy" @click="remove()">
            <Trash2 /> {{ removeText }}
          </button>
        </div>
        <div v-else class="notice">
          <h2>{{ wishing ? 'Очистить вишлист?' : 'Очистить коллекцию?' }}</h2>
          <p>Все куклы из этого списка будут удалены.</p>
          <div class="row">
            <button class="secondary" @click="action = undefined">Отмена</button>
            <button class="primary" :disabled="busy" @click="remove()">Очистить</button>
          </div>
        </div>
      </Modal>
      <Modal v-if="favorites" title="Избранное" @close="favorites = undefined">
        <div class="favorite-picker">
          <h2>Избранное</h2>
          <FacetPicker
            v-for="group in groups"
            :key="group.key"
            v-model="favorites[group.key]"
            v-model:expanded="expanded[group.key]"
            :title="group.label"
            :options="group.options"
            :placeholder="group.search"
            empty-label="0"
          />
          <div class="row">
            <button class="link" @click="favorites = undefined">Отмена</button>
            <button class="primary" :disabled="busy" @click="saveFavorites">Сохранить</button>
          </div>
        </div>
      </Modal>
    </template>
  </section>
</template>

<style scoped>
.shelves {
  container-type: inline-size;
}
.tabs {
  display: flex;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 20px;
  padding: 5px;
}
.tabs button {
  flex: 1 1 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(6px, 1cqi, 12px);
  border-radius: 15px;
  min-width: 0;
  padding: 12px 4px;
  font-size: clamp(13px, 2cqi, 16px);
  font-weight: 750;
  color: var(--muted);
}
.tabs span {
  min-width: 23px;
  padding: 3px 7px;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  background: var(--paper);
  border-radius: 20px;
}
.tabs button[aria-pressed='true'] {
  background: var(--soft);
  color: var(--accent);
}
.controls {
  justify-content: space-between;
  margin: clamp(18px, 2.5cqi, 30px) 0;
}
.shelf-buttons {
  justify-content: center;
  gap: 8px;
}
.search {
  display: flex;
  align-items: center;
  gap: 9px;
  width: min(320px, 100%);
  min-height: 46px;
  color: var(--muted);
  border: 1px solid var(--line);
  border-radius: 30px;
  background: var(--panel);
  padding: 0 16px;
}
.search:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent);
}
.search input {
  flex: 1;
  padding: 0;
  color: var(--ink);
  background: none;
  border: 0;
  outline: none;
}
.empty {
  display: grid;
  justify-content: center;
  justify-items: center;
  gap: 18px;
  text-align: center;
  text-wrap: balance;
  color: var(--muted);
  padding-block: clamp(12px, 3cqi, 36px);
}
.actions {
  position: absolute;
  top: 7px;
  right: 7px;
  width: clamp(34px, 5cqi, 40px);
  box-shadow: var(--shadow);
}
.item-actions {
  display: grid;
  justify-items: center;
  text-align: center;
  padding: 30px 16px;
  gap: 10px;
}
.item-actions .art {
  width: min(48%, 150px, 22dvh);
  border-radius: 14px;
}
.item-actions .hint {
  margin-bottom: 10px;
}
.item-actions h3:first-child {
  margin-top: 32px;
}
.item-actions h3,
.item-actions .hint {
  min-width: 0;
  overflow-wrap: anywhere;
}
.item-actions button {
  width: min(100%, 290px);
  padding-inline: 12px;
}
.groups {
  display: grid;
  gap: 24px;
  margin-block: 24px;
}
.groups .row {
  justify-content: space-between;
  margin-bottom: 12px;
}
.chips {
  list-style: none;
  padding: 0;
}
.pages {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
  font-variant-numeric: tabular-nums;
}
.chips li {
  background: var(--soft);
  padding: 8px 15px;
  font-size: 14px;
  border-radius: 20px;
  overflow-wrap: anywhere;
}
.favorite-picker {
  padding: 24px clamp(16px, 3vw, 28px);
}
.favorite-picker h2 {
  padding-right: 45px;
  margin-bottom: 16px;
}
.favorite-picker .row {
  justify-content: flex-end;
  margin-top: 20px;
  gap: 18px;
}
@media (hover: hover) {
  .tabs button:hover {
    color: var(--accent);
  }
}
@container (width < 750px) {
  .tabs svg {
    display: none;
  }
}
@container (width < 585px) {
  .tabs.full {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .controls:not(.empty) {
    justify-content: center;
  }
  .search {
    width: 100%;
  }
}
@container (width < 435px) {
  .groups .row {
    flex-wrap: nowrap;
  }
  .groups .link {
    width: 40px;
    height: 40px;
    flex-shrink: 0;
    border-radius: 50%;
    background: var(--soft);
  }
  .groups .link span {
    display: none;
  }
  .tabs:not(.full) button {
    flex-direction: column;
    gap: 5px;
    font-size: clamp(11px, 3.6cqi, 14px);
    padding-block: 8px;
    overflow-wrap: anywhere;
  }
}
@container (width < 315px) {
  .tabs.full button {
    flex-direction: column;
    font-size: 12px;
    padding-block: 6px;
    overflow-wrap: anywhere;
  }
}
</style>
