<script setup lang="ts">
import { onMounted, ref } from 'vue'
import Play from '../components/Play.vue'
import { editionPath } from '../game/routes'
import { photoSize } from './library'
import { useCatalog } from './catalog'
import CatalogFilters from './CatalogFilters.vue'

const props = defineProps<{ deferList?: boolean }>()
const ready = ref(!props.deferList)
const catalog = useCatalog()
const { shown, filtering, reset } = catalog

onMounted(() => {
  ready.value = true
})
</script>

<template>
  <Play>
    <template #catalog="{ open }">
      <main v-if="ready" class="wrap archive">
        <h1>Monster High</h1>
        <CatalogFilters :catalog="catalog" />
        <div v-if="!shown.length" class="empty">
          <h2>Нет совпадений</h2>
          <button class="secondary" @click="reset">Показать все выпуски</button>
        </div>
        <div v-else class="records">
          <article
            v-for="(edition, index) in shown"
            :key="edition.id"
            class="record"
            v-memo="[index < 8]"
          >
            <a
              :href="editionPath(edition.id)"
              class="open-record"
              aria-haspopup="dialog"
              :aria-label="
                [edition.name, edition.line, edition.variant, edition.year].filter(Boolean).join(', ')
              "
              :aria-describedby="'preview-' + edition.id"
              @click.exact.prevent="
                () => {
                  filtering = false
                  open(edition.id)
                }
              "
            >
              <div class="frame">
                <img
                  :src="photoSize(edition.photos[0], 480)"
                  :alt="edition.name"
                  width="480"
                  height="480"
                  :loading="index < 8 ? 'eager' : 'lazy'"
                  decoding="async"
                  @error="($event.target as HTMLImageElement).classList.add('failed')"
                />
                <span class="broken">Снимок недоступен</span>
                <span class="preview" :id="'preview-' + edition.id">{{ edition.description }}</span>
              </div>
              <div class="caption">
                <p>{{ edition.line }} · {{ [edition.year, ...(edition.reissues ?? [])].join(', ') }}</p>
                <h2>{{ edition.name }}</h2>
                <p v-if="edition.variant" class="variant">{{ edition.variant }}</p>
              </div>
            </a>
          </article>
        </div>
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
.frame img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.frame img:not(.failed) + .broken {
  display: none;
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
