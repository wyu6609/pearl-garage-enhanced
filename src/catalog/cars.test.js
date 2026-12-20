import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cars, filterCars, GROUND, sideProfile } from './cars.js'

test('the directory supports multi-term search and independent body style filters', () => {
  assert.equal(filterCars('honda crv awd', { type: 'SUV' })[0].model, 'CR-V')
  assert.equal(filterCars('2024 le')[0].model, 'Prius')
  assert.equal(filterCars('Toyota', { type: 'Hatchback' }).length, 1)
  assert.deepEqual(filterCars('Honda', { type: 'Coupe' }), [])
  assert.deepEqual(filterCars('', { make: 'Toyota', model: 'RAV4' }).map((car) => car.year), [2022, 2026])
  assert.equal(filterCars('', { make: 'Honda', model: 'CR-V', year: '2027' })[0].mpg, 37)
  assert.equal(filterCars('', { make: 'Toyota', model: 'RAV4', year: '2026' })[0].hp, 236)
})

test('all profiles use published length, height and axle separation in the same drawing units', () => {
  assert.equal(new Set(cars.map((car) => car.id)).size, cars.length)
  for (const car of cars) {
    const profile = sideProfile(car)
    assert.equal(profile.length, car.length)
    assert.equal(GROUND - profile.roof, car.height)
    assert.ok(Math.abs(profile.frontAxle - profile.rearAxle - car.wheelbase) < 1e-9)
    assert.ok(car.wheelbase < car.length)
    assert.equal(new URL(car.source).protocol, 'https:')
  }
  assert.equal(cars.filter((car) => car.preview === 'pearl').length, 1)
})
