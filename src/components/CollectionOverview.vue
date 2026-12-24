<script setup>
import { formatScore } from '../catalog.js'

defineProps({
  total: { type: Object, required: true },
  mainTypes: { type: Array, required: true },
  status: { type: String, required: true },
  synced: Boolean,
})
const activeMain = defineModel({ type: [Number, String], required: true })

function select(id) {
  activeMain.value = id
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <section class="dashboard" aria-label="收藏概览">
    <div class="score-card">
      <span class="score-label">当前收藏分</span>
      <div class="score-value">
        <strong id="curScore">{{ formatScore(total.ownedScore) }}</strong>
        <span class="score-total">/ {{ formatScore(total.score) }}</span>
      </div>
      <div class="progress"><div class="progress-fill" :style="{ width: total.percent }"></div></div>
      <div class="score-foot">
        <span>{{ total.percent }}</span>
        <span>已收集 {{ total.ownedCount }} / {{ total.count }} 件</span>
        <span class="sync" :class="{ ok: synced }" role="status">{{ status }}</span>
      </div>
    </div>
    <div class="mini-grid">
      <button
        v-for="main in mainTypes" :key="main.id" type="button" class="mini"
        :class="{ active: activeMain === main.id }" :aria-pressed="activeMain === main.id"
        @click="select(main.id)"
      >
        <span class="mini-head">
          <span class="mini-name">{{ main.name }}</span>
          <span class="mini-pct">{{ main.percent }}</span>
        </span>
        <span class="mini-bar"><i :style="{ width: main.percent }"></i></span>
        <span class="mini-foot">
          <span>{{ main.ownedCount }}/{{ main.count }} 件</span>
          <span>{{ formatScore(main.ownedScore) }}/{{ formatScore(main.score) }}</span>
        </span>
      </button>
    </div>
  </section>
  <nav class="tabs" aria-label="收藏分类">
    <button
      v-for="tab in [{ id: 'all', name: '全部', count: total.count }, ...mainTypes]" :key="tab.id"
      type="button" class="tab" :class="{ active: activeMain === tab.id }"
      :aria-pressed="activeMain === tab.id" @click="select(tab.id)"
    >
      {{ tab.name }}<span class="tab-cnt">{{ tab.count }}</span>
    </button>
  </nav>
</template>
