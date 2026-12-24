<script setup lang="ts">
import { onMounted, useTemplateRef, watch } from 'vue'
import { Moon, Sun, BookOpen, Gamepad2, Ticket, UserRound } from '@lucide/vue'
import { brandMark } from '../art/brand'
import { pagePath } from '../game/routes'
const props = defineProps<{ page: 'archive' | 'games' | 'profile' }>()
const emit = defineEmits<{ code: [] }>()
const sections = useTemplateRef('sections')

function finishSlide() {
  sections.value?.classList.remove('mark-ready')
  delete document.documentElement.dataset.sectionEntry
}

function slide(previous: string) {
  const nav = sections.value
  if (!nav || previous === props.page || matchMedia('(prefers-reduced-motion: reduce)').matches)
    return finishSlide()
  nav.classList.remove('mark-ready')
  const from = nav.querySelector(`a[data-page="${previous}"]`)?.getBoundingClientRect()
  const to = nav.querySelector('a[aria-current]')?.getBoundingClientRect()
  if (!from?.width || !to?.width) return finishSlide()
  nav.style.setProperty('--mark-offset', from.left - to.left + 'px')
  nav.style.setProperty('--mark-ratio', String(from.width / to.width))
  nav.classList.add('mark-ready')
}

onMounted(() => {
  const previous = document.documentElement.dataset.sectionEntry
  if (previous) slide(previous)
})
watch(
  () => props.page,
  (_, previous) => slide(previous),
  { flush: 'post' },
)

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
      <nav ref="sections" aria-label="Разделы" @animationend="finishSlide">
        <a
          data-page="games"
          :href="pagePath('play')"
          :aria-current="page === 'games' ? 'page' : undefined"
          ><Gamepad2 />Режимы</a
        >
        <a
          data-page="archive"
          :href="pagePath('catalog')"
          :aria-current="page === 'archive' ? 'page' : undefined"
          ><BookOpen />Каталог</a
        >
        <a
          data-page="profile"
          :href="pagePath('profile')"
          :aria-current="page === 'profile' ? 'page' : undefined"
          ><UserRound />Профиль</a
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
