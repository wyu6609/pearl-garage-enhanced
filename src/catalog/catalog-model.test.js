import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Vector3 } from 'three'
import { cars } from './cars.js'
import { createCatalogModel } from './catalog-model.js'
import { INCH } from './crv-model.js'

test('each factory profile fits its measured envelope', () => {
  const bodyBuffers = new Set()
  for (const car of cars) {
    if (car.preview === 'pearl') continue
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
    const positions = model.getObjectByName('coachwork').geometry.getAttribute('position').array
    bodyBuffers.add(JSON.stringify(Array.from(positions, (v) => v.toFixed(4))))
  }
  assert.equal(bodyBuffers.size, cars.filter((car) => car.preview !== 'pearl').length)
})

test('factory wheels use nominal tire dimensions, published track and available overhang', () => {
  const expectedTrack = {
    rav4new: [62.8, 63.4], crv: [63.3, 63.9], crv27: [63.3, 63.9], civic: [60.5, 61.6],
    camry: [63, 63.7], prius: [61.5, 62.2], mustang: [62, 64.7],
  }
  const near = (got, want) => assert.ok(Math.abs(got - want) < 1e-5, `${got} != ${want}`)
  for (const car of cars.filter(({ preview }) => preview !== 'pearl')) {
    const model = createCatalogModel(car)
    const tires = model.children.filter(({ name }) => name === 'tire')
    const rims = model.children.filter(({ name }) => name === 'rim')
    const [mm, aspect, inches] = car.tires
    assert.equal(tires.length, 4)
    assert.equal(rims.length, 4)
    for (const wheel of tires) {
      near(wheel.geometry.parameters.height, mm / 1000)
      near(wheel.geometry.parameters.radiusTop, inches * INCH / 2 + (mm / 1000) * aspect / 100)
    }
    rims.forEach((rim) => near(rim.geometry.parameters.radiusTop, inches * INCH / 2))
    if (expectedTrack[car.preview]) {
      assert.deepEqual(car.track, expectedTrack[car.preview])
      for (const [i, sign] of [1, -1].entries()) {
        const axle = tires.filter(({ position }) => Math.sign(position.x) === sign)
        near(Math.abs(axle[0].position.z - axle[1].position.z) / INCH, expectedTrack[car.preview][i])
      }
    } else {
      assert.equal(model.userData.wheelPlacement, 'estimated track')
    }
    if (car.preview === 'prius') near(car.length / 2 - Math.max(...tires.map(w => w.position.x)) / INCH, 38.3)
  }
})


test('the exterior cutouts follow both tire centers without covering the upper sidewall', () => {
  for (const car of cars.filter(({ preview }) => preview !== 'pearl')) {
    const model = createCatalogModel(car)
    const exterior = model.getObjectByName('coachwork').geometry.getAttribute('position')
    const tires = model.children.filter(({ name, position }) => name === 'tire' && position.z > 0)
    for (const tire of tires) {
      const vertices = Array.from({ length: exterior.count }, (_, i) => i).filter((i) =>
        Math.abs(exterior.getX(i) - tire.position.x) < 1e-5 && exterior.getZ(i) > car.width * INCH * .31)
      assert.ok(vertices.length > 1, car.id)
      const opening = Math.min(...vertices.map((i) => exterior.getY(i)))
      assert.ok(opening > tire.position.y + tire.geometry.parameters.radiusTop, car.id + ' upper sidewall')
    }
  }
})
