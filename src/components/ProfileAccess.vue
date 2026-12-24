<script setup lang="ts">
import { computed, ref } from 'vue'
import { Eye, EyeOff, KeyRound, LockOpen } from '@lucide/vue'
import ProfilePassword from './ProfilePassword.vue'

const props = defineProps<{
  name: string
  changing: boolean
  importing: boolean
  replacing?: number
  busy: boolean
  error: string
}>()
const emit = defineEmits<{ submit: [password: string, next: string]; clear: [] }>()
const password = ref('')
const credentials = ref<InstanceType<typeof ProfilePassword>>()
const visible = ref(false)
const issue = ref('')
const fieldType = computed(() => (visible.value ? 'text' : 'password'))

function clear() {
  issue.value = ''
  emit('clear')
}
function submit() {
  if (props.busy) return
  clear()
  const next = props.changing ? credentials.value?.validate() : ''
  if (next === undefined) return
  if (props.changing && next === password.value) {
    issue.value = 'Новый пароль совпадает с текущим.'
    return
  }
  emit('submit', password.value, next)
}
</script>

<template>
  <div class="code-sheet">
    <h2>{{ changing ? 'Сменить пароль' : 'Войти в профиль' }}</h2>
    <p class="hint" v-if="changing">
      Старые коды по-прежнему открываются со старым паролем. После смены пароля сохрани новый код.
    </p>
    <p class="hint" v-else-if="importing">
      После входа профиль <bdi>{{ name }}</bdi> сохранится в этом браузере.<template v-if="replacing">
        Эта копия заменит местную версию {{ replacing }}. Сохрани её код, если хочешь оставить обе
        версии.</template
      >
    </p>
    <form @submit.prevent="submit" @input="clear">
      <input type="text" name="username" autocomplete="username" :value="name" readonly hidden />
      <label for="currentPassword">{{ changing ? 'Текущий пароль' : 'Пароль' }}</label>
      <div class="field">
        <input
          id="currentPassword"
          name="current-password"
          v-model="password"
          :type="fieldType"
          required
          autofocus
          autocomplete="current-password"
          :disabled="busy"
          autocapitalize="off"
          spellcheck="false"
        />
        <button
          type="button"
          class="circle"
          :disabled="busy"
          @click="visible = !visible"
          :aria-label="visible ? 'Скрыть пароль' : 'Показать пароль'"
        >
          <EyeOff v-if="visible" /><Eye v-else />
        </button>
      </div>
      <ProfilePassword v-if="changing" ref="credentials" changing :busy @clear="clear" />
      <p class="warn" role="alert" v-if="error || issue">{{ error || issue }}</p>
      <button class="primary" :disabled="busy">
        <KeyRound v-if="changing" /><LockOpen v-else />{{
          busy ? 'Проверяем…' : changing ? 'Сменить пароль' : importing ? 'Войти и сохранить' : 'Войти'
        }}
      </button>
    </form>
  </div>
</template>
<style scoped>
label {
  display: grid;
  gap: 8px;
  font-weight: 700;
  font-size: 14px;
}
.field {
  position: relative;
  margin-top: -6px;
}
.field .circle {
  position: absolute;
  top: 50%;
  right: 4px;
  transform: translateY(-50%);
  border: none;
  background: none;
}
input {
  display: block;
  width: 100%;
  border-radius: 14px;
  border: 1px solid var(--line);
  background: var(--paper);
  font: 500 16px var(--sans);
  padding: 13px 15px;
}
input[hidden] {
  display: none;
}
.field input {
  padding-right: 52px;
}
</style>
