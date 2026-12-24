import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const localGame = fileURLToPath(new URL('../Game', import.meta.url))
const sourceGame = fileURLToPath(new URL('../../nzm-collection/Game', import.meta.url))
export const gameDir = existsSync(localGame) ? localGame : sourceGame

const iconFields = ['NormalIcon', 'SmallIcon', 'LargeIcon', 'WhiteIcon', 'WhiteIconNewStyle', 'SharedImage']
const byOrder = (a, b) => a.order - b.order || a.id - b.id
const sumScores = rows => rows.reduce((sum, row) => sum + row.score, 0)

function readRows(file) {
  const raw = readFileSync(file, 'utf8')
  const rows = JSON.parse(raw)?.[0]?.Rows
  if (!rows || typeof rows !== 'object' || Array.isArray(rows)) {
    throw new Error(`数据表 ${path.basename(file)} 缺少有效的 Rows`)
  }
  return rows
}

// 原图由 Vite 处理，收藏数据只保留文件名。
export function indexIcons(root = gameDir) {
  const directory = path.join(root, 'UI', 'UI_Textures', 'Icons')
  const files = new Map()
  if (!existsSync(directory)) return files
  for (const entry of readdirSync(directory, { recursive: true, withFileTypes: true })) {
    if (entry.isFile() && /\.(png|webp|jpg)$/i.test(entry.name)) {
      files.set(entry.name.toLowerCase(), path.join(entry.parentPath, entry.name))
    }
  }
  return files
}

function resolveIcon(iconPath, icons) {
  for (const key of iconFields) {
    const asset = iconPath?.[key]?.AssetPathName
    if (!asset || asset === 'None') continue
    const name = path.posix.basename(asset).split('.')[0]
    for (const ext of ['.png', '.webp', '.jpg']) {
      const file = icons.get((name + ext).toLowerCase())
      if (file) return path.basename(file)
    }
  }
  return null
}

// 只读解析，保留原有主分类、子分类和收藏条目的数据结构。
export function buildData(root = gameDir, icons = indexIcons(root), onTable) {
  function load(table) {
    const file = path.join(root, 'DataTables', table + '.json')
    onTable?.(file)
    return readRows(file)
  }
  const mainRows = load('CollectionSystem/CollectionMainTypeTable')
  const subRows = load('CollectionSystem/CollectionSubTypeTable')
  const collectionRows = load('CollectionSystem/CollectionTable')
  const items = load('System/Items/CommonItemDataTable')

  const mainTypes = Object.values(mainRows).map(main => ({
    id: Number(main.CollectionMainTypeId),
    name: main.CollectionMainTypeName,
    pageName: main.MainTypePageName,
    order: Number(main.Order) || 0,
    subTypes: Object.values(subRows)
      .filter(sub => Number(sub.CollectionMainType) === Number(main.CollectionMainTypeId))
      .map(sub => ({
        id: Number(sub.CollectionSubTypeId),
        name: sub.CollectionSubTypeName,
        tabName: sub.SubTypeTabName || sub.CollectionSubTypeName,
        order: Number(sub.Order) || 0,
        items: [],
      }))
      .sort(byOrder),
  })).sort(byOrder)

  const groups = new Map(mainTypes.flatMap(main => main.subTypes.map(sub => [sub.id, sub])))
  for (const row of Object.values(collectionRows)) {
    const subTypeId = Number(row.CollectionSubTypeId)
    const group = groups.get(subTypeId)
    if (!group) continue
    const item = items[row.ItemId]
    group.items.push({
      id: Number(row.CollectionId),
      name: row.CollectionName || item?.Name?.SourceString || String(row.CollectionId),
      desc: row.CollectionDesc || '',
      itemId: Number(row.ItemId),
      score: Number(row.ProgressValue) || 0,
      quality: Number(item?.Quality) || 0,
      subTypeId,
      order: Number(row.Order) || 0,
      access: item?.Access?.SourceString,
      icon: resolveIcon(item?.IconPath, icons),
    })
  }

  for (const main of mainTypes) {
    for (const sub of main.subTypes) {
      sub.items.sort(byOrder)
      sub.count = sub.items.length
      sub.score = sumScores(sub.items)
    }
    main.count = main.subTypes.reduce((sum, sub) => sum + sub.count, 0)
    main.score = sumScores(main.subTypes)
  }
  return {
    source: 'Game/DataTables/CollectionSystem',
    totals: { count: mainTypes.reduce((sum, main) => sum + main.count, 0), score: sumScores(mainTypes) },
    mainTypes,
  }
}
