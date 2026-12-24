<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowRight, Check, Lightbulb, PenLine, Shuffle } from '@lucide/vue'
import {
  picturedFilter,
  filterDeck,
  brandNames,
  lineOptions,
  namesFor,
  sizes,
  modes,
  type Filter,
} from '../game/deck'
import { roundCount, type Mode } from '../game/engine'
import { secureRandom } from '../game/random'
import { countText } from '../reference/search'
import FacetPicker from './FacetPicker.vue'
import Modal from './Modal.vue'

const props = defineProps<{ mode: Mode }>()
const emit = defineEmits<{ close: []; start: [mode: Mode, filter: Filter]; predict: [filter: Filter] }>()
const facets = computed(
  () =>
    [
      { key: 'franchises', title: 'Франшизы', placeholder: 'Найти франшизу', options: brandNames },
      {
        key: 'series',
        title: 'Линейки',
        placeholder: 'Найти линейку',
        options: lineOptions(filter.value.franchises ?? [], filter.value.photosOnly),
      },
      {
        key: 'muses',
        title: 'Персонажи',
        placeholder: 'Найти персонажа',
        options: namesFor(filter.value.franchises ?? []).filter(
          (name) => !brandNames.some((brand) => brand === name),
        ),
      },
    ] as const,
)
type Facet = (typeof facets.value)[number]['key']
const active = ref<Facet>()
const groups = computed(() => [
  'Вперемешку',
  'По линейкам',
  facets.value[2].options.length ? 'По персонажам' : 'По франшизам',
])
const keys = ['random', 'series', 'muse'] as const
const defaults = () => ({ ...picturedFilter(), size: sizes[props.mode][0] ?? 0 })
const filter = ref<Filter>(defaults())
const custom = ref<string>()
const available = computed(() => filterDeck(filter.value))
const count = computed(() => available.value.length)
const minimum = computed(() => {
  if (!filter.value.series.length) return 2
  return Math.max(2, new Set(available.value.map((item) => item.line)).size)
})
const choices = computed(() => sizes[props.mode].filter((s) => s >= minimum.value && s < count.value))
const preset = computed(() => (custom.value === undefined ? filter.value.size : undefined))
const showSizes = computed(
  () => count.value >= 2 && (count.value > minimum.value || custom.value !== undefined),
)
const size = computed(() => {
  if (custom.value === undefined) return filter.value.size || count.value
  return /^\d+$/.test(custom.value) ? Number(custom.value) : NaN
})
const valid = computed(() => size.value >= minimum.value && size.value <= count.value)
const plural = new Intl.PluralRules('ru')
const duration = computed(() => {
  const rounds = roundCount(props.mode, size.value)
  const kind = plural.select(rounds)
  if (props.mode === 'cup')
    return rounds + (kind === 'one' ? ' матч' : kind === 'few' ? ' матча' : ' матчей')
  return rounds + (kind === 'one' ? ' раунд' : kind === 'few' ? ' раунда' : ' раундов')
})

function chooseSize(value: number) {
  custom.value = undefined
  filter.value.size = value
}

function change(key: Facet, tags: string[]) {
  filter.value[key] = tags
  if (key === 'franchises') {
    const lines = new Set(lineOptions(tags, filter.value.photosOnly)),
      names = new Set(namesFor(tags))
    filter.value.series = filter.value.series.filter((v) => lines.has(v))
    filter.value.muses = filter.value.muses.filter((v) => names.has(v))
    if (tags.length === 1 && tags[0] !== brandNames[0] && filter.value.grouping === 'muse')
      filter.value.grouping = 'random'
    custom.value = undefined
    filter.value.size = count.value > defaults().size ? defaults().size : 0
    return
  }
  filter.value.size = filter.value.series.length || filter.value.muses.length ? 0 : defaults().size
}

function togglePhotos() {
  filter.value.photosOnly = !filter.value.photosOnly
  if (filter.value.photosOnly) {
    const lines = new Set(lineOptions(filter.value.franchises ?? [], true))
    filter.value.series = filter.value.series.filter((name) => lines.has(name))
  }
  if (custom.value === undefined && filter.value.size > count.value) chooseSize(0)
}

function reset() {
  active.value = undefined
  filter.value = defaults()
  chooseSize(choices.value.includes(filter.value.size) ? filter.value.size : 0)
}

