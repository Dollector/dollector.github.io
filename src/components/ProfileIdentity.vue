<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Check, Pencil, Search } from '@lucide/vue'
import { caption } from '../game/deck'
import ReferenceImage from '../reference/ReferenceImage.vue'
import { nameIssue, sections, type ProfileData } from '../profile/model'
import { useCatalog } from '../reference/catalog'
import { hasPhoto } from '../reference/collections'
import ProfilePassword from './ProfilePassword.vue'
import Modal from './Modal.vue'
import ProfileAvatar, { profileThemes } from './ProfileAvatar.vue'

const props = defineProps<{ initial?: ProfileData; busy: boolean; error: string }>()
const emit = defineEmits<{ save: [data: ProfileData, password: string]; cancel: [] }>()
const labels = {
  owned: 'Моя коллекция',
  wishlist: 'Вишлист',
  favorites: 'Избранное',
  saves: 'Сохранённые игры',
}
const name = ref(props.initial?.name ?? '')
const avatar = ref(props.initial?.avatar && hasPhoto(props.initial.avatar) ? props.initial.avatar : '')
const theme = ref(props.initial?.theme ?? 0)
const hidden = props.initial?.hidden ?? ['saves']
const shownSections = ref(sections.filter((id) => !hidden.includes(id)))
const credentials = ref<InstanceType<typeof ProfilePassword>>()
const count = computed(() => [...name.value.trim()].length)
const submitted = ref(false)
const nameField = ref<HTMLInputElement>()
const nameError = computed(() => nameIssue(name.value.trim()))

function save() {
  if (props.busy) return
  submitted.value = true
  if (nameError.value) return nameField.value?.focus()
  const password = props.initial ? '' : credentials.value?.validate()
  if (password === undefined) return
  emit(
    'save',
    {
      ...(props.initial ?? { owned: [], wishlist: [], characters: [], lines: [], saves: [] }),
      name: name.value.trim(),
      theme: theme.value,
      avatar: avatar.value,
      hidden: sections.filter((id) => !shownSections.value.includes(id)),
    },
    password,
  )
}

const { query, shown: matches } = useCatalog(true)
const shown = computed(() => matches.value.filter(({ id }) => hasPhoto(id)))
const choosing = ref(false)
const batch = 36
const limit = ref(batch)
const grid = ref<HTMLElement>()
watch(query, () => {
  limit.value = batch
  grid.value?.scrollTo(0, 0)
})
function choose(id: string) {
  avatar.value = id
  choosing.value = false
}
</script>

<template>
  <form class="editor" :aria-busy="busy" novalidate @submit.prevent="save">
    <h2>{{ initial ? 'Настройки профиля' : 'Создать профиль' }}</h2>
    <div class="appearance">
      <button
        type="button"
        class="photo"
        aria-label="Выбрать аватар"
        aria-haspopup="dialog"
        :disabled="busy"
        @click="choosing = true"
      >
        <ProfileAvatar :name :avatar :theme />
        <span class="pencil"><Pencil /></span>
      </button>
      <div>
        <p class="hint">Цвет профиля</p>
        <div class="swatches" role="radiogroup" aria-label="Цвет профиля">
          <label
            v-for="({ color, name: label }, index) in profileThemes"
            :key="color"
            :style="{ '--tone': color }"
            :title="label"
          >
            <input
              v-model="theme"
              type="radio"
              name="theme"
              :aria-label="label"
              :value="index"
              :disabled="busy"
            />
            <span><Check v-if="theme === index" /></span>
          </label>
        </div>
      </div>
    </div>
    <label class="field">
      <span class="nickname"
        >Никнейм <small :class="{ invalid: count > 32 }">{{ count }} / 32</small></span
      >
      <input
        ref="nameField"
        v-model="name"
        :autocomplete="initial ? 'nickname' : 'username'"
        autocapitalize="off"
        :spellcheck="false"
        :aria-invalid="submitted && !!nameError"
        required
        :disabled="busy"
      />
      <span v-if="submitted && nameError" role="alert" class="invalid">{{ nameError }}</span>
    </label>
    <ProfilePassword v-if="!initial" ref="credentials" :busy />
    <details :open="!!initial">
      <summary>Что видно по коду профиля</summary>
      <label v-for="section in sections" :key="section" class="visibility">
        {{ labels[section] }}
        <input v-model="shownSections" type="checkbox" :value="section" :disabled="busy" />
      </label>
    </details>
    <p v-if="error" class="warn" role="alert">{{ error }}</p>
    <div class="actions">
      <button type="button" class="secondary" :disabled="busy" @click="emit('cancel')">Отмена</button>
      <button class="primary" :disabled="busy">
        {{ busy ? 'Сохраняем…' : initial ? 'Сохранить' : 'Создать профиль' }}
      </button>
    </div>
  </form>

  <Modal v-if="choosing" title="Выбрать аватар" @close="choosing = false">
    <div class="picker">
      <h2>Выбрать аватар</h2>
      <label class="search">
        <Search />
        <input
          v-model="query"
          type="search"
          aria-label="Поиск по каталогу"
          placeholder="Имя, линейка или год"
        />
      </label>
      <div ref="grid" class="grid">
        <button v-if="!query.trim()" type="button" :aria-pressed="!avatar" @click="choose('')">
          <ProfileAvatar :name avatar="" :theme />
          <span>Инициал</span>
        </button>
        <button
          v-for="item in shown.slice(0, limit)"
          :key="item.id"
          type="button"
          :aria-pressed="item.id === avatar"
          :title="item.name + ', ' + caption(item)"
          @click="choose(item.id)"
        >
          <ReferenceImage :id="item.id" />
          <span>{{ item.name }}</span>
          <small>{{ [item.line, item.year].filter(Boolean).join(' · ') }}</small>
        </button>
        <p v-if="!shown.length" class="hint">Куклы не найдены.</p>
        <button v-if="limit < shown.length" type="button" class="secondary" @click="limit += batch">
          Показать ещё
        </button>
      </div>
    </div>
  </Modal>
