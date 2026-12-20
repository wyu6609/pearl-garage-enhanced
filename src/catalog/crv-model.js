import * as T from 'three'
import { shell, block } from './mesh-primitives.js'

export const INCH = 0.0254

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
  group.add(shell([
    [-.5, .19, .47, .35], [-.47, .15, .59, .46], [-.35, .16, .61, .50],
    [-.22, .15, .61, .495], [.13, .15, .62, .486], [.25, .16, .60, .50],
    [.42, .18, .54, .46], [.48, .22, .47, .39], [.498, .25, .45, .33],
  ], paint, l, w, h))
  group.add(shell([
    [-.425, .54, .66, .36], [-.365, .56, .82, .39],
    [-.27, .58, .96, .40], [-.19, .58, .973, .403],
    [.06, .60, .96, .397], [.15, .61, .88, .37], [.24, .60, .63, .40],
  ], glass, l, w, h))
  group.add(shell([
    [-.28, .933, .962, .365], [-.19, .954, .992, .38],
    [-.13, .955, 1, .385], [.058, .944, .982, .379],
    [.08, .932, .956, .367],
  ], paint, l, w, h))
  const tireWidth = 235 / 1000
  const radius = (18 * INCH + 2 * tireWidth * .6) / 2
  const wheelbase = spec.wheelbase * INCH
  const tire = new T.CylinderGeometry(radius, radius, tireWidth, 40)
  const rim = new T.CylinderGeometry(radius * .70, radius * .70, .027, 32)
  const hub = new T.CylinderGeometry(radius * .21, radius * .21, .032, 20)
  for (const side of [-1, 1]) {
    for (const axle of [-1, 1]) {
      const x = axle * wheelbase / 2
      const tread = new T.Mesh(tire, black)
      tread.position.set(x, radius, side * (w - tireWidth) / 2)
      tread.rotation.x = Math.PI / 2
      group.add(tread)
      const outer = new T.Mesh(rim, alloy)
      outer.rotation.x = Math.PI / 2
      outer.position.set(x, radius, side * (w / 2 - .015))
      group.add(outer)
      const center = new T.Mesh(hub, black)
      center.rotation.x = Math.PI / 2
      center.position.set(x, radius, side * (w / 2 - .016))
      group.add(center)
    }
    block(group, black, [.12, .034, w * .039], [l * .046, h * .713, side * w * .458])
    block(group, paint, [.115, .076, w * .081], [l * .044, h * .741, side * w * .458])
    block(group, bright, [.018, .036, w * .178], [l * .5 - .01, h * .429, side * w * .258])
    block(group, red, [.028, .071, w * .154], [-l * .487, h * .465, side * w * .255])
    block(group, red, [.024, .185, .033], [-l * .417, h * .647, side * w * .352])
    for (const x of [-.19, .055]) {
      block(group, black, [.092, .016, .014], [l * x, h * .536, side * w * .396])
    }
  }
  // Bumper and grille extend to the front of the factory-length envelope.
  block(group, black, [.023, .17, w * .35], [l * .5 - .012, h * .369, 0])
  for (const y of [-.045, 0, .045]) {
    block(group, alloy, [.012, .011, w * .323], [l * .5 - .006, h * .369 + y, 0])
  }
  block(group, black, [.014, .069, w * .42], [l * .5 - .008, h * .244, 0])
  return group
}
