import * as T from 'three'

export const INCH = .0254

export function wheelLayout(car) {
  const [widthMM, aspect, diameterIn] = car.tires
  const width = widthMM / 1000
  const rimRadius = diameterIn * INCH / 2
  const radius = rimRadius + width * aspect / 100
  const center = car.frontOverhang == null ? 0 : (car.length - car.wheelbase) / 2 - car.frontOverhang
  const axles = [-1, 1].map((sign) => ({
    x: (center + sign * car.wheelbase / 2) * INCH,
    track: car.track?.[sign > 0 ? 0 : 1],
  }))
  return { width, rimRadius, radius, axles }
}

// Factory tire sizes are nominal. This is not a loaded-radius or fitment model.
export function addFactoryWheels(group, car, { rubber, alloy, hub, dark = false, spokes = 5 }) {
  const { width, rimRadius, radius, axles } = wheelLayout(car)
  const tireShape = new T.CylinderGeometry(radius, radius, width, 48)
  const rimShape = new T.CylinderGeometry(rimRadius, rimRadius, .022, 40)
  const hubShape = new T.CylinderGeometry(rimRadius * .28, rimRadius * .28, .024, 24)
  const cutoutShape = new T.BoxGeometry(rimRadius * .17, rimRadius * .54, .005)
  group.userData.wheelPlacement = car.track ? 'factory track' : 'estimated track'
  for (const { x, track } of axles) {
    const z = track ? track * INCH / 2 : (car.width * INCH - width) / 2 - .018
    for (const side of [-1, 1]) {
      const face = z + width / 2
      for (const [shape, material, offset, kind] of [
        [tireShape, rubber, z, 'tire'], [rimShape, dark ? hub : alloy, face - .012, 'rim'],
        [hubShape, dark ? alloy : hub, face - .012, 'hub'],
      ]) {
        const wheel = new T.Mesh(shape, material)
        wheel.name = kind
        wheel.rotation.x = Math.PI / 2
        wheel.position.set(x, radius, side * offset)
        group.add(wheel)
      }
      for (let spoke = 0; spoke < spokes; spoke++) {
        const angle = (spoke + .25) * 2 * Math.PI / spokes
        const cutout = new T.Mesh(cutoutShape, dark ? alloy : hub)
        cutout.position.set(x - Math.sin(angle) * rimRadius * .59, radius + Math.cos(angle) * rimRadius * .59, side * (face - .003))
        cutout.rotation.z = angle
        group.add(cutout)
      }
    }
  }
}
