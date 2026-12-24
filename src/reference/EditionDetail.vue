<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Expand,
  Link,
} from '@lucide/vue'
import Modal from '../components/Modal.vue'
import Picture from '../components/Picture.vue'
import { tierColors } from '../game/caseReel'
import { tiers } from '../game/deck'
import { editionPath } from '../game/routes'
import { photoSize, type Article } from './library'
import { runFor } from './production'
import { rarityDetails, raritySources } from './rarity'

const props = defineProps<{ active: Article }>()
const emit = defineEmits<{ close: [] }>()
const slide = ref(0)
const gallery = computed(() => props.active.photos)
const current = computed(() => gallery.value[slide.value])
const rating = computed(() => rarityDetails(props.active.id))
const tier = computed(() => rating.value.tier)
const showRating = ref(false)
const points = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 })
const factors = computed(() => {
  const { value, exclusivity, circulation, weights } = rating.value
  return [
    { label: 'Коллекционная ценность', score: value, weight: weights.value },
    { label: 'Эксклюзивность', score: exclusivity, weight: weights.exclusivity },
    { label: 'Размер тиража', score: circulation ?? 0, weight: weights.circulation },
  ].filter((factor) => factor.weight)
})
const run = computed(() => runFor(props.active.id))
const sources = computed(() => {
  const links = new Map<string, string>()
  for (const url of props.active.sources ?? []) {
    const label = sourceLabel(url)
    links.set(url, label === 'Mattel' ? 'О линейке' : label)
  }
  for (const { url, label } of raritySources(props.active.id)) {
    if (!links.has(url)) links.set(url, label)
  }
  links.delete(props.active.url)
  if (run.value.source) links.delete(run.value.source)
  const counts = new Map<string, number>()
  return Array.from(links, ([url, label]) => {
    const count = (counts.get(label) ?? 0) + 1
    counts.set(label, count)
    return { url, label: count > 1 ? label + ' ' + count : label }
  })
})
const copied = ref<'code' | 'link'>()
const manual = ref('')
async function copy(kind: 'code' | 'link') {
  const path = editionPath(props.active.id)
  const value = kind === 'code' ? 'DL-C-' + props.active.id : new URL(path, location.origin).href
  manual.value = ''
  copied.value = undefined
  try {
    await navigator.clipboard.writeText(value)
    copied.value = kind
  } catch {
    manual.value = value
  }
}

function move(by: number) {
  const length = gallery.value.length
  if (length) slide.value = (slide.value + by + length) % length
}

function keydown(event: KeyboardEvent) {
  if (gallery.value.length < 2 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)
    return
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault()
    move(event.key === 'ArrowLeft' ? -1 : 1)
  }
}

let touch: Touch | undefined
function swipe(event: TouchEvent) {
  const end = event.changedTouches[0]
  if (!touch || !end || touch.identifier !== end.identifier) return
  const x = end.clientX - touch.clientX
  const y = end.clientY - touch.clientY
  touch = undefined
  if (Math.abs(x) > Math.max(40, Math.abs(y) * 1.5)) move(x < 0 ? 1 : -1)
}

function variants(src: string, widths: number[]) {
  if (photoSize(src, widths[0]) === src) return undefined
  return widths.map((width) => photoSize(src, width) + ' ' + width + 'w').join(', ')
}

