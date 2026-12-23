<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Check, ChevronLeft, ChevronRight, Crown, Pause, Play } from '@lucide/vue'
import { compareGames, favorites, stageTitle, type ReplayGame } from '../game/comparison'
import { caption, cards, modes } from '../game/deck'
import Art from './Art.vue'
import CollectionShelf from './CollectionShelf.vue'
import CupBracket from './CupBracket.vue'

const props = defineProps<{ game: ReplayGame; other?: ReplayGame; named?: boolean }>()
const emit = defineEmits<{ detail: [id: string] }>()
const players = computed(() => {
  const first = { game: props.game, title: 'Твой выбор' }
  return props.other ? [first, { game: props.other, title: 'Другой игрок' }] : [first]
})
const comparison = computed(() => props.other && compareGames(props.game, props.other))
const percentage = computed(() => {
  const result = comparison.value
  if (!result?.total) return ''
  const ratio = result.matches / result.total
  if (ratio > 0 && ratio < 0.01) return 'Меньше 1%'
  if (ratio < 1 && ratio > 0.99) return 'Больше 99%'
  return Math.round(ratio * 100) + '%'
})
const length = computed(() => Math.max(props.game.history.length, props.other?.history.length ?? 0))
const cursor = ref(0)
const playing = ref(false)
const slider = ref<HTMLInputElement>()
const group = ref(0)
const limit = ref(12)
const atEnd = computed(() => cursor.value === length.value)
const position = computed(() => (atEnd.value ? 'Итоги' : `Раунд ${cursor.value + 1} из ${length.value}`))
const status = computed(() => comparison.value?.steps[cursor.value])
const separate = computed(() => status.value === 'unrelated' || status.value === 'missing')
const boards = computed(() => {
  const index = cursor.value
  const paired = props.other && !separate.value
  const rows = paired ? players.value.slice(0, 1) : players.value
  return rows.map(({ game, title }) => {
    const round = game.history[index]
    return {
      title,
      options: round?.ids.map((id) => {
        const first = round.picks.includes(id)
        const second = paired && props.other?.history[index]?.picks.includes(id)
        let label = ''
        if (first && second) label = 'Оба игрока'
        else if (first) label = paired ? 'Твой выбор' : 'Выбрано'
        else if (second) label = 'Другой игрок'
        return { id, label }
      }),
    }
  })
})
const groups = computed(() => {
  const result = comparison.value
  if (result) {
    return [
      { title: props.game.mode === 'build' ? 'Общие куклы' : 'Общие фаворитки', ids: result.common },
      { title: 'Только у тебя', ids: result.yours },
      { title: 'Только у другого игрока', ids: result.theirs },
    ]
  }
  if (props.game.mode === 'cup' && props.game.winner) return []
  const title = props.game.mode === 'build' ? 'Коллекция за партию' : 'Фаворитки'
  return [{ title, ids: favorites(props.game) }]
})
const selected = computed(() => groups.value[group.value])

function seek(index: number) {
  playing.value = false
  cursor.value = index
}

function toggle() {
  if (atEnd.value) cursor.value = 0
  playing.value = !playing.value
}

function showRound(event: Event) {
  seek(Number((event.target as HTMLSelectElement).value))
  slider.value?.focus()
}

function showGroup(index: number) {
  group.value = index
  limit.value = 12
}

function detail(id: string) {
  playing.value = false
  emit('detail', id)
}

function pauseIfHidden() {
  if (document.hidden) playing.value = false
}

watch(
  [() => props.game, () => props.other],
  () => {
    seek(props.other ? length.value : 0)
    showGroup(0)
  },
  { immediate: true },
)
watch(playing, (active, _, cleanup) => {
  if (!active) return
  const timer = window.setInterval(() => {
    if (document.querySelector('dialog[open]')) return
    cursor.value++
    if (atEnd.value) playing.value = false
  }, 3500)
  cleanup(() => window.clearInterval(timer))
})
onMounted(() => document.addEventListener('visibilitychange', pauseIfHidden))
onBeforeUnmount(() => document.removeEventListener('visibilitychange', pauseIfHidden))
</script>

