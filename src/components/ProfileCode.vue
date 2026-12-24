<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { Copy, Download, Link } from '@lucide/vue'
import { sharePath } from '../game/routes'
import type { Snapshot } from '../profile/code'
import Modal from './Modal.vue'

const props = defineProps<{ snapshot: Snapshot }>()
const emit = defineEmits<{ close: [] }>()
const field = ref<HTMLTextAreaElement>()
const link = computed(() => new URL(sharePath(props.snapshot.code), location.origin).href)
const manual = ref(false)
const note = ref('')
async function copy(asLink = false) {
  manual.value = asLink
  try {
    await navigator.clipboard.writeText(asLink ? link.value : props.snapshot.code)
    note.value = asLink ? 'Ссылка скопирована' : 'Код скопирован'
  } catch {
    await nextTick()
    field.value?.focus()
    field.value?.select()
    note.value = 'Скопируй выделенный текст.'
  }
}
function download() {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([props.snapshot.code], { type: 'text/plain' }))
  a.download = 'Dollector-' + props.snapshot.id.slice(0, 8) + '-v' + props.snapshot.revision + '.txt'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
</script>
<template>
  <Modal title="Код профиля" @close="emit('close')">
    <section class="code-sheet">
      <h2>Код профиля</h2>
      <p class="hint">
        <bdi>{{ snapshot.data.name }}</bdi> · Версия {{ snapshot.revision }}<br />ID {{ snapshot.id }}
      </p>
      <p class="hint">
        По коду видны открытые разделы. Для редактирования и доступа к скрытым спискам нужен пароль.
        После изменений сохрани новый код.
      </p>
      <textarea
        class="token"
        readonly
        aria-label="Код или ссылка"
        ref="field"
        rows="3"
        :value="manual ? link : snapshot.code"
        @click="field?.select()"
      />
      <button class="primary" @click="copy()"><Copy />Скопировать код</button>
      <button class="secondary" @click="download"><Download />Скачать файл</button>
      <button v-if="link.length <= 7400" class="secondary" @click="copy(true)">
        <Link />Скопировать ссылку
      </button>
      <p v-else class="hint">Для ссылки код слишком длинный. Передай файл или скопируй код.</p>
      <p v-if="manual" class="hint">
        При открытии ссылки код попадает в адрес запроса. Для переноса без ссылки используй файл.
      </p>
      <span role="status">{{ note }}</span>
    </section>
  </Modal>
</template>
<style scoped>
.hint {
  overflow-wrap: anywhere;
}
[role='status'] {
  font-size: 14px;
  text-align: center;
  color: var(--accent);
}
</style>
