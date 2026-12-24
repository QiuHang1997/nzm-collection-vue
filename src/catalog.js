const number = new Intl.NumberFormat('zh-CN')
export const formatScore = value => number.format(value)

function progress(group, ownedCount, ownedScore) {
  const percent = group.score ? (ownedScore / group.score * 100).toFixed(1) : '0.0'
  return { ...group, ownedCount, ownedScore, percent: percent + '%' }
}

// 始终按完整分组统计，搜索和筛选只影响卡片的可见性。
export function summarize(catalog, owned) {
  let totalCount = 0
  let totalScore = 0
  const mainTypes = catalog.mainTypes.map(main => {
    let count = 0
    let score = 0
    const subTypes = main.subTypes.map(sub => {
      const collected = sub.items.filter(item => owned.has(item.id))
      const points = collected.reduce((sum, item) => sum + item.score, 0)
      count += collected.length
      score += points
      return progress(sub, collected.length, points)
    })
    totalCount += count
    totalScore += score
    return { ...progress(main, count, score), subTypes }
  })
  return { mainTypes, total: progress(catalog.totals, totalCount, totalScore) }
}

const comparators = {
  'score-desc': (a, b) => b.score - a.score || b.quality - a.quality,
  'quality-desc': (a, b) => b.quality - a.quality || b.score - a.score,
  name: (a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN'),
}

export function visibleGroups(mainTypes, owned, { activeMain, query, filter, sort }) {
  const keyword = query.trim().toLowerCase()
  const groups = []
  for (const main of mainTypes) {
    if (activeMain !== 'all' && main.id !== activeMain) continue
    for (const sub of main.subTypes) {
      const visible = sub.items.filter(item => {
        if (filter === 'owned' && !owned.has(item.id)) return false
        if (filter === 'unowned' && owned.has(item.id)) return false
        return !keyword || `${item.name} ${item.id} ${item.itemId}`.toLowerCase().includes(keyword)
      })
      if (!visible.length) continue
      if (comparators[sort]) visible.sort(comparators[sort])
      groups.push({ ...sub, mainName: main.name, visible })
    }
  }
  return groups
}
