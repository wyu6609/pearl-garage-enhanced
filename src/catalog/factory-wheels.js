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


// Clipped within the nominal tire envelope. Tread appearance is illustrative.
function tireGeometry(radius, rimRadius, width) {
  const b = width / 2
  return new T.LatheGeometry([
    [rimRadius, -b * .76], [radius * .895, -b * .99], [radius * .933, -b],
    [radius * .974, -b * .91], [radius, -b * .68], [radius, -b * .39],
    [radius * .986, -b * .32], [radius * .986, -b * .24], [radius, -b * .18],
    [radius, b * .18], [radius * .986, b * .24], [radius * .986, b * .32],
    [radius, b * .39], [radius, b * .68], [radius * .974, b * .91],
    [radius * .933, b], [radius * .895, b * .99], [rimRadius, b * .76],
    [rimRadius, -b * .76],
  ].map(([r, y]) => new T.Vector2(r, y)), 56)
}

const faces = {
  rav4new: { count: 10, dark: true, pairs: true, sweep: .085, spread: .109 },
  crv: { count: 10, dark: true, pairs: true, sweep: .06, spread: .092 },
  crv27: { count: 10, dark: true, pairs: true, sweep: .045, spread: .100 },
  civic: { count: 10, dark: true, pairs: false, sweep: .096, spread: .087 },
  camry: { count: 10, dark: false, pairs: false, sweep: .040, spread: .108 },
  prius: { count: 5, cover: true, dark: false, pairs: false, sweep: .185, spread: .198 },
  mustang: { count: 5, dark: false, pairs: false, sweep: .038, spread: .175 },
}

function spokesGeometry(r, { count, pairs, sweep, spread }) {
  const points = [], indices = []
  const tau = Math.PI * 2
  for (let i = 0; i < count; i++) {
    const base = pairs ? Math.floor(i / 2) * tau * 2 / count + (i % 2 ? .15 : -.15) : i * tau / count
    const a = points.length / 3
    for (const [scale, angle, depth] of [
      [.23, base - spread * 1.38, .002], [.23, base + spread * 1.38, .002],
      [.63, base + sweep * .5 - spread * .78, .009], [.63, base + sweep * .5 + spread * .78, .009],
      [.984, base + sweep - spread * .45, .002], [.984, base + sweep + spread * .45, .002],
    ]) points.push(r * scale * Math.cos(angle), r * scale * Math.sin(angle), depth)
    indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3, a + 2, a + 4, a + 3, a + 3, a + 4, a + 5)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

// This static preview uses nominal tire sizes, not loaded radius or wheel-fitment advice.
export function addFactoryWheels(group, car, { rubber, alloy, hub }) {
  const spec = faces[car.preview]
  const { width, rimRadius, radius, axles } = wheelLayout(car)
  const tireShape = tireGeometry(radius, rimRadius, width)
  const polished = alloy.clone()
  polished.side = T.DoubleSide
  const satin = new T.MeshStandardMaterial({
    color: spec.dark ? 0x343a42 : 0x9da9b3, roughness: spec.dark ? .27 : .39,
    metalness: .55, side: T.DoubleSide,
  })
  const rotor = hub.clone()
  rotor.side = T.DoubleSide
  const rim = new T.RingGeometry(rimRadius * .87, rimRadius, 56)
  const wheelFace = spokesGeometry(rimRadius, spec)
  const brake = new T.CircleGeometry(rimRadius * (spec.cover ? .882 : .77), 48)
  const cap = new T.CircleGeometry(rimRadius * (spec.cover ? .30 : .27), 36)
  const lug = new T.CircleGeometry(rimRadius * .045, 10)
  group.userData.wheelPlacement = car.track ? 'factory track' : 'estimated track'
  for (const { x, track } of axles) {
    const z = track ? track * INCH / 2 : (car.width * INCH - width) / 2 - .018
    for (const side of [-1, 1]) {
      const tire = new T.Mesh(tireShape, rubber)
      tire.name = 'tire'
      tire.rotation.x = Math.PI / 2
      tire.position.set(x, radius, side * z)
      group.add(tire)
      const add = (kind, geometry, material, depth, dx = 0, dy = 0) => {
        const mesh = new T.Mesh(geometry, material)
        mesh.name = kind
        mesh.position.set(x + dx, radius + dy, side * (z + width / 2 - depth))
        if (side < 0) mesh.rotation.y = Math.PI
        group.add(mesh)
      }
      add(spec.cover ? 'wheel-cover backing' : 'brake rotor', brake, rotor, spec.cover ? .026 : .036)
      add('rim', rim, satin, .020)
      add(spec.cover ? 'wheel-cover blades' : 'spoke face', wheelFace, satin, .021)
      add('wheel center cap', cap, satin, .011)
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 2 / 5
        add('lug recess', lug, spec.dark ? rotor : polished, .010, Math.cos(a) * rimRadius * .17, Math.sin(a) * rimRadius * .17)
      }
    }
  }
}
