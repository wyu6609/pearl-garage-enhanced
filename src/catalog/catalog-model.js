import * as T from 'three'
import { createCrvModel } from './crv-model.js'
import { addFactoryWheels, INCH, wheelLayout } from './factory-wheels.js'
import { shell, block, mountBetween } from './mesh-primitives.js'
import { addGlazing } from './glazing.js'
import { addFascia } from './fascia.js'
import { addPanelDetails } from './panel-details.js'
import { coachwork } from './coachwork-profiles.js'

// Profiles are original shape studies. The shell is normalized to factory
// dimensions; only the envelope and axle separation are dimensional claims.
const styles = {
  rav4new: {
    color: 0xa5bb7e, hood: .57, tail: .60, roof: [-.36, -.274, .038, .199],
    side: .49, rear: .41, lamp: 0xe6f6ff,
  },
  crv27: {
    color: 0xadbeca, hood: .59, tail: .58, roof: [-.413, -.277, .055, .239],
    side: .49, rear: .42, lamp: 0xe9f8ff,
  },
  civic: {
    color: 0xbe5b53, hood: .53, tail: .49, roof: [-.327, -.183, .075, .265],
    side: .48, rear: .42, lamp: 0xe1f3ff,
  },
  camry: {
    color: 0xd5d6dc, hood: .54, tail: .52, roof: [-.321, -.191, .053, .249],
    side: .49, rear: .43, lamp: 0xe6f8ff,
  },
  prius: {
    color: 0xc3a35d, hood: .49, tail: .51, roof: [-.436, -.188, -.046, .295],
    side: .47, rear: .40, lamp: 0xd9efff,
  },
  mustang: {
    color: 0x6589c9, hood: .57, tail: .55, roof: [-.395, -.198, -.045, .132],
    side: .49, rear: .42, lamp: 0xe4f2ff,
  },
}

export function createCatalogModel(car) {
  if (car.preview === 'crv') return createCrvModel(car)
  const preset = styles[car.preview]
  if (!preset) throw new RangeError('No 3D preview available for this variant')
  const shop = new T.Group()
  const l = car.length * INCH, w = car.width * INCH, h = car.height * INCH
  const { hood, tail, roof, side, rear } = preset
  const enamel = new T.MeshStandardMaterial({ color: preset.color, side: T.DoubleSide, metalness: .35, roughness: .31 })
  const glass = new T.MeshStandardMaterial({ color: 0x243b51, side: T.DoubleSide, metalness: .24, roughness: .22 })
  const tire = new T.MeshStandardMaterial({ color: 0x22252a, roughness: .72 })
  const alloy = new T.MeshStandardMaterial({ color: 0x9eaab3, metalness: .68, roughness: .28 })
  const trim = new T.MeshStandardMaterial({ color: 0x151c25, roughness: .52 })
  const light = new T.MeshStandardMaterial({ color: preset.lamp, emissive: 0x7199ba, emissiveIntensity: .48 })
  const red = new T.MeshStandardMaterial({ color: 0xb92035, emissive: 0xa70d1e, emissiveIntensity: .33 })
  const [roofBack, crownBack, crownFront, roofFront] = roof
  const exterior = shell(coachwork[car.preview], enamel, l, w, h, {
    ...wheelLayout(car), squared: car.preview === 'rav4new', gap: car.type === 'SUV' ? .048 : .032,
  })
  exterior.name = 'coachwork'
  shop.add(exterior)
  addGlazing(shop, car, [
    [roofBack, tail - .01, tail + .07, rear * .87],
    [crownBack, .59, .97, side * .77],
    [crownFront, .57, .96, side * .74],
    [roofFront, hood - .02, hood + .04, side * .86],
  ], { frame: enamel, glass, length: l, width: w, height: h })
  const roofCenter = (crownBack + crownFront) / 2
  shop.add(shell([
    [crownBack - .025, .925, .952, side * .63],
    [crownBack + .005, .951, .989, side * .69],
    [roofCenter, .956, 1, side * .71],
    [crownFront, .947, .981, side * .65],
  ], enamel, l, w, h))

  const darkWheel = ['rav4new', 'crv27', 'civic'].includes(car.preview)
  addFactoryWheels(shop, car, { rubber: tire, alloy, hub: trim, dark: darkWheel, spokes: ({ camry: 10, mustang: 5, prius: 5, civic: 10, crv27: 10, rav4new: 10 })[car.preview] })
  for (const sign of [-1, 1]) {
    const mirrorX = l * roofFront * .81
    const mirrorY = h * (car.preview === 'prius' ? .602 : .678)
    mountBetween(shop, trim, [mirrorX, mirrorY - .066, sign * w * .287],
      [mirrorX, mirrorY - .02, sign * (w / 2 - .100)])
    block(shop, enamel, [.12, .070, .13], [mirrorX, mirrorY, sign * (w / 2 - .065)])
  }
  addFascia(shop, exterior, car, { length: l, width: w, height: h, enamel, light, red })
  addPanelDetails(shop, exterior, car, { length: l, width: w, height: h, enamel })
  return shop
}
