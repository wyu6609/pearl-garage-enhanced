import * as T from 'three'

// Visual estimates in normalized (half-width position, body height) units.
// Trim cues are hand-authored; the published length/width/height stay unchanged.
const faces = {
  rav4new: { lamp: [[.13, .423], [.27, .431], [.371, .457], [.401, .426]], intake: [.27, .376, .227, .174], bars: 3, tail: 'wide' },
  crv: { lamp: [[.112, .432], [.257, .444], [.346, .459]], intake: [.283, .420, .169, .224], bars: 2, tail: 'pillar' },
  crv27: { lamp: [[.121, .447], [.26, .458], [.363, .471]], intake: [.273, .424, .191, .231], bars: 0, tail: 'pillar' },
  civic: { lamp: [[.144, .412], [.252, .424], [.359, .449]], intake: [.252, .314, .180, .223], bars: 2, tail: 'hook' },
  camry: { lamp: [[.116, .392], [.218, .403], [.313, .445], [.363, .404]], intake: [.18, .346, .283, .219], bars: 5, tail: 'hook' },
  prius: { lamp: [[.117, .324], [.206, .339], [.298, .399], [.344, .363]], intake: [.166, .224, .251, .228], bars: 1, tail: 'bar' },
  mustang: { lamp: [[.145, .418], [.286, .431], [.385, .447]], intake: [.258, .408, .273, .209], bars: 0, tail: 'triple' },
}
const mix = (a, b, t) => a + (b - a) * t

function projector(body, cabin, length, width, height) {
  const ray = new T.Raycaster()
  body.updateMatrixWorld(true)
  cabin?.updateMatrixWorld(true)
  const rearSurfaces = cabin ? [body, cabin] : [body]
  return (face, z, y, standoff) => {
    ray.set(new T.Vector3(face * length, y * height, z * width), new T.Vector3(-face, 0, 0))
    const surface = (face === -1 && y > .58 ? ray.intersectObjects(rearSurfaces, false) : ray.intersectObject(body, false))[0]?.point
    if (!surface || surface.x * face < length * .32) return null
    // The offset prevents z-fighting without increasing the OEM overall length.
    return [face * Math.min(length / 2, surface.x * face + standoff), surface.y, surface.z]
  }
}

function grid(group, name, material, columns, rows, point) {
  const positions = [], valid = [], indices = []
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const p = point(i / columns, j / rows)
      valid.push(Boolean(p))
      positions.push(...(p ?? [0, 0, 0]))
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      const a = j * (columns + 1) + i, b = a + 1, c = a + columns + 1, d = c + 1
      if ([a, b, c].every((n) => valid[n])) indices.push(a, b, c)
      if ([b, c, d].every((n) => valid[n])) indices.push(b, d, c)
    }
  }
  if (!indices.length) return
  // Drop invalid vertices, so a clipped outline cannot affect the model bounds.
  const used = [...new Set(indices)]
  const mapped = new Map(used.map((n, i) => [n, i]))
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(used.flatMap((n) => positions.slice(n * 3, n * 3 + 3)), 3))
  g.setIndex(indices.map((n) => mapped.get(n)))
  g.computeVertexNormals()
  const mesh = new T.Mesh(g, material)
  mesh.name = name
  group.add(mesh)
}

export function addFascia(group, body, car, { length, width, height, enamel, light, red }) {
  const spec = faces[car.preview]
  const rearPillar = spec.tail === 'pillar' ? group.getObjectByName('Glazing and pillars')?.children[0] : null
  const face = projector(body, rearPillar, length, width, height)
  const detail = new T.Group()
  detail.name = 'Trim-specific fascia'
  const trim = new T.MeshStandardMaterial({ color: 0x151b23, roughness: .68, side: T.DoubleSide })
  const slat = car.preview === 'camry' ? enamel.clone() : new T.MeshStandardMaterial({
    color: 0x47525c, roughness: .4, metalness: .37, side: T.DoubleSide,
  })
  // At the factory-length limit the projected layers share a depth plane.
  // Bias the drawn surface rather than extending past the measured bumper.
  for (const [material, bias] of [[trim, -1], [slat, -2], [light, -3], [red, -3]]) {
    material.side = T.DoubleSide
    material.polygonOffset = true
    material.polygonOffsetFactor = bias
    material.polygonOffsetUnits = bias * 2
  }
  const strip = (name, side, path, width, material, offset = .012) => {
    const samples = path.length - 1
    grid(detail, name, material, samples * 8, 2, (u, v) => {
      const step = u * samples, i = Math.min(samples - 1, Math.floor(step))
      const a = path[i], b = path[i + 1], t = step - i
      const dz = b[0] - a[0], dy = b[1] - a[1], scale = (v - .5) * width / Math.hypot(dz, dy)
      return face(side, mix(a[0], b[0], t) - dy * scale, mix(a[1], b[1], t) + dz * scale, offset)
    })
  }
  const [lower, upper, bottomWidth, topWidth] = spec.intake
  grid(detail, 'Main grille', trim, 22, 7, (u, v) =>
    face(1, (u * 2 - 1) * mix(bottomWidth, topWidth, v), mix(lower, upper, v), .005))
  for (let i = 1; i <= spec.bars; i++) {
    const t = i / (spec.bars + 1), y = mix(lower, upper, t)
    const span = mix(bottomWidth, topWidth, t) * .95
    strip('Grille slat', 1, [[-span, y], [span, y]], .008, slat)
  }
  if (['crv', 'crv27', 'rav4new', 'mustang'].includes(car.preview)) {
    grid(detail, 'Lower inlet', trim, 18, 3, (u, v) => face(1, (u * 2 - 1) * .213, mix(lower - .061, lower - .021, v), .007))
  }
  for (const sign of [-1, 1]) {
    const mirror = (p) => p.map(([z, y]) => [z * sign, y])
    strip(`Headlamp housing ${sign}`, 1, mirror(spec.lamp), .069, trim, .007)
    strip(`Headlamp signature ${sign}`, 1, mirror(spec.lamp), car.preview === 'mustang' ? .025 : .031, light, .024)
    if (car.preview === 'mustang') {
      for (const z of [.191, .243, .294]) {
        strip(`Mustang rear bar ${sign}`, -1, mirror([[z, .364], [z + .013, .454]]), .032, red)
      }
    } else if (spec.tail === 'pillar') {
      const path = mirror([[.176, .435], [.303, .47], [.366, .535], [.350, .608], [.320, .725]])
      strip(`Tail lamp housing ${sign}`, -1, path, .074, trim, .007)
      strip(`Vertical tail signature ${sign}`, -1, path, .036, red, .025)
    } else if (spec.tail !== 'bar') {
      const path = mirror(spec.tail === 'wide'
        ? [[.094, .421], [.243, .452], [.341, .478], [.379, .453]]
        : [[.156, .385], [.274, .424], [.332, .464], [.350, .427]])
      strip(`Tail lamp housing ${sign}`, -1, path, .068, trim, .007)
      strip(`Tail lamp signature ${sign}`, -1, path, .028, red, .022)
    }
  }
  if (spec.tail === 'bar') {
    const path = [[-.348, .436], [-.20, .411], [.20, .411], [.348, .436]]
    strip('Prius tail bar housing', -1, path, .061, trim, .007)
    strip('Prius full-width tail signature', -1, path, .024, red, .025)
  }
  group.add(detail)
}
