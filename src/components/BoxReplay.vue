<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight, Play, Pause } from '@lucide/vue'
import { cases, CASE_VERSION, type BoxGame } from '../game/cases'
import { cards, caption, tiers } from '../game/deck'
import Art from './Art.vue'

const props = defineProps<{ game: BoxGame; other?: BoxGame; imported?: number }>()
const emit = defineEmits<{ detail: [id: string] }>()
const index = ref(0)
const fromCode = computed(() => index.value < (props.imported ?? 0))
const playing = ref(false)
const length = computed(() => Math.max(props.game.history.length, props.other?.history.length ?? 0))
const results = computed(() =>
  [props.game, ...(props.other ? [props.other] : [])].map((g) => g.history[index.value]),
)
const common = computed(
  () => props.game.history.filter((item, i) => item.id === props.other?.history[i]?.id).length,
)
function seek(position: number) {
  playing.value = false
  index.value = position
}
function details(id: string) {
  playing.value = false
  emit('detail', id)
}
function toggle() {
  if (index.value === length.value - 1) index.value = 0
  playing.value = !playing.value
}
watch(
  () => [props.game, props.other],
  () => seek(0),
)
watch(playing, (active, _, cleanup) => {
  if (!active) return
  const timer = setInterval(() => {
    if (document.hidden || document.querySelector('dialog[open]')) return
    if (++index.value >= length.value - 1) playing.value = false
  }, 3000)
  cleanup(() => clearInterval(timer))
})
</script>
<template>
  <section class="draws">
    <h1>{{ other ? 'Сравнение открытий' : 'История открытий' }}</h1>
    <p v-if="game.version !== CASE_VERSION" class="hint">Редкость указана по правилам на момент игры.</p>
    <p v-if="other" class="hint">
      Одинаковых выпусков на одном ходу · {{ common }} из
      {{ Math.min(game.history.length, other.history.length) }}
    </p>
    <div v-if="length > 1" class="controls">
      <button class="circle" aria-label="Назад" :disabled="!index" @click="seek(index - 1)">
        <ChevronLeft />
      </button>
      <button class="circle" :aria-label="playing ? 'Пауза' : 'Воспроизвести'" @click="toggle">
        <Pause v-if="playing" /><Play v-else />
      </button>
      <button
        class="circle"
        aria-label="Вперёд"
        :disabled="index >= length - 1"
        @click="seek(index + 1)"
      >
        <ChevronRight />
      </button>
      <span>{{ index + 1 }} из {{ length }}</span>
      <input
        type="range"
        min="0"
        :max="length - 1"
        :value="index"
        aria-label="Номер открытия"
        @input="seek(($event.target as HTMLInputElement).valueAsNumber)"
      />
    </div>
    <div class="presents">
      <div v-for="(record, i) in results" :key="i">
        <p v-if="other" class="eyebrow">
          {{ i ? 'Другой игрок' : fromCode ? 'Из кода' : 'Твоё открытие' }}
        </p>
        <button v-if="record" @click="details(record.id)">
          <Art :id="record.id" priority large />
          <b>{{ cards[record.id]!.name }}</b>
          <small>{{ caption(cards[record.id]!) }}</small>
          <span
            >{{ cases[record.box]!.name }} · {{ tiers[record.tier]
            }}<template v-if="!other && fromCode"> · Из кода</template></span
          >
        </button>
        <p v-else class="hint">Нет открытия</p>
      </div>
    </div>
  </section>
</template>
<style scoped>
.draws {
  text-align: center;
  margin-bottom: 40px;
}
.controls,
.presents {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin: 20px auto;
}
.controls {
  flex-wrap: wrap;
  font-size: 14px;
  font-weight: 700;
}
.controls input {
  accent-color: var(--accent);
  width: min(90%, 310px);
}
.presents {
  align-items: flex-start;
}
.presents > div {
  flex: 0 1 404px;
  min-width: 0;
}
.presents button {
  display: grid;
  gap: 7px;
  overflow-wrap: anywhere;
  width: 100%;
  margin-top: 8px;
}
.presents button span {
  font-size: 13px;
  font-weight: 800;
  color: var(--accent);
}
.art {
  border-radius: 16px;
  border: 1px solid var(--line);
}
</style>
