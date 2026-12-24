import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { buildData, gameDir, indexIcons } from '../scripts/build-data.mjs'
import { summarize, visibleGroups } from '../src/catalog.js'

const icons = indexIcons()
const catalog = buildData(gameDir, icons)
const groups = catalog.mainTypes.flatMap(main => main.subTypes)
const items = groups.flatMap(group => group.items)
const view = { activeMain: 'all', query: '', filter: 'all', sort: 'default' }

test('收藏 ID 和总分与原始数据表一致，不依赖旧版静态 JSON', () => {
  const file = path.join(gameDir, 'DataTables/CollectionSystem/CollectionTable.json')
  const rows = Object.values(JSON.parse(readFileSync(file, 'utf8'))[0].Rows)
  assert.ok(rows.length > 0)
  assert.equal(items.length, rows.length)
  assert.deepEqual(new Set(items.map(item => item.id)), new Set(rows.map(row => Number(row.CollectionId))))
  assert.deepEqual(catalog.totals, {
    count: rows.length,
    score: rows.reduce((sum, row) => sum + Number(row.ProgressValue), 0),
  })
})

test('分类和条目保留原表顺序，每个图标文件名都能从源目录解析', () => {
  for (const rows of [catalog.mainTypes, ...catalog.mainTypes.map(main => main.subTypes), ...groups.map(sub => sub.items)]) {
    assert.deepEqual(rows, [...rows].sort((a, b) => a.order - b.order || a.id - b.id))
  }
  for (const sub of groups) {
    assert.equal(sub.count, sub.items.length)
    for (const item of sub.items) {
      assert.equal(item.subTypeId, sub.id)
      if (item.icon === null) continue
      assert.equal(path.basename(item.icon), item.icon)
      assert.ok(icons.has(item.icon.toLowerCase()))
    }
  }
})

test('缺少图标时仍返回所有收藏，图标字段使用 null', () => {
  const result = buildData(gameDir, new Map())
  assert.deepEqual(result.totals, catalog.totals)
  for (const main of result.mainTypes) {
    for (const sub of main.subTypes) assert.ok(sub.items.every(item => item.icon === null))
  }
})

test('拥有状态同步更新总览、主分类和分组，筛选不改变整组统计', () => {
  const first = items[0]
  const owned = new Set([first.id])
  const { mainTypes, total } = summarize(catalog, owned)
  const main = mainTypes.find(main => main.subTypes.some(sub => sub.id === first.subTypeId))
  const [group] = visibleGroups(mainTypes, owned, { ...view, activeMain: main.id, filter: 'owned' })
  for (const stats of [total, main, group]) {
    assert.equal(stats.ownedCount, 1)
    assert.equal(stats.ownedScore, first.score)
  }
  assert.deepEqual(group.visible, [first])
  assert.equal(group.count, group.items.length)
  const missing = visibleGroups(mainTypes, owned, { ...view, filter: 'unowned' })
  assert.equal(missing.flatMap(group => group.visible).length, items.length - 1)
  assert.equal(summarize(catalog, new Set(items.map(item => item.id))).total.percent, '100.0%')
})

test('支持名称、收藏 ID、道具 ID 检索，排序不修改原始分组', () => {
  const first = items[0]
  const search = options => visibleGroups(catalog.mainTypes, new Set(), { ...view, ...options })
  for (const term of [first.name, first.id, first.itemId]) {
    const results = search({ query: ' ' + term + ' ' })
    assert.ok(results.some(group => group.visible.includes(first)))
  }
  assert.deepEqual(search({ query: '无匹配的收藏-XYZ' }), [])
  const original = items.map(item => item.id)
  for (const [sort, key] of [['score-desc', 'score'], ['quality-desc', 'quality']]) {
    for (const { visible } of search({ sort })) {
      assert.ok(visible.every((item, i) => !i || item[key] <= visible[i - 1][key]))
    }
  }
  assert.deepEqual(search({}).flatMap(group => group.visible.map(item => item.id)), original)
})
