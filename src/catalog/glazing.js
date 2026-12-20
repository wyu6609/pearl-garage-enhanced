import * as T from 'three'
import { shell } from './mesh-primitives.js'

// Each entry is [rear at belt, front at belt, rear at roof, front at roof].
// Coordinates are fractions of each trim's own cabin length. Clear gaps are
// structural pillars; these proportions are visual estimates, not OEM data.
const bodyGlazing = {
  rav4new: [[.035, .235, .09, .247], [.257, .545, .268, .54], [.568, .96, .564, .887]],
  crv: [[.032, .255, .095, .278], [.278, .552, .298, .556], [.576, .970, .580, .903]],
  crv27: [[.033, .253, .096, .276], [.278, .554, .299, .558], [.577, .97, .584, .904]],
  civic: [[.113, .246, .179, .283], [.266, .549, .303, .539], [.573, .961, .568, .866]],
  camry: [[.125, .240, .193, .281], [.262, .538, .299, .530], [.566, .955, .554, .871]],
  prius: [[.094, .265, .181, .300], [.284, .549, .324, .536], [.575, .963, .558, .841]],
  mustang: [[.083, .332, .183, .362], [.359, .965, .389, .860]],
}
const mix = (a, b, t) => a + (b - a) * t

function sectionAt(stations, x) {
  const index = stations.findIndex((station) => station[0] >= x)
  const upper = stations[index < 0 ? stations.length - 1 : index]
  const lower = stations[Math.max(0, (index < 0 ? stations.length - 1 : index) - 1)]
  const t = upper === lower ? 0 : (x - lower[0]) / (upper[0] - lower[0])
  return [1, 2, 3].map((i) => mix(lower[i], upper[i], t))
}

function patch(name, material, position, divisions = 28) {
  const points = [], triangles = []
  for (let i = 0; i <= divisions; i++) {
    const u = i / divisions
    points.push(...position(u, 0), ...position(u, 1))
    const a = i * 2
    if (i > 0) triangles.push(a - 2, a - 1, a, a - 1, a + 1, a)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, material)
  mesh.name = name
  return mesh
}

export function addGlazing(group, car, stations, { frame, glass, length, width, height }) {
  const [xmin] = stations[0], [xmax] = stations.at(-1)
  const sideWindows = bodyGlazing[car.preview]
  const cabin = new T.Group()
  cabin.name = 'Glazing and pillars'
  cabin.add(shell(stations, frame, length, width, height))
  for (const side of [-1, 1]) {
    sideWindows.forEach(([rear, front, upperRear, upperFront], index) => {
      cabin.add(patch(`Side pane ${side}:${index}`, glass, (u, top) => {
        const x = mix(xmin, xmax, top ? mix(upperRear, upperFront, u) : mix(rear, front, u))
        const [low, high, flank] = sectionAt(stations, x)
        const shoulder = mix(low, high, .61)
        const elevation = top ? .88 : .08
        const y = mix(shoulder, high, elevation) * height
        const z = mix(flank, flank * .76, elevation) * width
        return [length * x, y, side * (z + .012)]
      }))
    })
  }
  const roofRear = stations.findIndex(([, , high]) => high > .93)
  const roofFront = stations.findLastIndex(([, , high]) => high > .93)
  for (const [label, a, b] of [
    ['Rear glass', xmin, stations[roofRear][0]],
    ['Windshield', stations[roofFront][0], xmax],
  ]) {
    cabin.add(patch(label, glass, (u, side) => {
      const x = mix(a, b, mix(.045, .955, u))
      const [, high, flank] = sectionAt(stations, x)
      return [x * length, high * height + .007, (side * 2 - 1) * flank * width * .68]
    }))
  }
  group.add(cabin)
}
