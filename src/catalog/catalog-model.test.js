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
    const wheels = model.children.filter((part) => part.name === 'tire')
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
      const span = new Box3().setFromObject(wheel).getSize(new Vector3())
      near(span.z, mm / 1000)
      near(span.y / 2, inches * INCH / 2 + (mm / 1000) * aspect / 100)
    }
    rims.forEach((rim) => near(new Box3().setFromObject(rim).getSize(new Vector3()).y, inches * INCH))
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
      assert.ok(opening > new Box3().setFromObject(tire).max.y, car.id + ' upper sidewall')
    }
  }
})

test('non-Pearl cabins have distinct side glass and separate front and rear panes', () => {
  for (const car of cars.filter(({ preview }) => preview !== 'pearl')) {
    const glazing = createCatalogModel(car).getObjectByName('Glazing and pillars')
    assert.ok(glazing.getObjectByName('Windshield'))
    assert.ok(glazing.getObjectByName('Rear glass'))
    for (const side of [-1, 1]) {
      const panes = glazing.children.filter(({ name }) => name.startsWith(`Side pane ${side}:`))
      assert.equal(panes.length, car.type === 'Coupe' ? 2 : 3)
      for (const pane of panes) {
        const positions = pane.geometry.getAttribute('position').array
        assert.ok(positions.every(Number.isFinite), car.id)
      }
      for (let i = 1; i < panes.length; i++) {
        const previous = panes[i - 1].geometry.getAttribute('position'), current = panes[i].geometry.getAttribute('position')
        assert.ok(current.getX(0) > previous.getX(previous.count - 2), car.id + ' lower pillar gap')
        assert.ok(current.getX(1) > previous.getX(previous.count - 1), car.id + ' upper pillar gap')
      }
    }
  }
})

test('three-dimensional grilles and lamps are present on each factory-spec preview', () => {
  for (const car of cars.filter(({ preview }) => preview !== 'pearl')) {
    const fascia = createCatalogModel(car).getObjectByName('Trim-specific fascia')
    assert.ok(fascia.getObjectByName('Main grille'), car.id)
    for (const side of [-1, 1]) assert.ok(fascia.getObjectByName(`Headlamp signature ${side}`), car.id)
    if (car.preview === 'mustang') assert.equal(fascia.children.filter(({ name }) => name.startsWith('Mustang rear bar')).length, 6)
    else if (car.preview === 'prius') assert.ok(fascia.getObjectByName('Prius full-width tail signature'), car.id)
    else for (const side of [-1, 1]) {
      const label = car.model === 'CR-V' ? 'Vertical tail signature' : 'Tail lamp signature'
      const lamp = fascia.getObjectByName(`${label} ${side}`)
      assert.ok(lamp, car.id)
      if (car.model === 'CR-V') {
        const lens = lamp.geometry.getAttribute('position')
        const high = Math.max(...Array.from({ length: lens.count }, (_, i) => lens.getY(i)))
        assert.ok(high / (car.height * INCH) > .67, car.id + ' upper pillar lamp')
      }
    }
  }
})

test('side details reflect the two-door coupe and four-door body layouts', () => {
  for (const car of cars.filter(({ preview }) => preview !== 'pearl')) {
    const model = createCatalogModel(car)
    const details = model.getObjectByName('Body seams and handles')
    assert.ok(details, car.id)
    for (const side of [-1, 1]) {
      const doors = car.type === 'Coupe' ? 1 : 2
      assert.equal(details.children.filter((p) => p.name.startsWith(`Door handle ${side}:`)).length, doors, car.id)
      assert.equal(details.children.filter((p) => p.name.startsWith(`Door cut ${side}:`)).length, doors + 1, car.id)
      assert.ok(details.getObjectByName(`Hood shut line ${side}`), car.id)
      assert.ok(details.getObjectByName(`Rocker line ${side}`), car.id)
    }
    if (car.preview === 'prius') {
      const handleHeight = (which) => new Box3().setFromObject(details.getObjectByName(`Door handle 1:${which}`)).getCenter(new Vector3()).y
      assert.ok(handleHeight(0) > handleHeight(1), 'rear handle sits higher near the quarter window')
    }
  }
})

test('the Prius nose falls lower than the RAV4 and Mustang at their forward hoods', () => {
  const hoodHeight = (id) => {
    const car = cars.find(({ preview }) => preview === id)
    const geometry = createCatalogModel(car).getObjectByName('coachwork').geometry
    const points = geometry.getAttribute('position')
    const l = car.length * INCH, h = car.height * INCH
    return Math.max(...Array.from({ length: points.count }, (_, i) => i)
      .filter((i) => points.getX(i) > l * .415 && points.getX(i) < l * .455)
      .map((i) => points.getY(i) / h))
  }
  assert.ok(hoodHeight('prius') < hoodHeight('rav4new') - .09)
  assert.ok(hoodHeight('prius') < hoodHeight('mustang') - .09)
})


test('wheel covers and open spokes remain distinct three-dimensional assemblies', () => {
  for (const car of cars.filter(({ preview }) => preview !== 'pearl')) {
    const group = createCatalogModel(car)
    const covered = car.preview === 'prius'
    const faces = group.children.filter(({ name }) => name === (covered ? 'wheel-cover blades' : 'spoke face'))
    assert.equal(faces.length, 4, car.id)
    const backing = group.children.filter(({ name }) => name === (covered ? 'wheel-cover backing' : 'brake rotor'))
    assert.equal(backing.length, 4, car.id)
    for (let i = 0; i < faces.length; i++) {
      assert.ok(Math.abs(faces[i].position.z) > Math.abs(backing[i].position.z), car.id)
      assert.ok(faces[i].geometry.getAttribute('position').count >= 30)
    }
  }
})
