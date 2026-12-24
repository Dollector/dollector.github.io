<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { ArrowRight, Bookmark, Check, Copy, Download, Link, Pencil, Share2 } from '@lucide/vue'
import { isList, limitName, nameLength, NAME_LIMIT, saveCode, title, type Save } from '../game/share'
import { sharePath } from '../game/routes'
import { sealSave } from '../game/transfer'
import Modal from './Modal.vue'

const props = defineProps<{
  game: Save
  name?: string
  prediction: boolean
  results: boolean
  imported?: number
}>()
const emit = defineEmits<{ close: []; name: [name: string]; save: [code: string] }>()
const naming = ref(true)
const original = props.name ?? ''
const name = ref(limitName(original))
const shortened = name.value !== original
const count = computed(() => nameLength(name.value))
const mode = computed(() => (props.prediction ? 'Прогноз' : title(props.game)))
const replay = ref(!isList(props.game) && props.results && !!props.game.history.length)
const code = ref('')
const signing = ref(false)
const failure = ref('')
const link = computed(() => new URL(sharePath(code.value), location.origin).href)
const field = ref<HTMLTextAreaElement>()
const copied = ref<'code' | 'link'>()
const manual = ref(false)
const native = typeof navigator.share === 'function'
const note = ref('')
const nameField = ref<HTMLInputElement>()
const copyButton = ref<HTMLButtonElement>()

function updateName(event: Event) {
  if ((event as InputEvent).isComposing) return
  const input = event.target as HTMLInputElement
  const value = input.value
  let limited = limitName(value)
  if (limited !== value) {
    let caret = limited.length
    const suffix = value.slice(input.selectionStart ?? value.length)
    if (suffix && name.value.endsWith(suffix)) {
      const prefix = limitName(value.slice(0, -suffix.length), suffix)
      limited = limitName(prefix + suffix)
      caret = prefix.length
    }
    input.value = limited
    input.setSelectionRange(caret, caret)
  }
  name.value = limited
}

async function prepare() {
  if (signing.value) return
  name.value = limitName(name.value.trim())
  await switchTo(replay.value)
  if (!code.value) return
  emit('name', name.value)
  naming.value = false
  await nextTick()
  copyButton.value?.focus({ preventScroll: true })
}

async function edit() {
  if (signing.value) return
  naming.value = true
  failure.value = ''
  await nextTick()
  nameField.value?.focus()
}

async function switchTo(value: boolean) {
  if (signing.value) return
  signing.value = true
  code.value = ''
  failure.value = ''
  copied.value = undefined
  manual.value = false
  note.value = ''
  try {
    const body = saveCode(props.game, value, props.prediction, name.value)
    code.value = await sealSave(body, value ? props.imported : 0)
    replay.value = value
  } catch {
    failure.value = globalThis.crypto?.subtle
      ? 'Не удалось создать код. Попробуй ещё раз.'
      : 'Для подписи нужен HTTPS или localhost.'
    naming.value = true
  } finally {
    signing.value = false
  }
}
function download() {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([code.value], { type: 'text/plain' }))
  link.download = 'Dollector-' + props.game.mode + '.txt'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
