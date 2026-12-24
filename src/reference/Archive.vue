<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import Play from '../components/Play.vue'
import { editionPath } from '../game/routes'
import ReferenceImage from './ReferenceImage.vue'
import { brandNames, franchiseOf } from '../game/deck'
import { useCatalog } from './catalog'
import { hasPhoto } from './collections'
import CatalogFilters from './CatalogFilters.vue'

const props = defineProps<{ deferList?: boolean }>()
const ready = ref(!props.deferList)
const catalog = useCatalog(true)
const { shown, filtering, reset } = catalog

const batch = 64
const limit = ref(batch)
const visible = computed(() => shown.value.slice(0, limit.value))
const more = ref<HTMLElement>()
let observer: IntersectionObserver | undefined
function expand() {
  limit.value = Math.min(shown.value.length, limit.value + batch)
}
function selection(value: string) {
  const names = catalog.filters.value.franchise
  catalog.filters.value.franchise = names.includes(value)
    ? names.filter((n) => n !== value)
    : [...names, value]
}
watch(shown, () => {
  limit.value = batch
})
watch(more, (el) => {
  observer?.disconnect()
  if (!el || !('IntersectionObserver' in window)) return
  observer = new IntersectionObserver(
    (events) => {
      if (events.some((e) => e.isIntersecting)) expand()
    },
    { rootMargin: '0px 0px 750px' },
  )
  observer.observe(el)
})
onMounted(() => {
  ready.value = true
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <Play>
    <template #catalog="{ open }">
      <main v-if="ready" class="wrap archive">
        <h1>Каталог</h1>
        <div class="brands chips" role="group" aria-label="Франшизы">
          <button
            :aria-pressed="!catalog.filters.value.franchise.length"
            @click="catalog.filters.value.franchise = []"
          >
            Все
          </button>
          <button
            v-for="name in brandNames"
            :key="name"
            :aria-pressed="catalog.filters.value.franchise.includes(name)"
            @click="selection(name)"
          >
            {{ name }}
          </button>
        </div>
        <CatalogFilters :catalog="catalog" />
        <div v-if="!shown.length" class="empty">
          <h2>Нет совпадений</h2>
          <button class="secondary" @click="reset">Показать все выпуски</button>
        </div>
        <div v-else class="records" :class="{ grouped: catalog.order.value === 'default' }">
          <article
            v-for="(edition, index) in visible"
            :key="edition.id"
            class="record"
            :class="{ 'text-only': !hasPhoto(edition.id) }"
            v-memo="[index < 8]"
          >
            <a
              :href="editionPath(edition.id)"
              class="open-record"
              aria-haspopup="dialog"
              :aria-label="
                [edition.name, edition.line, edition.variant, edition.year].filter(Boolean).join(', ')
              "
              :aria-describedby="hasPhoto(edition.id) ? 'preview-' + edition.id : undefined"
              @click.exact.prevent="
                () => {
                  filtering = false
                  open(edition.id)
                }
              "
            >
              <div v-if="hasPhoto(edition.id)" class="frame">
                <ReferenceImage :id="edition.id" :priority="index < 8" v-slot="{ item }">
                  <span class="preview" :id="'preview-' + edition.id">{{
                    item.franchise ? item.detail || item.description : item.description
                  }}</span>
                </ReferenceImage>
              </div>
              <div class="caption">
                <p class="brand-name">{{ franchiseOf(edition) }}</p>
                <p>
                  {{
                    [
                      edition.line === edition.franchise ? '' : edition.line,
                      edition.year,
                      ...(edition.reissues ?? []),
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  }}
                </p>
                <h2>{{ edition.name }}</h2>
                <p v-if="edition.variant" class="variant">{{ edition.variant }}</p>
              </div>
            </a>
          </article>
        </div>
        <button ref="more" v-show="limit < shown.length" class="secondary more" @click="expand">
          Показать ещё
        </button>
      </main>
    </template>
  </Play>
</template>

<style scoped>
.archive {
  padding-block: clamp(32px, 5vw, 68px) 72px;
}

.archive h1 {
  margin: 0;
  font: 600 clamp(2.35rem, 5vw, 4.2rem)/1.16 var(--serif);
  letter-spacing: -0.04em;
}

.brands {
  margin-top: 20px;
  max-height: 138px;
  overflow: auto;
  scrollbar-width: thin;
  padding: 4px;
}
.brands button[aria-pressed='true'] {
  background: var(--ink);
  color: var(--panel);
}
.more {
  display: flex;
  margin: 32px auto 0;
}
.caption .brand-name {
  color: var(--accent);
  font-weight: 800;
  margin-bottom: 3px;
}
.records {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(12px, 1.7vw, 22px);
}
.record {
  min-width: 0;
  border-radius: clamp(16px, 2vw, 24px);
  border: 1px solid var(--line);
  background: var(--panel);
  transition: border-color 0.2s ease;
}
.record:focus-within {
  border-color: var(--accent);
}
.grouped .record:not(.text-only) + .text-only {
  grid-column-start: 1;
}
.records:not(.grouped) .text-only {
  align-self: start;
}
.open-record {
  display: block;
  height: 100%;
  border-radius: inherit;
  text-decoration: none;
  color: var(--ink);
}
.frame {
  position: relative;
  aspect-ratio: 1;
  border-radius: inherit;
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
  background: radial-gradient(ellipse at 50% 50%, #f5eef3, white 70%);
  overflow: hidden;
}
.frame :deep(.picture) {
  position: absolute;
  inset: 0;
}
.frame :deep(.picture img) {
  object-fit: contain;
}
.caption .variant {
  margin-top: 6px;
}
.caption p {
  overflow-wrap: anywhere;
}
.frame :deep(img) {
  transition: none;
  transform: none;
  animation: none;
}
.frame :deep(.broken) {
  background: var(--soft);
  color: var(--ink);
  text-align: center;
  font-size: 0.8rem;
}
.caption {
  padding: clamp(14px, 1.55vw, 20px);
}
.caption p {
  margin: 0;
  font-size: 0.8rem;
  font-weight: 600;
  line-height: 1.45;
  color: var(--muted);
}
.caption h2 {
  margin: 5px 0 0;
  font: 600 clamp(1.1rem, 1.7vw, 1.45rem)/1.2 var(--serif);
  letter-spacing: -0.025em;
  overflow-wrap: anywhere;
}
.preview {
  position: absolute;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 5;
  overflow: hidden;
  max-height: 100%;
  overflow-wrap: anywhere;
  inset: auto 0 0;
  padding: 16px;
  background: var(--panel);
  color: var(--ink);
  font-size: 0.83rem;
  line-height: 1.5;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.16s ease;
}
.open-record:focus-visible .preview {
  opacity: 1;
}
@media (hover: hover) and (pointer: fine) {
  .open-record:hover .preview {
    opacity: 1;
    transition-delay: 0.32s;
  }
  .record:hover {
    border-color: var(--accent);
  }
}
.empty {
  text-align: center;
  padding: 7vh 0;
}
.empty h2 {
  margin: 0 0 24px;
}

@media (max-width: 1019px) {
  .records {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (max-width: 709px) {
  .records {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .caption p {
    font-size: 0.72rem;
  }
  .preview {
    padding: 9px;
    font-size: 0.74rem;
  }
}

@media (max-width: 339px) {
  .records {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (prefers-reduced-motion: reduce) {
  .preview,
  .record {
    transition: none;
  }
}
</style>
