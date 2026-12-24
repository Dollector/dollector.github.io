<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { caption, cards } from '../game/deck'
import { articles } from '../reference/library'
import { hasPhoto } from '../reference/collections'
import Art from './Art.vue'

const props = defineProps<{ ids: string[]; keepPage?: boolean; reference?: boolean }>()
const getCard = (id: string) => (props.reference ? articles.get(id)! : cards[id]!)
const emit = defineEmits<{ detail: [id: string] }>()
const pageSize = 24
const page = ref(1)
const rows = ref<HTMLElement>()
const pages = computed(() => Math.max(1, Math.ceil(props.ids.length / pageSize)))
const visible = computed(() => props.ids.slice((page.value - 1) * pageSize, page.value * pageSize))
watch([() => props.ids, pages], () => {
  page.value = props.keepPage ? Math.min(page.value, pages.value) : 1
})

async function showPage(value: number) {
  if (!Number.isInteger(value) || value < 1 || value > pages.value || page.value === value) return
  page.value = value
  await nextTick()
  rows.value?.querySelector<HTMLElement>('.exhibit')?.focus({ preventScroll: true })
  rows.value?.scrollIntoView({ block: 'start' })
}

function jump(event: Event) {
  const field = event.currentTarget as HTMLInputElement
  const value = field.valueAsNumber
  field.value = String(page.value)
  void showPage(value)
}
</script>

<template>
  <div v-if="ids.length" class="shelf" :style="{ '--size': ids.length }">
    <div ref="rows" class="rows">
      <template v-for="id in visible" :key="id">
        <article class="slot" :class="{ 'text-only': !hasPhoto(id) }">
          <button
            type="button"
            class="exhibit"
            :title="getCard(id).name + ' · ' + caption(getCard(id))"
            @click="emit('detail', id)"
          >
            <Art v-if="hasPhoto(id)" :id="id" aria-hidden="true" />
            <span class="plate">
              <strong>{{ getCard(id).name }}</strong>
              <span>{{ caption(getCard(id)) }}</span>
            </span>
          </button>
          <slot name="actions" :id="id" :description="getCard(id).name + ' · ' + caption(getCard(id))" />
        </article>
        <div class="ledge" aria-hidden="true"></div>
      </template>
    </div>
    <div v-if="pages > 1" class="pages" role="group" aria-label="Страницы полки">
      <button
        type="button"
        class="circle"
        aria-label="Предыдущая страница"
        :disabled="page === 1"
        @click="showPage(page - 1)"
      >
        <ChevronLeft />
      </button>
      <input
        type="number"
        inputmode="numeric"
        min="1"
        :max="pages"
        :value="page"
        aria-label="Страница полки"
        @change="jump"
        @keydown.enter.prevent="($event.target as HTMLInputElement).blur()"
      />
      <span>из {{ pages }}</span>
      <button
        type="button"
        class="circle"
        aria-label="Следующая страница"
        :disabled="page === pages"
        @click="showPage(page + 1)"
      >
        <ChevronRight />
      </button>
    </div>
  </div>
</template>

<style scoped>
.shelf {
  container-type: inline-size;
  width: min(100%, calc(332px * var(--size) + 40px));
  margin-inline: auto;
  text-align: center;
  --surface: #f1cedb;
  --edge: #c991a9;
  --shade: #61243e30;
}
[data-theme='dark'] .shelf {
  --surface: #78445e;
  --edge: #4a2b3f;
  --shade: #05020780;
}
.rows {
  scroll-margin-top: 16px;
  --gap: clamp(10px, 1.65cqi, 22px);
  --columns: 4;
  --slots: min(var(--size), var(--columns));
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  column-gap: var(--gap);
  padding-inline: var(--gap);
}
.pages {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  font-variant-numeric: tabular-nums;
}
.pages input {
  width: 5em;
  min-height: 40px;
  background: var(--panel);
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 14px;
  text-align: center;
}
.slot {
  position: relative;
  z-index: 1;
  flex: 0 0 calc((100% + var(--gap)) / var(--slots) - var(--gap) - 0.1px);
  min-width: 0;
  max-width: 312px;
}
.slot.text-only {
  align-self: flex-end;
}
.text-only .plate {
  border-top: 0;
  padding-block: 20px;
  gap: 7px;
}
.text-only .exhibit:not(:only-child) .plate {
  padding-top: 52px;
}
.text-only .plate > * {
  white-space: normal;
  overflow-wrap: anywhere;
}
.exhibit {
  display: block;
  width: 100%;
  border: 1px solid var(--line);
  border-radius: clamp(12px, 2cqi, 22px) clamp(12px, 2cqi, 22px) 6px 6px;
  box-shadow:
    0 3px 4px -1px var(--shade),
    var(--shadow);
  background: var(--panel);
  overflow: hidden;
}
.plate {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 3px;
  padding: 10px 7%;
  border-top: 1px solid var(--line);
  background: linear-gradient(180deg, var(--panel), var(--paper));
}
.plate > * {
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}
.plate strong {
  font-size: clamp(14px, 1.5cqi, 16px);
}
.plate span {
  color: var(--muted);
  font-size: 12px;
  min-height: 1.35em;
}
.ledge {
  display: none;
  position: relative;
  flex: 0 0 calc(100% + 2 * var(--gap));
  margin: 6px calc(-1 * var(--gap)) clamp(24px, 3cqi, 38px);
  height: clamp(9px, 1.2cqi, 14px);
  background: linear-gradient(180deg, var(--surface), var(--edge));
  border-radius: 2px 2px 6px 6px;
  box-shadow:
    inset 0 1px 0 #ffffff6b,
    inset 0 -2px 1px #51072b26,
    0 8px 12px -5px var(--shade);
}
.ledge::before {
  content: '';
  position: absolute;
  inset: auto 0 100%;
  height: 14px;
  background: linear-gradient(180deg, var(--edge), var(--surface));
  clip-path: polygon(var(--gap) 0, calc(100% - var(--gap)) 0, 100% 100%, 0 100%);
}
.ledge:last-child {
  display: block;
}
@container (width >= 970px) {
  .ledge:nth-of-type(4n) {
    display: block;
  }
}
@container (630px <= width < 970px) {
  .rows {
    --columns: 3;
  }
  .ledge:nth-of-type(3n) {
    display: block;
  }
}
@container (width < 630px) {
  .rows {
    --columns: 2;
  }
  .ledge:nth-of-type(2n) {
    display: block;
  }
}
@media (hover: hover) {
  .exhibit:hover {
    color: var(--accent);
    border-color: var(--accent);
  }
}
</style>