async function copy(kind: 'code' | 'link') {
  const value = kind === 'link' ? link.value : code.value
  try {
    await navigator.clipboard.writeText(value)
    copied.value = kind
    note.value = kind === 'link' ? 'Ссылка скопирована' : 'Код скопирован'
  } catch {
    manual.value = kind === 'link'
    if (field.value) {
      field.value.value = value
      field.value.focus()
      field.value.select()
    }
    note.value = 'Скопируй выделенный текст.'
  }
}
async function share() {
  try {
    await navigator.share({
      title: [mode.value, name.value].filter(Boolean).join(' · '),
      url: link.value,
    })
  } catch (reason) {
    if (!(reason instanceof Error && reason.name === 'AbortError')) await copy('link')
  }
}
</script>
<template>
  <Modal title="Поделиться" @close="emit('close')">
    <section class="code-sheet">
      <h2>Поделиться</h2>
      <form v-if="naming" @submit.prevent="prepare">
        <div class="name-label">
          <label for="save-name">Название сохранения</label>
          <span id="name-count">{{ count }} / {{ NAME_LIMIT }}</span>
        </div>
        <p v-if="shortened" id="previous-name" class="hint">
          Прежнее название «<bdi>{{ original }}</bdi
          >» длиннее лимита. Для нового кода можно изменить сокращённый вариант.
        </p>
        <input
          ref="nameField"
          id="save-name"
          :disabled="signing"
          :value="name"
          type="text"
          :aria-describedby="shortened ? 'name-count previous-name' : 'name-count'"
          @input="updateName"
          @compositionend="updateName"
          autocomplete="off"
          placeholder="Можно оставить пустым"
        />
        <p v-if="failure" class="warn" role="alert">{{ failure }}</p>
        <button class="primary" type="submit" :disabled="signing">Получить код <ArrowRight /></button>
      </form>
      <template v-else>
        <button class="save-label" :disabled="signing" title="Изменить название" @click="edit">
          <span
            >{{ mode
            }}<strong v-if="name">
              · <bdi>{{ name }}</bdi></strong
            ></span
          >
          <Pencil aria-label="Изменить название" />
        </button>
        <div
          v-if="!isList(game) && game.mode !== 'recording' && game.history.length"
          class="switch"
          role="group"
          aria-label="Что отправить"
        >
          <button :disabled="signing" :aria-pressed="!replay" @click="switchTo(false)">Партия</button>
          <button :disabled="signing" :aria-pressed="replay" @click="switchTo(true)">
            {{ prediction ? 'Прогноз' : 'Повтор' }}
          </button>
        </div>
        <p class="hint" v-if="isList(game)">
          Код откроет копию списка. Изменения в ней останутся у получателя.
        </p>
        <p class="hint" v-else-if="game.mode === 'recording'">
          По этому коду можно только посмотреть повтор.
        </p>
        <p class="hint" v-else-if="!replay">
          {{
            game.mode === 'cases'
              ? 'Те же линейки и шкатулки с первого открытия.'
              : 'Та же подборка с первого раунда. Твои ответы останутся в секрете.'
          }}
        </p>
        <p class="hint" v-else-if="prediction">
          После каждого раунда другой игрок увидит, какие куклы совпали с твоим прогнозом.
        </p>
        <p class="hint" v-else>
          В коде есть все завершённые раунды. Можно посмотреть их или сыграть с начала и сравнить
          результаты.
        </p>
        <textarea
          class="token"
          ref="field"
          readonly
          :rows="code.length > 50 ? 4 : 2"
          aria-label="Код или ссылка"
          :value="manual ? link : code"
          @click="field?.select()"
        />
        <button ref="copyButton" class="primary" :disabled="!code" @click="copy('code')">
          <Check v-if="copied === 'code'" /><Copy v-else />Скопировать код
        </button>
        <button v-if="link.length <= 7400" class="secondary" :disabled="!code" @click="copy('link')">
          <Check v-if="copied === 'link'" /><Link v-else />Скопировать ссылку
        </button>
        <button v-if="code.length > 1600" class="secondary" @click="download">
          <Download />Скачать файл
        </button>
        <button
          v-if="game.mode !== 'wishlist'"
          class="secondary"
          :disabled="!code"
          @click="emit('save', code)"
        >
          <Bookmark />Сохранить в профиль
        </button>
        <button v-if="native && link.length <= 7400" class="link" :disabled="!code" @click="share">
          <Share2 />Поделиться
        </button>
        <span class="feedback" role="status">{{ note }}</span>
      </template>
    </section>
  </Modal>
</template>

<style scoped>
.name-label {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
}
#name-count {
  color: var(--muted);
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
#previous-name,
.name-label label {
  overflow-wrap: anywhere;
}
.code-sheet label {
  font-size: 15px;
  font-weight: 700;
}
#save-name {
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 13px 15px;
  width: 100%;
  font-size: 16px;
}
.save-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  text-align: left;
  gap: 12px;
  overflow-wrap: anywhere;
  color: var(--muted);
  font-weight: 650;
  min-height: 36px;
}
.save-label svg,
.save-label strong {
  color: var(--accent);
}
.save-label svg {
  width: 17px;
  flex-shrink: 0;
}
.switch {
  display: grid;
  grid-template-columns: 1fr 1fr;
  border: 1px solid var(--line);
  padding: 4px;
  border-radius: 24px;
}
.switch button {
  padding: 10px 6px;
  font-size: 14px;
  font-weight: 750;
  border-radius: 22px;
}
.switch button[aria-pressed='true'] {
  color: var(--accent);
  background: var(--soft);
}
.feedback {
  min-height: 1.3em;
  font-size: 14px;
  color: var(--accent);
  text-align: center;
}
</style>
