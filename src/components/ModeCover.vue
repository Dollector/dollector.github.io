<script setup lang="ts">
import Art from './Art.vue'
import Jewel from './Jewel.vue'
import Spark from './Spark.vue'
import Trophy from './Trophy.vue'

defineProps<{
  kind: 'cup' | 'cases' | 'tier'
  photos: readonly (string | undefined)[]
}>()
</script>

<template>
  <span class="mode-cover" :class="'cover-' + kind" aria-hidden="true">
    <span v-if="kind === 'cases'" class="lining"></span>
    <span v-else-if="kind === 'tier'" class="ranking">
      <span class="rank-line" v-for="(rank, i) in ['SSS', 'SS', 'S']" :key="rank">
        <b>{{ rank }}</b>
        <Art v-if="i < 2" :id="photos[i + 1]" />
        <span v-else class="target"></span>
      </span>
    </span>

    <span v-for="(card, i) in kind === 'tier' ? photos.slice(0, 1) : photos" :key="i" class="mode-photo">
      <Art :id="card" />
    </span>

    <Trophy v-if="kind === 'cup'" class="prize" />
    <Jewel v-else-if="kind === 'cases'" class="chest" open />
    <svg v-else class="cursor" viewBox="0 0 46 54">
      <path
        d="M4 3L42 26 26 29 36 46 26 51 16 34 6 46Z"
        fill="#fff"
        stroke="#1b353b"
        stroke-width="4"
        stroke-linejoin="round"
      />
    </svg>
    <Spark class="gleam first" />
    <Spark class="gleam second" />
  </span>
</template>

<style scoped>
.mode-cover {
  --cast: color-mix(in srgb, var(--glow, #65152f) 32%, transparent);
  position: relative;
  display: block;
  aspect-ratio: 5 / 3;
  pointer-events: none;
  container-type: inline-size;
  isolation: isolate;
}
.mode-cover > * {
  position: absolute;
  transition: transform 0.42s var(--ease);
}
.mode-photo {
  --angle: -10deg;
  left: 4%;
  top: 8%;
  width: 39%;
  padding: 1.4%;
  border: 1px solid #fff;
  border-radius: 10% / 8%;
  background: linear-gradient(130deg, #fffdfa, #fff9e8 50%, #efd2c1);
  box-shadow:
    0 2cqi 4cqi -1cqi var(--cast),
    0 1px 3px #50233b29;
  transform: rotate(var(--angle));
}
.mode-photo + .mode-photo {
  --angle: 10deg;
  left: auto;
  right: 4%;
}
.mode-photo .art {
  border-radius: 7% / 5%;
}
.mode-photo :deep(.inner-line) {
  outline: 1px solid #ffe4ab9c;
  outline-offset: -2px;
}
.prize,
.chest,
.cursor {
  filter: drop-shadow(0 1.5cqi 1.3cqi var(--cast));
}
.prize {
  width: 36%;
  bottom: 1%;
  left: 32%;
}
.cover-cases .mode-photo {
  width: 33%;
  left: 16.5%;
  top: 7%;
}
.cover-cases .mode-photo + .mode-photo {
  left: auto;
  right: 16.5%;
}
.lining {
  inset: 21% 10% 35%;
  border-radius: 15% 15% 4% 4% / 34% 34% 8% 8%;
  background: radial-gradient(ellipse at 50% 110%, #ff8aaf, #ac1753 68%, #74103d);
  box-shadow:
    inset 0 0 0 1cqi #d33471,
    inset 0 0 0 2cqi #ffce76,
    0 0 0 0.45cqi #a6184e;
}
.chest {
  inset: 0;
  width: 100%;
}
.cover-tier .mode-photo {
  --angle: 9deg;
  width: 42%;
  top: 5%;
  right: 6%;
  left: auto;
}
.ranking {
  inset: 7% 29% 7% 4%;
  display: grid;
  grid-template-rows: repeat(3, minmax(0, 1fr));
  padding: 1.5%;
  gap: 1.2cqi;
  background: #fff;
  border-radius: 4cqi;
  box-shadow:
    0 2cqi 4cqi -1cqi var(--cast),
    0 1cqi 0 #5fbcab;
  transform: rotate(-6deg);
}
.rank-line {
  display: flex;
  gap: 3%;
  align-items: center;
  background: #e8f4f4;
  border-radius: 2.5cqi;
  overflow: hidden;
}
.rank-line b {
  display: grid;
  place-items: center;
  height: 100%;
  width: 40%;
  color: #381f35;
  background: #ff91a9;
  font: 850 9cqi / 1 var(--sans);
  letter-spacing: -0.05em;
}
.rank-line:nth-child(2) b {
  background: #ffb799;
}
.rank-line:nth-child(3) b {
  background: #ffe28c;
}
.rank-line .art,
.target {
  height: 98%;
  width: auto;
  aspect-ratio: 1;
  border-radius: 1cqi;
}
.rank-line :deep(.picture img) {
  object-fit: cover;
  transform: scale(1.7);
  transform-origin: 50% 10%;
}
.rank-line :deep(.inner-line) {
  display: none;
}
.target {
  height: 87%;
  border: 0.87cqi dashed #61ac9f;
}
.cursor {
  width: 15%;
  right: 1%;
  bottom: -1%;
}
.gleam {
  width: 8%;
  color: #fffef0;
  filter: drop-shadow(0 1px 2px var(--cast));
}
.first {
  top: 1%;
  left: 1%;
}
.second {
  width: 6%;
  right: 1%;
  top: 60%;
}
.cover-cup .first {
  left: 46%;
  top: 4%;
}
.cover-cases .first {
  top: 9%;
  left: 4%;
}
.cover-cases .second {
  right: 4%;
  top: 22%;
}
@media (hover: hover) and (pointer: fine) {
  .mode-link:hover .mode-photo {
    transform: translateY(-2%) rotate(calc(var(--angle) * 1.25));
  }
  .mode-link:hover .prize {
    transform: translateY(-8%) scale(1.04);
  }
  .mode-link:hover .cover-cases .mode-photo {
    transform: translateY(-6%) rotate(calc(var(--angle) * 1.35));
  }
  .mode-link:hover .cover-tier .mode-photo {
    transform: translate(-10%, 2%) rotate(2deg);
  }
  .mode-link:hover .cursor {
    transform: translate(-33%, 3%);
  }
}
</style>
