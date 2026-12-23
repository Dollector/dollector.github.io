<script setup lang="ts">
import { useId } from 'vue'
import Art from './Art.vue'
import Jewel from './Jewel.vue'
import Spark from './Spark.vue'
import Trophy from './Trophy.vue'

defineProps<{
  kind: 'cup' | 'cases' | 'wishlist' | 'tier'
  photos: readonly (string | undefined)[]
}>()
const enamel = 'enamel-' + useId()
</script>

<template>
  <span class="mode-cover" :class="'cover-' + kind" aria-hidden="true">
    <span v-if="kind === 'cases'" class="lining"></span>
    <svg v-else-if="kind === 'wishlist'" class="notebook" viewBox="0 0 160 166">
      <rect x="3" y="12" width="154" height="152" rx="14" fill="#8851b2" />
      <rect
        x="5"
        y="10"
        width="150"
        height="148"
        rx="12"
        fill="#dabafd"
        stroke="#ae78d6"
        stroke-width="2"
      />
      <rect x="12" y="17" width="134" height="136" rx="8" fill="#f3deee" stroke="#bc92bf" />
      <rect x="10" y="14" width="136" height="134" rx="8" fill="#fffdf7" />
      <g v-for="i in 5" :key="i" :transform="'translate(' + (i * 24 - 1) + ' 0)'">
        <circle cy="25" r="5" fill="#885179" />
        <path
          d="M0 25V10Q0 3 6 3T12 10"
          stroke="#a8642d"
          stroke-width="6"
          stroke-linecap="round"
          fill="none"
        />
        <path
          d="M0 24V10Q0 3 6 3T12 10"
          stroke="#ffd878"
          stroke-width="4"
          stroke-linecap="round"
          fill="none"
        />
      </g>
      <g v-for="i in 3" :key="i" :transform="'translate(36 ' + (i * 32 + 22) + ')'">
        <path d="M0 12C-26-4-10-19 0-8 10-19 26-4 0 12" fill="#ee6599" />
        <path d="M25 0H82" stroke="#cfb7df" stroke-width="6" stroke-linecap="round" />
      </g>
    </svg>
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
    <svg v-else-if="kind === 'wishlist'" class="pin" viewBox="0 0 100 96">
      <defs>
        <linearGradient :id="enamel" x2=".28" y2="1">
          <stop stop-color="#ffacc9" />
          <stop offset=".54" stop-color="#ef367e" />
          <stop offset="1" stop-color="#ac1051" />
        </linearGradient>
      </defs>
      <path
        d="M50 92C-39 34 21-22 50 18 79-22 139 34 50 92Z"
        fill="#ffcf7e"
        stroke="#b86037"
        stroke-width="3"
      />
      <path
        d="M50 84C-24 34 23-10 50 28 77-10 124 34 50 84Z"
        :fill="'url(#' + enamel + ')'"
        stroke="#fff4b5"
        stroke-width="4"
      />
      <path
        d="M17 37Q16 14 37 19Q22 21 17 37M66 19Q70 36 83 36Q70 36 66 53Q64 36 51 36Q64 36 66 19"
        fill="white"
      />
    </svg>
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
.pin,
.cursor,
.notebook {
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
.notebook {
  width: 53%;
  top: 3%;
  left: 6%;
  transform: rotate(-9deg);
}
.cover-wishlist .mode-photo,
.cover-tier .mode-photo {
  --angle: 9deg;
  width: 42%;
  top: 5%;
  right: 6%;
  left: auto;
}
.pin {
  width: 25%;
  bottom: 1%;
  left: 38%;
  transform: rotate(-13deg);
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
  .mode-link:hover .pin {
    transform: rotate(0) scale(1.1);
  }
  .mode-link:hover .cover-tier .mode-photo {
    transform: translate(-10%, 2%) rotate(2deg);
  }
  .mode-link:hover .cursor {
    transform: translate(-33%, 3%);
  }
}
</style>
