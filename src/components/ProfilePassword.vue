<script setup lang="ts">
import { computed, ref } from 'vue'
import { Check, Copy, Eye, EyeOff, RefreshCw } from '@lucide/vue'
import { checkPassword, generatePassword, minPasswordLength, maxPasswordLength } from '../profile/model'

defineProps<{ changing?: boolean; busy: boolean }>()
const emit = defineEmits<{ clear: [] }>()
const password = ref('')
const repeat = ref('')
const visible = ref(false)
const submitted = ref(false)
const first = ref<HTMLInputElement>()
const second = ref<HTMLInputElement>()
const status = ref<'generated' | 'copied' | 'manual' | 'failed'>()
const fieldType = computed(() => (visible.value ? 'text' : 'password'))
const issue = computed(() => {
  if (!submitted.value) return ''
  try {
    checkPassword(password.value)
    return ''
  } catch {
    return (
      'Введи от ' +
      minPasswordLength +
      ' до ' +
      maxPasswordLength +
      ' символов. Одних пробелов недостаточно.'
    )
  }
})
const mismatch = computed(() => submitted.value && !issue.value && repeat.value !== password.value)

function generate() {
  try {
    password.value = generatePassword()
  } catch {
    status.value = 'failed'
    return
  }
  repeat.value = ''
  submitted.value = false
  status.value = 'generated'
  emit('clear')
}

async function copy() {
  const value = password.value
  try {
    await navigator.clipboard.writeText(value)
    if (value === password.value) status.value = 'copied'
  } catch {
    if (value !== password.value) return
    status.value = 'manual'
    if (visible.value) first.value?.select()
  }
}

function validate() {
  submitted.value = true
  if (issue.value) first.value?.focus()
  else if (mismatch.value) second.value?.focus()
  else return password.value
}

defineExpose({ validate })
</script>

<template>
  <div class="password">
    <div class="heading">
      <label for="profile-password">{{ changing ? 'Новый пароль' : 'Пароль' }}</label>
      <button
        type="button"
        class="link"
        aria-label="Сгенерировать пароль"
        :disabled="busy"
        @click="generate"
      >
        <RefreshCw />Сгенерировать
      </button>
    </div>
    <div class="field">
      <input
        id="profile-password"
        ref="first"
        v-model="password"
        :type="fieldType"
        name="new-password"
        autocomplete="new-password"
        autocapitalize="off"
        :spellcheck="false"
        :aria-invalid="!!issue"
        aria-describedby="password-hint"
        required
        :disabled="busy"
        @input="status = undefined"
      />
      <div class="controls">
        <button
          type="button"
          :aria-label="visible ? 'Скрыть пароли' : 'Показать пароли'"
          :disabled="busy"
          @click="visible = !visible"
        >
          <EyeOff v-if="visible" /><Eye v-else />
        </button>
        <button
          type="button"
          aria-label="Скопировать пароль"
          title="Скопировать пароль"
          :disabled="busy || !password"
          @click="copy"
        >
          <Check v-if="status === 'copied'" /><Copy v-else />
        </button>
      </div>
    </div>
    <p id="password-hint" class="hint" role="status">
      <span v-if="issue" class="invalid">{{ issue }}</span>
      <span v-else-if="status === 'failed'" class="invalid"
        >Не удалось сгенерировать пароль. Введи свой или попробуй ещё раз.</span
      >
      <span v-else-if="status === 'manual'">{{
        visible ? 'Скопируй пароль вручную.' : 'Покажи пароль и скопируй его вручную.'
      }}</span>
      <span v-else-if="status === 'copied'">Пароль скопирован. Вставь его в поле ниже.</span>
      <span v-else-if="status === 'generated'">Пароль создан. Сохрани его в менеджере паролей.</span>
      <span v-else
        >От {{ minPasswordLength }} до {{ maxPasswordLength }} символов. Восстановить пароль
        нельзя.</span
      >
    </p>
    <label for="profile-confirm">Повтори пароль</label>
    <input
      id="profile-confirm"
      ref="second"
      v-model="repeat"
      :type="fieldType"
      name="confirm-password"
      autocomplete="new-password"
      autocapitalize="off"
      :spellcheck="false"
      :aria-invalid="mismatch"
      :aria-describedby="mismatch ? 'password-error' : undefined"
      :disabled="busy"
      required
    />
    <span v-if="mismatch" id="password-error" role="alert" class="invalid">Пароли не совпадают.</span>
  </div>
</template>

<style scoped>
.password {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
  font-size: 15px;
  font-weight: 750;
}
.heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  column-gap: 8px;
  margin-top: -6px;
}
.link {
  font-size: 14px;
}
.field {
  position: relative;
}
input {
  width: 100%;
  height: 48px;
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 0 14px;
  background: var(--paper);
  font-size: 16px;
  font-weight: 550;
}
.field input {
  padding-right: 92px;
}
.controls {
  position: absolute;
  inset: 0 3px 0 auto;
  display: flex;
  align-items: center;
}
.controls button {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  color: var(--muted);
}
.hint {
  font-weight: 500;
  margin-bottom: 8px;
}
.invalid {
  color: var(--accent);
  font-size: 14px;
}
input[aria-invalid='true'] {
  border-color: var(--accent);
}
</style>
