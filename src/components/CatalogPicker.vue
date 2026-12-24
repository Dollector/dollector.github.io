<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { Check, Eye, Shuffle } from '@lucide/vue'
import { shuffle } from '../game/engine'
import { secureRandom } from '../game/random'
import CatalogFilters from '../reference/CatalogFilters.vue'
import { useCatalog } from '../reference/catalog'
import { hasPhoto } from '../reference/collections'
import { cards } from '../game/deck'
import ReferenceImage from '../reference/ReferenceImage.vue'
import { editions, type Article } from '../reference/library'
import Modal from './Modal.vue'

const props = defineProps<{ selected: string[]; title: string; allowRandom?: boolean }>()
const emit = defineEmits<{ close: []; apply: [ids: string[]]; detail: [id: string] }>()
const catalog = useCatalog(true)
const { shown, pending, editFilters, applyFilters, reset } = catalog
const display = (item: Article) => (props.allowRandom ? cards[item.id]! : item)
const chosen = reactive(new Set(props.selected))
const matched = computed(() => shown.value.filter(({ id }) => chosen.has(id)).length)
const remaining = computed(() => pending.value.filter(({ id }) => hasPhoto(id) && !chosen.has(id)))
const available = computed(() => remaining.value.length)
const custom = ref<string>()
const amount = computed({
  get: () => custom.value ?? String(Math.min(20, available.value) || ''),
  set: (value: string) => (custom.value = value),
})
const count = computed(() => (/^\d+$/.test(amount.value) ? Number(amount.value) : NaN))
const valid = computed(() => count.value >= 1 && count.value <= available.value)
const results = ref<HTMLElement>()
const grid = ref<HTMLElement>()
const more = ref<HTMLElement>()
const batch = 48
const limit = ref(batch)
const focus = ref(0)
const visible = computed(() => shown.value.slice(0, limit.value))
let observer: IntersectionObserver | undefined

function toggle(id: string) {
  if (!chosen.delete(id)) chosen.add(id)
}

function selectAll(add: boolean) {
  for (const { id } of shown.value) {
    if (add) chosen.add(id)
    else chosen.delete(id)
  }
}

function openRandom() {
  custom.value = undefined
  editFilters('random')
}

function selectRandom() {
  if (!valid.value) return
  for (const { id } of shuffle(remaining.value, secureRandom).slice(0, count.value)) chosen.add(id)
  applyFilters()
}

function apply() {
  const ids = new Set(props.selected.filter((id) => chosen.has(id)))
  for (const id of chosen) ids.add(id)
  emit('apply', [...ids])
}

function describe(item: Article) {
  const view = display(item)
  return [view.line, [view.year, ...(view.reissues ?? [])].filter(Boolean).join(', '), view.variant]
    .filter(Boolean)
    .join(' · ')
}

function showMore() {
  limit.value = Math.min(shown.value.length, limit.value + batch)
}

async function navigate(event: KeyboardEvent, index: number) {
  if (!grid.value || event.altKey || event.metaKey || event.ctrlKey) return
  if (!event.key.startsWith('Arrow') && event.key !== 'Home' && event.key !== 'End') return
  const columns = getComputedStyle(grid.value).gridTemplateColumns.split(' ').length
  const targets: Record<string, number> = {
    ArrowLeft: index - 1,
    ArrowRight: index + 1,
    ArrowUp: index - columns,
    ArrowDown: index + columns,
    Home: 0,
    End: shown.value.length - 1,
  }
  const target = targets[event.key]
  if (target === undefined) return
  event.preventDefault()
  const next = Math.max(0, Math.min(shown.value.length - 1, target))
  const selector = (event.target as HTMLElement).closest('.inspect-card')
    ? '.inspect-card'
    : '.choose-card'
  limit.value = Math.max(limit.value, next + 1)
  focus.value = next
  await nextTick()
  grid.value?.children[next]?.querySelector<HTMLElement>(selector)?.focus()
}

watch(shown, () => {
  limit.value = batch
  focus.value = 0
  if (results.value) results.value.scrollTop = 0
})

