<script setup lang="ts">
import type { Opening } from '../game/cases'
import { tierColors } from '../game/caseReel'
import ReferenceImage from '../reference/ReferenceImage.vue'
import { caption, cards, tiers } from '../game/deck'
import Spark from './Spark.vue'

const props = defineProps<{ rewards: Opening[] }>()
const emit = defineEmits<{ detail: [id: string] }>()
const rows = props.rewards.length > 4 ? 2 : 1
const columns = Math.ceil(props.rewards.length / rows)
</script>

<template>
  <div class="results" :style="{ '--columns': columns, '--rows': rows }">
    <button
      v-for="({ id, tier }, i) in rewards"
      :key="i"
      class="drop"
      :style="{ '--gem': tierColors[tier], '--index': i }"
      @click="emit('detail', id)"
    >
      <span class="photo">
        <Spark />
        <ReferenceImage :id portrait priority />
      </span>
      <b><Spark />{{ tiers[tier] }}</b>
      <strong>{{ cards[id]!.name }}</strong>
      <small>{{ caption(cards[id]!) }}</small>
    </button>
  </div>
</template>

<style scoped>
.results {
  position: absolute;
  inset: 0;
  container-type: size;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-content: safe center;
  gap: 12px;
  padding: 8px clamp(10px, 2vw, 24px);
  overflow: hidden auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--line) transparent;
}
.drop {
  --count: var(--columns);
  width: calc((100% + 12px) / var(--count) - 12px);
  max-width: 290px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  border-radius: 16px;
  font-size: clamp(14px, 1.4vw, 17px);
  overflow-wrap: anywhere;
  animation: show 0.35s calc(var(--index) * 28ms) var(--ease) both;
}
.photo {
  position: relative;
  width: min(100%, clamp(100px, 100cqh / var(--rows) - 116px, 206px));
  aspect-ratio: 1;
  overflow: hidden;
  border: 2px solid color-mix(in srgb, var(--gem) 78%, var(--panel));
  border-radius: 16px;
  background: white;
  box-shadow: 0 5px 16px color-mix(in srgb, var(--gem) 16%, transparent);
  margin-bottom: 5px;
}
.photo svg {
  position: absolute;
  inset: 36%;
  width: 28%;
  color: color-mix(in srgb, var(--gem) 36%, white);
}
.photo :deep(.picture) {
  position: absolute;
  inset: 0;
}
.photo :deep(.picture.loaded) {
  background: white;
}
.photo :deep(img) {
  transition: transform 0.35s var(--ease);
}
@media (hover: hover) {
  .drop:hover :deep(img) {
    transform: scale(1.05);
  }
}
.drop b {
  display: flex;
  gap: 5px;
  align-items: center;
  font-size: 0.76rem;
  color: color-mix(in srgb, var(--gem) 50%, var(--ink));
}
.drop b svg {
  width: 12px;
  color: var(--gem);
}
.drop strong,
.drop small {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
.drop small {
  font-size: 0.76rem;
  color: var(--muted);
}
@container (width < 760px) {
  .drop {
    --count: min(3, var(--columns));
  }
}
@container (width < 490px) {
  .drop {
    --count: 2;
  }
}
@keyframes show {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.95);
  }
}
</style>
