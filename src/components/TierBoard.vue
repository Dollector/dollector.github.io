<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Grid2X2,
  Grid3X3,
  Info,
  Square,
  Trash2,
  Undo2,
} from '@lucide/vue'
import { cards, caption } from '../game/deck'
import { ranks, type DollList, type Rank } from '../game/lists'
import Art from './Art.vue'
import Modal from './Modal.vue'

type Item = DollList['items'][number]
const props = defineProps<{ items: DollList['items'] }>()
const emit = defineEmits<{ update: [items: DollList['items']]; detail: [id: string] }>()
const shades: Record<Rank, string> = {
  SSS: '#ff8aa5',
  SS: '#ffa98f',
  S: '#ffca82',
  A: '#ffe78a',
  B: '#bfe78e',
  C: '#87decc',
  D: '#92ccfa',
  E: '#b9affc',
  F: '#e3a8ee',
}
const board = ref<HTMLElement>()
const sizes = [
  { icon: Grid3X3, label: 'Компактные карточки' },
  { icon: Grid2X2, label: 'Обычные карточки' },
  { icon: Square, label: 'Крупные карточки' },
]
const size = ref(1)
const width = ref(1000)
const gap = computed(() => (width.value < 420 ? 6 : 10))
const columns = computed(() => {
  const normal = Math.min(160, Math.max(130, width.value * 0.26))
  const count = Math.max(2, Math.round((width.value + gap.value) / (normal + gap.value)))
  if (size.value === 0) return Math.max(count + 1, Math.round(count * 1.5))
  if (size.value === 2) return Math.max(1, Math.round(count * 0.7))
  return count
})
const pageSize = computed(() => columns.value + Math.max(12, columns.value * 4))
const expanded = ref<Record<string, number>>({})
const editing = ref<Item>()
const dragging = ref<Item>()
const target = ref<string>()
const message = ref('')
const grouped = computed(() => {
  const byRank = new Map<Rank | null, Item[]>([null, ...ranks].map((rank) => [rank, []]))
  for (const item of props.items) byRank.get(item.rank)!.push(item)
  return byRank
})
const rows = computed(() => {
  return Array.from(grouped.value, ([rank, items]) => {
    const key = rank ?? 'unranked'
    const pages = Math.ceil(items.length / pageSize.value)
    const page = Math.min(pages, expanded.value[key] ?? 0)
    const start = page ? (page - 1) * pageSize.value : 0
    const visible = items.slice(start, start + (page ? pageSize.value : columns.value))
    return {
      key,
      rank,
      title: rank ?? 'Без ранга',
      count: items.length,
      visible,
      page,
      pages,
      more: Math.min(items.length, pageSize.value) - visible.length,
    }
  })
})

let observer: ResizeObserver
onMounted(() => {
  const strip = board.value!.querySelector<HTMLElement>('.strip')!
  width.value = strip.clientWidth
  observer = new ResizeObserver(() => {
    if (strip.clientWidth) width.value = strip.clientWidth
  })
  observer.observe(strip)
})
onBeforeUnmount(() => observer?.disconnect())

async function showPage(key: string, page: number, event: Event) {
  const control = event.currentTarget as HTMLElement
  const strip = control.closest('.content')?.querySelector('.strip')
  if (control instanceof HTMLInputElement) {
    const value = control.valueAsNumber
    control.value = String(page)
    if (!Number.isInteger(value) || value < 1 || value > Number(control.max) || value === page) return
    page = value
  }
  const opening = !expanded.value[key]
  expanded.value[key] = page
  await nextTick()
  const first = strip?.children[opening ? columns.value : 0]
  if (first instanceof HTMLElement) {
    first.focus({ preventScroll: true })
    first.scrollIntoView({ block: 'nearest' })
  }
}

async function collapse(key: string, event: MouseEvent) {
  const tier = (event.currentTarget as HTMLElement).closest('.tier')
  expanded.value[key] = 0
  await nextTick()
  tier?.querySelector<HTMLElement>('.portrait')?.focus({ preventScroll: true })
  tier?.scrollIntoView({ block: 'nearest' })
}

function label(id: string) {
  const card = cards[id]!
  return card.name + ', ' + caption(card)
}

