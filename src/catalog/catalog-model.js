import * as T from 'three'
import { createCrvModel } from './crv-model.js'
import { addFactoryWheels, INCH, wheelLayout } from './factory-wheels.js'
import { shell, block, mountBetween } from './mesh-primitives.js'
import { addGlazing } from './glazing.js'

// Profiles are original shape studies. The shell is normalized to factory
// dimensions; only the envelope and axle separation are dimensional claims.
const styles = {
  rav4new: {
    color: 0xa5bb7e, hood: .57, tail: .60, roof: [-.31, -.21, .055, .205],
    side: .49, nose: .38, rear: .41, clearance: .16, lamp: 0xe6f6ff,
  },
  crv27: {
    color: 0xadbeca, hood: .59, tail: .58, roof: [-.42, -.27, .065, .24],
    side: .49, nose: .39, rear: .42, clearance: .15, lamp: 0xe9f8ff,
  },
  civic: {
    color: 0xbe5b53, hood: .53, tail: .49, roof: [-.31, -.18, .07, .27],
    side: .48, nose: .39, rear: .42, clearance: .115, lamp: 0xe1f3ff,
  },
  camry: {
    color: 0xd5d6dc, hood: .54, tail: .52, roof: [-.28, -.16, .06, .24],
    side: .49, nose: .37, rear: .43, clearance: .12, lamp: 0xe6f8ff,
  },
  prius: {
    color: 0xc3a35d, hood: .45, tail: .52, roof: [-.44, -.18, -.015, .31],
    side: .47, nose: .36, rear: .40, clearance: .12, lamp: 0xd9efff,
  },
  mustang: {
    color: 0x6589c9, hood: .57, tail: .55, roof: [-.39, -.20, -.095, .115],
    side: .49, nose: .43, rear: .42, clearance: .105, lamp: 0xe4f2ff,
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
  const exterior = shell([
    [-.5, clearance + .09, tail - .12, rear], [-.46, clearance, tail, side - .02],
    [-.34, clearance, tail + .04, .5], [-.18, clearance, .61, side],
    [.08, clearance, .61, side], [.24, clearance, hood + .04, .5],
    [.42, clearance, hood, side - .025], [.485, clearance + .04, hood - .05, nose + .015],
    [.5, clearance + .11, hood - .16, nose],
  ], enamel, l, w, h, { ...wheelLayout(car), squared: car.preview === 'rav4new', gap: car.type === 'SUV' ? .048 : .032 })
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
    const mirrorY = h * .678
    mountBetween(shop, trim, [mirrorX, mirrorY - .066, sign * w * .287],
      [mirrorX, mirrorY - .02, sign * (w / 2 - .100)])
    block(shop, enamel, [.12, .070, .13], [mirrorX, mirrorY, sign * (w / 2 - .065)])
    const lampY = h * (hood - .105)
    const lampZ = sign * w * (nose - .09)
    block(shop, light, [.024, .033, w * .16], [l * .5 - .012, lampY, lampZ])
    if (['prius', 'camry', 'rav4new'].includes(car.preview)) {
      // The outer return makes the thin Toyota running lights read in profile.
      block(shop, light, [.115, .018, .027], [l * .5 - .061, lampY + .023, lampZ + sign * w * .068])
    }
    if (car.preview === 'crv27') {
      // Upright rear signature, continued by the inboard lamp on the tailgate.
      block(shop, red, [.035, .20, .038], [-l * .413, h * .666, sign * w * .355])
      block(shop, red, [.110, .031, .030], [-l * .424, h * .608, sign * w * .343])
    }
    if (car.preview === 'mustang') {
      for (const offset of [-.071, 0, .071]) {
        block(shop, red, [.018, .072, .036], [-l / 2 + .010, h * (tail - .125), sign * w * (rear - .11) + offset])
      }
    } else {
      block(shop, red, [.018, .034, w * .18], [-l / 2 + .010, h * (tail - .13), sign * w * (rear - .10)])
    }
    block(shop, trim, [.08, .018, .017], [l * -.13, h * .551, sign * w * (side * .79)])
  }
  const [inletWidth, inletHeight, inletY, bars] = {
    rav4new: [.36, .135, .315, 3],
    crv27: [.39, .145, .361, 0],
    civic: [.32, .066, .348, 0],
    camry: [.54, .138, .255, 5],
    prius: [.48, .053, .23, 1],
    mustang: [.46, .135, .346, 0],
  }[car.preview]
  block(shop, trim, [.022, h * inletHeight, w * inletWidth], [l * .5 - .012, h * inletY, 0])
  for (let i = 1; i <= bars; i++) {
    const y = h * (inletY + inletHeight * (i / (bars + 1) - .5))
    block(shop, car.preview === 'camry' ? enamel : alloy, [.014, .013, w * inletWidth * .91], [l * .5 - .007, y, 0])
  }
  if (car.preview === 'prius') {
    block(shop, trim, [.023, .052, w * .63], [-l * .5 + .016, h * .417, 0])
    block(shop, red, [.017, .016, w * .64], [-l * .5 + .010, h * .419, 0])
  }
  return shop
}
