import * as T from 'three'

// Sample the same panel coordinates at each wheel opening, without changing
// the factory envelope. The lip shape is styled, not a factory clearance spec.
function withWheelCuts(sections, length, height, { axles, radius, squared = false, gap = .043 }) {
  const opening = radius + gap
  const power = squared ? 2.8 : 2
  const samples = new Set(sections.map(([x]) => x))
  for (const { x } of axles) {
    for (let i = 0; i <= 18; i++) {
      const t = Math.cos(Math.PI * i / 18)
      const station = (x + t * opening) / length
      if (station > sections[0][0] && station < sections.at(-1)[0]) samples.add(station)
    }
  }
  let i = 0
  return [...samples].sort((a, b) => a - b).map((x) => {
    while (sections[i + 1][0] < x) i++
    const a = sections[i], b = sections[i + 1]
    const t = (x - a[0]) / (b[0] - a[0])
    const [bottom, top, halfWidth] = [1, 2, 3].map((j) => a[j] + (b[j] - a[j]) * t)
    let lip = bottom
    for (const axle of axles) {
      const local = Math.abs((x * length - axle.x) / opening)
      if (local < 1) lip = Math.max(lip, (radius + opening * (1 - local ** power) ** (1 / power)) / height)
    }
    return [x, bottom, Math.max(top, lip + .034), halfWidth, lip]
  })
}

export function shell(sections, material, length, width, height, wheelCut = null) {
  const points = []
  const indices = []
  if (wheelCut) sections = withWheelCuts(sections, length, height, wheelCut)
  for (const [x, bottom, top, halfWidth, lip = bottom] of sections) {
    const plainShoulder = bottom + (top - bottom) * .61
    const shoulder = wheelCut ? Math.max(plainShoulder, lip + (top - lip) * .36) : plainShoulder
    const openingEdge = .76 + .19 * (lip - bottom) / (top - bottom)
    const sides = [[lip, -openingEdge], [shoulder, -1], [top, -.76], [top, .76], [shoulder, 1], [lip, openingEdge]]
    if (wheelCut) {
      // A narrow, dark underside sits behind the cutaway, not across the tire face.
      sides.unshift([bottom, -.42])
      sides.push([bottom, .42])
    }
    for (const [y, z] of sides) points.push(x * length, y * height, z * halfWidth * width)
  }
  const n = wheelCut ? 8 : 6
  for (let j = 0; j < sections.length - 1; j++) {
    for (let k = 0; k < n; k++) {
      const a = j * n + k
      const b = j * n + (k + 1) % n
      indices.push(a, b, a + n, b, b + n, a + n)
    }
  }
  const last = (sections.length - 1) * n
  for (let i = 1; i < n - 1; i++) indices.push(0, i + 1, i, last, last + i, last + i + 1)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}

export function block(group, material, size, position) {
  const mesh = new T.Mesh(new T.BoxGeometry(...size), material)
  mesh.position.set(...position)
  group.add(mesh)
  return mesh
}


// A short connector whose endpoints are explicit body coordinates.
export function mountBetween(group, material, from, to, diameter = .036) {
  const start = new T.Vector3(...from), end = new T.Vector3(...to)
  const delta = end.clone().sub(start)
  const mesh = new T.Mesh(new T.CylinderGeometry(diameter / 2, diameter / 2, delta.length(), 10), material)
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize())
  mesh.position.copy(start).lerp(end, .5)
  mesh.name = 'Mirror mount'
  group.add(mesh)
  return mesh
}
