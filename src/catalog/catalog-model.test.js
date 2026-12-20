import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Vector3 } from 'three'
import { cars } from './cars.js'
import { createCatalogModel } from './catalog-model.js'
import { INCH } from './crv-model.js'

test('every catalog entry has a model or the Pearl simulator; each preview fits its measured envelope', () => {
  const bodyBuffers = new Set()
  for (const car of cars) {
    if (car.demo) continue
    assert.ok(car.preview, car.id)
    const model = createCatalogModel(car)
    const bbox = new Box3().setFromObject(model)
    const span = bbox.getSize(new Vector3())
    assert.ok(Math.abs(span.x / INCH - car.length) < 0.001, car.id + ' length')
    assert.ok(Math.abs(span.y / INCH - car.height) < 0.001, car.id + ' height')
    assert.ok(Math.abs(span.z / INCH - car.width) < 0.001, car.id + ' width')
    assert.ok(Math.abs(bbox.min.y) < 1e-6, car.id + ' ground')
    const wheels = model.children.filter((part) => part.geometry.type === 'CylinderGeometry')
    assert.ok(Math.abs((Math.max(...wheels.map((part) => part.position.x)) - Math.min(...wheels.map((part) => part.position.x))) / INCH - car.wheelbase) < 0.001)
    const positions = model.children[0].geometry.getAttribute('position').array
    bodyBuffers.add(JSON.stringify(Array.from(positions, (v) => v.toFixed(4))))
  }
  assert.equal(bodyBuffers.size, cars.filter((car) => !car.demo).length)
})
