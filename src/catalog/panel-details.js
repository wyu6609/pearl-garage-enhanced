import * as T from 'three'

// Original visual layouts. The model-specific door cuts are not measurements.
const panels = {
  rav4new: { ends: [-.285, -.067, .224], belt: [.59, .557], sill: .244, hood: [.231, .474, .245], cladding: true },
  crv: { ends: [-.305, -.086, .223], belt: [.583, .577], sill: .239, hood: [.235, .477, .251], cladding: true },
  crv27: { ends: [-.308, -.083, .226], belt: [.578, .565], sill: .24, hood: [.237, .477, .253], cladding: true },
  civic: { ends: [-.275, -.066, .245], belt: [.545, .538], sill: .225, hood: [.255, .480, .262] },
  camry: { ends: [-.264, -.065, .230], belt: [.566, .543], sill: .223, hood: [.246, .472, .268] },
  prius: { ends: [-.302, -.068, .256], belt: [.554, .511], sill: .209, hood: [.314, .480, .235], concealedRear: true },
  mustang: { ends: [-.218, .160], belt: [.573, .569], sill: .207, hood: [.180, .469, .239] },
}
const mix = (a, b, v) => a + (b - a) * v

function rayProject(body, cabin, l, w, h) {
  const ray = new T.Raycaster()
  body.updateMatrixWorld(true)
  cabin?.updateMatrixWorld(true)
  return {
    side(u, v, dir, depth, upper) {
      ray.set(new T.Vector3(u * l, v * h, dir * w), new T.Vector3(0, 0, -dir))
      const surfaces = upper && cabin ? [body, cabin] : [body]
      const hit = ray.intersectObjects(surfaces, false)[0]?.point
      return hit && hit.z * dir > w * .27
        ? [hit.x, hit.y, dir * Math.min(w / 2, hit.z * dir + depth)] : null
    },
    top(u, v, depth) {
      ray.set(new T.Vector3(u * l, 1.2 * h, v * w), new T.Vector3(0, -1, 0))
      const hit = ray.intersectObject(body, false)[0]?.point
      return hit ? [hit.x, hit.y + depth, hit.z] : null
    },
  }
}

function surfaceBand(group, name, material, path, thickness, project) {
  const vertices = [], indices = []
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1], [bx, by] = path[i]
    const dx = bx - ax, dy = by - ay, norm = Math.hypot(dx, dy)
    const n = Math.max(3, Math.ceil(norm / .012))
    let last = null
    for (let j = 0; j <= n; j++) {
      const v = j / n, x = mix(ax, bx, v), y = mix(ay, by, v)
      const ox = -dy * thickness / (2 * norm), oy = dx * thickness / (2 * norm)
      const a = project(x - ox, y - oy), b = project(x + ox, y + oy)
      if (!a || !b) { last = null; continue }
      const start = vertices.length / 3
      vertices.push(...a, ...b)
      if (last !== null) indices.push(last, last + 1, start, last + 1, start + 1, start)
      last = start
    }
  }
  if (!indices.length) return
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const mesh = new T.Mesh(g, material)
  mesh.name = name
  group.add(mesh)
}

export function addPanelDetails(group, body, car, { length, width, height, enamel }) {
  const layout = panels[car.preview]
  const cabin = group.getObjectByName('Glazing and pillars')?.children[0]
  const project = rayProject(body, cabin, length, width, height)
  const details = new T.Group()
  details.name = 'Body seams and handles'
  const seam = new T.MeshStandardMaterial({
    color: enamel.color.clone().multiplyScalar(.40), roughness: .68, side: T.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3,
  })
  const dark = new T.MeshStandardMaterial({
    color: 0x21282e, roughness: .79, side: T.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3,
  })
  const handle = enamel.clone()
  handle.side = T.DoubleSide
  handle.polygonOffset = true
  handle.polygonOffsetFactor = -3
  handle.polygonOffsetUnits = -6
  const ends = layout.ends
  const front = ends.at(-1), rear = ends[0]
  const beltAt = (x) => mix(layout.belt[0], layout.belt[1], (x - rear) / (front - rear))
  for (const side of [-1, 1]) {
    const ontoSide = (u, v) => project.side(u, v, side, .005, false)
    ends.forEach((x, i) => {
      const lower = x + (i === 0 ? .031 : i === ends.length - 1 ? -.025 : -.010)
      const path = [[x, beltAt(x)], [mix(x, lower, .28), beltAt(x) - .091], [lower, layout.sill]]
      surfaceBand(details, `Door cut ${side}:${i}`, seam, path, .006, ontoSide)
    })
    surfaceBand(details, `Rocker line ${side}`, layout.cladding ? dark : seam,
      [[rear + .036, layout.sill], [front - .025, layout.sill]], layout.cladding ? .050 : .012, ontoSide)
    for (let i = 0; i < ends.length - 1; i++) {
      const x = ends[i] + .027
      const concealed = layout.concealedRear && i === 0
      const y = concealed ? .616 : beltAt(x) - .040
      const grip = concealed ? [[x - .008, y - .017], [x + .007, y + .030]] : [[x, y], [x + .035, y + .002]]
      surfaceBand(details, `Door handle pocket ${side}:${i}`, dark, grip, .027,
        (u, v) => project.side(u, v, side, .010, concealed))
      surfaceBand(details, `Door handle ${side}:${i}`, handle, grip, .011,
        (u, v) => project.side(u, v, side, .014, concealed))
    }
    const [back, nose, taper] = layout.hood
    surfaceBand(details, `Hood shut line ${side}`, seam,
      [[back, side * .299], [mix(back, nose, .62), side * (taper + .022)], [nose, side * taper]],
      .005, (x, z) => project.top(x, z, .003))
  }
  surfaceBand(details, 'Hood front edge', seam, [[layout.hood[1], -layout.hood[2]], [layout.hood[1], layout.hood[2]]],
    .004, (x, z) => project.top(x, z, .004))
  group.add(details)
}
