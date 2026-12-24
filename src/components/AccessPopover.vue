<script setup>
import { onMounted, onUnmounted, ref } from 'vue'

const props = defineProps({
  item: { type: Object, required: true },
  anchor: { type: HTMLElement, required: true },
})
const emit = defineEmits(['close'])
const panel = ref(null)
const above = ref(false)
const position = ref({})

// 保留原页面额外标注的活动时间。数据表补充详细说明后以表内信息为准。
const eventNotes = {
  30200000095: '12月29日02:00城防军补给',
  30200000096: '1月7日10:00周年品新枪',
  30200000097: '12月29日10:00新年送新枪',
  30200000103: '12月24日00:00玛娜生态研究',
  40200000010: '12月29日02:00城防军补给',
  50200000053: '12月29日02:00城防军补给',
}
const methods = (props.item.access || '').split('|').map(text => text.trim()).filter(Boolean)
if (!methods.length) methods.push('暂无获取方式信息')
if (props.item.access === '参与活动获得' && eventNotes[props.item.id]) {
  methods[0] += '，' + eventNotes[props.item.id]
}

function close() {
  emit('close')
}
function dismissOutside(event) {
  if (!props.anchor.contains(event.target) && !panel.value.contains(event.target)) close()
}
function handleKey(event) {
  if (event.key === 'Escape') close()
}

onMounted(() => {
  const rect = props.anchor.getBoundingClientRect()
  const { offsetWidth, offsetHeight } = panel.value
  const center = rect.left + rect.width / 2
  const gap = 12
  const left = Math.max(gap, Math.min(center - offsetWidth / 2, document.documentElement.clientWidth - offsetWidth - gap))
  above.value = rect.bottom + offsetHeight + 2 * gap > window.innerHeight
  const top = above.value ? rect.top - offsetHeight - gap : rect.bottom + gap
  position.value = { left: left + 'px', top: Math.max(gap, top) + 'px', '--arrow-x': center - left + 'px' }

  document.addEventListener('click', dismissOutside)
  document.addEventListener('focusin', dismissOutside)
  document.addEventListener('keydown', handleKey)
  window.addEventListener('scroll', close, { passive: true })
  window.addEventListener('resize', close)
})
onUnmounted(() => {
  document.removeEventListener('click', dismissOutside)
  document.removeEventListener('focusin', dismissOutside)
  document.removeEventListener('keydown', handleKey)
  window.removeEventListener('scroll', close)
  window.removeEventListener('resize', close)
})
</script>

<template>
  <div id="accessPopover" ref="panel" role="tooltip" class="access-popover" :class="{ above }" :style="position">
    <div class="access-head"><strong>{{ item.name }}</strong><span>获取方式</span></div>
    <ul><li v-for="(method, index) in methods" :key="index">{{ method }}</li></ul>
  </div>
</template>