function start(action: 'play' | 'random' | 'predict') {
  if (!valid.value) return
  const settings = { ...filter.value, size: size.value === count.value ? 0 : size.value }
  if (action === 'predict') return emit('predict', settings)
  if (action === 'random') {
    settings.grouping = keys[Math.floor(secureRandom() * keys.length)]!
    if (preset.value) {
      const short = choices.value.slice(0, 3)
      settings.size = short[Math.floor(secureRandom() * short.length)] ?? 0
    }
  }
  emit('start', props.mode, settings)
}
</script>
<template>
  <Modal :title="modes[mode]" @close="emit('close')">
    <div class="setup">
      <h2>{{ modes[mode] }}</h2>
      <div class="prefs row">
        <button class="link" :aria-pressed="filter.photosOnly" @click="togglePhotos">
          <Check v-if="filter.photosOnly" />Только с фото
        </button>
        <button class="link" @click="reset()">Сбросить</button>
      </div>
      <FacetPicker
        v-for="facet in facets.filter((item) => item.options.length)"
        :key="facet.key"
        :title="facet.title"
        :placeholder="facet.placeholder"
        :options="facet.options"
        :model-value="filter[facet.key] ?? []"
        :expanded="active === facet.key"
        @update:model-value="change(facet.key, $event)"
        @update:expanded="active = $event ? facet.key : undefined"
      />
      <h3>Порядок</h3>
      <div class="chips">
        <button
          v-for="(key, i) in keys.slice(
            0,
            filter.franchises?.length === 1 && !facets[2].options.length ? 2 : 3,
          )"
          :key="key"
          :aria-pressed="filter.grouping === key"
          @click="filter.grouping = key"
        >
          {{ groups[i] }}
        </button>
      </div>
      <template v-if="showSizes">
        <h3>Выпусков в игре</h3>
        <div class="chips">
          <button :aria-pressed="preset === 0" @click="chooseSize(0)">Все · {{ count }}</button>
          <button
            v-for="option in choices"
            :key="option"
            :aria-pressed="preset === option"
            @click="chooseSize(option)"
          >
            {{ option }}
          </button>
          <label class="custom-size" :class="{ selected: custom !== undefined }">
            <PenLine aria-hidden="true" />
            <input
              v-model.trim="custom"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              placeholder="Своё число"
              aria-label="Своё число выпусков"
              aria-describedby="game-total"
              :aria-invalid="!valid"
              @keydown.enter.prevent="start('play')"
            />
          </label>
        </div>
      </template>
      <p id="game-total" class="hint total" :class="{ invalid: !valid }" aria-live="polite">
        <template v-if="!count">По этим фильтрам нет выпусков.</template>
        <template v-else-if="count === 1"
          >Остался один выпуск. Добавь ещё одну линейку или измени фильтры.</template
        >
        <template v-else-if="!valid && count === minimum">Для этих фильтров выбери «Все».</template>
        <template v-else-if="!valid">Введи целое число от {{ minimum }} до {{ count }}.</template>
        <template v-else-if="showSizes && preset === 0">{{ duration }}</template>
        <template v-else>{{ countText(size) }} · {{ duration }}</template>
      </p>
      <div class="row">
        <button class="primary" :disabled="!valid" @click="start('play')">Начать <ArrowRight /></button>
        <button class="secondary" :disabled="!valid" @click="start('random')">
          <Shuffle />Удиви меня
        </button>
      </div>
      <button class="link predict" v-if="mode === 'build'" :disabled="!valid" @click="start('predict')">
        <Lightbulb />Угадать выбор другого игрока
      </button>
    </div>
  </Modal>
</template>
<style scoped>
.setup {
  padding: clamp(20px, 5vw, 36px);
}
.setup h2 {
  margin-right: 32px;
}
.prefs {
  margin: 16px 0 12px;
  gap: 2px 12px;
}
.prefs [aria-pressed='true'] {
  color: var(--accent);
}
.setup h3 {
  margin: 20px 0 10px;
  font: 800 15px var(--sans);
}
.custom-size {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding-inline: 12px;
  min-height: 36px;
  border: 1px solid var(--line);
  border-radius: 20px;
  background: var(--paper);
  color: var(--muted);
  cursor: text;
}
.custom-size.selected {
  color: var(--accent);
  background: var(--soft);
  border-color: color-mix(in srgb, var(--accent) 42%, transparent);
}
.custom-size:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent);
}
.custom-size svg {
  width: 15px;
  height: 15px;
}
.custom-size input {
  width: 82px;
  height: 34px;
  border: 0;
  outline: 0;
  padding: 0;
  background: transparent;
  font-size: 16px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}
.custom-size input::placeholder {
  color: var(--muted);
  font-size: 13px;
}
.total.invalid {
  color: var(--accent);
}
.total {
  margin: 18px 0;
}
.predict {
  margin-top: 22px;
}
</style>
