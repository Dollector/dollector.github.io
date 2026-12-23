<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import { Moon, Sun, BookOpen, Gamepad2, Ticket } from '@lucide/vue'
import { brandMark } from '../art/brand'
import { pagePath } from '../game/routes'
defineProps<{ page: 'archive' | 'games' }>()
const emit = defineEmits<{ code: [] }>()
const sections = useTemplateRef('sections')

onMounted(() => {
  const nav = sections.value
  const classes = document.documentElement.classList
  if (!nav || !classes.contains('section-entry')) return
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    classes.remove('section-entry')
    return
  }
  const from = nav.querySelector('a:not([aria-current])')?.getBoundingClientRect()
  const to = nav.querySelector('a[aria-current]')?.getBoundingClientRect()
  if (from?.width && to?.width) {
    nav.style.setProperty('--mark-offset', from.left - to.left + 'px')
    nav.style.setProperty('--mark-ratio', String(from.width / to.width))
  }
  nav.addEventListener('animationend', () => classes.remove('section-entry'), { once: true })
  nav.classList.add('mark-ready')
})

function switchTheme() {
  window.dispatchEvent(new Event('dollector-theme'))
}
</script>

<template>
  <header id="site-header" class="top">
    <div class="wrap top-inner">
      <div class="identity">
        <a class="brand" :href="pagePath('play')" aria-label="Dollector, главная">
          <svg aria-hidden="true" :viewBox="brandMark.viewBox">
            <g :transform="brandMark.transform">
              <path v-for="path in brandMark.paths" :key="path.d" v-bind="path" />
            </g>
          </svg>
          <span>Dollector</span>
        </a>
      </div>
      <nav ref="sections" aria-label="Разделы">
        <a :href="pagePath('play')" :aria-current="page === 'games' ? 'page' : undefined"
          ><Gamepad2 />Режимы</a
        >
        <a :href="pagePath('catalog')" :aria-current="page === 'archive' ? 'page' : undefined"
          ><BookOpen />Каталог</a
        >
        <button type="button" aria-haspopup="dialog" @click="emit('code')"><Ticket />Ввести код</button>
      </nav>
      <div class="tools">
        <button class="circle theme" title="Сменить тему" aria-label="Сменить тему" @click="switchTheme">
          <Moon class="dark-icon" /><Sun class="light-icon" />
        </button>
      </div>
    </div>
  </header>
</template>
