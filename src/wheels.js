import {
  pi,
  cos,
  sin,
  box,
  cyl,
  group,
  ring,
  rod,
  surface,
  samples,
  extrude,
  rounded,
  tube,
  batch,
  release,
} from './mesh.js'
import { badge, mark } from './finish.js'
import * as T from 'three'
function revolve(p, m, points, n = 96) {
  return surface(p, m, n, points.length - 1, (u, v, i, j) => {
    const [radius, z] = points[j],
      a = 2 * pi * u
    return [cos(a) * radius, sin(a) * radius, z]
  })
}
function spoke(p, M, style, r, dir) {
  const toXY = ([x, y]) => [x * dir * r, y * r]
  const curves = [
    [
      [0.015, 0.15],
      [0.108, 0.238],
      [0.07, 0.467],
      [0.303, 0.916],
      [0.242, 0.959],
      [-0.021, 0.535],
      [-0.033, 0.253],
    ],
    [
      [0.032, 0.137],
      [0.148, 0.23],
      [0.108, 0.682],
      [0.197, 0.965],
      [0.114, 0.99],
      [0.027, 0.728],
    ],
    [
      [-0.027, 0.152],
      [0.108, 0.225],
      [0.267, 0.915],
      [0.185, 0.974],
      [0.037, 0.497],
      [-0.028, 0.432],
    ],
    [
      [0.083, 0.185],
      [0.15, 0.202],
      [0.221, 0.957],
      [0.135, 0.986],
      [0.072, 0.514],
      [0.004, 0.296],
    ],
  ]
  const pts = curves[style]
  const o = extrude(p, M.rim, rounded(pts.map(toXY), 0.17, 1), 0.023, 0.002)
  o.position.z = 0.068
  o.rotation.x = 0.108
  const face = pts.map(([x, y]) => [x * 0.8 + 0.009, y * 0.968 + 0.007])
  const f = extrude(p, M.polish, face.map(toXY), 0.001, 0)
  f.position.z = 0.094
  f.rotation.x = 0.108
  if (style === 0 || style === 2) {
    const alt =
      style === 0
        ? [
            [0.018, 0.543],
            [0.059, 0.519],
            [0.127, 0.906],
            [0.088, 0.975],
            [0.045, 0.944],
          ]
        : [
            [0.145, 0.657],
            [0.194, 0.683],
            [0.432, 0.823],
            [0.403, 0.887],
            [0.31, 0.866],
          ]
    const b = extrude(p, M.rim, alt.map(toXY), 0.014, 0.002)
    b.position.z = 0.075
    b.rotation.x = 0.104
  }
}
function wheel(M, m, c) {
  const p = new T.Group(),
    R = m.R
  const rim = (m.family === 'E46' ? 0.235 : m.family === 'F87' ? 0.245 : 0.255) + (1 - c.tire) * 0.0127
  const pts = [
    [rim - 0.004, 0.115],
    [rim + 0.005, 0.128],
    [rim + 0.017, 0.136],
    [R - 0.038, 0.14],
    [R - 0.022, 0.135],
    [R - 0.012, 0.128],
    [R - 0.003, 0.115],
    [R, 0.1],
  ]
  for (let i = 0; i < 4; i++) {
    const t = 0.078 - 0.052 * i
    pts.push([R, t + 0.006], [R - 0.008, t + 0.004], [R - 0.008, t - 0.004], [R, t - 0.006])
  }
  pts.push([R, -0.096], [R - 0.005, -0.115], [R - 0.018, -0.133], [R - 0.043, -0.139], [rim, -0.122])
  revolve(p, M.tire, pts)
  for (let i = 0; i < 2; i++) ring(p, M.rubber, [0, 0, 0.137], R - 0.027 - i * 0.004, 0.0011, undefined, 64)
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * pi * 2
    for (const s of [-1, 1]) {
      const f = (t, b) => [t * cos(a + b), t * sin(a + b), s * (t < R - 0.005 ? 0.13 : 0.105)]
      rod(p, M.rubber, f(R - 0.014, 0.019), f(R + 0.0003, 0), 0.0027, 4)
    }
  }
  revolve(p, M.rim, [
    [rim - 0.024, -0.122],
    [rim - 0.018, 0.091],
    [rim - 0.012, 0.123],
    [rim - 0.002, 0.125],
    [rim, 0.122],
    [rim, -0.12],
  ])
  ring(p, M.polish, [0, 0, 0.123], rim - 0.005, 0.0033, undefined, 64)
  ring(p, M.iron, [0, 0, 0.101], rim - 0.017, 0.003)
  const radius = rim * 0.763
  cyl(p, M.disc, [0, 0, 0.03], radius, 0.023, undefined, 60)
  for (let i = 0; i < 2; i++)
    ring(p, M.iron, [0, 0, 0.042], radius - 0.006 - i * 0.016, 0.00062, undefined, 36)
  for (let j = 0; j < 24; j++)
    for (let i = 0; i < 4; i++) {
      const t = ((j + i * 0.137) / 24) * pi * 2,
        r = radius - 0.012 - i * 0.014
      cyl(p, M.black, [r * cos(t), r * sin(t), 0.042], 0.0032, 0.0014, undefined, 6)
    }
  cyl(p, M.iron, [0, 0, 0.043], radius * 0.57, 0.013)
  cyl(p, M.black, [0, 0, 0.065], 0.076, 0.042)
  box(p, M.brake, [-radius + 0.014, 0.008, 0.036], [0.068, 0.173, 0.07], 0.022, [0, 0, -0.074])
  box(p, M.brake, [-radius + 0.029, 0.01, 0.067], [0.037, 0.14, 0.015], 0.007)
  mark(p, M, [-radius + 0.019, 0.01, 0.076], 0.076, [0, 0, -pi / 2], M.logo)
  const n = [5, 5, 5, 8][c.wheel]
  for (let i = 0; i < n; i++) {
    const g = group(p)
    g.rotation.z = (i * pi * 2) / n
    for (const s of [-1, 1]) spoke(g, M, c.wheel, rim, s)
  }
  cyl(p, M.rim, [0, 0, 0.087], 0.071, 0.024, undefined, 44)
  ring(p, M.polish, [0, 0, 0.102], 0.039, 0.0023)
  for (let i = 0; i < 5; i++) {
    const a = pi * 0.4 * i,
      r = 0.053
    cyl(p, M.void, [r * cos(a), r * sin(a), 0.101], 0.011, 0.005, undefined, 12)
    cyl(p, M.iron, [r * cos(a), r * sin(a), 0.105], 0.007, 0.008, undefined, 6)
  }
  badge(p, M, [0, 0, 0.104], 0.068)
  return batch(p)
}
export function buildWheels(parent, M, D, c) {
  const { m, z, af, ar } = D
  const template = wheel(M, m, c),
    wheels = [],
    mounts = group(parent)
  for (const s of [-1, 1])
    for (const d of [af, ar]) {
      const o = group(mounts, [0, m.R, z(d)]),
        t = template.clone()
      o.add(t)
      t.rotation.y = (s * pi) / 2
      wheels.push({ o, s, d })
    }
  return {
    mounts,
    update(conf) {
      for (const { o, s, d } of wheels) {
        o.rotation.z = (-s * conf.camber * pi) / 180
        o.position.x = s * (m.track * 0.5 + conf.track * 0.0005 + (d === ar ? 0.006 : 0))
        o.position.y = m.R + 0.093 * Math.abs(Math.sin(o.rotation.z))
      }
    },
  }
}
