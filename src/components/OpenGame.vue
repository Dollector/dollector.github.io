<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { ArrowRight, ArrowLeftRight, Play, RotateCcw, StepForward } from '@lucide/vue'
import {
  compatible,
  editionId,
  isList,
  readSave,
  title,
  type SharedSave,
  type Party,
} from '../game/share'
import { MAX_OPENINGS } from '../game/cases'
import { countText } from '../reference/search'
import Modal from './Modal.vue'

const props = defineProps<{
  initial?: string
  compare?: Party
  sessions: Partial<Record<Party['mode'], Party>>
}>()
const emit = defineEmits<{
  close: []
  edition: [id: string]
  start: [challenge: SharedSave, resume: boolean]
  watch: [game: Party, other?: Party, name?: string, otherName?: string]
}>()

const text = ref('')
const error = ref('')
const incoming = shallowRef<SharedSave>()
const party = computed(() => {
  const game = incoming.value?.game
  return game && !isList(game) ? game : undefined
})
const last = computed(() => party.value && props.sessions[party.value.mode])
const canCompare = computed(
  () => last.value?.history.length && party.value?.history.length && compatible(last.value, party.value),
)
const canResume = computed(() => {
  const g = party.value
  if (!g || !g.history.length || incoming.value?.prediction) return false
  if (g.mode === 'cases') return g.history.length < MAX_OPENINGS
  return g.mode !== 'recording' && !!g.current
})
const titleText = computed(() =>
  props.compare ? 'Сравнить результаты' : incoming.value ? title(incoming.value.game) : 'Ввести код',
)
function check(value: string) {
  error.value = ''
  try {
    const id = !props.compare && editionId(value)
    if (id) {
      emit('edition', id)
      return
    }
    const challenge = readSave(value)
    if (props.compare) {
      if (isList(challenge.game)) {
        error.value = 'Это список кукол. Для сравнения нужен код повтора.'
        return
      }
      if (!challenge.game.history.length) {
        error.value = 'Это код партии. Для сравнения нужен код повтора с ответами.'
        return
      }
      if (!compatible(props.compare, challenge.game)) {
        error.value = 'Это другая партия. Попроси повтор игры с той же начальной расстановкой.'
        return
      }
      emit('watch', props.compare, challenge.game, undefined, challenge.name)
    } else incoming.value = challenge
  } catch {
    error.value = 'Код не распознан. Проверь, что он скопирован целиком.'
  }
}
if (props.initial) check(props.initial)
</script>
<template>
  <Modal :title="titleText" @close="emit('close')">
    <section class="code-sheet">
      <h2>
        {{ titleText
        }}<span v-if="incoming?.name">
          · <bdi>{{ incoming.name }}</bdi></span
        >
      </h2>
      <template v-if="incoming && isList(incoming.game)">
        <p class="hint">{{ countText(incoming.game.items.length) }}</p>
        <button class="primary" @click="emit('start', incoming, false)">
          {{ incoming.game.mode === 'wishlist' ? 'Открыть вишлист' : 'Открыть тир-лист' }}<ArrowRight />
        </button>
      </template>
      <template v-else-if="incoming && party">
        <p class="hint">
          <template v-if="party.mode !== 'cases'">{{ countText(party.pool.length) }} · </template>
          <template v-if="incoming.prediction">Прогноз</template>
          <template v-else-if="party.history.length"
            >{{ party.mode === 'cases' ? 'Открытий' : 'Сыграно раундов' }} ·
            {{ party.history.length }}</template
          >
          <template v-else>Новая партия</template>
        </p>
        <button
          v-if="party.mode !== 'recording'"
          class="primary"
          @click="emit('start', incoming, false)"
        >
          <Play />{{ party.history.length ? 'Сыграть и сравнить' : 'Начать игру' }}
        </button>
        <button
          v-if="party.history.length"
          :class="party.mode === 'recording' ? 'primary' : 'secondary'"
          @click="emit('watch', party, undefined, incoming.name)"
        >
          <RotateCcw />Посмотреть повтор
        </button>
        <button
          v-if="canCompare && last"
          class="secondary"
          @click="emit('watch', last, party, undefined, incoming.name)"
        >
          <ArrowLeftRight />Сравнить с моей партией
        </button>
        <button v-if="canResume" class="link" @click="emit('start', incoming, true)">
          <StepForward />Продолжить отсюда
        </button>
      </template>
      <form v-else @submit.prevent="check(text)">
        <label for="game-code" class="hint">{{
          compare
            ? 'Вставь код повтора или ссылку другого игрока.'
            : 'Вставь ссылку или код игры, списка, повтора или выпуска.'
        }}</label>
        <textarea
          id="game-code"
          class="token"
          v-model="text"
          rows="3"
          maxlength="32000"
          placeholder="DL-…"
          autocomplete="off"
          spellcheck="false"
          autocapitalize="off"
          @input="error = ''"
          @keydown.enter.exact.prevent="check(text)"
        />
        <p v-if="error" class="warn" role="alert">{{ error }}</p>
        <button type="submit" class="primary" :disabled="!text.trim()">
          {{ compare ? 'Сравнить' : 'Открыть' }}<ArrowRight />
        </button>
      </form>
    </section>
  </Modal>
</template>

<style scoped>
h2 {
  overflow-wrap: anywhere;
}
h2 span {
  color: var(--accent);
}
</style>
