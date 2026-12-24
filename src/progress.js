export const storageKey = 'nzm-collection:state'

// 本地存储和备份文件共用旧版 state.json 的格式。
export function serializeProgress(owned) {
  return JSON.stringify({ owned: [...owned].map(String), updatedAt: new Date().toISOString() }, null, 2)
}

export function parseProgress(text, validIds) {
  const data = JSON.parse(text.replace(/^\uFEFF/, ''))
  if (!Array.isArray(data?.owned)) throw new Error('存档需要包含 owned 数组')

  const owned = new Set()
  let skipped = 0
  for (const value of data.owned) {
    const id = Number(value)
    if (!['string', 'number'].includes(typeof value) || !/^\d+$/.test(value) || !Number.isSafeInteger(id) || id <= 0) {
      throw new Error('存档包含无效的收藏 ID')
    }
    if (validIds.has(id)) owned.add(id)
    else skipped++
  }
  if (skipped && !owned.size) throw new Error('存档中没有匹配当前数据表的收藏 ID')
  return { owned, skipped }
}
