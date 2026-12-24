<script setup>
import { computed, reactive, ref, shallowRef, watch } from 'vue'
import AccessPopover from './components/AccessPopover.vue'
import CollectionCard from './components/CollectionCard.vue'
import CollectionOverview from './components/CollectionOverview.vue'
import { formatScore, summarize, visibleGroups } from './catalog.js'
import { useCollection } from './useCollection.js'
import catalog from 'virtual:nzm-collections'

const { owned, dirty, synced, status, save, importProgress, exportProgress, notice, toast } = useCollection(catalog)
const fileInput = ref(null)
const editing = ref(false)
const selection = shallowRef(null)
const filters = { all: '全部', owned: '已拥有', unowned: '未拥有' }
const view = reactive({ activeMain: 'all', query: '', filter: 'all', sort: 'default' })
const overview = computed(() => summarize(catalog, owned.value))
const groups = computed(() => visibleGroups(overview.value.mainTypes, owned.value, view))

watch([view, editing], () => { selection.value = null })

function selectItem(item, anchor) {
  if (!editing.value) {
    selection.value = selection.value?.item.id === item.id ? null : { item, anchor }
    return
  }
  if (owned.value.has(item.id)) owned.value.delete(item.id)
  else owned.value.add(item.id)
}

function markGroup(group, marked) {
  if (!marked && !window.confirm(`将清空「${group.name}」分组下全部 ${group.count} 件收藏的标记，是否继续？`)) return
  for (const item of group.items) {
    if (marked) owned.value.add(item.id)
    else owned.value.delete(item.id)
  }
  toast(`「${group.name}」已${marked ? '全部标记为拥有' : '清空拥有标记'}`)
}

function clearAll() {
  if (!owned.value.size) return toast('当前没有已标记的收藏')
  if (!window.confirm(`将清空全部 ${owned.value.size} 条已拥有标记，点击「保存」后才会更新浏览器存档。是否继续？`)) return
  owned.value.clear()
  toast('已清空全部标记')
}
</script>

<template>
  <header class="topbar">
    <div class="brand">
      <span class="brand-mark">NZM</span>
      <div class="brand-text">
        <h1>收藏进度</h1>
        <p>数据源：{{ catalog.source }}</p>
      </div>
    </div>
    <div class="topbar-actions">
      <input ref="fileInput" type="file" hidden accept=".json,application/json" @change="importProgress" />
      <button id="importBtn" class="btn" type="button" title="从 JSON 文件导入进度" @click="fileInput.click()">导入</button>
      <button id="exportBtn" class="btn" type="button" title="导出当前进度（包含未保存的修改）" @click="exportProgress">导出</button>
      <label class="switch" title="开启后可点击卡片切换「是否拥有」">
        <input id="editToggle" v-model="editing" type="checkbox" />
        <span class="switch-track"><span class="switch-dot"></span></span>
        <span class="switch-text">编辑模式</span>
      </label>
      <button id="saveBtn" class="btn" type="button" :disabled="!dirty" @click="save">保存</button>
    </div>
  </header>

  <CollectionOverview
    v-model="view.activeMain" :main-types="overview.mainTypes" :total="overview.total"
    :status="status" :synced="synced"
  />

  <div class="toolbar">
    <label class="search-wrap">
      <svg class="search-icon" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />
      </svg>
      <input id="search" v-model="view.query" type="search" placeholder="搜索收藏名称 / ID" aria-label="搜索收藏名称或 ID" autocomplete="off" />
    </label>
    <div class="chips">
      <button
        v-for="(label, filter) in filters" :key="filter" type="button" class="chip"
        :class="{ active: view.filter === filter }" :aria-pressed="view.filter === filter"
        @click="view.filter = filter"
      >{{ label }}</button>
    </div>
    <select id="sort" v-model="view.sort" class="select" aria-label="排序方式">
      <option value="default">默认顺序</option>
      <option value="score-desc">分数从高到低</option>
      <option value="quality-desc">稀有度从高到低</option>
      <option value="name">名称排序</option>
    </select>
    <button id="clearAll" class="btn ghost" type="button" @click="clearAll">清空标记</button>
  </div>

  <main class="content" :class="{ editing }">
    <div v-if="!groups.length" class="empty">没有匹配的收藏，换个关键词或筛选条件试试</div>
    <section v-for="group in groups" :key="group.id" class="group" :data-group="group.id">
      <div class="group-head">
        <h2 class="group-title">{{ group.name }}</h2>
        <span class="group-sub">
          <template v-if="view.activeMain === 'all'">{{ group.mainName }} · </template>{{ group.count }} 件
        </span>
        <div class="group-stats">
          <span>{{ group.ownedCount }}/{{ group.count }}</span>
          <span>{{ formatScore(group.ownedScore) }} / {{ formatScore(group.score) }} 分</span>
          <span class="group-bar"><i :style="{ width: group.percent }"></i></span>
        </div>
        <div v-if="editing" class="group-actions">
          <button class="btn" type="button" @click="markGroup(group, true)">全标记</button>
          <button class="btn" type="button" @click="markGroup(group, false)">清空</button>
        </div>
      </div>
      <div class="grid">
        <CollectionCard
          v-for="item in group.visible" :key="item.id" :item="item" :owned="owned.has(item.id)"
          :selected="selection?.item.id === item.id" @select="selectItem"
        />
      </div>
    </section>
  </main>
  <footer class="foot">点击卡片查看获取方式。开启「编辑模式」后可切换拥有状态，修改完成后点击「保存」写入当前浏览器。可通过「导出」备份进度</footer>
  <AccessPopover
    v-if="selection" :key="selection.item.id" :item="selection.item" :anchor="selection.anchor"
    @close="selection = null"
  />
  <div class="toast" :class="{ show: notice }" role="status">{{ notice }}</div>
</template>
