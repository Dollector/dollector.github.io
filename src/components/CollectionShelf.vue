<script setup lang="ts">
import { ref, watch } from 'vue'
import { Heart } from '@lucide/vue'
import { caption, cards } from '../game/deck'
import Art from './Art.vue'

const props = defineProps<{ ids: string[]; wishlist?: boolean }>()
const emit = defineEmits<{ detail: [id: string]; remove: [id: string] }>()
const page = 24
const limit = ref(page)
watch(
  () => props.ids,
  (ids) => {
    if (!props.wishlist || ids.length <= page) limit.value = page
  },
)
</script>

<template>
  <div v-if="ids.length" class="shelf" :style="{ '--size': ids.length }">
    <div class="rows">
      <template v-for="id in ids.slice(0, limit)" :key="id">
        <article class="slot">
          <button
            type="button"
            class="exhibit"
            :title="cards[id]!.name + ' · ' + caption(cards[id]!)"
            @click="emit('detail', id)"
          >
            <Art :id="id" aria-hidden="true" />
            <span class="plate">
              <strong>{{ cards[id]!.name }}</strong>
              <span>{{ caption(cards[id]!) }}</span>
            </span>
          </button>
          <button
            v-if="wishlist"
            class="circle unfavorite"
            :aria-label="'Убрать из вишлиста · ' + cards[id]!.name + ', ' + caption(cards[id]!)"
            title="Убрать из вишлиста"
            @click="emit('remove', id)"
          >
            <Heart fill="currentColor" />
          </button>
        </article>
        <div class="ledge" aria-hidden="true"></div>
      </template>
    </div>
    <button v-if="limit < ids.length" type="button" class="secondary" @click="limit += page">
      Показать ещё · {{ Math.min(page, ids.length - limit) }}
    </button>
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
  --gap: clamp(10px, 1.65cqi, 22px);
  --columns: 4;
  --slots: min(var(--size), var(--columns));
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  column-gap: var(--gap);
  padding-inline: var(--gap);
}
.slot {
  position: relative;
  z-index: 1;
  flex: 0 0 calc((100% + var(--gap)) / var(--slots) - var(--gap) - 0.1px);
  min-width: 0;
  max-width: 312px;
}
.unfavorite {
  position: absolute;
  top: 7px;
  right: 7px;
  width: clamp(32px, 5cqi, 38px);
  color: var(--accent);
  box-shadow: var(--shadow);
}
.unfavorite svg {
  width: 18px;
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
