import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import { parseProgress, serializeProgress, storageKey } from './progress.js'

export function useCollection(catalog) {
  const validIds = new Set(catalog.mainTypes.flatMap(main =>
    main.subTypes.flatMap(sub => sub.items.map(item => item.id))
  ))
  const owned = ref(new Set())
  const saved = shallowRef(null)
  const readFailed = ref(false)
  const saveFailed = ref(false)
  const notice = ref('')
  let timer

  function toast(text) {
    notice.value = text
    clearTimeout(timer)
    timer = setTimeout(() => { notice.value = '' }, 3000)
  }

  try {
    const text = localStorage.getItem(storageKey)
    if (text !== null) {
      const progress = parseProgress(text, validIds)
      owned.value = progress.owned
      saved.value = new Set(progress.owned)
      if (progress.skipped) toast(`已跳过 ${progress.skipped} 条当前数据表中不存在的记录`)
    }
  } catch {
    readFailed.value = true
  }

  const dirty = computed(() => {
    const previous = saved.value
    if (!previous) return owned.value.size > 0
    return owned.value.size !== previous.size || [...owned.value].some(id => !previous.has(id))
  })
  const synced = computed(() => saved.value !== null && !dirty.value)
  const status = computed(() => {
    if (saveFailed.value && dirty.value) return '保存失败，请重试或导出备份'
    if (readFailed.value) return '浏览器存档读取失败，可导入备份'
    if (dirty.value) return '有未保存的修改'
    return synced.value ? '已保存到浏览器' : '暂无存档，可导入进度'
  })

  function save() {
    if (!dirty.value) return
    if (readFailed.value && !window.confirm('原浏览器存档无法读取，确认用当前进度覆盖吗？')) return
    try {
      localStorage.setItem(storageKey, serializeProgress(owned.value))
      saved.value = new Set(owned.value)
      readFailed.value = false
      saveFailed.value = false
      toast('进度已保存到当前浏览器')
    } catch {
      saveFailed.value = true
      toast('保存失败，请检查浏览器存储权限和可用空间，或导出备份')
    }
  }

  async function importProgress(event) {
    const input = event.target
    const file = input.files[0]
    input.value = ''
    if (!file) return
    try {
      const { owned: next, skipped } = parseProgress(await file.text(), validIds)
      const message = `导入 ${next.size} 件收藏` + (skipped ? `，跳过 ${skipped} 条未知 ID` : '')
      if ((owned.value.size || dirty.value) &&
          !window.confirm(`${message}，将替换页面上的当前标记。点击「保存」后才会更新浏览器存档。是否继续？`)) return
      owned.value = next
      saveFailed.value = false
      toast(message + (dirty.value ? '，请点击「保存」' : '，与当前存档一致'))
    } catch (error) {
      toast(error instanceof SyntaxError ? '导入失败，请选择有效的 JSON 文件' : '导入失败：' + error.message)
    }
  }

  function exportProgress() {
    const blob = new Blob([serializeProgress(owned.value)], { type: 'application/json' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'state.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }

  function beforeUnload(event) {
    if (!dirty.value) return
    event.preventDefault()
    event.returnValue = true
  }

  onMounted(() => window.addEventListener('beforeunload', beforeUnload))
  onUnmounted(() => {
    window.removeEventListener('beforeunload', beforeUnload)
    clearTimeout(timer)
  })

  return { owned, dirty, synced, status, save, importProgress, exportProgress, notice, toast }
}
