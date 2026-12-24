<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { Check, ChevronRight, Info, RotateCcw, History } from '@lucide/vue'
import { caption, cards, casePool, lineOptions, brandNames, tiers } from '../game/deck'
import {
  casesFor,
  caseOdds,
  newCases,
  openBox,
  CASE_VERSION,
  MAX_BATCH,
  MAX_OPENINGS,
  type BoxGame,
} from '../game/cases'
import { tierColors } from '../game/caseReel'
import { countText } from '../reference/search'
import Art from './Art.vue'
import CaseOpening from './CaseOpening.vue'
import FacetPicker from './FacetPicker.vue'
import Jewel from './Jewel.vue'
import Modal from './Modal.vue'

const props = defineProps<{ game: BoxGame; challenge: boolean; name?: string; imported?: number }>()
const emit = defineEmits<{ update: [game: BoxGame]; detail: [id: string]; replay: []; reset: [] }>()
const percent = new Intl.NumberFormat('ru', { style: 'percent', maximumFractionDigits: 3 })
const rack = ref<HTMLElement>()
const options = computed(() =>
  props.game.version >= 4
    ? lineOptions(props.game.franchises ?? [], props.game.photosOnly)
    : lineOptions(['Monster High']),
)
const available = computed(() =>
  casesFor(props.game.version).map((item) => ({
    ...item,
    pool: casePool(item.pool, props.game.series, props.game.franchises, props.game.photosOnly),
  })),
)
const order = computed(() => {
  const ids = available.value.map((_, i) => i)
  if (props.game.version >= 4) ids.splice(1, 0, ids.pop()!)
  return ids.filter((i) => available.value[i]!.pool.length)
})
function scrollRack(direction: number) {
  const el = rack.value
  if (el)
    el.scrollBy({
      left: el.clientWidth * 0.85 * direction,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
}
const active = ref(props.game.history.at(-1)?.box ?? props.game.first)
watch(
  [rack, active],
  ([el]) => {
    const selected = el?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!el || !selected) return
    const area = el.getBoundingClientRect()
    const card = selected.getBoundingClientRect()
    if (card.left < area.left || card.right > area.right)
      el.scrollBy({ left: card.left - area.left + (card.width - area.width) / 2, behavior: 'instant' })
  },
  { flush: 'post' },
)
const box = computed(() => available.value[active.value]!)
const odds = computed(() => caseOdds(box.value.pool, props.game.version))
const onlyRare = computed(() => !odds.value.normal[0] && !odds.value.normal[1])
const chances = ref(false)
const failed = ref(false)
const before = shallowRef<BoxGame>()
const displayed = computed(() => before.value ?? props.game)
const rewards = computed(() =>
  before.value ? props.game.history.slice(before.value.history.length) : [],
)
const quantity = ref(1)
const limit = computed(() => Math.min(MAX_BATCH, MAX_OPENINGS - displayed.value.history.length))
const count = computed(() => Math.min(quantity.value, limit.value))
const quantityLabel = computed(() =>
  limit.value === 1 ? 'В партии осталась одна шкатулка' : `Количество шкатулок от 1 до ${limit.value}`,
)
const guaranteed = computed(() => displayed.value.pity >= 9)
const guaranteeLabel = computed(() => {
  if (onlyRare.value) return 'Все выпуски в шкатулке редкие или выше'
  if (!odds.value.guaranteed) return 'Гарантия недоступна для выбранных линеек'
  return guaranteed.value ? 'Следующая кукла редкая или выше' : 'До гарантированной редкой или выше'
})

function choose(index: number) {
  active.value = index
  if (!props.game.history.length && !props.challenge) emit('update', { ...props.game, first: index })
}
function filter(series: string[], brands = props.game.franchises, photosOnly = !!props.game.photosOnly) {
  const { seed, version } = props.game
  const selected = casesFor(version)[active.value]!
  if (
    photosOnly === !!props.game.photosOnly ||
    !casePool(selected.pool, series, brands, photosOnly).length
  ) {
    active.value = 0
    rack.value?.scrollTo(0, 0)
  }
  emit('update', newCases(series, active.value, seed, version, brands, photosOnly))
}
function changeScope(brands: string[], photosOnly = !!props.game.photosOnly) {
  const allowed = new Set(lineOptions(brands, photosOnly))
  filter(
    props.game.series.filter((name) => allowed.has(name)),
    brands,
    photosOnly,
  )
}
function cycle() {
  quantity.value = count.value === limit.value ? 1 : count.value + 1
}
function open() {
  if (before.value || !count.value || !box.value.pool.length) return
  let next: BoxGame
  try {
    next = openBox(props.game, active.value, count.value)
  } catch {
    failed.value = true
    return
  }
  failed.value = false
  before.value = props.game
  emit('update', next)
}
function detail(id: string) {
  if (rewards.value.length === 1) before.value = undefined
  emit('detail', id)
}
</script>

<template>
  <section class="cases">
    <header class="case-heading">
      <h1>
        Шкатулки<bdi v-if="name"> · {{ name }}</bdi>
      </h1>
      <button
        v-if="displayed.history.length || challenge || game.version !== CASE_VERSION"
        class="link"
        @click="emit('reset')"
      >
        <RotateCcw />Новая партия
      </button>
    </header>
    <template v-if="!displayed.history.length && !challenge && game.version >= 4">
      <button
        class="link photo-filter"
        :aria-pressed="!!game.photosOnly"
        @click="changeScope(game.franchises ?? [], !game.photosOnly)"
      >
        <span><Check v-if="game.photosOnly" /></span>Только с фото
      </button>
      <FacetPicker
        :model-value="game.franchises ?? []"
        @update:model-value="changeScope"
        title="Франшизы"
        placeholder="Найти франшизу"
        :options="brandNames"
      />
    </template>
    <FacetPicker
      v-if="!displayed.history.length && !challenge"
      :model-value="game.series"
      @update:model-value="filter"
      title="Линейки"
      placeholder="Найти линейку"
      :options="options"
    />
    <p v-else class="hint">
      {{
        [...(game.franchises ?? []), ...game.series].join(' · ') ||
        (game.version >= 4 ? 'Все линейки' : 'Monster High')
      }}
      <template v-if="game.photosOnly"> · Только с фото</template>
    </p>
    <p v-if="game.version !== CASE_VERSION" class="hint">
      Здесь действуют старые правила редкости. Чтобы играть по шкале из каталога, начни новую партию.
    </p>
    <div class="rack-nav" v-if="order.length > 1">
      <strong>{{ box.name }}</strong>
      <button class="circle" aria-label="Предыдущие шкатулки" @click="scrollRack(-1)">
        <ChevronRight style="transform: rotate(180deg)" />
      </button>
      <button class="circle" aria-label="Следующие шкатулки" @click="scrollRack(1)">
        <ChevronRight />
      </button>
    </div>
    <div ref="rack" class="boxes" role="group" aria-label="Выбери шкатулку">
      <button
        v-for="i in order"
        :key="i"
        class="case"
        :style="{ '--glaze': available[i]!.color, '--hue': available[i]!.hue + 'deg' }"
        :aria-pressed="active === i"
        :aria-label="available[i]!.name"
        @click="choose(i)"
      >
        <span class="case-art"><Jewel /></span>
        <span class="case-info">
          <span class="case-title">{{ available[i]!.name }}</span>
          <span class="case-total">
            {{ countText(available[i]!.pool.length) }}
          </span>
        </span>
        <span class="selection" aria-hidden="true"><Check v-if="active === i" /></span>
      </button>
    </div>
    <div class="playbar">
      <div class="pity">
        <strong>{{ guaranteeLabel }}</strong>
        <div v-if="!onlyRare" class="meter" aria-hidden="true">
          <i v-for="i in 10" :key="i" :class="{ filled: i <= displayed.pity }" />
        </div>
        <small v-if="!onlyRare">{{ displayed.pity }} / 10</small>
      </div>
      <div class="buttons">
        <button class="secondary" @click="chances = true"><Info />Шансы</button>
        <div v-if="limit" class="open-controls">
          <button
            class="secondary multiplier"
            :class="{ multiple: count > 1 }"
            :disabled="!!before || limit === 1"
            :aria-label="`×${count}. ${quantityLabel}`"
            :title="quantityLabel"
            @click="cycle"
          >
            ×{{ count }}
          </button>
          <button class="primary" :disabled="!!before || !box.pool.length" @click="open">Открыть</button>
        </div>
        <button v-else class="primary" @click="emit('replay')">Итоги партии</button>
      </div>
    </div>
    <p v-if="failed" class="warn" role="alert">Открытие не удалось. Попробуй ещё раз.</p>
    <div v-if="displayed.history.length" class="recents">
      <div class="recent-title">
        <h2>Открыто · {{ displayed.history.length }}</h2>
        <button class="secondary" @click="emit('replay')">
          <History />История открытий<ChevronRight />
        </button>
      </div>
      <div class="recent-grid">
        <button
          v-for="(entry, i) in displayed.history.slice(-4).reverse()"
          :key="i"
          class="record"
          @click="detail(entry.id)"
        >
          <Art :id="entry.id" />
          <span
            ><strong>{{ cards[entry.id]!.name }}</strong
            ><small>{{ caption(cards[entry.id]!) }}</small
            ><b
              >{{ tiers[entry.tier]
              }}<template v-if="imported && displayed.history.length - i <= imported">
                · Из кода</template
              ></b
            ></span
          >
        </button>
      </div>
    </div>
    <CaseOpening
      v-if="before && rewards.length"
      :before="before"
      :rewards="rewards"
      :pool="box.pool"
      @close="before = undefined"
      @detail="detail"
    />
    <Modal v-if="chances" title="Шансы" @close="chances = false">
      <div class="odds">
        <h2>Шансы · {{ box.name }}</h2>
        <p v-if="game.version === 1">В этой партии редкость выпадает отдельно от куклы.</p>
        <p v-else>
          Шансы зависят от шкатулки и выбранных линеек. При одинаковой редкости у нового выпуска вдвое
          больше шансов, чем у повтора.
        </p>
        <table>
          <thead>
            <tr>
              <th>Редкость</th>
              <th>{{ odds.guaranteed && !onlyRare ? 'Обычно' : 'Шанс' }}</th>
              <th v-if="odds.guaranteed && !onlyRare">С гарантией</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(tier, i) in tiers" :key="tier">
              <th scope="row"><i :style="{ backgroundColor: tierColors[i] }" />{{ tier }}</th>
              <td>{{ odds.normal[i] ? percent.format(odds.normal[i]!) : '—' }}</td>
              <td v-if="odds.guaranteed && !onlyRare">
                {{ odds.guaranteed[i] ? percent.format(odds.guaranteed[i]!) : '—' }}
              </td>
            </tr>
          </tbody>
        </table>
        <p v-if="!odds.guaranteed">
          Здесь доступны только обычные или необычные выпуски. Гарантия сохранится до открытия шкатулки с
          редкими выпусками или выше.
        </p>
        <p v-else-if="!onlyRare">
          После девяти открытий подряд без редкой куклы следующее открытие гарантирует редкую или выше.
          Счётчик общий для всех шкатулок и обнуляется при таком выпадении.
        </p>
      </div>
    </Modal>
  </section>
</template>

<style scoped>
.case-heading,
.playbar,
.recent-title,
.buttons,
.record {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.case-heading,
.playbar,
.recent-title {
  justify-content: space-between;
}
.case-heading {
  margin: 18px 0 16px;
}
.case-heading h1 {
  overflow-wrap: anywhere;
}
.photo-filter {
  color: var(--muted);
}
.photo-filter[aria-pressed='true'] {
  color: var(--accent);
}
.photo-filter span {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  border: 1px solid currentColor;
  border-radius: 5px;
}
.photo-filter[aria-pressed='true'] span {
  border-color: var(--accent);
  background: var(--accent);
  color: var(--panel);
}
.case-heading bdi {
  font-weight: 550;
  font-style: italic;
  color: var(--accent);
}
.case-heading h1,
.recent-title h2,
.odds h2,
.odds p {
  margin: 0;
}
.boxes {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: clamp(145px, 19%, 226px);
  gap: clamp(10px, 1.4vw, 20px);
  margin-top: 18px;
}
.case {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  border: 1px solid var(--line);
  gap: 8px;
  padding: clamp(12px, 1.3vw, 20px);
  overflow-wrap: anywhere;
  border-radius: clamp(16px, 2.1vw, 28px);
  background:
    radial-gradient(
      ellipse at 50% 34%,
      color-mix(in srgb, var(--glaze) 24%, transparent),
      transparent 65%
    ),
    var(--panel);
  transition:
    box-shadow 0.25s,
    border-color 0.25s;
}
.case[aria-pressed='true'] {
  border-color: var(--accent);
  box-shadow: inset 0 0 0 1px var(--accent);
}
.selection {
  display: grid;
  place-items: center;
  position: absolute;
  right: 14px;
  top: 14px;
  width: 24px;
  height: 24px;
  border: 1px solid var(--line);
  border-radius: 50%;
  background: var(--panel);
}
.case[aria-pressed='true'] .selection {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--paper);
}
.selection svg {
  width: 16px;
  height: 16px;
}
.case-art {
  display: grid;
  place-items: center;
  aspect-ratio: 240/210;
  width: min(78%, 226px);
  transition: transform 0.28s;
}
.case-art .jewel {
  display: block;
  width: 100%;
  height: auto;
  filter: hue-rotate(var(--hue)) drop-shadow(0 10px 8px #2a0a2422);
}
.case-info {
  container-type: inline-size;
  width: 100%;
  display: grid;
  gap: inherit;
}
.case-title {
  font: 600 min(11.5cqi, clamp(1.25rem, 2vw, 1.8rem))/1.2 var(--serif);
}
.record small {
  color: var(--muted);
  font-size: 0.84rem;
}
.case-total {
  color: var(--accent);
  font-weight: 800;
  font-size: 0.81rem;
  padding-top: 5px;
  font-variant-numeric: tabular-nums;
}
.playbar {
  margin-top: 22px;
  gap: 20px;
}
.open-controls {
  display: flex;
  gap: 8px;
}
.open-controls .multiplier {
  width: 60px;
  padding-inline: 0;
  font-variant-numeric: tabular-nums;
}
.multiplier.multiple {
  color: var(--accent);
  border-color: var(--accent);
  background: var(--soft);
}
.pity {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 5px 12px;
  flex: 1 1 270px;
  max-width: 400px;
  font-size: 0.89rem;
}
.pity strong {
  grid-column: span 2;
}
.pity small {
  font-weight: 700;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.meter {
  display: flex;
  gap: 4px;
}
.meter i {
  height: 6px;
  flex: 1;
  background: var(--line);
  border-radius: 10px;
}
.meter .filled {
  background: var(--accent);
}
.recents {
  border-top: 1px solid var(--line);
  margin-top: clamp(28px, 4vw, 58px);
  padding-top: 24px;
}
.recent-title {
  margin-bottom: 20px;
}
.recent-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(270px, 100%), 1fr));
  gap: 12px;
}
.record {
  flex-wrap: nowrap;
  text-align: left;
  border-radius: 16px;
  padding: 8px;
  background: var(--panel);
  border: 1px solid var(--line);
  transition: border-color 0.2s;
}
.record:hover {
  border-color: var(--accent);
}
.record .art {
  position: relative;
  display: block;
  flex: 0 0 min(48%, 168px);
  aspect-ratio: 4/5;
  border-radius: 10px;
  overflow: hidden;
}
.record span:not(.art) {
  display: grid;
  gap: 2px;
  overflow-wrap: anywhere;
}
.record b {
  color: var(--accent);
  font-size: 0.78rem;
}
.odds {
  display: grid;
  gap: 12px;
  padding: clamp(20px, 5vw, 36px);
}
.odds h2 {
  padding-right: 34px;
}
.odds p {
  line-height: 1.55;
  color: var(--muted);
  font-size: 0.92rem;
}
.odds table {
  width: 100%;
  font-size: clamp(0.72rem, 2.6vw, 0.88rem);
  font-variant-numeric: tabular-nums;
  border-collapse: collapse;
  overflow-wrap: anywhere;
}
.odds th,
.odds td {
  text-align: right;
  border-bottom: 1px solid var(--line);
  padding: 8px 0 8px 4px;
}
.odds th:first-child {
  text-align: left;
  padding-left: 0;
}
.odds thead th {
  color: var(--accent);
}
.odds th i {
  display: inline-block;
  width: 7px;
  height: 7px;
  margin-right: 8px;
  transform: rotate(45deg);
  border-radius: 1px;
}
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .case:enabled:hover .case-art {
    transform: translateY(-4px) scale(1.03);
  }
}
@media (max-width: 700px) {
  .case-title {
    font-size: min(11.5cqi, 1.12rem);
  }
  .case-total {
    padding-top: 0;
    font-size: 0.72rem;
  }
  .playbar {
    justify-content: center;
  }
  .pity {
    max-width: none;
    flex-basis: 100%;
  }
  .buttons {
    justify-content: center;
    gap: 8px;
  }
  .buttons button {
    padding: 10px 15px;
    font-size: 0.84rem;
  }
}
.rack-nav {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 16px;
}
.rack-nav strong {
  flex: 1;
  overflow-wrap: anywhere;
}
.rack-nav .circle {
  width: 36px;
}
.boxes {
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  overscroll-behavior-x: contain;
  scrollbar-width: thin;
  padding: 5px 2px 12px;
  margin: 6px -2px 0;
}
.boxes .case {
  scroll-snap-align: start;
  justify-content: center;
  text-align: center;
  padding: 12px 8px;
  gap: 5px;
}
.boxes .case-art {
  width: 76%;
  max-width: 145px;
}
.boxes .case-title {
  font-size: clamp(16px, 1.55vw, 21px);
}
.boxes .selection {
  top: 8px;
  right: 8px;
}
@media (max-width: 600px) {
  .boxes {
    grid-auto-columns: min(68%, 156px);
  }
  .boxes .case-art {
    width: 84px;
  }
}
</style>
