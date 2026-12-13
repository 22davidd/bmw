import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export const pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  abs = Math.abs
export const mix = (a, b, t) => a + (b - a) * t,
  clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n))
export const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
export const vec = (a) => new T.Vector3(...a),
  samples = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n, i))
export const blend = (a, b, f) => a.map((v, i) => mix(v, b[i], f))
export const sides = [-1, 1]
export function curve(pts, x, tension = 1) {
  const last = pts.length - 1
  if (x <= pts[0][0]) return pts[0][1]
  if (x >= pts[last][0]) return pts[last][1]
  let i = 1
  while (pts[i][0] < x) i++
  const a = pts[i - 1],
    b = pts[i],
    c = pts[Math.max(0, i - 2)],
    d = pts[Math.min(last, i + 1)]
  const length = b[0] - a[0],
    t = (x - a[0]) / length
  const m = (b[1] - c[1]) / (b[0] - c[0]),
    n = (d[1] - a[1]) / (d[0] - a[0])
  return mix(a[1], b[1], smooth(t)) + tension * length * t * (1 - t) * ((1 - t) * m - t * n)
}
export function group(parent, at = [0, 0, 0], name = '') {
  const g = new T.Group()
  g.name = name
  g.position.set(...at)
  parent.add(g)
  return g
}
export function mesh(parent, g, m, at = [0, 0, 0], rot = [0, 0, 0]) {
  const o = new T.Mesh(g, m)
  o.position.set(...at)
  o.rotation.set(...rot)
  parent.add(o)
  return o
}
export function box(p, m, pos, size, r = 0, rot) {
  const g = r ? new RoundedBoxGeometry(...size, 1, r) : new T.BoxGeometry(...size)
  return mesh(p, g, m, pos, rot)
}
export function ball(p, m, at, size, rot, n = 24) {
  const o = mesh(p, new T.SphereGeometry(1, n, Math.ceil(n / 2)), m, at, rot)
  o.scale.set(...size)
  return o
}
// Default cylinder axis +Z.
export function cyl(p, m, at, r, d, rot = [pi / 2, 0, 0], n = 32, r2 = r) {
  return mesh(p, new T.CylinderGeometry(r, r2, d, n), m, at, rot)
}
export function ring(p, m, at, r, t, rot, n = 48) {
  return mesh(p, new T.TorusGeometry(r, t, 6, n), m, at, rot)
}
export function tube(p, m, pts, r = 0.003, closed = false, steps = 0, n = 5) {
  const path = new T.CatmullRomCurve3(pts.map(vec), closed, 'catmullrom', 0.4)
  return mesh(
    p,
    new T.TubeGeometry(path, steps || Math.max(4, Math.round(pts.length * 1.35)), r, n, closed),
    m,
  )
}
export function rod(p, m, a, b, r = 0.01, n = 10, r2 = r) {
  const v = vec(b).sub(vec(a))
  const o = cyl(p, m, blend(a, b, 0.5), r, v.length(), [0, 0, 0], n, r2)
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())
  return o
}
export function surface(p, m, nx, ny, f, uv = [1, 1]) {
  const vertices = [],
    idx = [],
    tex = []
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        v = j / ny
      vertices.push(...f(u, v, i, j))
      tex.push(u * uv[0], v * uv[1])
      if (i && j) {
        const a = j * (nx + 1) + i
        idx.push(a - nx - 2, a - nx - 1, a, a - nx - 2, a, a - 1)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return mesh(p, g, m)
}
// Point lists in the local drawing plane. Corner fillets can be changed independently.
export function rounded(points, r = 0.2, N = 4) {
  const out = []
  for (let i = 0; i < points.length; i++) {
    const a = points[(i + points.length - 1) % points.length],
      b = points[i],
      c = points[(i + 1) % points.length]
    const t = Array.isArray(r) ? r[i] : r,
      A = blend(b, a, t),
      B = blend(b, c, t)
    out.push(...samples(N, (u) => blend(blend(A, b, u), blend(b, B, u), u)))
  }
  return out
}
export function patch(p, m, outline, map, steps = 5) {
  const center = [0, 1].map((i) => outline.reduce((sum, t) => sum + t[i], 0) / outline.length)
  const pts = outline.flatMap((t, i) =>
    samples(2, (u) => blend(t, outline[(i + 1) % outline.length], u)).slice(0, -1),
  )
  return surface(p, m, pts.length, steps, (u, v, i) => map(...blend(center, pts[i % pts.length], v)))
}
export function rimPatch(p, m, line, inner, outer) {
  return surface(p, m, line.length, 1, (u, v, i) => (v ? outer : inner)(...line[i % line.length]))
}
export function extrude(p, m, pts, depth, bevel = 0.002) {
  const s = new T.Shape(pts.map((a) => new T.Vector2(...a)))
  return mesh(
    p,
    new T.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: bevel > 0,
      bevelSegments: 2,
      bevelSize: bevel,
      bevelThickness: bevel,
    }),
    m,
  )
}
export function pivot(p, xyz) {
  const g = group(p, xyz),
    body = group(
      g,
      xyz.map((n) => -n),
    )
  return [g, body]
}
// Collapse only rigid subassemblies. No shared vertex buffers remain between hinges.
export function batch(root) {
  const bins = new Map()
  root.updateWorldMatrix(true, true)
  const inverse = root.matrixWorld.clone().invert()
  root.traverse((o) => {
    if (!o.isMesh) return
    let g = o.geometry
    if (g.index === null) {
      const count = g.attributes.position.count
      g.setIndex(
        new T.BufferAttribute(
          Uint32Array.from({ length: count }, (_, i) => i),
          1,
        ),
      )
    }
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld))
    if (!bins.has(o.material)) bins.set(o.material, [])
    bins.get(o.material).push(g)
  })
  root.clear()
  for (const [m, gs] of bins) {
    const geom = gs.length === 1 ? gs[0] : mergeGeometries(gs, false)
    if (gs.length > 1) gs.forEach((g) => g.dispose())
    const o = mesh(root, geom, m)
    o.renderOrder = m.userData.order || 0
    o.castShadow = !m.transparent && m.userData.shadow !== false
    o.receiveShadow = !m.transparent
  }
  return root
}
export function release(o) {
  const geo = new Set()
  o.traverse((k) => {
    if (k.geometry) geo.add(k.geometry)
  })
  geo.forEach((g) => g.dispose())
  o.removeFromParent()
}
