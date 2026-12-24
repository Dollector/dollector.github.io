<script setup lang="ts">
import { MAX_TRANSFER_LENGTH } from '../game/codes'
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import { ArrowRight, ArrowLeftRight, Play, RotateCcw, StepForward, FileUp } from '@lucide/vue'
import { maxProfileLength, profileInput, readProfile, type Snapshot } from '../profile/code'
import { compatible, editionId, isList, title, type SharedSave, type Party } from '../game/share'
import { openTransfer, type Transfer } from '../game/transfer'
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
  profile: [snapshot: Snapshot]
  start: [challenge: SharedSave, resume: boolean, imported: number]
  watch: [game: Party, other?: Party, name?: string, otherName?: string, imported?: number]
}>()

const text = ref('')
const file = ref<HTMLInputElement>()
const busy = ref(false)
let disposed = false
onBeforeUnmount(() => {
  disposed = true
})
async function openFile() {
  const source = file.value?.files?.[0]
  if (!source || busy.value) return
  file.value!.value = ''
  if (source.size > maxProfileLength + 1024) {
    error.value = 'Файл слишком большой.'
    return
  }
  try {
    busy.value = true
    text.value = (await source.text()).trim()
  } catch {
    error.value = 'Не удалось прочитать файл.'
    return
  } finally {
    busy.value = false
  }
  if (!disposed) await check(text.value)
}
const error = ref('')
const transfer = shallowRef<Transfer>()
const incoming = computed(() => transfer.value?.save)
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
async function check(value: string) {
  if (busy.value) return
  error.value = ''
  try {
    if (value.length > maxProfileLength + 1024) throw new RangeError()
    const profile = !props.compare && profileInput(value)
    if (profile) {
      busy.value = true
      const verified = await readProfile(profile)
      if (!disposed) emit('profile', verified)
      return
    }
    const id = !props.compare && editionId(value)
    if (id) {
      emit('edition', id)
      return
    }
    busy.value = true
    const result = await openTransfer(value)
    if (disposed) return
    const challenge = result.save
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
    } else transfer.value = result
  } catch {
    error.value =
      busy.value && !globalThis.crypto?.subtle
        ? 'Для проверки подписи нужен HTTPS или localhost.'
        : 'Код не распознан. Проверь, что он скопирован целиком.'
  } finally {
    busy.value = false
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
      <p v-if="transfer" class="hint provenance">
        <template v-if="transfer.source === 'legacy'">Старый код без подписи</template>
        <template v-else-if="transfer.source === 'local'">
          Код подписан в этом браузере<template v-if="transfer.imported">
            · Из кода {{ transfer.imported }} из {{ party?.history.length }}</template
          >
        </template>
        <template v-else>Код из другого браузера</template>
        <span v-if="transfer.signer" :title="transfer.signer">
          · {{ transfer.signer.slice(0, 12) }}</span
        >
      </p>
      <template v-if="incoming && isList(incoming.game)">
        <p class="hint">{{ countText(incoming.game.items.length) }}</p>
        <button class="primary" @click="emit('start', incoming, false, 0)">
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
          @click="emit('start', incoming, false, 0)"
        >
          <Play />{{ party.history.length ? 'Сыграть и сравнить' : 'Начать игру' }}
        </button>
        <button
          v-if="party.history.length"
          :class="party.mode === 'recording' ? 'primary' : 'secondary'"
          @click="emit('watch', party, undefined, incoming.name, undefined, transfer?.imported)"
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
        <button
          v-if="canResume"
          class="link"
          @click="emit('start', incoming, true, transfer?.imported ?? 0)"
        >
          <StepForward />Продолжить отсюда
        </button>
      </template>
      <form v-else @submit.prevent="check(text)">
        <label for="game-code" class="hint">{{
          compare
            ? 'Вставь код повтора или ссылку другого игрока.'
            : 'Вставь ссылку или код профиля, игры, списка, повтора или выпуска.'
        }}</label>
        <textarea
          id="game-code"
          class="token"
          v-model="text"
          rows="3"
          :maxlength="compare ? MAX_TRANSFER_LENGTH : maxProfileLength + 1024"
          :disabled="busy"
          placeholder="DL-…"
          autocomplete="off"
          spellcheck="false"
          autocapitalize="off"
          @input="error = ''"
          @keydown.enter.exact.prevent="check(text)"
        />
        <p v-if="error" class="warn" role="alert">{{ error }}</p>
        <button type="submit" class="primary" :disabled="busy || !text.trim()">
          {{ busy ? 'Проверяем…' : compare ? 'Сравнить' : 'Открыть' }}<ArrowRight />
        </button>
        <template v-if="!compare">
          <input ref="file" type="file" hidden accept=".txt,text/plain" @change="openFile" />
          <button type="button" class="secondary" :disabled="busy" @click="file?.click()">
            <FileUp />Открыть из файла
          </button>
        </template>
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
