<script setup lang="ts">
import { useId } from 'vue'

const id = 'cup' + useId().replace(/[^a-z\d]/gi, '')
const paint = (name: string) => 'url(#' + id + name + ')'
</script>

<template>
  <svg
    viewBox="0 0 176 200"
    xmlns="http://www.w3.org/2000/svg"
    stroke-linejoin="round"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <defs>
      <linearGradient :id="id + 'gold'">
        <stop stop-color="#aa501b" />
        <stop offset=".09" stop-color="#ffb332" />
        <stop offset=".21" stop-color="#fff5a9" />
        <stop offset=".29" stop-color="#fffed9" />
        <stop offset=".4" stop-color="#ffd262" />
        <stop offset=".62" stop-color="#e58924" />
        <stop offset=".78" stop-color="#ffbf41" />
        <stop offset=".91" stop-color="#fff1a0" />
        <stop offset="1" stop-color="#a44a18" />
      </linearGradient>
      <linearGradient :id="id + 'rim'" x2=".12" y2="1">
        <stop stop-color="#fff9b8" />
        <stop offset=".2" stop-color="#ffc74d" />
        <stop offset=".36" stop-color="#fffaab" />
        <stop offset=".53" stop-color="#df7d21" />
        <stop offset=".68" stop-color="#ffcd5b" />
        <stop offset=".83" stop-color="#ffec95" />
        <stop offset="1" stop-color="#b25319" />
      </linearGradient>
      <linearGradient :id="id + 'inside'" x2=".9" y2=".23">
        <stop stop-color="#6b270c" />
        <stop offset=".31" stop-color="#ae5013" />
        <stop offset=".69" stop-color="#ffca55" />
        <stop offset=".94" stop-color="#b95e16" />
      </linearGradient>
      <linearGradient :id="id + 'shadow'" x2="0" y2="1">
        <stop stop-color="#893012" stop-opacity=".85" />
        <stop offset=".22" stop-color="#ffeb8a" stop-opacity="0" />
        <stop offset=".62" stop-color="#ffcf50" stop-opacity="0" />
        <stop offset="1" stop-color="#a13e0c" stop-opacity=".84" />
      </linearGradient>
      <linearGradient :id="id + 'ruby'" x2=".3" y2="1">
        <stop stop-color="#ffd6e5" />
        <stop offset=".27" stop-color="#ff609c" />
        <stop offset=".58" stop-color="#e71764" />
        <stop offset=".88" stop-color="#a00b46" />
        <stop offset="1" stop-color="#78062d" />
      </linearGradient>
      <linearGradient :id="id + 'plinth'">
        <stop stop-color="#400e27" />
        <stop offset=".22" stop-color="#953454" />
        <stop offset=".48" stop-color="#601433" />
        <stop offset=".82" stop-color="#370a21" />
        <stop offset="1" stop-color="#812441" />
      </linearGradient>
      <path :id="id + 'handle'" d="M43 35C9 5-2 48 20 73C31 86 48 87 61 96" />
      <path
        :id="id + 'bowl'"
        d="M35 14Q88 28 141 14C138 58 132 89 108 104Q88 118 68 104C44 89 38 58 35 14Z"
      />
      <path
        :id="id + 'heart'"
        d="M88 81C80 74 61 62 63 48C65 35 80 33 88 44C96 33 111 35 113 48C115 62 96 74 88 81Z"
      />
      <path :id="id + 'star'" d="M0-15Q1-1 12 0Q1 1 0 15Q-1 1-12 0Q-1-1 0-15Z" />
    </defs>
    <g
      v-for="side in [1, -1]"
      :key="side"
      :transform="side === 1 ? undefined : 'translate(176) scale(-1 1)'"
      fill="none"
    >
      <use :href="'#' + id + 'handle'" stroke="#8c3d13" stroke-width="15" />
      <use :href="'#' + id + 'handle'" :stroke="paint('rim')" stroke-width="11.5" />
      <path d="M36 28C8 10-1 51 24 74Q30 80 41 83" stroke="#fff9bd" stroke-width="2.5" />
      <path d="M33 35C20 24 13 40 20 52" stroke="#fef0a2" stroke-width="2" />
    </g>
    <path d="M42 166H134L140 191H36Z" :fill="paint('plinth')" stroke="#591332" stroke-width="2" />
    <path d="M46 164H130L138 171H38Z" :fill="paint('rim')" stroke="#9e501d" stroke-width="2" />
    <path d="M46 172 42 188H49L51 172M130 172 134 188H127L125 172" :fill="paint('gold')" />
    <rect x="61" y="174" width="54" height="13" rx="3" :fill="paint('gold')" stroke="#873d16" />
    <path d="M65 176H110" stroke="#fff4b8" stroke-width="2" />
    <circle v-for="x in [66, 110]" :key="x" :cx="x" cy="181" r="1.8" fill="#b85d1b" />
    <rect
      x="33"
      y="189"
      width="110"
      height="9"
      rx="4"
      :fill="paint('gold')"
      stroke="#883818"
      stroke-width="2"
    />
    <path d="M37 191H139" stroke="#fff3a6" stroke-width="2" />
    <path
      d="M74 107C82 122 82 139 71 148Q66 152 58 154H118Q110 152 105 148C94 139 94 122 102 107Z"
      :fill="paint('gold')"
      stroke="#a45319"
      stroke-width="2"
    />
    <path
      d="M58 154Q88 150 118 154L125 163Q88 170 51 163Z"
      :fill="paint('gold')"
      stroke="#a55318"
      stroke-width="2"
    />
    <ellipse cx="88" cy="154" rx="30" ry="4" :fill="paint('rim')" stroke="#b65c19" />
    <ellipse cx="88" cy="119" rx="14" ry="7" :fill="paint('gold')" stroke="#a04d18" stroke-width="2" />
    <rect
      x="71"
      y="106"
      width="34"
      height="9"
      rx="4.5"
      :fill="paint('rim')"
      stroke="#9d4618"
      stroke-width="2"
    />
    <use :href="'#' + id + 'bowl'" :fill="paint('gold')" stroke="#963f14" stroke-width="2.5" />
    <use :href="'#' + id + 'bowl'" :fill="paint('shadow')" />
    <path d="M49 24Q51 72 69 91Q45 74 43 23Z" fill="#fff9c9" opacity=".8" />
    <path d="M132 28Q132 63 116 84Q128 59 127 30Z" fill="#fff4af" />
    <path d="M57 84Q88 102 119 84Q88 110 57 84Z" fill="#fff0a5" />
    <path
      d="M30 13H146V18C146 32 30 32 30 18Z"
      :fill="paint('gold')"
      stroke="#a64d19"
      stroke-width="2"
    />
    <ellipse cx="88" cy="13" rx="58" ry="11" :fill="paint('rim')" stroke="#ac571a" stroke-width="2" />
    <ellipse
      cx="88"
      cy="13"
      rx="50"
      ry="6.5"
      :fill="paint('inside')"
      stroke="#fff2a1"
      stroke-width="1.6"
    />
    <path d="M37 17Q67 27 119 21" fill="none" stroke="#ffffdb" stroke-width="2.6" />
    <use :href="'#' + id + 'heart'" y="2" fill="#8d320c" stroke="#a34316" stroke-width="7" />
    <use :href="'#' + id + 'heart'" :fill="paint('ruby')" :stroke="paint('rim')" stroke-width="6" />
    <use :href="'#' + id + 'heart'" fill="none" stroke="#a4451e" stroke-width="1.5" />
    <path d="M68 50Q71 38 81 44Q73 43 68 55Z" fill="#fff3fd" />
    <path d="M88 75Q103 59 108 55Q103 66 88 75Z" fill="#ff75a1" />
    <g fill="#fffef0">
      <use :href="'#' + id + 'star'" transform="translate(48 22)" />
      <use :href="'#' + id + 'star'" transform="translate(106 45) scale(.54)" />
      <use :href="'#' + id + 'star'" transform="translate(149 79) scale(.76)" />
      <use :href="'#' + id + 'star'" transform="translate(72 154) scale(.7)" />
    </g>
  </svg>
</template>
