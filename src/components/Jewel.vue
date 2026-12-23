<script setup lang="ts">
import { useId } from 'vue'
defineProps<{ open?: boolean }>()
const id = 'j' + useId().replace(/[^a-z\d]/gi, '')
const refFill = (name: string) => 'url(#' + id + name + ')'
</script>
<template>
  <svg
    class="jewel"
    :viewBox="open ? '0 0 300 180' : '0 0 240 210'"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <defs>
      <linearGradient :id="id + 'gold'" x2=".8" y2="1">
        <stop stop-color="#fffdd6" />
        <stop offset=".19" stop-color="#ffc169" />
        <stop offset=".31" stop-color="#fff9bb" />
        <stop offset=".48" stop-color="#d37529" />
        <stop offset=".61" stop-color="#ffd77a" />
        <stop offset=".72" stop-color="#fff5bb" />
        <stop offset=".85" stop-color="#e89d45" />
        <stop offset="1" stop-color="#a95a20" />
      </linearGradient>
      <linearGradient :id="id + 'pink'" x2=".2" y2="1">
        <stop stop-color="#ffc1de" />
        <stop offset=".19" stop-color="#ff709f" />
        <stop offset=".48" stop-color="#e9407e" />
        <stop offset=".77" stop-color="#b41959" />
        <stop offset="1" stop-color="#750d3d" />
      </linearGradient>
      <linearGradient :id="id + 'satin'" x2=".96" y2=".24">
        <stop stop-color="#74103d" />
        <stop offset=".18" stop-color="#cc1b5b" />
        <stop offset=".38" stop-color="#ff5284" />
        <stop offset=".54" stop-color="#ff9fc4" />
        <stop offset=".76" stop-color="#e32467" />
        <stop offset="1" stop-color="#8a003b" />
      </linearGradient>
      <path :id="id + 'star'" d="M0-15Q1-1 12 0 1 1 0 15-1 1-12 0-1-1 0-15" />
      <path
        :id="id + 'heart'"
        d="M0 26C-4 18-34 4-28-14-23-29-8-27 0-16 8-27 23-29 28-14 34 4 4 18 0 26"
      />
    </defs>
    <g v-if="open" stroke-linejoin="round">
      <path d="M37 114 23 95 277 95 263 114Z" fill="#6e143d" />
      <path
        d="M40 143H69V170Q54 181 40 170ZM231 143H260V170Q246 181 231 170Z"
        :fill="refFill('gold')"
        stroke="#a15124"
        stroke-width="2"
      />
      <rect
        x="31"
        y="106"
        width="238"
        height="59"
        rx="11"
        :fill="refFill('satin')"
        stroke="#8e133f"
        stroke-width="3"
      />
      <path
        d="M29 99H271L262 150Q260 166 248 166H52Q40 166 38 150Z"
        :fill="refFill('pink')"
        stroke="#a61b4b"
        stroke-width="2"
      />
      <path d="M36 116H264L258 151Q256 161 247 161H53Q44 161 42 151Z" :fill="refFill('satin')" />
      <path
        d="M61 114H83L88 165H68ZM217 114H239L232 165H212Z"
        :fill="refFill('gold')"
        stroke="#ae5728"
        stroke-width="1.5"
      />
      <rect
        x="24"
        y="98"
        width="252"
        height="19"
        rx="7"
        :fill="refFill('gold')"
        stroke="#a15926"
        stroke-width="2"
      />
      <path d="M31 101H269" stroke="#fff5c3" stroke-width="3" stroke-linecap="round" />
      <use
        :href="'#' + id + 'heart'"
        transform="translate(150 125) scale(1.13)"
        :fill="refFill('gold')"
        stroke="#963318"
        stroke-width="2"
      />
      <use
        :href="'#' + id + 'heart'"
        transform="translate(150 125) scale(.91)"
        fill="#ffcc57"
        stroke="#fff6bb"
        stroke-width="2"
      />
      <path d="M145 125A8 8 0 1 1 155 125L158 137H142Z" fill="#74103d" />
    </g>
    <g v-else transform="rotate(9 120 104)" stroke-linejoin="round">
      <path
        d="M44 80 192 81 192 160 108 191 44 159Z"
        :fill="refFill('pink')"
        stroke="#89294a"
        stroke-width="1.4"
      />
      <path d="M44 80 108 107 108 190 44 159Z" fill="#86093c" opacity=".58" />
      <path d="M134 102 157 97 157 173 134 181Z" :fill="refFill('gold')" />
      <path d="M63 93 83 105 83 178 63 169Z" :fill="refFill('gold')" />
      <path d="M44 107 108 136 192 108V91L44 88Z" fill="#610827" opacity=".48" />
      <path
        d="M36 74 119 46 200 70 200 99 108 128 36 99Z"
        :fill="refFill('pink')"
        stroke="#a51a4b"
        stroke-width="1.8"
      />
      <path d="M36 74 119 46 200 70 108 101Z" fill="#ffb2ca" stroke="#ffe0de" stroke-width="2" />
      <path d="M36 74 108 101 108 128 36 99Z" fill="#980c4c" opacity=".6" />
      <path d="M63 110V85L146 55 167 60 83 93V119Z" :fill="refFill('gold')" />
      <path d="M134 120V93L66 64 87 57 157 85V113Z" :fill="refFill('gold')" />
      <g v-for="sign in [-1, 1]" :key="sign" :transform="'translate(116 70) scale(' + sign + ' 1)'">
        <path
          d="M0 0C24 7 36-2 57 5Q83 16 84 54L72 43 63 57C66 20 53 9 27 11Q12 10 0 0"
          :fill="refFill('satin')"
          stroke="#b51d4d"
        />
        <path
          d="M-1 4C10-28 45-58 58-43Q84-7 56 1Q36 9-1 4"
          :fill="refFill('satin')"
          stroke="#a7114d"
          stroke-width="2"
        />
        <path d="M3 3Q53-27 63-14C72-4 45 12 3 3Z" fill="#7d0f3e" stroke="#ff84a9" stroke-width="2" />
        <path d="M11-11Q46-55 54-41Q41-46 11-11" fill="#ffe5df" />
      </g>
      <rect x="102" y="55" width="29" height="24" rx="9" :fill="refFill('gold')" stroke="#c37a2f" />
      <path d="M109 78Q98 95 94 127" stroke="#ffdf91" stroke-width="2.5" fill="none" />
      <use
        :href="'#' + id + 'heart'"
        transform="translate(94 129) scale(.48)"
        :fill="refFill('gold')"
        stroke="#b37738"
        stroke-width="3"
      />
      <use :href="'#' + id + 'star'" transform="translate(95 128) scale(.52)" fill="#fff" />
    </g>
    <g v-if="!open" fill="#fffdeb">
      <use :href="'#' + id + 'star'" transform="translate(33 39)" />
      <use :href="'#' + id + 'star'" transform="translate(14 65) scale(.5)" />
      <use :href="'#' + id + 'star'" transform="translate(211 138) scale(1.25)" />
      <use :href="'#' + id + 'star'" transform="translate(189 169) scale(.6)" />
      <use :href="'#' + id + 'star'" transform="translate(155 32) scale(.65)" />
    </g>
  </svg>
</template>
