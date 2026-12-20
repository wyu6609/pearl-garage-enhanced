import * as T from 'three'
import { shell, block, mountBetween } from './mesh-primitives.js'
import { addGlazing } from './glazing.js'
import { addFascia } from './fascia.js'
import { addPanelDetails } from './panel-details.js'

import { addFactoryWheels, INCH, wheelLayout } from './factory-wheels.js'
export { INCH } from './factory-wheels.js'

// Original visualization, not an OEM mesh. The bounding envelope and wheelbase
// come from the US Sport Hybrid AWD spec sheet. Styling and axle offsets are approximate.
export function createCrvModel(spec) {
  const l = spec.length * INCH, w = spec.width * INCH, h = spec.height * INCH
  const group = new T.Group()
  const paint = new T.MeshStandardMaterial({ color: 0x8dabc0, metalness: .42, roughness: .28, side: T.DoubleSide })
  const glass = new T.MeshStandardMaterial({ color: 0x182838, metalness: .22, roughness: .21, side: T.DoubleSide })
  const black = new T.MeshStandardMaterial({ color: 0x161a1f, roughness: .63 })
  const alloy = new T.MeshStandardMaterial({ color: 0x6f7b84, metalness: .71, roughness: .28 })
  const bright = new T.MeshStandardMaterial({ color: 0xe3f5ff, emissive: 0x7297bc, emissiveIntensity: .42 })
  const red = new T.MeshStandardMaterial({ color: 0x951827, emissive: 0x6b0c18, emissiveIntensity: .35 })
  const exterior = shell([
    [-.5, .19, .47, .35], [-.47, .15, .59, .46], [-.35, .16, .61, .50],
    [-.22, .15, .61, .495], [.13, .15, .62, .486], [.25, .16, .60, .50],
    [.42, .18, .54, .46], [.48, .22, .47, .39], [.498, .25, .45, .33],
  ], paint, l, w, h, { ...wheelLayout(spec), gap: .047 })
  exterior.name = 'coachwork'
  group.add(exterior)
  addGlazing(group, spec, [
    [-.425, .54, .66, .36], [-.365, .56, .82, .39],
    [-.27, .58, .96, .40], [-.19, .58, .973, .403],
    [.06, .60, .96, .397], [.15, .61, .88, .37], [.24, .60, .63, .40],
  ], { frame: paint, glass, length: l, width: w, height: h })
  group.add(shell([
    [-.28, .933, .962, .365], [-.19, .954, .992, .38],
    [-.13, .955, 1, .385], [.058, .944, .982, .379],
    [.08, .932, .956, .367],
  ], paint, l, w, h))
  addFactoryWheels(group, spec, { rubber: black, alloy, hub: black, dark: true, spokes: 10 })
  for (const side of [-1, 1]) {
    mountBetween(group, black, [l * .046, h * .675, side * w * .294],
      [l * .046, h * .714, side * w * .434])
    block(group, black, [.12, .034, w * .039], [l * .046, h * .713, side * w * .458])
    block(group, paint, [.115, .076, w * .081], [l * .044, h * .741, side * w * .458])
  }
  addFascia(group, exterior, spec, { length: l, width: w, height: h, enamel: paint, light: bright, red })
  addPanelDetails(group, exterior, spec, { length: l, width: w, height: h, enamel: paint })
  return group
}