<template>
  <section class="replay">
    <header>
      <p v-if="game.mode !== 'recording' && !named" class="eyebrow">{{ modes[game.mode] }}</p>
      <h1>{{ other ? 'Сравнение партий' : 'Повтор партии' }}</h1>
    </header>

    <p v-if="!length" class="hint">Пока нет сыгранных раундов.</p>
    <template v-else>
      <div class="timeline" role="group" aria-label="Управление повтором">
        <div class="transport">
          <button class="circle" aria-label="Назад" :disabled="!cursor" @click="seek(cursor - 1)">
            <ChevronLeft />
          </button>
          <button
            class="circle toggle"
            :aria-label="playing ? 'Пауза' : 'Воспроизвести'"
            @click="toggle"
          >
            <Pause v-if="playing" /><Play v-else />
          </button>
          <button class="circle" aria-label="Вперёд" :disabled="atEnd" @click="seek(cursor + 1)">
            <ChevronRight />
          </button>
        </div>
        <span class="position" aria-live="polite">{{ position }}</span>
        <input
          ref="slider"
          type="range"
          min="0"
          :max="length"
          :value="cursor"
          aria-label="Позиция повтора"
          :aria-valuetext="position"
          @input="seek(($event.target as HTMLInputElement).valueAsNumber)"
        />
        <button class="link" @click="seek(atEnd ? 0 : length)">
          {{ atEnd ? 'С начала' : 'К итогам' }}
        </button>
      </div>

      <template v-if="!atEnd">
        <div>
          <h2>{{ stageTitle(game, cursor) }}</h2>
          <p v-if="status === 'unrelated'" class="hint">
            У игроков разные куклы. Этот раунд не влияет на процент совпадений.
          </p>
          <p v-else-if="status === 'missing'" class="hint">Раунд сыгран только в одной партии.</p>
        </div>
        <div class="boards" :class="{ split: separate }">
          <div v-for="board in boards" :key="board.title" class="board">
            <h3 v-if="separate">{{ board.title }}</h3>
            <p v-if="!board.options" class="hint">Раунд не сыгран</p>
            <div
              v-else
              class="options"
              :style="{ '--count': board.options.length === 4 ? 2 : Math.min(3, board.options.length) }"
            >
              <button
                v-for="option in board.options"
                :key="option.id"
                class="choice"
                :class="{ chosen: option.label }"
                @click="detail(option.id)"
              >
                <Art :id="option.id" priority large />
                <strong>{{ cards[option.id]!.name }}</strong>
                <span class="hint">{{ caption(cards[option.id]!) }}</span>
                <span class="selection">
                  <Check v-if="option.label" aria-hidden="true" />{{ option.label }}
                </span>
              </button>
            </div>
          </div>
        </div>
      </template>

      <div v-else-if="!other && game.mode === 'build' && !game.current" class="picks">
        <h2>Коллекция за партию · {{ game.collected.length }}</h2>
        <CollectionShelf :ids="game.collected" @detail="detail" />
      </div>

      <template v-else>
        <div v-if="comparison" class="score">
          <div v-if="comparison.total">
            <h2>{{ percentage }} совпадений</h2>
            <p>Одинаковые решения · {{ comparison.matches }} из {{ comparison.total }}</p>
            <p class="hint">Учитываются только раунды с одинаковыми куклами.</p>
          </div>
          <h3 v-else>Нет раундов для сравнения</h3>
          <div>
            <p v-if="comparison.comparable">
              Раунды с разным выбором · {{ comparison.differences.length }} из
              {{ comparison.comparable }}
            </p>
            <p v-if="comparison.unrelated" class="hint">
              С разным составом кукол · {{ comparison.unrelated }}
            </p>
            <p v-if="comparison.missing" class="hint">
              Сыграно одним игроком · {{ comparison.missing }}
            </p>
            <select
              v-if="comparison.differences.length"
              aria-label="Перейти к разным решениям"
              @change="showRound"
            >
              <option value="" selected disabled>Смотреть различия</option>
              <option v-for="index in comparison.differences" :key="index" :value="index">
                Раунд {{ index + 1 }} · {{ stageTitle(game, index) }}
              </option>
            </select>
          </div>
        </div>

        <div class="boards" :class="{ split: other }">
          <div v-for="player in players" :key="player.title" class="result">
            <h3 v-if="other">{{ player.title }}</h3>
            <button
              v-if="player.game.mode === 'cup' && player.game.winner"
              class="champion"
              @click="detail(player.game.winner)"
            >
              <Art :id="player.game.winner" priority />
              <span>
                <span class="eyebrow"><Crown aria-hidden="true" />Победительница</span>
                <strong>{{ cards[player.game.winner]!.name }}</strong>
                <span class="hint">{{ caption(cards[player.game.winner]!) }}</span>
              </span>
            </button>
            <p v-else class="hint">
              Сыграно раундов · {{ player.game.history.length }}
              <template v-if="player.game.total"> из {{ player.game.total }}</template>
            </p>
            <CupBracket v-if="player.game.mode === 'cup' && player.game.winner" :game="player.game" />
          </div>
        </div>

        <div v-if="selected && (!comparison || comparison.total)" class="picks">
          <div v-if="other" class="chips" role="group" aria-label="Выборы в сравнимых раундах">
            <button
              v-for="(item, index) in groups"
              :key="item.title"
              :aria-pressed="index === group"
              @click="showGroup(index)"
            >
              {{ item.title }} · {{ item.ids.length }}
            </button>
          </div>
          <h2 v-else>{{ selected.title }} · {{ selected.ids.length }}</h2>
          <p v-if="!selected.ids.length" class="hint">Нет таких кукол</p>
          <div v-else class="gallery">
            <button
              v-for="id in selected.ids.slice(0, limit)"
              :key="id"
              class="choice"
              @click="detail(id)"
            >
              <Art :id="id" />
              <strong>{{ cards[id]!.name }}</strong>
              <span class="hint">{{ caption(cards[id]!) }}</span>
            </button>
          </div>
          <button v-if="limit < selected.ids.length" class="secondary" @click="limit += 24">
            Показать ещё
          </button>
        </div>
      </template>
    </template>
  </section>