function update(item: Item, rank?: Rank | null) {
  const fromDialog = !!editing.value
  editing.value = undefined
  if (rank === item.rank) return
  const selector = '[data-doll="' + CSS.escape(item.id) + '"]'
  const old = fromDialog ? board.value?.querySelector(selector) : null
  const neighbor = old?.nextElementSibling ?? old?.previousElementSibling
  if (rank === undefined) {
    emit(
      'update',
      props.items.filter((entry) => entry.id !== item.id),
    )
    message.value = cards[item.id]!.name + ' удалена из тир-листа'
  } else {
    emit(
      'update',
      props.items.map((entry) => (entry.id === item.id ? { ...entry, rank } : entry)),
    )
    message.value = cards[item.id]!.name + ' · ' + (rank ?? 'Без ранга')
  }
  if (!fromDialog) return
  nextTick(() => {
    const moved = board.value?.querySelector<HTMLElement>(selector)
    const next = neighbor instanceof HTMLElement && neighbor.isConnected ? neighbor : moved
    next?.focus({ preventScroll: true })
  })
}

function inspect(id: string) {
  editing.value = undefined
  emit('detail', id)
}

function navigate(event: KeyboardEvent) {
  const offsets: Record<string, number> = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -3,
    ArrowDown: 3,
  }
  const offset = offsets[event.key]
  if (!offset) return
  event.preventDefault()
  const buttons = (event.currentTarget as HTMLElement).querySelectorAll('button')
  const index = Array.from(buttons).indexOf(event.target as HTMLButtonElement)
  buttons[(index + offset + buttons.length) % buttons.length]?.focus()
}

function startDrag(event: DragEvent, item: Item) {
  if (!event.dataTransfer) return
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', item.id)
  dragging.value = item
}

function hover(event: DragEvent, key: string) {
  if (!dragging.value) return
  event.preventDefault()
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
  target.value = key
}

function leave(event: DragEvent, key: string) {
  if (target.value !== key) return
  if (
    event.relatedTarget instanceof Node &&
    (event.currentTarget as HTMLElement).contains(event.relatedTarget)
  )
    return
  target.value = undefined
}

function endDrag() {
  dragging.value = undefined
  target.value = undefined
}

function drop(rank: Rank | null) {
  if (dragging.value) update(dragging.value, rank)
  endDrag()
}
</script>

<template>
  <div class="tiers">
    <div class="toolbar">
      <p class="hint instructions">
        Нажми на куклу, чтобы выбрать ранг.<span> Можно перетащить её в нужный ряд.</span>
      </p>
      <div class="sizes" role="group" aria-label="Размер карточек">
        <button
          v-for="(option, index) in sizes"
          :key="option.label"
          :title="option.label"
          :aria-label="option.label"
          :aria-pressed="size === index"
          @click="size = index"
        >
          <component :is="option.icon" />
        </button>
      </div>
    </div>
    <div ref="board" class="tier-board" :style="{ '--columns': columns, '--gap': gap + 'px' }">
      <div
        v-for="row in rows"
        :key="row.key"
        class="tier"
        :class="{ unranked: !row.rank, over: target === row.key }"
        :style="{ '--tone': row.rank ? shades[row.rank] : 'var(--soft)' }"
        role="group"
        :aria-label="row.title + ' · ' + row.count"
        @dragover="hover($event, row.key)"
        @dragleave="leave($event, row.key)"
        @drop.prevent="drop(row.rank)"
      >
        <div class="tier-label">
          <div class="rank-name">
            <strong>{{ row.title }}</strong>
            <span v-if="row.count">{{ row.count }}</span>
            <button
              v-if="row.page && row.count > columns"
              class="collapse"
              :aria-label="'Свернуть ряд ' + row.title"
              @click="collapse(row.key, $event)"
            >
              <ChevronUp />
            </button>
          </div>
        </div>
        <div class="content">
          <div class="strip">
            <button
              v-for="item in row.visible"
              :key="item.id"
              v-memo="[item.rank, dragging?.id === item.id]"
              class="portrait"
              :class="{ dragging: dragging?.id === item.id }"
              :data-doll="item.id"
              :title="label(item.id)"
              :aria-label="label(item.id) + ' · ' + row.title"
              aria-haspopup="dialog"
              draggable="true"
              @click="editing = item"
              @dragstart="startDrag($event, item)"
              @dragend="endDrag"
            >
              <Art :id="item.id" aria-hidden="true" />
              <span class="caption">
                <strong>{{ cards[item.id]!.name }}</strong>
                <small>{{ caption(cards[item.id]!) }}</small>
              </span>
            </button>
          </div>
          <button
            v-if="!row.page && row.more"
            class="more"
            :aria-label="'Показать ещё · ' + row.title"
            @click="showPage(row.key, 1, $event)"
          >
            Ещё {{ row.more }} <ChevronDown />
          </button>
          <div v-else-if="row.pages > 1" class="pages">
            <button
              type="button"
              class="more"
              :disabled="row.page === 1"
              :aria-label="'Предыдущая страница · ' + row.title"
              @click="showPage(row.key, row.page - 1, $event)"
            >
              <ChevronLeft />
            </button>
            <input
              type="number"
              inputmode="numeric"
              min="1"
              :max="row.pages"
              :value="row.page"
              :aria-label="'Страница · ' + row.title"
              @change="showPage(row.key, row.page, $event)"
              @keydown.enter.prevent="($event.target as HTMLInputElement).blur()"
            />
            <span>из {{ row.pages }}</span>
            <button
              type="button"
              class="more"
              :disabled="row.page === row.pages"
              :aria-label="'Следующая страница · ' + row.title"
              @click="showPage(row.key, row.page + 1, $event)"
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      </div>
    </div>
    <span class="announcement" role="status">{{ message }}</span>
    <Modal v-if="editing" class="rank-dialog" title="Выбрать ранг" @close="editing = undefined">
      <div class="rank-editor">
        <div class="selected">
          <Art :id="editing.id" priority />
          <div>
            <h2>{{ cards[editing.id]!.name }}</h2>
            <p class="hint">{{ caption(cards[editing.id]!) }}</p>
            <button class="link" @click="inspect(editing.id)"><Info />Подробнее</button>
          </div>
        </div>
        <div class="palette" role="group" aria-label="Ранг" @keydown="navigate">
          <button
            v-for="rank in ranks"
            :key="rank"
            :style="{ '--tone': shades[rank] }"
            :aria-pressed="editing.rank === rank"
            :autofocus="(editing.rank ?? ranks[0]) === rank"
            @click="update(editing, rank)"
          >
            {{ rank }}<Check v-if="editing.rank === rank" aria-hidden="true" />
          </button>
        </div>
        <div class="actions">
          <button v-if="editing.rank" class="link" @click="update(editing, null)">
            <Undo2 />Снять ранг
          </button>
          <button class="link" @click="update(editing)"><Trash2 />Удалить из списка</button>
        </div>
      </div>
    </Modal>
  </div>
