import * as T from 'three'
import { createCrvModel, INCH } from './crv-model.js'
import { shell, block } from './mesh-primitives.js'

// Profiles are original shape studies. The shell is normalized to factory
// dimensions; only the envelope and axle separation are dimensional claims.
const styles = {
  rav4new: {
    color: 0xa5bb7e, hood: .57, tail: .60, roof: [-.31, -.21, .055, .205],
    side: .49, nose: .38, rear: .41, clearance: .16, tire: [225, 60, 18], lamp: 0xe6f6ff,
  },
  crv27: {
    color: 0xadbeca, hood: .59, tail: .58, roof: [-.42, -.27, .065, .24],
    side: .49, nose: .39, rear: .42, clearance: .15, tire: [235, 60, 18], lamp: 0xe9f8ff,
  },
  civic: {
    color: 0xbe5b53, hood: .53, tail: .49, roof: [-.31, -.18, .07, .27],
    side: .48, nose: .39, rear: .42, clearance: .115, tire: [235, 40, 18], lamp: 0xe1f3ff,
  },
  camry: {
    color: 0xd5d6dc, hood: .54, tail: .52, roof: [-.28, -.16, .06, .24],
    side: .49, nose: .37, rear: .43, clearance: .12, tire: [205, 65, 16], lamp: 0xe6f8ff,
  },
  prius: {
    color: 0xc3a35d, hood: .45, tail: .52, roof: [-.44, -.18, -.015, .31],
    side: .47, nose: .36, rear: .40, clearance: .12, tire: [195, 60, 17], lamp: 0xd9efff,
  },
  mustang: {
    color: 0x6589c9, hood: .57, tail: .55, roof: [-.39, -.20, -.095, .115],
    side: .49, nose: .43, rear: .42, clearance: .105, tire: [235, 55, 17], lamp: 0xe4f2ff,
  },
}

export function createCatalogModel(car) {
  if (car.preview === 'crv') return createCrvModel(car)
  const preset = styles[car.preview]
  if (!preset) throw new RangeError('No 3D preview available for this variant')
  const shop = new T.Group()
  const l = car.length * INCH, w = car.width * INCH, h = car.height * INCH
  const { hood, tail, roof, side, nose, rear, clearance } = preset
  const enamel = new T.MeshStandardMaterial({ color: preset.color, side: T.DoubleSide, metalness: .35, roughness: .31 })
  const glass = new T.MeshStandardMaterial({ color: 0x243b51, side: T.DoubleSide, metalness: .24, roughness: .22 })
  const tire = new T.MeshStandardMaterial({ color: 0x22252a, roughness: .72 })
  const alloy = new T.MeshStandardMaterial({ color: 0x9eaab3, metalness: .68, roughness: .28 })
  const trim = new T.MeshStandardMaterial({ color: 0x151c25, roughness: .52 })
  const light = new T.MeshStandardMaterial({ color: preset.lamp, emissive: 0x7199ba, emissiveIntensity: .48 })
  const red = new T.MeshStandardMaterial({ color: 0xb92035, emissive: 0xa70d1e, emissiveIntensity: .33 })
  const [roofBack, crownBack, crownFront, roofFront] = roof
  shop.add(shell([
    [-.5, clearance + .09, tail - .12, rear], [-.46, clearance, tail, side - .02],
    [-.34, clearance, tail + .04, .5], [-.18, clearance, .61, side],
    [.08, clearance, .61, side], [.24, clearance, hood + .04, .5],
    [.42, clearance, hood, side - .025], [.485, clearance + .04, hood - .05, nose + .015],
    [.5, clearance + .11, hood - .16, nose],
  ], enamel, l, w, h))
  shop.add(shell([
    [roofBack, tail - .01, tail + .07, rear * .87],
    [crownBack, .59, .97, side * .77],
    [crownFront, .57, .96, side * .74],
    [roofFront, hood - .02, hood + .04, side * .86],
  ], glass, l, w, h))
  const roofCenter = (crownBack + crownFront) / 2
  shop.add(shell([
    [crownBack - .025, .925, .952, side * .63],
    [crownBack + .005, .951, .989, side * .69],
    [roofCenter, .956, 1, side * .71],
    [crownFront, .947, .981, side * .65],
  ], enamel, l, w, h))

  const tireWidth = preset.tire[0] / 1000
  const radius = (preset.tire[2] * INCH + 2 * tireWidth * preset.tire[1] / 100) / 2
  const wheelbase = car.wheelbase * INCH
  const tireShape = new T.CylinderGeometry(radius, radius, tireWidth, 40)
  const wheelShape = new T.CylinderGeometry(radius * .74, radius * .74, .025, 32)
  const hubShape = new T.CylinderGeometry(radius * .24, radius * .24, .03, 20)
  for (const sign of [-1, 1]) {
    for (const axle of [-1, 1]) {
      const axis = axle * wheelbase / 2
      for (const [shape, material, face] of [
        [tireShape, tire, (w - tireWidth) / 2],
        [wheelShape, alloy, w / 2 - .013],
        [hubShape, trim, w / 2 - .015],
      ]) {
        const wheel = new T.Mesh(shape, material)
        wheel.rotation.x = Math.PI / 2
        wheel.position.set(axis, radius, sign * face)
        shop.add(wheel)
      }
    }
    block(shop, enamel, [.12, .070, .13], [l * roofFront * .81, h * .678, sign * (w / 2 - .065)])
    block(shop, light, [.024, .035, w * .16], [l * .5 - .012, h * (hood - .105), sign * w * (nose - .09)])
    if (car.preview === 'mustang') {
      for (const offset of [-.071, 0, .071]) {
        block(shop, red, [.018, .072, .036], [-l / 2 + .010, h * (tail - .125), sign * w * (rear - .11) + offset])
      }
    } else {
      block(shop, red, [.018, .034, w * .18], [-l / 2 + .010, h * (tail - .13), sign * w * (rear - .10)])
    }
    block(shop, trim, [.08, .018, .017], [l * -.13, h * .551, sign * w * (side * .79)])
  }
  const grilleWidth = car.preview === 'prius' ? .40 : .33
  block(shop, trim, [.022, h * .095, w * grilleWidth], [l * .5 - .012, h * (clearance + .17), 0])
  block(shop, alloy, [.014, .014, w * grilleWidth], [l * .5 - .007, h * (clearance + .19), 0])
  return shop
}
