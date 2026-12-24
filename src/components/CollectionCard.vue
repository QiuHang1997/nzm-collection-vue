<script setup>
import { computed, ref } from 'vue'
import { iconUrls } from 'virtual:nzm-collections'

const props = defineProps({
  item: { type: Object, required: true },
  owned: Boolean,
  selected: Boolean,
})
defineEmits(['select'])

const qualities = {
  2: { name: '稀有', color: '#5EA1CB' },
  3: { name: '史诗', color: '#C166CD' },
  4: { name: '传说', color: '#F8C86E' },
  5: { name: '超凡', color: '#FD922F' },
  6: { name: '至臻', color: '#FF6E6E' },
}
const quality = computed(() => qualities[props.item.quality] || { name: '普通', color: '#647089' })
const imageFailed = ref(false)
</script>

<template>
  <button
    type="button" class="card" :class="{ owned }" :data-id="item.id"
    :style="{ '--q': quality.color }" :aria-pressed="owned"
    :aria-describedby="selected ? 'accessPopover' : undefined"
    :title="`${item.name} · ${quality.name} · +${item.score} 分 · #${item.id}`"
    @click="$emit('select', item, $event.currentTarget)"
  >
    <span class="thumb">
      <img v-if="item.icon && !imageFailed" :src="iconUrls[item.icon]" alt="" loading="lazy" @error="imageFailed = true" />
      <span v-else class="thumb-fallback">?</span>
      <span class="q-badge">{{ quality.name }}</span>
    </span>
    <span class="card-meta">
      <span class="card-name">{{ item.name }}</span>
      <span class="card-score">+{{ item.score }}</span>
    </span>
    <span class="tick" aria-hidden="true">✓</span>
  </button>
</template>