onMounted(() => {
  if (!more.value || !results.value || typeof IntersectionObserver === 'undefined') return
  observer = new IntersectionObserver(
    ([entry]) => {
      if (entry?.isIntersecting) showMore()
    },
    { root: results.value, rootMargin: '0px 0px 700px' },
  )
  observer.observe(more.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <Modal fullscreen :title="title" @close="emit('close')">
    <section class="picker">
      <header>
        <h2>{{ title }}</h2>
        <CatalogFilters :catalog="catalog" compact>
          <div class="bulk" role="group" aria-label="Для найденных выпусков">
            <button
              v-if="allowRandom"
              class="link"
              aria-haspopup="dialog"
              :disabled="!catalog.hasUnselected(chosen)"
              @click="openRandom"
            >
              <Shuffle />Случайно
            </button>
            <button class="link" :disabled="matched === shown.length" @click="selectAll(true)">
              Выбрать всё
            </button>
            <button class="link" :disabled="!matched" @click="selectAll(false)">Снять выбор</button>
          </div>
          <template #random>
            <label class="random-size">
              Кукол с фото
              <input
                id="random-count"
                v-model.trim="amount"
                type="text"
                inputmode="numeric"
                autocomplete="off"
                aria-label="Количество кукол"
                aria-describedby="random-limit"
                :aria-invalid="!valid"
                @focus="($event.target as HTMLInputElement).select()"
                @keydown.enter.prevent="selectRandom"
              />
              <span id="random-limit" aria-live="polite">
                <template v-if="!available">Нет доступных</template>
                <template v-else-if="!valid">от 1 до {{ available }}</template>
                <template v-else>из {{ available }}</template>
              </span>
            </label>
            <button class="primary" :disabled="!valid" @click="selectRandom">
              <Shuffle />{{ chosen.size ? 'Добавить' : 'Выбрать' }}
            </button>
          </template>
        </CatalogFilters>
      </header>
      <div ref="results" class="picker-results">
        <div v-if="!shown.length" class="empty">
          <h3>Нет совпадений</h3>
          <button class="secondary" @click="reset">Показать все выпуски</button>
        </div>
        <ul v-else ref="grid" aria-label="Выпуски. Для перехода между карточками используй стрелки.">
          <li
            v-for="(item, index) in visible"
            :key="item.id"
            :class="{ 'text-only': !hasPhoto(item.id) }"
            v-memo="[index, chosen.has(item.id), focus === index, shown.length]"
            :aria-posinset="index + 1"
            :aria-setsize="shown.length"
            @focusin="focus = index"
            @keydown="navigate($event, index)"
          >
            <button
              class="choose-card"
              :aria-pressed="chosen.has(item.id)"
              :tabindex="focus === index ? 0 : -1"
              @click="toggle(item.id)"
            >
              <span v-if="hasPhoto(item.id)" class="portrait" aria-hidden="true">
                <ReferenceImage :id="item.id" :priority="index < 6" />
              </span>
              <span class="mark" aria-hidden="true"><Check v-if="chosen.has(item.id)" /></span>
              <strong>{{ display(item).name }}</strong>
              <small>{{ describe(item) }}</small>
            </button>
            <button
              class="circle inspect-card"
              aria-haspopup="dialog"
              :aria-label="'Подробнее о выпуске ' + display(item).name + ', ' + describe(item)"
              :tabindex="focus === index ? 0 : -1"
              @click="emit('detail', item.id)"
            >
              <Eye />
            </button>
          </li>
        </ul>
        <button ref="more" v-show="limit < shown.length" class="secondary more" @click="showMore">
          Показать ещё
        </button>
      </div>
      <footer>
        <p role="status">
          Выбрано
          <span
            ><strong>{{ chosen.size }}</strong> из {{ editions.length }}</span
          >
        </p>
        <button class="link" @click="emit('close')">Отмена</button>
        <button class="primary" @click="apply">Применить</button>
      </footer>
    </section>
  </Modal>
</template>

<style scoped>
.picker {
  --gutter: max(4vw, calc((100% - 1320px) / 2));
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  grid-template-columns: minmax(0, 1fr);
  height: 100%;
  min-height: 340px;
}
header,
footer,
.picker-results {
  padding-inline: var(--gutter);
}
header {
  padding-top: clamp(16px, 2.5vh, 30px);
  border-bottom: 1px solid var(--line);
}
header h2 {
  padding-right: 58px;
  margin-bottom: 16px;
  font-size: clamp(24px, 3.2vw, 36px);
}
.random-size {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  font-size: 14px;
  font-weight: 700;
}
.random-size input {
  width: 64px;
  padding: 9px 5px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--paper);
  text-align: center;
  font-size: 16px;
}
.random-size input[aria-invalid='true'] {
  border-color: var(--accent);
}
.random-size span {
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.random-size input[aria-invalid='true'] + span {
  color: var(--accent);
}
@media (max-width: 525px) {
  .random-size {
    order: -1;
    flex-basis: 100%;
  }
}
.bulk,
footer {
  display: flex;
  flex-wrap: wrap;
  gap: 6px clamp(14px, 2vw, 24px);
  align-items: center;
}
.picker-results {
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  scrollbar-width: thin;
  scrollbar-color: var(--line) transparent;
  scroll-padding: 12px;
  background: var(--paper);
  padding-block: clamp(12px, 1.8vw, 24px);
}
ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(46%, 262px), 1fr));
  gap: clamp(10px, 1.4vw, 20px);
  list-style: none;
  padding: 0;
}
li {
  position: relative;
  min-width: 0;
}
.text-only {
  align-self: start;
}
.text-only .choose-card {
  display: flex;
  padding-block: 42px 14px;
}
.text-only .mark {
  left: 10px;
}
.choose-card {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding: 0 0 14px;
  background: var(--panel);
  text-align: left;
  overflow-wrap: anywhere;
  border: 1px solid var(--line);
  border-radius: 17px;
}
.portrait {
  position: relative;
  width: 100%;
  aspect-ratio: 4/5;
  background: #fff;
  border-radius: 16px 16px 0 0;
  overflow: hidden;
}
.portrait .picture {
  position: absolute;
  inset: 0;
}
.choose-card strong,
.choose-card small {
  display: block;
  padding-inline: 14px;
}
.choose-card strong {
  margin-top: 12px;
  font: 650 clamp(17px, 1.6vw, 21px)/1.2 var(--serif);
}
.choose-card small {
  margin-top: 5px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.45;
}
.mark,
.inspect-card {
  position: absolute;
  display: grid;
  place-items: center;
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
}
.mark {
  top: 10px;
  left: 10px;
  width: 26px;
  height: 26px;
  border-radius: 9px;
  background: var(--panel);
  border-color: color-mix(in srgb, var(--muted) 55%, var(--panel));
}
.inspect-card {
  top: 7px;
  right: 7px;
  width: 34px;
}
.inspect-card svg,
.mark svg {
  width: 17px;
}
.mark svg {
  stroke-width: 3;
}
.choose-card[aria-pressed='true'] {
  background: var(--soft);
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent);
}
.choose-card[aria-pressed='true'] .mark {
  color: var(--panel);
  border-color: var(--accent);
  background: var(--accent);
}
@media (hover: hover) {
  .choose-card:hover {
    border-color: var(--accent);
  }
}
.empty {
  display: grid;
  justify-items: center;
  text-align: center;
  gap: 16px;
  padding-block: 4vh;
}
.more {
  display: flex;
  margin: 22px auto 0;
}
footer {
  border-top: 1px solid var(--line);
  padding-block: 12px max(12px, env(safe-area-inset-bottom));
  justify-content: flex-end;
}
footer p {
  color: var(--muted);
  margin-right: auto;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}