</template>

<style scoped>
.replay {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(18px, 2.4vw, 32px);
  text-align: center;
  overflow-wrap: anywhere;
}
.replay h1,
.replay h2 + .hint {
  margin-top: 6px;
}
.timeline,
.score {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px clamp(14px, 2vw, 28px);
  padding: 14px clamp(14px, 2vw, 24px);
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 22px;
  box-shadow: var(--shadow);
}
.timeline {
  width: min(100%, 900px);
  justify-self: center;
}
.timeline input {
  flex: 1;
  margin: 0;
  height: 34px;
  cursor: pointer;
}
.position {
  min-width: 142px;
  font-size: 14px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.timeline .link {
  min-width: 70px;
}
.transport,
.selection,
.champion .eyebrow {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
.toggle {
  background: var(--accent);
  color: var(--paper);
  border: 0;
}
.boards,
.board,
.result,
.picks {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 18px;
  align-content: start;
}
.split {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(16px, 2.4vw, 30px);
}
.board {
  container-type: inline-size;
}
.options,
.gallery {
  display: grid;
  gap: clamp(8px, 1.2vw, 16px);
  justify-content: center;
}
.options {
  grid-template-columns: repeat(var(--count), minmax(0, 460px));
}
@container (max-width: 660px) {
  .options {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.choice,
.champion {
  border: 1px solid var(--line);
  background: var(--panel);
  box-shadow: var(--shadow);
  border-radius: clamp(12px, 2vw, 20px);
  overflow: hidden;
}
.choice {
  display: flex;
  flex-direction: column;
  text-align: left;
  min-width: 0;
  padding-bottom: 12px;
}
.choice strong,
.choice .hint {
  margin: 0 8%;
  max-width: 84%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.choice strong {
  margin-top: 11px;
  font-size: clamp(14px, 1.5vw, 17px);
}
.choice .hint {
  font-size: 12px;
}
.selection {
  margin: 6px 6px 0;
  min-height: 24px;
  font-size: 13px;
  font-weight: 800;
  color: var(--accent);
  align-self: center;
}
.selection svg {
  width: 16px;
}
.chosen {
  border-color: var(--accent);
  background: var(--soft);
  box-shadow: 0 0 0 1px var(--accent);
}
.score {
  text-align: left;
  padding-block: 22px;
  flex-wrap: wrap;
}
.score h2 {
  margin-bottom: 8px;
  color: var(--accent);
}
.score > div {
  min-width: 0;
}
.score select {
  max-width: 100%;
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 10px;
  margin-top: 10px;
  cursor: pointer;
  background: var(--paper);
}
.champion {
  display: grid;
  grid-template-columns: min(44%, 232px) minmax(0, 1fr);
  align-items: center;
  width: min(100%, 560px);
  justify-self: center;
  text-align: left;
  background: linear-gradient(120deg, var(--panel), var(--soft));
}
.champion > span:last-child {
  padding: clamp(12px, 2vw, 24px);
}
.champion .eyebrow {
  justify-content: start;
  letter-spacing: 0.06em;
  font-size: 11px;
}
.champion strong {
  display: block;
  margin: 6px 0;
  font: 650 clamp(20px, 2.5vw, 32px)/1.14 var(--serif);
}
.picks .chips {
  justify-content: center;
}
.gallery {
  grid-template-columns: repeat(auto-fit, minmax(min(230px, 45%), 280px));
}
.picks .secondary {
  justify-self: center;
}
@media (hover: hover) {
  .choice:hover,
  .champion:hover {
    border-color: var(--accent);
  }
}
@media (max-width: 810px) {
  .split {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 620px) {
  .timeline {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 4px 8px;
    padding-block: 10px;
  }
  .transport {
    justify-self: start;
  }
  .position {
    min-width: 0;
    text-align: right;
  }
  .timeline input {
    width: 100%;
  }
  .timeline .link {
    justify-self: end;
  }
  .gallery {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 360px) {
  .timeline {
    grid-template-columns: minmax(0, 1fr);
  }
  .transport,
  .position,
  .timeline .link {
    justify-self: center;
  }
  .champion .eyebrow {
    flex-wrap: wrap;
  }
}
</style>
