import assert from 'node:assert/strict'
import { test } from 'node:test'
import { viewpointPosition, viewpoints } from './viewpoints.js'

test('the view presets point at the correct end of both standard and custom Pearl models', () => {
  assert.deepEqual(viewpoints.map(({ id }) => id), ['front', 'side', 'rear'])
  for (const frontAxis of [-1, 1]) {
    const front = viewpointPosition('front', frontAxis)
    const rear = viewpointPosition('rear', frontAxis)
    assert.equal(Math.sign(front[0]), frontAxis)
    assert.equal(Math.sign(rear[0]), -frontAxis)
    assert.deepEqual(rear.slice(1), front.slice(1))
    assert.equal(viewpointPosition('side', frontAxis)[0], 0)
  }
})
