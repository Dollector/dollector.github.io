<script setup lang="ts">
import { computed, ref } from 'vue'
import { Plus, Trash2 } from '@lucide/vue'
import type { DollList } from '../game/lists'
import { title } from '../game/share'
import { countText } from '../reference/search'
import CatalogPicker from './CatalogPicker.vue'
import ModeCover from './ModeCover.vue'
import Modal from './Modal.vue'
import TierBoard from './TierBoard.vue'

const emptyCover = ['HYV93', 'HGY91', 'JHK54']
const props = defineProps<{ list: DollList; name?: string }>()
const emit = defineEmits<{ update: [list: DollList]; detail: [id: string] }>()
const picking = ref(!props.list.items.length && !props.name)
const clearing = ref(false)
const ids = computed(() => props.list.items.map((item) => item.id))

function update(items: DollList['items']) {
  emit('update', { mode: 'tier', items })
}
function select(selected: string[]) {
  picking.value = false
  if (!selected.length && ids.value.length) {
    clearing.value = true
    return
  }
  const previous = new Map(props.list.items.map((item) => [item.id, item]))
  update(selected.map((id) => previous.get(id) ?? { id, rank: null }))
}
function clear() {
  clearing.value = false
  update([])
}
</script>
<template>
  <section class="list-editor" :class="{ empty: !ids.length }">
    <header>
      <ModeCover v-if="!ids.length" kind="tier" :photos="emptyCover" />
      <div class="list-title">
        <h1>
          {{ title(list) }}<bdi v-if="name"> · {{ name }}</bdi>
        </h1>
        <p v-if="ids.length" class="hint">{{ countText(ids.length) }}</p>
        <p v-else class="hint">Выбери кукол в каталоге и расставь их по рангам от SSS до F.</p>
      </div>
      <div class="row list-actions">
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
    <TierBoard v-if="ids.length" :items="list.items" @update="update" @detail="emit('detail', $event)" />
    <CatalogPicker
      v-if="picking"
      :selected="ids"
      title="Куклы для тир-листа"
      allow-random
      @apply="select"
      @close="picking = false"
      @detail="emit('detail', $event)"
    />
    <Modal v-if="clearing" title="Очистить список?" @close="clearing = false">
      <div class="notice">
        <h2>Очистить список?</h2>
        <p>Из тир-листа будут удалены все куклы и их ранги.</p>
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
}
</style>
