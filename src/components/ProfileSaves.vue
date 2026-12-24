<script setup lang="ts">
import { MAX_TRANSFER_LENGTH } from '../game/codes'
import { computed, ref, watch } from 'vue'
import { ChevronRight, Plus, Trash2 } from '@lucide/vue'
import { isList, readSave, title } from '../game/share'
import { openTransfer, storedBody, alreadySaved } from '../game/transfer'
import { maxSaves } from '../profile/model'
import { countText } from '../reference/search'
import Modal from './Modal.vue'

const props = defineProps<{ codes: string[]; editable: boolean; busy: boolean }>()
const emit = defineEmits<{ update: [codes: string[]]; open: [code: string] }>()
const adding = ref(false)
const checking = ref(false)
const input = ref('')
const error = ref('')
const removing = ref<{ code: string; label: string }>()
const full = computed(() => props.codes.length >= maxSaves)
const saves = computed(() =>
  props.codes.map((code) => {
    const { game, name, prediction } = readSave(storedBody(code))
    const mode = title(game)
    const info = []
    if (name && name !== mode) info.push(mode)
    if (isList(game)) info.push(countText(game.items.length))
    else {
      if (prediction) info.push('Прогноз')
      else if (game.mode !== 'recording') info.push(game.history.length ? 'Повтор' : 'Новая партия')
      if (game.mode !== 'cases') info.push(countText(game.pool.length))
      else if (game.history.length) info.push('Открытий ' + game.history.length)
    }
    return { code, label: name || mode, info: info.join(' · ') }
  }),
)

watch(() => props.editable, close)

function close() {
  adding.value = false
  removing.value = undefined
  input.value = ''
  error.value = ''
}

async function add() {
  if (!props.editable || props.busy || full.value || checking.value) return
  checking.value = true
  let code: string
  try {
    const result = await openTransfer(input.value)
    if (!adding.value || !props.editable || props.busy || full.value) return
    if (result.save.game.mode === 'wishlist') {
      error.value = 'Это код вишлиста. Открой его через «Ввести код».'
      return
    }
    code = result.code
  } catch {
    error.value = 'Проверь код игры, повтора или тир-листа.'
    return
  } finally {
    checking.value = false
  }
  if (alreadySaved(props.codes, code)) {
    error.value = 'Это сохранение уже есть в профиле.'
    return
  }
  emit('update', [code, ...props.codes])
  close()
}

function remove() {
  if (!props.editable || props.busy || !removing.value) return
  emit(
    'update',
    props.codes.filter((code) => code !== removing.value?.code),
  )
  close()
}
</script>

<template>
  <div v-if="editable || !codes.length" class="row manage" :class="{ empty: !codes.length }">
    <p v-if="!codes.length" class="hint">Пока нет сохранений.</p>
    <p v-else-if="full" class="hint">
      В профиле уже {{ maxSaves }} сохранений. Удали одно, чтобы добавить новое.
    </p>
    <button
      v-if="editable && !full"
      class="primary"
      :disabled="busy"
      aria-haspopup="dialog"
      @click="adding = true"
    >
      <Plus /> Добавить по коду
    </button>
  </div>
  <ul v-if="codes.length">
    <li v-for="save in saves" :key="save.code">
      <button class="open" :disabled="busy" @click="emit('open', save.code)">
        <span>
          <strong
            ><bdi>{{ save.label }}</bdi></strong
          >
          <span class="hint">{{ save.info }}</span>
        </span>
        <ChevronRight />
      </button>
      <button
        v-if="editable"
        class="circle"
        title="Удалить из профиля"
        :aria-label="'Удалить из профиля · ' + save.label"
        :disabled="busy"
        aria-haspopup="dialog"
        @click="removing = save"
      >
        <Trash2 />
      </button>
    </li>
  </ul>
  <Modal v-if="adding && editable" title="Добавить по коду" @close="close">
    <form class="code-sheet" @submit.prevent="add">
      <h2>Добавить по коду</h2>
      <label for="save-code">Код или ссылка на игру, повтор или тир-лист</label>
      <textarea
        id="save-code"
        :disabled="checking"
        v-model="input"
        class="token"
        rows="3"
        :maxlength="MAX_TRANSFER_LENGTH"
        autocapitalize="off"
        autocomplete="off"
        spellcheck="false"
        :aria-invalid="!!error"
        @input="error = ''"
        @keydown.enter.exact.prevent="add"
      ></textarea>
      <p v-if="error" class="warn" role="alert">{{ error }}</p>
      <button class="primary" :disabled="checking || busy || full || !input.trim()">Добавить</button>
    </form>
  </Modal>
  <Modal v-if="removing && editable" title="Удалить сохранение?" @close="close">
    <div class="notice">
      <h2>Удалить сохранение?</h2>
      <p>
        <bdi>{{ removing.label }}</bdi>
      </p>
      <div class="row">
        <button class="secondary" @click="close">Отмена</button>
        <button class="primary" :disabled="busy" @click="remove">Удалить</button>
      </div>
    </div>
  </Modal>
</template>

<style scoped>
.manage {
  justify-content: flex-end;
  margin-block: 20px;
}
.empty {
  flex-direction: column;
  text-align: center;
  gap: 18px;
  padding-block: clamp(12px, 3cqi, 36px);
}
ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
  gap: 12px;
  list-style: none;
  margin-top: 20px;
  padding: 0;
}
li {
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 18px;
  padding-right: 12px;
}
.open {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 15px 0 15px 16px;
  text-align: left;
  border-radius: inherit;
}
.open span {
  display: grid;
  gap: 3px;
}
.open,
.notice p {
  overflow-wrap: anywhere;
}
.open svg {
  color: var(--accent);
}
.circle {
  color: var(--muted);
}
.circle svg {
  width: 17px;
}
@media (hover: hover) {
  .open:hover {
    color: var(--accent);
  }
}
</style>