function sourceLabel(url: string) {
  const host = new URL(url).hostname
  if (host.endsWith('toysisters.com')) return 'Toy Sisters'
  if (host.endsWith('strawberryreef.com')) return 'Strawberry Reef'
  if (host.endsWith('littlestpetshop.com')) return 'Littlest Pet Shop'
  if (host.endsWith('dollect.net')) return 'Dollect'
  if (host.endsWith('lookinbratz.com')) return 'Lookin’ Bratz'
  if (host.endsWith('jgroove.jp') || host.endsWith('jpgroove.com')) return 'Groove'
  if (host.endsWith('blythopia.com')) return 'Blythopia'
  if (host.endsWith('integritydolls.info')) return 'Integrity Dolls'
  if (host.endsWith('pullipsandjunk.com')) return 'Pullips and Junk'
  if (host.endsWith('mlpmerch.com')) return 'MLP Merch'
  if (host.endsWith('lpsmerch.com')) return 'LPS Merch'
  if (host.endsWith('lol-dolls.com')) return 'LOL Dolls'
  if (host.endsWith('thetoypool.com')) return 'The Toy Pool'
  if (host.endsWith('kidslolsurprise.com') || host.endsWith('mgae.com')) return 'MGA'
  if (host.endsWith('dollshobby.club')) return 'DollsHobby'
  if (host === 'www.rakuten.ne.jp' && url.includes('/tokyoalice/')) return 'Tokyo Alice'
  if (host === 'genki-heiwado.com') return 'Genki Heiwado'
  if (host === 'dollspana.com') return 'Dolls Pana'
  if (host === 'thedollexchange.com') return 'The Doll Exchange'
  if (host.endsWith('jnltradinginc.com')) return 'JNL Trading'
  if (host === 'toywiz.com') return 'ToyWiz'
  if (host === 'www.netoff.co.jp') return 'NetOff'
  if (host.endsWith('youloveit.com')) return 'YouLoveIt'
  if (host.endsWith('thetoyinsider.com')) return 'The Toy Insider'
  if (host.endsWith('winxclub.com')) return 'Winx Club'
  if (host.includes('.ebay.')) return 'eBay'
  if (host === 'checkmystuff.com') return 'Сравнимые продажи'
  if (host === 'lpsqueen.com') return 'Предложение LPS Queen'
  if (host === 'shopkins.fandom.com') return 'Shopkins Wiki'
  if (host.endsWith('eahmerch.com')) return 'EAH Merch'
  if (host === 'mh-merch.com') return 'Данные MH Merch'
  if (host === 'mhcollector.com') return 'MHcollector'
  if (host === 'www.actionfigureinsider.com') return 'Action Figure Insider'
  if (host === 'www.walmart.com') return 'Walmart'
  if (host === 'service.mattel.com') return 'Характеристики Mattel'
  return host.endsWith('.mattel.com') ? 'Mattel' : host.replace(/^www\./, '')
}
</script>

<template>
  <Modal :title="active.name + ', ' + active.line" fullscreen @keydown="keydown" @close="emit('close')">
    <article class="edition" :class="{ 'text-only': !current }">
      <section
        v-if="current"
        class="gallery"
        :class="{ single: gallery.length === 1 }"
        aria-label="Фотографии выпуска"
      >
        <div
          class="photo"
          @touchstart.passive="touch = $event.touches.length === 1 ? $event.touches[0] : undefined"
          @touchend.passive="swipe"
          @touchcancel="touch = undefined"
        >
          <Picture
            :key="current"
            :fallback="current"
            :src="photoSize(current, 1200)"
            :alt="active.name + ', фото ' + (slide + 1)"
            priority
            :srcset="variants(current, [480, 720, 960, 1200, 1440, 2000])"
            sizes="(max-width: 739px) 100vw, (max-aspect-ratio: 6/5) 100vw, 56vw"
          />
          <a
            v-if="active.url"
            class="circle full-size"
            :href="current"
            target="_blank"
            rel="noopener noreferrer"
            title="Открыть в полном размере"
            aria-label="Открыть снимок в полном размере в новой вкладке"
            ><Expand
          /></a>
          <template v-if="gallery.length > 1">
            <button class="circle previous" aria-label="Предыдущий снимок" @click="move(-1)">
              <ChevronLeft />
            </button>
            <button class="circle following" aria-label="Следующий снимок" @click="move(1)">
              <ChevronRight />
            </button>
            <span class="position" aria-live="polite">{{ slide + 1 }} / {{ gallery.length }}</span>
          </template>
        </div>
        <div v-if="gallery.length > 1" class="strip">
          <button
            v-for="(src, i) in gallery"
            :key="src"
            :aria-label="'Показать снимок ' + (i + 1)"
            :aria-pressed="slide === i"
            @click="slide = i"
          >
            <Picture :src="photoSize(src, 160)" :fallback="src" alt="" />
          </button>
        </div>
      </section>
      <div class="entry">
        <p class="eyebrow">
          {{
            active.franchise && !active.line.startsWith(active.franchise)
              ? active.franchise + ' · '
              : ''
          }}{{ active.line }}
        </p>
        <h2>{{ active.name }}</h2>
        <p class="metadata">
          {{
            [
              [active.year, ...(active.reissues ?? [])].filter(Boolean).join(', '),
              active.generation !== active.franchise ? active.generation : '',
              active.reference ? '' : active.id,
            ]
              .filter(Boolean)
              .join(' · ')
          }}
          <template v-if="active.variant"> · {{ active.variant }}</template>
          <template v-if="active.set && !active.variant?.toLowerCase().includes('набор')">
            · Набор</template
          >
        </p>
        <dl class="facts">
          <div>
            <dt>Редкость</dt>
            <dd>
              <button
                class="tier"
                :aria-expanded="showRating"
                :aria-label="tiers[tier] + ' · Расчёт редкости'"
                @click="showRating = !showRating"
              >
                <i :style="{ backgroundColor: tierColors[tier] }" />{{ tiers[tier] }}
                <ChevronDown />
              </button>
            </dd>
          </div>
          <div>
            <dt>Тираж</dt>
            <dd>
              {{ run.label }}
              <a v-if="run.source" :href="run.source" target="_blank" rel="noopener noreferrer">
                {{ run.note === 'Источник' ? sourceLabel(run.source) : run.note }} <ArrowUpRight />
              </a>
              <span v-else class="estimate">{{ run.note }}</span>
            </dd>
          </div>
        </dl>
        <dl v-if="showRating" class="rating" aria-label="Расчёт редкости">
          <div v-for="factor in factors" :key="factor.label">
            <dt>{{ factor.label }}</dt>
            <dd>{{ points.format((factor.score * factor.weight) / 100) }} из {{ factor.weight }}</dd>
          </div>
          <div>
            <dt>Итого</dt>
            <dd>{{ points.format(rating.score) }} из 100</dd>
          </div>
        </dl>
        <p v-if="showRating && active.evidence" class="metadata">{{ active.evidence }}</p>
        <p v-if="!active.franchise">{{ active.description }}</p>
        <template v-if="active.history">
          <h3>История выпуска</h3>
          <p>{{ active.history }}</p>
        </template>
        <p v-if="active.designer && !active.history.includes(active.designer)" class="metadata">
          Дизайнер — {{ active.designer }}
        </p>
        <template v-if="active.detail">
          <h3>Детали</h3>
          <p>{{ active.detail }}</p>
        </template>
        <div class="row share-edition">
          <button class="link" @click="copy('code')">
            <Check v-if="copied === 'code'" /><Copy v-else />{{
              copied === 'code' ? 'Код скопирован' : 'Код выпуска'
            }}
          </button>
          <button class="link" @click="copy('link')">
            <Check v-if="copied === 'link'" /><Link v-else />{{
              copied === 'link' ? 'Ссылка скопирована' : 'Скопировать ссылку'
            }}
          </button>
        </div>
        <input
          v-if="manual"
          readonly
          aria-label="Скопируй текст"
          :value="manual"
          @click="($event.target as HTMLInputElement).select()"
        />
        <div v-if="active.url" class="links">
          <a
            v-if="active.url !== run.source"
            :href="active.url"
            target="_blank"
            rel="noopener noreferrer"
            >{{ sourceLabel(active.url) }} <ArrowUpRight
          /></a>
          <a
            v-if="
              active.reference ||
              /(?:mlpmerch|lpsmerch|lol-dolls|eahmerch|thetoypool)\.com\//.test(active.url)
            "
            href="https://creativecommons.org/licenses/by-nc/4.0/"
            target="_blank"
            rel="noopener noreferrer"
            >CC BY-NC 4.0 <ArrowUpRight
          /></a>
          <a
            v-for="source in sources"
            :key="source.url"
            :href="source.url"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ source.label }} <ArrowUpRight />
          </a>
        </div>
      </div>
    </article>
  </Modal>
