<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, shallowRef, useTemplateRef } from 'vue'
import { ArrowUpRight, ArrowRight, SlidersHorizontal, Heart, Plus, Shuffle } from '@lucide/vue'
import { drawCoverIds } from '../game/deck'
import type { Game, Mode } from '../game/engine'
import type { DollList } from '../game/lists'
import { countText } from '../reference/search'
import Spark from './Spark.vue'
import Art from './Art.vue'
import ModeCover from './ModeCover.vue'
defineProps<{ sessions: Partial<Record<Mode, Game>>; counts: Record<DollList['mode'], number> }>()
const emit = defineEmits<{
  play: [mode: Mode]
  setup: [mode: Mode]
  cases: []
  list: [mode: DollList['mode']]
  quick: []
}>()
const hero = useTemplateRef('hero')
const coverKey = 'dollector:' + import.meta.env.BASE_URL + ':covers'
const coverCount = 11
function layout(ids: (string | undefined)[]) {
  return {
    hero: ids.slice(0, 3),
    cup: ids.slice(3, 5),
    cases: ids.slice(5, 7),
    wishlist: ids.slice(7, 8),
    tier: ids.slice(8),
  }
}
const covers = shallowRef(layout(Array(coverCount)))
function refreshCovers() {
  let previous: string[] = []
  try {
    previous = sessionStorage.getItem(coverKey)?.split(',') ?? []
  } catch {}
  const ids = drawCoverIds(coverCount, previous)
  covers.value = layout(ids)
  try {
    sessionStorage.setItem(coverKey, ids.join(','))
  } catch {}
}
function restorePage(event: PageTransitionEvent) {
  if (event.persisted) refreshCovers()
}
onMounted(async () => {
  window.addEventListener('pageshow', restorePage)
  await nextTick()
  if (hero.value) refreshCovers()
})
onBeforeUnmount(() => window.removeEventListener('pageshow', restorePage))

const extras = [
  { title: 'Чемпионат', text: 'Турнир на выбывание', target: 'cup' },
  { title: 'Шкатулки', text: 'Случайные выпуски', target: 'cases' },
  { title: 'Вишлист', text: 'Список желаний', target: 'wishlist' },
  { title: 'Тир-лист', text: 'От SSS до F', target: 'tier' },
] as const
function open(target: (typeof extras)[number]['target']) {
  if (target === 'cases') emit('cases')
  else if (target === 'cup') emit('play', target)
  else emit('list', target)
}
</script>
<template>
  <section ref="hero" class="hero" aria-labelledby="mainTitle">
    <div class="hero-copy">
      <h1 id="mainTitle">Собери свою<br /><em>коллекцию</em></h1>
      <p>Выбирай по три куклы из шести. В конце игры все они окажутся на твоей полке.</p>
      <div class="intro-buttons row">
        <button class="primary" @click="emit('play', 'build')">
          {{
            sessions.build ? (sessions.build.current ? 'Продолжить' : 'Показать полку') : 'Начать игру'
          }}
          <ArrowRight />
        </button>
        <button v-if="sessions.build" class="adjust" @click="emit('setup', 'build')">
          <SlidersHorizontal />Новая игра
        </button>
        <button v-else class="adjust" @click="emit('quick')"><Shuffle />Быстрая игра</button>
      </div>
    </div>
    <div class="display" aria-hidden="true">
      <div class="constellation"></div>
      <div class="fan">
        <div v-for="(id, i) in covers.hero" :key="i" class="sample" :class="'sample-' + i">
          <Art :id="id" priority />
          <div class="insignia"><Heart fill="currentColor" /></div>
        </div>
      </div>
      <div v-for="n in 9" :key="n" :class="'flare f' + n"><Spark /></div>
    </div>
  </section>
  <div class="section-head other">
    <h2>Другие режимы</h2>
    <i></i><Spark />
  </div>
  <div class="mode-grid">
    <div v-for="item in extras" :key="item.target" class="mode-tile" :class="item.target">
      <button class="mode-link" @click="open(item.target)">
        <span class="mode-info">
          <b>{{ item.title }}</b>
          <span v-if="item.target === 'cup' && sessions.cup">
            {{ sessions.cup.current ? 'Продолжить партию' : 'Итоги и сетка' }}
          </span>
          <span
            v-else-if="(item.target === 'wishlist' || item.target === 'tier') && counts[item.target]"
          >
            {{ countText(counts[item.target]) }}
          </span>
          <span v-else>{{ item.text }}</span>
          <span class="mode-arrow"><ArrowUpRight /></span>
        </span>
        <ModeCover :kind="item.target" :photos="covers[item.target]" />
      </button>
      <button
        class="edit-mode"
        v-if="item.target === 'cup' && sessions.cup"
        @click="emit('setup', item.target)"
        aria-label="Новая партия"
        title="Новая партия"
      >
        <Plus />
      </button>
    </div>
  </div>
</template>
