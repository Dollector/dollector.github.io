<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { Download } from '@lucide/vue'
import { bracketImage, bracketLayout } from '../game/bracketImage'
import { bracketPhotos } from '../game/bracketPhotos'
import { canSavePng, saveBracket } from '../game/bracketExport'
import { caption, cards } from '../game/deck'
import type { Game } from '../game/engine'
import BracketView from './BracketView.vue'
import Modal from './Modal.vue'

const props = defineProps<{ game: Game }>()
const expanded = ref(false)
const choosing = ref(false)
const source = ref('')
const saving = ref<'png' | 'svg' | null>(null)
const message = ref('')
const chart = shallowRef<ReturnType<typeof bracketImage>>()
const frame = computed(() => chart.value ?? bracketLayout(props.game))
const png = computed(() => canSavePng(frame.value.width, frame.value.height))
const loaded = ref(0)
const missing = ref(0)
const attempt = ref(0)

watch(
  [() => props.game, attempt],
  async ([game], _, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => {
      controller.abort()
      if (source.value) URL.revokeObjectURL(source.value)
    })
    source.value = ''
    chart.value = undefined
    loaded.value = 0
    missing.value = 0
    choosing.value = false
    expanded.value = false
    const photos = await bracketPhotos(game.pool, controller.signal, () => loaded.value++)
    if (controller.signal.aborted) return
    missing.value = game.pool.length - photos.size
    chart.value = bracketImage(game, (id) => {
      const item = cards[id]!
      return {
        name: item.name,
        caption: caption(item),
        color: item.color,
        group: item.characters.length > 1,
        photo: photos.get(id),
      }
    })
    source.value = URL.createObjectURL(
      new Blob([chart.value.svg], { type: 'image/svg+xml;charset=utf-8' }),
    )
  },
  { immediate: true },
)

function chooseFormat() {
  message.value = ''
  choosing.value = true
}

async function save(format: 'png' | 'svg') {
  if (saving.value || !chart.value) return
  message.value = ''
  saving.value = format
  const { svg, width, height } = chart.value
  try {
    await saveBracket(svg, width, height, format)
    choosing.value = false
  } catch {
    message.value =
      format === 'png'
        ? 'Не удалось сохранить PNG. Попробуй SVG.'
        : 'Не удалось сохранить сетку. Попробуй ещё раз.'
  } finally {
    saving.value = null
  }
}
</script>

<template>
  <section class="cup-bracket" aria-label="Итоги чемпионата">
    <BracketView :chart="frame" :source="source" @expand="expanded = true">
      <template #loading>Загрузка фото · {{ loaded }} из {{ game.pool.length }}</template>
      <button
        class="primary download"
        aria-haspopup="dialog"
        :disabled="!source || !!saving"
        @click="chooseFormat"
      >
        <Download aria-hidden="true" />Сохранить
      </button>
    </BracketView>
    <p v-if="missing" class="hint" role="status">
      Не удалось загрузить {{ missing }} из {{ game.pool.length }} фото. На их месте видны инициалы.
      <button class="retry" @click="attempt++">Повторить загрузку</button>
    </p>
    <Modal v-if="choosing" title="Сохранить сетку" @close="choosing = false">
      <div class="formats">
        <h2>Сохранить сетку</h2>
        <p v-if="!png" class="hint">Для такой большой сетки доступен только SVG.</p>
        <button v-if="png" class="format" :disabled="!!saving" @click="save('png')">
          <strong>PNG</strong>
          <span class="hint">Для галереи и переписки</span>
          <Download aria-hidden="true" />
        </button>
        <button class="format" :disabled="!!saving" @click="save('svg')">
          <strong>SVG</strong>
          <span class="hint">Для печати и увеличения без потери чёткости</span>
          <Download aria-hidden="true" />
        </button>
        <p v-if="saving" class="hint" role="status">Подготовка файла…</p>
        <p v-if="message" class="warn" role="alert">{{ message }}</p>
      </div>
    </Modal>
    <Modal v-if="expanded" fullscreen title="Турнирная сетка" @close="expanded = false">
      <BracketView large :chart="frame" :source="source" />
    </Modal>
  </section>
</template>

<style scoped>
.cup-bracket {
  width: 100%;
  min-width: 0;
}
.download {
  padding: 10px clamp(12px, 4vw, 18px);
  min-height: 44px;
  font-size: 14px;
}
.download svg {
  width: 17px;
}
.retry {
  text-decoration: underline;
  color: var(--accent);
}
.formats {
  display: grid;
  gap: 12px;
  padding: clamp(18px, 5vw, 32px);
  text-align: left;
  overflow-wrap: anywhere;
}
.formats h2 {
  margin: 0 42px 12px 0;
  font-size: clamp(24px, 6vw, 34px);
}
.format {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 4px 12px;
  padding: 15px 18px;
  border: 1px solid var(--line);
  border-radius: 16px;
  text-align: left;
}
.format svg {
  grid-area: 1 / 2 / span 2;
  align-self: center;
  color: var(--accent);
}
.format:focus-visible {
  background: var(--soft);
}
@media (hover: hover) {
  .format:enabled:hover {
    background: var(--soft);
    border-color: var(--accent);
  }
}
</style>