</template>

<style scoped>
.share-edition {
  margin-top: 20px;
  gap: 4px 20px;
}
.entry input {
  width: 100%;
  padding: 8px;
  border: 1px solid var(--line);
  border-radius: 12px;
  color: var(--ink);
  background: var(--paper);
}
.links,
.links a,
.facts a {
  display: flex;
  align-items: center;
}
.links svg,
.facts svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}
.gallery :deep(img) {
  transition: none;
  transform: none;
  animation: none;
}
.gallery :deep(.broken) {
  background: var(--soft);
  color: var(--ink);
  text-align: center;
  font-size: 0.8rem;
}
.metadata {
  margin: 0 0 16px;
  font-size: 0.8rem;
  font-weight: 600;
  line-height: 1.45;
  color: var(--muted);
}
.facts {
  display: flex;
  flex-wrap: wrap;
  gap: 12px clamp(18px, 3vw, 44px);
  margin: 0 0 18px;
  padding-block: 12px;
  border-block: 1px solid var(--line);
  line-height: 1.45;
}
.facts dt {
  color: var(--muted);
  font-size: 0.8rem;
  font-weight: 600;
}
.facts dd {
  margin: 3px 0 0;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
}
.tier {
  display: inline-flex;
  align-items: center;
  font: inherit;
}
.tier svg {
  margin-left: 5px;
  color: var(--muted);
}
.tier[aria-expanded='true'] svg {
  transform: rotate(180deg);
}
.rating {
  display: grid;
  gap: 6px;
  font-size: 0.85rem;
  line-height: 1.4;
  margin: 0 0 18px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line);
}
.rating div {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}
.rating dd {
  margin: 0;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.rating div:last-child {
  font-weight: 750;
}
.facts i {
  display: inline-block;
  width: 0.55em;
  height: 0.55em;
  margin: 0 0.55em 0.05em 0.1em;
  border-radius: 2px;
  transform: rotate(45deg);
}
.facts a,
.estimate {
  margin-top: 3px;
}
.estimate {
  display: block;
  color: var(--muted);
  font-size: 0.8rem;
  font-weight: 600;
}
.edition {
  display: grid;
  min-height: 100%;
  align-items: center;
  grid-template-columns: minmax(0, 1.36fr) minmax(0, 1fr);
}
.edition.text-only {
  display: grid;
  grid-template-columns: minmax(0, 48rem);
  justify-content: center;
}
.text-only .entry {
  padding-top: max(72px, 6dvh);
}
.gallery {
  min-width: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr) auto;
  gap: 10px;
  align-self: start;
  position: sticky;
  top: 0;
  height: max(240px, var(--dialog-height));
  padding: var(--pad);
  background: var(--paper);
}
.photo {
  position: relative;
  touch-action: pan-y pinch-zoom;
  background: #fff;
  border-radius: 18px;
  overflow: hidden;
}
.gallery.single {
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  gap: 0;
}
.photo .circle {
  position: absolute;
  background: var(--panel);
  color: var(--ink);
  border: 1px solid var(--line);
  text-decoration: none;
  box-shadow: 0 2px 6px #160a1612;
}
.full-size {
  top: 12px;
  left: 12px;
}
.previous,
.following {
  top: calc(50% - 21px);
}
.previous {
  left: 10px;
}
.following {
  right: 10px;
}
.position {
  position: absolute;
  bottom: 10px;
  right: 10px;
  padding: 4px 10px;
  border-radius: 14px;
  font-size: 0.8rem;
  font-variant-numeric: tabular-nums;
  background: var(--panel);
  color: var(--ink);
}
.strip {
  display: flex;
  gap: 10px;
  align-items: center;
  justify-content: safe center;
  padding: 6px;
  overflow: auto;
  scrollbar-width: thin;
}
.strip button {
  flex: none;
  width: clamp(44px, 8vmin, 80px);
  padding: 0;
  border-radius: 12px;
  overflow: hidden;
  aspect-ratio: 1;
  background: #fff;
  border: 2px solid transparent;
  cursor: pointer;
}
.strip button[aria-pressed='true'] {
  border-color: var(--accent);
}
.strip :deep(.broken) {
  font-size: 0;
}
.entry {
  min-width: 0;
  max-width: 48rem;
  padding: clamp(46px, 5vh, 80px) clamp(28px, 4vw, 84px) 40px clamp(22px, 3vw, 64px);
  font-size: clamp(1rem, 1.1vw, 1.2rem);
  line-height: 1.65;
  overflow-wrap: anywhere;
}
.entry .eyebrow {
  margin: 0 36px 10px 0;
}
.entry h2 {
  font: 600 clamp(1.8rem, 3.5vw, 3.75rem)/1.14 var(--serif);
  margin: 0 0 9px;
  letter-spacing: -0.025em;
}
.entry h3 {
  margin: 22px 0 6px;
}
.entry p:not(.eyebrow, .metadata) {
  margin: 0 0 10px;
}
.links {
  flex-wrap: wrap;
  gap: 14px;
  border-top: 1px solid var(--line);
  padding-top: 18px;
  margin-top: 24px;
}
.links a,
.facts a {
  gap: 2px;
  color: var(--accent);
  font-size: 0.8rem;
  font-weight: 700;
  text-decoration: none;
}
.links a:hover,
.facts a:hover {
  text-decoration: underline;
}
@media (min-width: 980px) and (min-aspect-ratio: 6/5), (max-height: 500px) and (min-width: 740px) {
  .gallery {
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
  }
  .strip {
    grid-area: 1 / 1;
    flex-direction: column;
  }
}
@media (max-height: 240px) {
  .gallery {
    position: static;
  }
}
@media (max-width: 739px), (max-aspect-ratio: 6/5) {
  .edition {
    display: block;
  }
  .gallery {
    padding: 0;
    position: static;
    height: auto;
    grid-template-rows: auto auto;
  }
  .photo {
    border-radius: 0;
    height: min(100vw, max(240px, 65dvh));
  }
  .strip {
    padding-inline: 12px;
  }
  .entry {
    padding: 18px clamp(15px, 5vw, 36px) 36px;
    margin-inline: auto;
  }
  .entry .eyebrow {
    margin-right: 0;
  }
}
</style>
