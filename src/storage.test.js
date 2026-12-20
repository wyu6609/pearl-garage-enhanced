import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { inspectStored, persist, read } from './storage.js'

const odoKey = 'pearl-enhanced-odo-v1'
const customKey = 'pearl-enhanced-records-v1'
const odo = { miles: 61_000, annual: 6_000, date: '2026-12-20' }
const entry = { id: 1, date: '2026-12-20', custom: true, type: 'Maintenance', title: 'Test service', shop: 'Test shop', odo: 61_000, amount: 0, items: [], status: 'Owner logged' }

function mockStorage(values = {}, failWrites = false) {
  const map = new Map(Object.entries(values))
  globalThis.localStorage = {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      if (failWrites) throw new Error('Storage unavailable')
      map.set(key, value)
    },
  }
  return map
}

afterEach(() => { delete globalThis.localStorage })

test('missing values and valid legacy data retain their original behavior', () => {
  mockStorage({ [odoKey]: JSON.stringify(odo), [customKey]: JSON.stringify([entry]) })
  assert.deepEqual(inspectStored('odo', null), { value: odo, damaged: false })
  assert.deepEqual(read('custom', []), [entry])
  assert.equal(read('hybrid', false), false)
  assert.equal(persist('hybrid', true), true)
  assert.equal(read('hybrid', false), true)
})

test('invalid JSON, dates, record shapes, and duplicate IDs fall back', () => {
  mockStorage({ [odoKey]: '{', [customKey]: '{}' })
  const fallback = { value: [], damaged: true }
  assert.deepEqual(inspectStored('odo', null), { value: null, damaged: true })
  assert.deepEqual(inspectStored('custom', []), fallback)
  localStorage.setItem(customKey, JSON.stringify([entry, entry]))
  assert.deepEqual(inspectStored('custom', []), fallback)
  assert.equal(persist('odo', { ...odo, date: '2026-02-30' }), false)
})

test('repair keeps the original raw value locally and never overwrites it when backup fails', () => {
  const bad = '{"legacy":"unrecognized"}'
  const data = mockStorage({ [odoKey]: bad })
  assert.equal(persist('odo', odo), true)
  assert.equal(data.get(odoKey + '-recovery'), bad)
  assert.deepEqual(read('odo', null), odo)
  const readOnly = mockStorage({ [odoKey]: bad }, true)
  assert.equal(persist('odo', odo), false)
  assert.equal(readOnly.get(odoKey), bad)
})
