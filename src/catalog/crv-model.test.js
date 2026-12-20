import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Vector3 } from 'three'
import { cars } from './cars.js'
import { INCH, createCrvModel } from './crv-model.js'

test('CR-V preview fits the OEM envelope and uses the published wheelbase', () => {
  const source = cars.find((car) => car.preview === 'crv')
  const car = createCrvModel(source)
  const bounds = new Box3().setFromObject(car)
  const size = bounds.getSize(new Vector3())
  assert.ok(Math.abs(size.x / INCH - source.length) < 0.001)
  assert.ok(Math.abs(size.y / INCH - source.height) < 0.001)
  assert.ok(Math.abs(size.z / INCH - source.width) < 0.001)
  assert.ok(Math.abs(bounds.min.y) < 1e-6)
  const tireXs = car.children.filter((child) => child.geometry.type === 'CylinderGeometry')
    .map((child) => child.position.x)
  assert.ok(Math.abs((Math.max(...tireXs) - Math.min(...tireXs)) / INCH - source.wheelbase) < 0.001)
})