</template>

<style scoped>
.editor,
.picker {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 18px;
  padding: clamp(18px, 5vw, 32px);
}
h2 {
  padding-right: 42px;
}
.appearance,
.actions,
.nickname,
.visibility,
.swatches {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.appearance {
  justify-content: center;
  gap: clamp(12px, 5vw, 28px);
  padding-block: 4px;
  text-align: center;
}
.photo {
  flex: none;
  width: clamp(64px, 21vw, 100px);
  border-radius: 50%;
  position: relative;
}
.pencil {
  position: absolute;
  bottom: 0;
  right: 0;
  display: grid;
  place-items: center;
  width: clamp(26px, 7vw, 32px);
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--panel);
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
}
.photo svg,
.swatches svg {
  width: 15px;
  height: 15px;
}
.swatches {
  justify-content: center;
  flex-wrap: wrap;
}
.swatches label {
  position: relative;
  cursor: pointer;
  padding: 6px clamp(4px, 1.4vw, 8px);
}
.swatches input {
  position: absolute;
  inset: 0;
  opacity: 0;
  margin: 0;
  cursor: inherit;
}
.swatches span {
  display: grid;
  place-items: center;
  width: clamp(21px, 6vw, 27px);
  aspect-ratio: 1;
  border-radius: 50%;
  color: white;
  background: var(--tone);
  box-shadow: inset 0 0 0 1px #ffffff40;
}
.swatches input:checked + span {
  outline: 2px solid color-mix(in srgb, var(--tone) 70%, var(--ink));
  outline-offset: 2px;
}
.swatches input:focus-visible + span {
  outline: 3px solid var(--ink);
  outline-offset: 2px;
}
.field {
  display: grid;
  gap: 6px;
  font-size: 15px;
  font-weight: 750;
}
.nickname small {
  font-weight: 550;
  color: var(--muted);
}
.field input,
.search input {
  display: block;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--paper);
  width: 100%;
  height: 48px;
  padding: 0 14px;
  font-size: 16px;
  font-weight: 550;
}
.field input[aria-invalid='true'] {
  border-color: var(--accent);
}
.hint {
  font-weight: 500;
}
.warn {
  margin: 0;
}
.field .invalid {
  color: var(--accent);
  font-size: 14px;
}
.search {
  position: relative;
}
summary {
  cursor: pointer;
  font-weight: 750;
  font-size: 14px;
}
details[open] summary {
  margin-bottom: 8px;
}
.visibility {
  min-height: 45px;
  border-top: 1px solid var(--line);
  gap: 10px;
  font-size: 14px;
  cursor: pointer;
}
.visibility input {
  flex: none;
  width: 20px;
  height: 20px;
  cursor: pointer;
}
.actions {
  flex-wrap: wrap-reverse;
  justify-content: flex-end;
  gap: 10px;
}
.actions button {
  flex: 1 0 auto;
  max-width: 100%;
  padding-inline: 16px;
}
.actions .primary {
  flex-grow: 2;
}
.picker {
  height: min(660px, 89dvh);
  grid-template-rows: auto auto minmax(0, 1fr);
  padding-bottom: 12px;
}
.search svg {
  position: absolute;
  left: 14px;
  top: 14px;
  color: var(--muted);
}
.search input {
  padding-left: 42px;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(82px, 100%), 1fr));
  gap: 18px 10px;
  align-content: start;
  align-items: start;
  overflow: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--line) transparent;
  overscroll-behavior: contain;
  margin-inline: -8px;
  padding: 8px;
}
.grid button:not(.secondary) {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  border-radius: 12px;
  font-size: 13px;
  font-weight: 750;
  gap: 3px;
}
.grid span:not(.portrait, .picture),
.grid small {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.grid small {
  font-size: 12px;
  color: var(--muted);
  font-weight: 550;
}
.grid :deep(.picture) {
  width: 100%;
  border-radius: 50%;
  aspect-ratio: 1;
  background: var(--soft);
  margin-bottom: 4px;
}
.grid [aria-pressed='true'] {
  color: var(--accent);
}
.grid [aria-pressed='true'] img {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}
.grid .hint,
.grid .secondary {
  grid-column: 1 / -1;
  text-align: center;
}
@media (hover: hover) {
  .grid button:hover,
  .photo:hover {
    transform: translateY(-2px);
    color: var(--accent);
  }
}
@media (max-height: 420px) {
  .picker {
    gap: 8px;
    padding-block: 12px;
  }
}
</style>
