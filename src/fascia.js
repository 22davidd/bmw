import {
  pi,
  abs,
  mix,
  sin,
  cos,
  smooth,
  clamp,
  sides,
  curve,
  blend,
  group,
  samples,
  box,
  ball,
  tube,
  rod,
  cyl,
  ring,
  surface,
  patch,
  rimPatch,
  rounded,
  mesh,
} from './mesh.js'
import { badge, mark } from './finish.js'
import * as T from 'three'
function line(o, m, points, map, r, closed = false) {
  tube(
    o,
    m,
    points.map((p) => map(...p)),
    r,
    closed,
  )
}
function housing(p, M, D, s) {
  const {
    m: {
      grill: [w, low, high],
    },
    g,
    grand,
    classic,
    id,
    width,
    profile,
  } = D
  const mid = 0.5 * (low + high),
    height = high - low
  const art = g
    ? [
        [0.018, 0.86],
        [0.104, 1],
        [0.81, 0.994],
        [0.986, 0.85],
        [1, 0.53],
        [0.83, 0.022],
        [0.63, 0],
        [0.128, 0],
        [0.038, 0.11],
      ]
    : grand
      ? [
          [0.015, 0.78],
          [0.14, 0.984],
          [0.94, 1],
          [1, 0.62],
          [0.806, 0.05],
          [0.2, 0],
          [0.049, 0.32],
        ]
      : classic
        ? [
            [0.052, 0.94],
            [0.27, 1],
            [0.97, 0.944],
            [0.996, 0.62],
            [0.804, 0.03],
            [0.22, 0],
            [0.101, 0.21],
          ]
        : id === 'F87'
          ? [
              [0.041, 0.93],
              [0.27, 1],
              [0.961, 0.96],
              [1, 0.57],
              [0.9, 0.15],
              [0.78, 0],
              [0.19, 0.02],
              [0.08, 0.12],
            ]
          : [
              [0.027, 0.894],
              [0.19, 1],
              [0.94, 0.965],
              [1, 0.63],
              [0.884, 0.097],
              [0.655, 0],
              [0.223, 0.01],
              [0.069, 0.18],
            ]
  const shape = rounded(art, g ? 0.33 : 0.38, 6).map(([x, y]) => [x * w, low + y * height])
  const map = (dz) => (x, y) => profile(false, (s * x) / (width(0) * 0.977), y, dz)
  const outer = shape.map(([x, y]) => [
    w * 0.5 + (x - w * 0.5) * (1 + 0.033 / w),
    mid + (y - mid) * (1 + 0.035 / height),
  ])
  const inner = shape.map(([x, y]) => [
    w * 0.5 + (x - w * 0.5) * (1 - 0.036 / w),
    mid + (y - mid) * (1 - 0.029 / height),
  ])
  const shell = classic ? M.chrome : M.piano
  surface(p, M.paint, shape.length, 1, (u, v, i) =>
    v ? map(-0.003)(...outer[i % outer.length]) : map(0.035)(...shape[i % shape.length]),
  )
  patch(p, M.void, shape, map(0.013))
  surface(p, shell, shape.length, 1, (u, v, i) =>
    v ? map(0.029)(...inner[i % inner.length]) : map(0.045)(...shape[i % shape.length]),
  )
  rimPatch(p, M.black, inner, map(0.011), map(0.032))
  line(p, shell, shape, map(0.041), 0.009, true)
  line(p, classic ? M.chrome : M.iron, inner, map(0.033), 0.0035, true)
  // Clip the lamellas to each kidney's curved perimeter.
  const cross = (shape, axis, t) => {
    const edges = []
    for (let i = 0; i < shape.length; i++) {
      const a = shape[i],
        b = shape[(i + 1) % shape.length]
      if (a[axis] < t !== b[axis] < t)
        edges.push(mix(a[1 - axis], b[1 - axis], (t - a[axis]) / (b[axis] - a[axis])))
    }
    return [Math.min(...edges), Math.max(...edges)]
  }
  if (g) {
    for (let j = 1; j <= 11; j++) {
      const y = low + (j * height) / 12,
        [a, b] = cross(inner, 1, y)
      if (b <= a) continue
      const strip = samples(8, (u) => [mix(a, b, u), y - 0.005 * u])
      line(p, M.piano, strip, map(0.029), 0.008)
      line(
        p,
        M.iron,
        strip.map(([x, y]) => [x, y + 0.004]),
        map(0.034),
        0.0031,
      )
    }
    for (const x of [0.085, 0.237])
      rod(p, M.black, map(0.018)(x, low + 0.02), map(0.018)(x, high - 0.024), 0.007)
  } else {
    const count = classic ? 11 : grand ? 9 : 8
    for (let j = 1; j <= count; j++)
      for (const di of classic ? [0] : [-0.0052, 0.0052]) {
        const x = mix(0.041, w - 0.004, j / (count + 1)) + di,
          [a, b] = cross(inner, 0, x)
        if (b <= a) continue
        const strip = samples(7, (t) => [x + 0.012 * (1 - t), mix(a, b, t)])
        line(p, classic ? M.iron : M.piano, strip, map(0.027), classic ? 0.006 : 0.005)
        line(p, classic ? M.alum : M.iron, strip, map(0.031), 0.0018)
      }
  }
  if (s === 1 && !classic) mark(p, M, map(0.053)(w * 0.663, high - 0.061), 0.086)
}
const lamps = {
  G80: [
    [0, 0.26],
    [0.22, 0.7],
    [0.49, 0.89],
    [0.86, 1.22],
    [1, 1.25],
    [0.936, 0.51],
    [0.82, 0.12],
    [0.45, -0.04],
    [0.18, -0.087],
  ],
  F87: [
    [0, 0.25],
    [0.145, 0.68],
    [0.53, 0.945],
    [0.917, 1.26],
    [1, 0.98],
    [0.915, 0.29],
    [0.732, 0.041],
    [0.39, 0.0],
    [0.15, -0.072],
  ],
  F82: [
    [0, 0.25],
    [0.016, 0.71],
    [0.31, 0.84],
    [0.75, 1.05],
    [1, 1.27],
    [0.947, 0.56],
    [0.827, 0.096],
    [0.42, 0.022],
    [0.198, -0.105],
  ],
  F92: [
    [0, 0.34],
    [0.12, 0.87],
    [0.473, 1.035],
    [0.942, 1.21],
    [1, 1.15],
    [0.861, 0.325],
    [0.59, 0.08],
    [0.26, -0.04],
  ],
  E46: [
    [0, 0.95],
    [0.34, 1],
    [0.796, 1],
    [0.963, 0.78],
    [1, 0.045],
    [0.69, 0.005],
    [0.543, -0.049],
    [0.465, 0.056],
    [0.278, -0.052],
    [0.051, 0.004],
  ],
  F90: [
    [0, 0.34],
    [0.013, 0.842],
    [0.42, 0.985],
    [0.867, 1.07],
    [1, 0.89],
    [0.93, 0.36],
    [0.74, 0.061],
    [0.318, 0],
    [0.105, -0.027],
  ],
}
function lightUnit(p, M, D, s) {
  const {
    id,
    m: {
      lamp: [x0, y0, high],
    },
    width,
    profile,
    g,
    grand,
    classic,
  } = D
  const y1 = high - y0,
    span = width(0) * 0.964 - x0
  const map = (dz) => (u, v) =>
    profile(false, (s * (x0 + span * u)) / (width(0) * 0.986), y0 + v * y1, dz * 0.731 + 0.005 * (1 - u))
  const edge = rounded(lamps[id], classic ? 0.19 : 0.24, 4)
  patch(p, M.piano, edge, map(0.014))
  rimPatch(p, M.iron, edge, map(0.007), map(0.028))
  line(p, M.black, edge, map(0.029), 0.006, true)
  const px = classic ? [0.27, 0.627] : g ? [0.369, 0.69] : [0.34, 0.653]
  for (const [j, x] of px.entries()) {
    const y = classic ? 0.491 : g ? 0.317 + 0.15 * j : 0.398 + 0.069 * j
    const w = classic ? 0.156 : grand ? 0.133 : 0.144,
      h = classic ? 0.418 : grand ? 0.352 : 0.356
    const ellipse = (rx, ry) =>
      samples(28, (t) => [x + rx * cos(t * pi * 2), y + ry * sin(t * pi * 2)]).slice(0, -1)
    const eye = ellipse(w * 0.9, h * 0.964)
    patch(p, M.void, eye, map(0.026), 2)
    line(p, M.iron, eye, map(0.03), 0.005, true)
    const lens = ellipse(w * 0.526, h * 0.703)
    patch(p, M.black, lens, map(0.032), 2)
    line(p, M.alum, lens, map(0.032), 0.0025, true)
    patch(p, M.iron, ellipse(w * 0.32, h * 0.43), map(0.035), 2)
    line(
      p,
      M.chrome,
      [
        [x - w * 0.35, y + h * 0.32],
        [x + 0.003, y + h * 0.51],
        [x + w * 0.334, y + h * 0.22],
      ],
      map(0.037),
      0.0026,
    )
    const drl = classic
      ? eye
      : g
        ? [
            [x - w * 0.94, y + 0.012],
            [x - w * 0.49, y - h * 0.85],
            [x + w * 0.3, y - h * 0.82],
            [x + w * 0.86, y + h * 0.39],
          ]
        : grand
          ? [
              [x - w, y + h * 0.15],
              [x - w * 0.41, y - h * 0.65],
              [x + w * 0.81, y - h * 0.53],
              [x + w, y - h * 0.13],
            ]
          : [
              [x - w, y + 0.006],
              [x - w * 0.94, y - h * 0.5],
              [x - w * 0.55, y - h * 0.89],
              [x + w * 0.385, y - h * 0.84],
              [x + w * 0.875, y - h * 0.39],
              [x + w * 0.98, y + h * 0.402],
            ]
    line(p, M.halo, drl, map(0.039), classic ? 0.0075 : 0.013, classic)
    line(p, M.led, drl, map(0.044), classic ? 0.0035 : 0.0064, classic)
    if (g || grand)
      line(
        p,
        M.blue,
        [
          [x - w * 0.72, y + h * 0.85],
          [x + 0.01, y + h * 0.97],
          [x + w * 0.66, y + h * 0.9],
        ],
        map(0.04),
        0.0043,
      )
  }
  const brow = classic
    ? [
        [0.789, 0.13],
        [0.792, 0.84],
      ]
    : [
        [0.127, 0.616],
        [0.356, 0.824],
        [0.69, 0.98],
        [0.936, g ? 1.14 : 1.04],
      ]
  line(p, M.alum, brow, map(0.042), 0.0032)
  line(
    p,
    M.chrome,
    [
      [0.843, 0.254],
      [0.93, 0.57],
      [0.96, 0.902],
    ],
    map(0.034),
    0.005,
  )
  patch(p, M.lens, edge, map(0.051))
}
// A compound return, recessed dark field and a clipped mesh screen give the ducts depth.
function duct(o, M, D, coords, s, opts = {}) {
  const {
    profile,
    width,
    m: { L },
  } = D
  const { rear = false, trim = M.paint, deep = 0.058, slats = 0, net = false } = opts
  const w = width(rear ? L : 0) * 0.98
  const map = (add) => (x, y) => profile(rear, (s * x) / w, y, add)
  const path = rounded(coords, opts.round ?? 0.21, 4)
  const [cx, cy] = [0, 1].map((i) => coords.reduce((v, p) => v + p[i], 0) / coords.length)
  const inner = path.map(([x, y]) => [mix(x, cx, 0.112), mix(y, cy, 0.142)])
  const outer = path.map(([x, y]) => [mix(x, cx, -0.123), mix(y, cy, -0.28)])
  patch(o, M.void, path, map(0.012))
  surface(o, trim, path.length, 4, (u, v, i) => {
    const a = i % path.length
    return map(mix(deep, -0.005, v * v))(...blend(path[a], outer[a], v))
  })
  surface(o, M.black, path.length, 3, (u, v, i) => {
    const a = i % path.length
    return map(mix(deep, 0.014, v))(...blend(path[a], inner[a], v))
  })
  line(o, trim, path, map(deep), 0.007, true)
  if (net) {
    const maxY = Math.max(...coords.map((p) => p[1]))
    for (let y = Math.min(...coords.map((p) => p[1])) + 0.016; y < maxY; y += 0.021) {
      const spans = []
      for (let i = 0; i < inner.length; i++) {
        const [x0, y0] = inner[i],
          [x1, y1] = inner[(i + 1) % inner.length]
        if (y0 < y !== y1 < y) spans.push(mix(x0, x1, (y - y0) / (y1 - y0)))
      }
      if (spans.length !== 2) continue
      const left = Math.min(...spans),
        right = Math.max(...spans)
      const steps = Math.max(2, Math.round((right - left) / 0.016))
      const path = samples(steps, (t, i) => [mix(left, right, t), y + (i % 2 ? 0.0053 : -0.0053)])
      line(o, M.iron, path, map(0.018), 0.0019)
      for (let j = 1; j < steps; j += 2)
        rod(o, M.iron, map(0.018)(path[j][0], y + 0.005), map(0.018)(path[j][0], y + 0.016), 0.0018, 4)
    }
  }
  for (let i = 1; i <= slats; i++) {
    const t = i / (slats + 1)
    const y = cy + (t - 0.5) * 0.177
    line(
      o,
      M.piano,
      samples(8, (u) => [cx + (u - 0.5) * 0.17, y + 0.008 * u]),
      map(0.033),
      0.008,
    )
  }
}
function frontAero(o, M, D, c) {
  const { g, grand, classic, id, profile, width } = D
  const trim = c.front === 2 ? M.carb : c.front ? M.piano : M.paint,
    w = width(0)
  const aero = c.aero ? M.carb : M.piano
  if (!g) {
    const half = grand ? 0.395 : classic ? 0.428 : id === 'F90' ? 0.47 : 0.428
    const high = classic ? 0.39 : id === 'F87' ? 0.408 : 0.401,
      base = classic ? 0.202 : 0.19
    const a = classic ? half + 0.029 : half - 0.093 + c.front * 0.022
    duct(
      o,
      M,
      D,
      [
        [-a, high],
        [a, high],
        [half, base],
        [-half, base],
      ],
      1,
      { trim, deep: 0.035, net: true, round: classic ? 0.25 : 0.16 },
    )
  }
  for (const s of sides) {
    const map = (z) => (x, y) => profile(false, (s * x) / (w * 0.986), y, z)
    if (classic) {
      const center = map(0.017)(0.66, 0.275)
      ball(o, M.black, center, [0.091, 0.074, 0.033], [0, s * 0.35, 0])
      cyl(o, M.iron, map(0.028)(0.66, 0.275), 0.047, 0.012, [pi / 2, s * 0.4, 0])
      ring(o, M.chrome, map(0.034)(0.66, 0.275), 0.045, 0.004, [0, s * 0.4, 0])
      duct(
        o,
        M,
        D,
        [
          [0.493, 0.169],
          [0.735, 0.164],
          [0.782, 0.203],
          [0.544, 0.21],
        ],
        s,
        { trim, deep: 0.04 },
      )
      line(
        o,
        M.rubber,
        samples(34, (u) => [u * 0.85, 0.463]),
        map(0.007),
        0.004,
      )
    } else {
      const t = c.front
      const coords = g
        ? [
            [0.33, 0.183],
            [0.453 - t * 0.023, 0.374 + t * 0.018],
            [0.789, 0.409 + t * 0.012],
            [0.742, 0.253],
            [0.598, 0.18],
          ]
        : grand
          ? [
              [0.464, 0.196],
              [0.379, 0.407],
              [0.744, 0.446],
              [0.77, 0.327],
              [0.709, 0.183],
            ]
          : id === 'F87'
            ? [
                [0.528, 0.177],
                [0.4, 0.344],
                [0.442, 0.381],
                [0.79, 0.462],
                [0.741, 0.223],
              ]
            : id === 'F90'
              ? [
                  [0.483, 0.202],
                  [0.437, 0.402],
                  [0.713, 0.425],
                  [0.768, 0.382],
                  [0.766, 0.231],
                ]
              : [
                  [0.454, 0.194],
                  [0.39, 0.349],
                  [0.556, 0.392],
                  [0.79, 0.431],
                  [0.789, 0.225],
                  [0.697, 0.195],
                ]
      duct(o, M, D, coords, s, { trim, deep: g ? 0.033 : 0.036, net: true, slats: grand || t ? 3 : 0 })
      const stem = g
        ? [
            [0.548, 0.53],
            [0.739, 0.541],
            [0.816, 0.497],
            [0.825, 0.206],
            [0.78, 0.202],
            [0.742, 0.434],
          ]
        : [
            [0.725, 0.46],
            [0.813, 0.485],
            [0.81, 0.231],
            [0.777, 0.211],
            [0.768, 0.412],
          ]
      if (g || grand || t || id === 'F87') {
        patch(o, M.piano, rounded([stem[0], stem[1], stem[2], stem.at(-1)], 0.16), map(0.017))
        patch(o, M.piano, rounded([stem.at(-1), stem[2], stem[3], stem[4]], 0.18), map(0.022))
        line(o, M.piano, [stem[1], stem[2], stem[3]], map(0.027), 0.011)
      }
      if (g)
        line(
          o,
          M.piano,
          [
            [0.32, 0.161],
            [0.62, 0.159],
            [0.763, 0.208],
            [0.79, 0.258],
          ],
          map(0.061),
          0.015,
        )
    }
    if (c.front) {
      for (let j = 0; j < c.front; j++) {
        const y = 0.244 + j * 0.073
        surface(o, aero, 14, 2, (u, v) =>
          map(0.015 + 0.093 * v * (1 - u * 0.48))(0.675 + u * 0.181, y + 0.042 * u * u - 0.028 * v),
        )
      }
    }
  }
  const edge = (u, v) => {
    const k = 2 * u - 1
    const p = profile(false, k, 0.153, 0.008)
    p[0] *= 1 + 0.046 * v
    p[2] += v * (0.038 + c.splitter * 0.054 + 0.032 * cos(k * pi * 2))
    p[1] += 0.019 * k ** 6 - 0.023 * v - 0.013 * (c.splitter > 0)
    return p
  }
  surface(o, c.splitter ? aero : M.piano, 88, 4, edge)
  tube(
    o,
    c.splitter ? aero : M.piano,
    samples(88, (t) => edge(t, 1)),
    c.splitter ? 0.013 : 0.009,
  )
  if (c.splitter === 2)
    for (const s of sides) {
      rod(o, M.iron, [s * 0.493, 0.146, D.z(0) + 0.117], [s * 0.54, 0.251, D.z(0) + 0.022], 0.006)
      const t = s > 0 ? 1 : 0
      surface(o, aero, 8, 2, (u, v) => {
        const p = edge(t, u)
        p[1] += v * 0.101 * u
        return p
      })
    }
}
function engine(p, M, D) {
  const {
      z,
      af,
      m: { A, engine },
      g,
      grand,
    } = D,
    V8 = engine === 'S63'
  const mid = z(af + 0.048)
  box(p, M.black, [0, 0.423, mid], [1.162, 0.24, 1.28], 0.059)
  box(p, M.iron, [0, 0.636, mid], [0.724, 0.207, 0.89], 0.04)
  box(p, M.black, [0, 0.74, mid], [V8 ? 0.729 : 0.493, 0.079, 0.799], 0.036)
  for (const s of sides) {
    box(p, M.rubber, [s * 0.553, 0.629, mid], [0.218, 0.18, 1.036], 0.034)
    cyl(p, M.paint, [s * 0.537, 0.743, mid], 0.107, 0.036, [0, 0, 0])
    cyl(p, M.iron, [s * 0.537, 0.769, mid], 0.069, 0.024, [0, 0, 0])
    for (let j = 0; j < 3; j++)
      cyl(
        p,
        M.alum,
        [s * 0.537 + 0.048 * cos((2 * pi * j) / 3), 0.784, mid + 0.048 * sin((2 * pi * j) / 3)],
        0.009,
        0.013,
        [0, 0, 0],
        6,
      )
    rod(p, M.alum, [s * 0.537, 0.786, mid], [s * 0.17, 0.83, z(A - 0.088)], 0.018)
    for (let i = 0; i < 6; i++)
      box(p, M.iron, [s * (V8 ? 0.26 : 0.163), 0.785, mid - 0.292 + i * 0.099], [0.103, 0.012, 0.014])
    box(p, M.alum, [s * 0.082, 0.784, mid], [0.013, 0.008, 0.652])
    tube(
      p,
      M.rubber,
      [
        [s * 0.357, 0.67, mid - 0.15],
        [s * 0.417, 0.72, mid + 0.199],
        [s * 0.29, 0.651, mid + 0.389],
        [s * 0.171, 0.561, mid + 0.422],
      ],
      0.05,
    )
    for (let j = 0; j < 4; j++)
      ring(p, M.iron, [s * 0.4, 0.704, mid + 0.022 + 0.025 * j], 0.052, 0.004, [0, s * 0.18, 0], 18)
    box(p, M.black, [s * 0.398, 0.656, mid + 0.392], [0.249, 0.14, 0.275], 0.032)
    for (let i = 0; i < 5; i++)
      box(p, M.iron, [s * 0.39, 0.73, mid + 0.31 + i * 0.038], [0.182, 0.013, 0.012])
  }
  box(p, M.rubber, [0, 0.558, z(0.18)], [0.994, 0.29, 0.12], 0.028)
  mark(p, M, [0, 0.788, mid], 0.125, [-pi / 2, 0, 0], M.logo)
  cyl(p, M.black, [0.199, 0.791, mid + 0.18], 0.043, 0.03, [0, 0, 0])
  cyl(p, M.brake, [0.199, 0.807, mid + 0.18], 0.027, 0.008, [0, 0, 0])
}
export function nose(p, M, D, c) {
  const {
    profile,
    m: { waist },
    lip,
  } = D
  surface(p, M.paint, 96, 55, (u, v) => profile(false, 2 * u - 1, mix(lip, waist[0], v)))
  for (const s of sides) {
    housing(p, M, D, s)
    lightUnit(p, M, D, s)
  }
  frontAero(p, M, D, c)
  engine(p, M, D)
}
export function tail(p, boot, M, D, c) {
  const {
    m: { L, B, waist },
    classic,
    id,
    g,
    grand,
    width,
    profile,
    lip,
    z,
    top,
  } = D
  const w = width(L),
    th = 0.62,
    cut = classic ? 0.539 : 0.565,
    high = waist[6]
  const aero = c.aero ? M.carb : M.piano
  surface(p, M.paint, 80, 22, (u, v) => profile(true, u * 2 - 1, mix(lip, cut, v)))
  surface(boot, M.paint, 44, 19, (u, v) => profile(true, (u * 2 - 1) * th, mix(cut, high, v)))
  tube(
    boot,
    M.seam,
    samples(30, (t) => profile(true, (2 * t - 1) * th, cut, 0.002)),
    0.004,
  )
  for (const s of sides) {
    surface(p, M.paint, 28, 21, (u, v) => profile(true, mix(th, 1, u) * s, mix(cut, high, v)))
    tube(
      boot,
      M.seam,
      samples(20, (t) => profile(true, s * th, mix(cut, high, t), 0.002)),
      0.0035,
    )
    const map = (z) => (u, y) => profile(true, s * u, y, z)
    // Lens outline, inner tip and number of light guides vary by generation.
    const [offset, tip, deep, rise, guideDepth, count] = {
      E46: [0.071, 0.348, 0.179, 0.002, 0.166, 2],
      F87: [0.079, 0.403, 0.167, 0.019, 0.113, 2],
      F82: [0.086, 0.309, 0.156, 0.016, 0.079, 2],
      F92: [0.058, 0.229, 0.101, 0.031, 0.053, 1],
      F90: [0.083, 0.293, 0.165, 0.008, 0.102, 2],
      G80: [0.079, 0.302, 0.173, 0.013, 0.081, 2],
    }[id]
    const h = high - offset
    for (const outer of [true, false]) {
      const root = outer ? p : boot
      const edge = outer
        ? classic
          ? [
              [th + 0.006, h],
              [0.947, h + 0.006],
              [0.966, h - 0.182],
              [th + 0.006, h - 0.17],
            ]
          : [
              [th + 0.006, h],
              [0.91, h + rise],
              [0.997, h - 0.011],
              [0.966, h - deep * 0.72],
              [0.887, h - deep],
              [0.719, h - deep * 0.85],
              [th + 0.006, h - guideDepth],
            ]
        : [
            [tip, h - 0.015],
            [th - 0.004, h],
            [th - 0.004, h - guideDepth],
            [tip + 0.041, h - guideDepth - 0.015],
          ]
      const points = rounded(edge, grand ? 0.23 : 0.105)
      patch(root, M.red, points, map(0.011))
      rimPatch(root, M.red, points, map(-0.002), map(0.012))
      line(root, M.black, points, map(0.013), 0.0045, true)
      for (let j = 0; j < count; j++) {
        const y = h - 0.027 - j * 0.034
        const l = outer
          ? [
              [th + 0.016, y],
              [0.843, y + rise * 0.42],
              [0.936, y - 0.01],
              [0.892, y - deep * 0.23],
              [0.797, y - deep * 0.29],
            ]
          : [
              [tip + 0.05, y - 0.016],
              [mix(tip, th, 0.61), y - 0.009],
              [th - 0.01, y],
            ]
        line(root, M.tail, l, map(0.017), grand ? 0.008 : 0.006)
      }
      if (classic)
        line(
          root,
          M.chrome,
          outer
            ? [
                [th + 0.01, h - 0.103],
                [0.939, h - 0.105],
              ]
            : [
                [0.39, h - 0.103],
                [th - 0.01, h - 0.103],
              ],
          map(0.029),
          0.019,
        )
    }
    line(
      p,
      M.red,
      [
        [0.672, 0.401],
        [0.815, 0.417],
        [0.88, 0.435],
      ],
      map(0.018),
      0.012,
    )
    const exhaust = classic ? 0.318 : grand ? 0.572 : 0.51
    for (const dir of sides) {
      const x = s * (exhaust + 0.061 * dir)
      const y = 0.234
      cyl(p, M.tip, [x, y, z(L) + 0.07], 0.055, 0.25)
      cyl(p, M.void, [x, y, z(L) - 0.06], 0.047, 0.005)
      ring(p, M.tip, [x, y, z(L) - 0.062], 0.051, 0.005)
    }
    if (c.rear) {
      duct(
        p,
        M,
        D,
        [
          [0.626, 0.34],
          [0.711, 0.381],
          [0.834, 0.429],
          [0.807, 0.249],
          [0.724, 0.228],
        ],
        s,
        { rear: true, trim: c.rear === 1 ? M.piano : aero, slats: 3 },
      )
      if (c.rear === 2)
        line(
          p,
          aero,
          [
            [0.6, 0.19],
            [0.737, 0.17],
            [0.91, 0.222],
          ],
          map(0.068),
          0.027,
        )
    }
    box(p, M.rubber, [s * 0.514, 0.652, z(L - 0.369)], [0.085, 0.389, 0.485], 0.023)
  }
  box(p, M.rubber, [0, 0.46, z((L + B) / 2 + 0.019)], [1.065, 0.099, L - B - 0.08], 0.023)
  box(p, M.black, [0, 0.664, z(B)], [1.254, 0.479, 0.085], 0.039)
  box(
    boot,
    M.rubber,
    [0, high + 0.022, z((L + B) / 2)],
    [0.974, 0.051, (L - B) * 0.798],
    0.025,
    [-0.12, 0, 0],
  )
  const at = (u, y, v) => profile(true, u, y, v)
  badge(boot, M, at(0, high - 0.116, 0.025), 0.081, [0, pi, 0])
  mark(boot, M, at(-0.425, high - 0.031, 0.023), 0.083, [0, pi, 0])
  const plateY = classic ? 0.677 : 0.692
  box(boot, M.black, at(0, plateY, 0.022), [0.532, 0.117, 0.034], 0.008)
  mesh(boot, new T.PlaneGeometry(0.51, 0.095), M.letter, at(0, plateY, 0.043), [0, pi, 0])
  const outline = rounded(
    [
      [-0.721, 0.15],
      [-0.65, 0.302],
      [-0.388, 0.349 + c.diffuser * 0.027],
      [0.388, 0.349 + c.diffuser * 0.027],
      [0.65, 0.302],
      [0.721, 0.15],
    ],
    0.224,
  )
  patch(p, c.diffuser ? aero : M.piano, outline, (x, y) => at(x / w, y, 0.04))
  tube(
    p,
    aero,
    outline.map(([x, y]) => at(x / w, y, 0.048)),
    0.012,
    true,
  )
  rimPatch(
    p,
    M.black,
    outline,
    (x, y) => at(x / w, y, -0.003),
    (x, y) => at(x / w, y, 0.042),
  )
  const n = 2 + c.diffuser * 2
  for (let i = 0; i < n; i++)
    box(
      p,
      aero,
      [mix(-0.232, 0.232, i / (n - 1)), 0.213, z(L) - 0.021],
      [0.017, 0.107 + 0.042 * c.diffuser, 0.154],
      0.005,
      [0.28, 0, 0],
    )
  if (c.wing) {
    const race = c.wing === 3
    const material = race || c.wing === 1 ? aero : M.paint
    if (race)
      for (const s of sides) {
        box(
          boot,
          M.piano,
          [s * 0.407, high + 0.223, z(L - 0.169)],
          [0.022, 0.32, 0.094],
          0.013,
          [-0.186, 0, 0],
        )
        box(boot, aero, [s * 0.84, high + 0.345, z(L - 0.21)], [0.016, 0.144, 0.33], 0.006, [-0.22, 0, 0])
      }
    const pos = (u, v) => {
      const a = 2 * u - 1
      if (race)
        return [
          a * 0.842,
          high + 0.34 + 0.051 * a * a + 0.036 * v + 0.017 * sin(pi * v),
          z(L - 0.324 + 0.234 * v),
        ]
      const [x, y, Z] = top(L - 0.072 - 0.041 * a * a, 0.59 * a)
      return [
        x,
        y + 0.009 + (0.041 + (c.wing - 1) * 0.056) * v * (1 - 0.44 * a * a) - 0.017 * (1 - v),
        Z - 0.085 * v,
      ]
    }
    surface(boot, material, 35, 6, pos)
    tube(
      boot,
      material,
      samples(35, (u) => pos(u, 1)),
      race ? 0.012 : 0.009,
    )
    if (!race) surface(boot, material, 35, 3, (u, v) => blend(pos(u, 1), top(L, 0.59 * (2 * u - 1)), v))
  }
}