</template>

<style scoped>
.tiers {
  width: 100%;
  min-width: 0;
  text-align: left;
}
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px 18px;
  margin-bottom: 14px;
}
.sizes {
  display: flex;
  flex: none;
  padding: 3px;
  border: 1px solid var(--line);
  border-radius: 24px;
  background: var(--panel);
}
.sizes button {
  display: grid;
  place-items: center;
  width: 40px;
  height: 36px;
  border-radius: 20px;
  color: var(--muted);
}
.sizes button[aria-pressed='true'] {
  background: var(--soft);
  color: var(--accent);
}
.sizes svg {
  width: 18px;
}
.tier-board {
  --inset: clamp(6px, 1vw, 12px);
  border: 1px solid var(--line);
  border-radius: 18px;
  background: var(--panel);
  overflow: clip;
  box-shadow: var(--shadow);
}
.tier {
  position: relative;
  display: grid;
  grid-template-columns: clamp(48px, 8vw, 86px) minmax(0, 1fr);
  min-height: 52px;
  background: color-mix(in srgb, var(--tone) 5%, var(--panel));
  transition: background-color 0.18s;
}
.tier + .tier {
  border-top: 1px solid var(--line);
}
.tier.over {
  background: color-mix(in srgb, var(--tone) 35%, var(--panel));
  box-shadow: inset 0 0 0 2px var(--accent);
}
.tier-label,
.palette button {
  background: var(--tone);
  color: #301c28;
  font-size: clamp(17px, 2vw, 21px);
  font-weight: 850;
  line-height: 1.1;
}
.tier-label {
  display: grid;
  align-items: center;
  padding: 6px 3px;
}
.rank-name {
  position: sticky;
  top: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  text-align: center;
  overflow-wrap: anywhere;
}
.rank-name:has(.collapse) {
  align-self: start;
  margin-top: 8px;
}
.tier-label strong {
  font-weight: inherit;
}
.tier-label span {
  font-weight: 700;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.unranked .tier-label {
  color: var(--accent);
  font-size: clamp(11px, 1.5vw, 13px);
  line-height: 1.2;
  font-weight: 750;
}
.content {
  min-width: 0;
  padding-inline: var(--inset);
  align-self: center;
}
.strip {
  display: grid;
  grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
  gap: var(--gap);
}
.strip:not(:empty) {
  margin-block: var(--inset);
}
.portrait {
  position: relative;
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  min-width: 0;
  width: 100%;
  background: var(--panel);
  border-radius: 12px;
  cursor: grab;
  user-select: none;
  box-shadow: 0 0 0 1px var(--line);
}
.portrait .art {
  aspect-ratio: 4/5;
  border-radius: 12px 12px 0 0;
  pointer-events: none;
}
.caption {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 3px;
  width: 100%;
  padding: 8px 6%;
  text-align: left;
  border-top: 1px solid var(--line);
  pointer-events: none;
}
.caption strong,
.caption small {
  overflow: hidden;
  text-overflow: ellipsis;
}
.caption strong {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow-wrap: anywhere;
  font-size: clamp(12px, 10cqi, 16px);
  font-weight: 750;
  line-height: 1.22;
}
.caption small {
  white-space: nowrap;
  color: var(--muted);
  font-size: clamp(11px, 8.5cqi, 13px);
}
@container (max-width: 85px) {
  .caption small {
    display: none;
  }
  .caption strong {
    font-size: 11px;
  }
  .art :deep(.broken) {
    font-size: 10px;
    overflow-wrap: anywhere;
  }
}
.portrait.dragging {
  opacity: 0.45;
}
.more {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin: 0 auto var(--inset);
  padding: 6px 16px;
  min-height: 36px;
  border: 1px solid var(--line);
  border-radius: 22px;
  background: var(--panel);
  font-size: 13px;
  font-weight: 800;
  color: var(--accent);
}
.more svg {
  width: 16px;
}
.pages {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  margin-bottom: var(--inset);
}
.pages .more {
  margin: 0;
  padding: 6px;
  width: 36px;
}
.pages input {
  width: 5em;
  min-height: 36px;
  border: 1px solid var(--line);
  border-radius: 12px;
  color: var(--ink);
  background: var(--panel);
  text-align: center;
}
.collapse {
  display: grid;
  place-items: center;
  border-radius: 50%;
  width: 34px;
  height: 34px;
  background: #ffffff5c;
}
.announcement {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.rank-dialog {
  width: min(94vw, 620px);
}
.rank-editor {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(12px, 2.4vh, 20px);
  padding: clamp(18px, 4vw, 28px);
  text-align: left;
}
.selected {
  display: grid;
  grid-template-columns: min(43%, 222px) minmax(0, 1fr);
  gap: clamp(10px, 3vw, 24px);
  align-items: center;
  overflow-wrap: anywhere;
}
.selected .art {
  border-radius: 12px;
  border: 1px solid var(--line);
  max-height: min(36dvh, 290px);
}
.selected > div {
  padding-block: 34px 12px;
}
.selected h2 {
  font-size: clamp(20px, 5vw, 32px);
  margin-bottom: 8px;
}
.selected .link {
  margin-top: 8px;
}
.palette {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.palette button {
  min-height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}
.palette button[aria-pressed='true'] {
  box-shadow: inset 0 0 0 2px #301c28;
}
.palette svg {
  width: 15px;
  stroke-width: 3;
}
.actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px 12px;
}
.actions .link:last-child {
  color: var(--muted);
}
@media (hover: hover) {
  .portrait:hover,
  .more:hover,
  .palette button:not([aria-pressed='true']):hover {
    box-shadow: 0 0 0 2px var(--accent);
  }
  .sizes button:hover {
    color: var(--accent);
  }
}
@media (hover: none) {
  .instructions span {
    display: none;
  }
}
@media (max-width: 470px) {
  .toolbar {
    flex-direction: column;
    text-align: center;
    text-wrap: balance;
  }
  .rank-editor {
    padding: 14px;
  }
  .selected > div {
    padding-block: 40px 0;
  }
  .selected .hint {
    font-size: 13px;
  }
  .actions .link {
    font-size: 13px;
    gap: 4px;
  }
}
@media (max-height: 545px) and (min-width: 530px) {
  .rank-dialog {
    width: min(94vw, 730px);
  }
  .rank-editor {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    gap: 10px 18px;
    padding: 16px;
  }
  .selected {
    display: contents;
  }
  .selected .art {
    grid-area: 1 / 1 / 4 / 2;
    align-self: stretch;
    max-height: none;
    aspect-ratio: auto;
  }
  .selected > div {
    padding: 0 44px 0 0;
  }
  .selected h2 {
    font-size: 22px;
    margin-bottom: 4px;
  }
  .selected .link {
    margin-top: 0;
    min-height: 30px;
  }
  .palette button {
    min-height: 40px;
  }
  .actions .link {
    font-size: 13px;
  }
}
</style>
