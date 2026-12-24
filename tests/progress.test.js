import test from 'node:test'
import assert from 'node:assert/strict'
import { parseProgress, serializeProgress } from '../src/progress.js'

const ids = new Set([10100000001, 10100000002])

test('进度备份兼容原有 state.json，支持数字与字符串 ID、去重和未知 ID 提示', () => {
  const text = '\uFEFF' + JSON.stringify({ owned: ['10100000001', 10100000001, 10100000002, '9999'] })
  assert.deepEqual(parseProgress(text, ids), { owned: ids, skipped: 1 })
})

test('导出后可完整恢复进度，也能导出空存档', () => {
  for (const owned of [ids, new Set()]) {
    const text = serializeProgress(owned)
    const json = JSON.parse(text)
    assert.deepEqual(json.owned, [...owned].map(String))
    assert.ok(Number.isFinite(Date.parse(json.updatedAt)))
    assert.deepEqual(parseProgress(text, ids), { owned, skipped: 0 })
  }
})

test('拒绝损坏或完全不匹配的文件，避免把错误输入当作空存档', () => {
  for (const text of ['{', 'null', '{}', '[]', '{"owned":"10100000001"}']) {
    assert.throws(() => parseProgress(text, ids))
  }
  for (const invalid of [null, {}, [], true, '', 'abc', 0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    const text = JSON.stringify({ owned: [10100000001, invalid] })
    assert.throws(() => parseProgress(text, ids), /无效的收藏 ID/)
  }
  assert.throws(() => parseProgress('{"owned":[123]}', ids), /没有匹配/)
})
