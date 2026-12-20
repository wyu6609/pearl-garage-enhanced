import * as T from 'three'

export function shell(sections, material, length, width, height) {
  const points = []
  const indices = []
  for (const [x, bottom, top, halfWidth] of sections) {
    const shoulder = bottom + (top - bottom) * .61
    for (const [y, z] of [
      [bottom, -.76], [shoulder, -1], [top, -.76], [top, .76],
      [shoulder, 1], [bottom, .76],
    ]) points.push(x * length, y * height, z * halfWidth * width)
  }
  const n = 6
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