footer strong {
  color: var(--ink);
}
footer span {
  white-space: nowrap;
}
@media (max-width: 470px) {
  ul {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .choose-card strong,
  .choose-card small {
    padding-inline: 10px;
  }
  .choose-card small,
  footer p {
    font-size: 12px;
  }
  header h2 {
    margin-bottom: 14px;
  }
  footer,
  .bulk {
    column-gap: 12px;
  }
  .link {
    font-size: 13px;
  }
  footer .primary {
    padding-inline: 14px;
    font-size: 14px;
    min-height: 42px;
  }
}
@media (max-width: 345px) {
  header h2 {
    font-size: 20px;
    margin-bottom: 22px;
  }
  footer p {
    max-width: 74px;
  }
  footer .primary {
    padding: 9px;
    font-size: 13px;
  }
  footer,
  .bulk {
    column-gap: 8px;
  }
  .link {
    font-size: 12px;
  }
}
@media (max-height: 500px) and (min-width: 490px) {
  .picker {
    min-height: 280px;
  }
  header {
    display: flex;
    padding: 12px 72px 0 var(--gutter);
    gap: 12px;
  }
  header h2 {
    width: 120px;
    font-size: 20px;
    margin: 0;
    padding: 0;
  }
  footer {
    padding-block: 6px;
  }
  footer .primary {
    min-height: 38px;
    padding-block: 8px;
  }
  .picker-results {
    padding-block: 8px;
  }
  ul {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
  }
  .choose-card {
    display: grid;
    grid-template-columns: min(48%, 192px) 1fr;
    grid-template-rows: 40px auto 1fr;
    padding: 0;
  }
  .portrait {
    grid-row: 1/-1;
    border-radius: 16px 0 0 16px;
    aspect-ratio: auto;
    min-height: 180px;
  }
  .choose-card strong {
    grid-area: 2 / 2;
    font-size: 16px;
    margin-top: 5px;
  }
  .choose-card small {
    grid-area: 3 / 2;
    font-size: 12px;
    padding-bottom: 10px;
  }
  .mark {
    left: calc(min(48%, 192px) + 14px);
  }
}
</style>
