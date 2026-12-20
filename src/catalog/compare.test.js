import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cars } from './cars.js'
import { compareValues, toggleCompare } from './compare.js'

test('model-year comparison shows signed differences without floating-point artifacts', () => {
  const [older, newer] = cars.filter((car) => car.model === 'RAV4')
  const rows = Object.fromEntries(compareValues(older, newer).map((row) => [row.key, row]))
  assert.equal(rows.hp.difference, '+17 hp')
  assert.equal(rows.mpg.difference, '+2 mpg')
  assert.equal(rows.length.difference, '+0.1 in')
  assert.equal(rows.height.difference, '−0.3 in')
  assert.equal(rows.wheelbase.difference, 'Same')
  assert.equal(compareValues({}, newer)[0].difference, '—')
})

test('comparison holds no more than two independent selections', () => {
  assert.deepEqual(toggleCompare(['a', 'b'], 'c'), ['a', 'b'])
  assert.deepEqual(toggleCompare(['a', 'b'], 'a'), ['b'])
  assert.deepEqual(toggleCompare(['a'], 'c'), ['a', 'c'])
})
