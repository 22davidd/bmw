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
  surface,
  patch,
  rounded,
  pivot,
  batch,
  release,
} from './mesh.js'
import { badge, mark } from './finish.js'
import { nose, tail } from './fascia.js'
import { cockpit, doorCard } from './cabin.js'
// Chassis coordinates: X across the car, Y up, Z forward. The surfaces share their
// edge functions at the cowl, door rails, glass, wheel wells and bumper returns.
export function design(m) {
  const {
    L,
    W,
    H,
    A,
    P,
    Q,
    B,
    R,
    axle: af,
    base,
    waist: h,
    roof: [ra, rb, dip],
    crease: [line, flare, scallop],
    family: id,
  } = m
  const ar = af + base,
    classic = id === 'E46',
    g = id === 'G80',
    grand = id === 'F92'
  const half = W / 2,
    z = (d) => L / 2 - d,
    center = R,
    lip = 0.151,
    archR = R + 0.047
  const beltPoints = [
    [0, h[0]],
    [0.118, h[1]],
    [af * 0.68, h[2]],
    [A, h[3]],
    [ar, h[4]],
    [B, h[5]],
    [L - 0.105, h[6] + 0.048],
    [L, h[6]],
  ]
  const belt = (d) => curve(beltPoints, d, 0.83)
  const width = (d) =>
    half -
    curve(
      [
        [0, 0.041],
        [af, 0],
        [af + 0.65, flare * 0.86],
        [ar - 0.65, flare],
        [ar, 0],
        [L, 0.039],
      ],
      d,
      0.34,
    )
  const wrap = (d, u = 1) => {
    const k = abs(u),
      front = d < af
    const factor = front ? Math.max(0, 1 - d / af) : Math.max(0, (d - ar) / (L - ar))
    const rad = classic ? 0.84 : grand ? 1.06 : 1
    return (front ? rad : -0.72) * Math.pow(factor, 1.88) * (0.115 * k * k + 0.214 * k ** 8 + 0.021 * k ** 28)
  }
  const phys = (d) => d + wrap(d)
  const Z = (d, u = 1) => z(d + wrap(d, u))
  const halfRoof = 0.859
  const bulge = classic ? 0.047 : g ? 0.018 : grand ? 0.025 : 0.033
  const top = (d, r) => {
    const u = abs(r),
      hump = smooth(d / 0.56) * smooth((A - d) / 0.47)
    const l = mix(g ? 0.17 : 0.19, classic ? 0.31 : 0.46, d / A)
    const humpShape = g
      ? 0.65 + 1.55 * Math.exp(-(((u - l) / 0.077) ** 2)) - 0.6 * Math.exp(-(((u - l + 0.11) / 0.064) ** 2))
      : 1 - smooth((u - l + 0.07) / 0.11)
    const edgeRidge = smooth((u - 0.56) / 0.17) * smooth((0.859 - u) / 0.11)
    const k = clamp(1 - d / A)
    const y =
      belt(d) +
      (0.023 + bulge * hump * humpShape) * (1 - (u / 0.859) ** 2) * smooth(k * 7) +
      0.019 * edgeRidge * smooth(k * 6) * smooth(d / 0.24) +
      0.021 * (1 - (u / 0.859) ** 2) * smooth((d - B) * 10)
    return [width(d) * r, y, Z(d, r / 0.859)]
  }
  const dist = (d) => Math.min(abs(phys(d) - af), abs(phys(d) - ar))
  function bottom(d) {
    const k = dist(d) / archR
    return k < 1 ? center + archR * Math.sqrt(1 - k * k) : mix(center, lip, smooth((k - 1) / 0.085))
  }
  function side(d, a, s = 1) {
    const y0 = belt(d),
      height = y0 - lip,
      cr = line / height
    const t = clamp(a),
      near = Math.exp(-((dist(d) / 0.545) ** 2))
    const xPoints = [
      [0, 0.859],
      [0.013, 0.911],
      [cr * 0.55, 0.954],
      [cr * 0.89, 0.974],
      [cr, 0.979],
      [cr + 0.016, 0.976],
      [0.24, 0.969],
      [0.43, 0.965],
      [0.63, 0.957 - scallop * 0.66],
      [0.763, 0.953 - scallop],
      [0.81, 0.95 - scallop * 0.96],
      [0.86, 0.953 - scallop * 0.15],
      [0.89, 0.961],
      [0.98, 0.954],
      [1, 0.946],
    ]
    let x = curve(xPoints, t, 0.87)
    const wave = clamp((d - af - 0.18) / (ar - af - 0.36))
    x +=
      sin(pi * wave) *
      (0.008 * sin(6.7 * t) - 0.022 * sin(pi * t) ** 2 + 0.013 * sin(9 * t + 2 * wave) * sin(pi * t) ** 2)
    const y = Math.max(bottom(d), y0 - height * t)
    const rr = Math.hypot(dist(d), Math.max(0, y - center)) - archR
    const f = smooth((y0 - y) / 0.135)
    x = mix(x, 0.994, near * 0.59 * f)
    x = mix(x, 1, smooth((0.125 - rr) / 0.122) * f)
    x += 0.003 * Math.exp(-(((rr - 0.019) / 0.015) ** 2)) * f
    return [x * width(d) * s, y, Z(d)]
  }
  function flank(d, y, s, off = 0) {
    const p = side(d, (belt(d) - y) / (belt(d) - lip), s)
    p[0] += off * s
    return p
  }
  // Straighten the two fascia end rows of the side grid to make a common seam.
  const profile = (rear, u, y, extra = 0) => {
    const d = rear ? L : 0,
      t = clamp((belt(d) - y) / (belt(d) - lip)),
      k = abs(u),
      dir = rear ? -1 : 1
    const edge = side(d, t)
    const chin = rear ? 0.012 : 0.003
    const depth = rear
      ? curve(
          [
            [0, 0],
            [0.12, 0.018],
            [0.28, 0.025],
            [0.46, -0.005],
            [0.66, 0.018],
            [0.8, 0.01],
            [1, -0.076],
          ],
          t,
        )
      : curve(
          [
            [0, 0],
            [0.085, 0.019],
            [0.25, 0.014],
            [0.4, 0.011],
            [0.51, 0.024],
            [0.71, -0.008],
            [0.87, -0.019],
            [1, chin],
          ],
          t,
        )
    const crown = (top(d, 0.859 * k)[1] - belt(d)) * (1 - smooth(t / 0.07))
    const x = u * edge[0]
    const uShape = k
    return [x, y + crown, Z(d, uShape) + dir * (extra + depth * (1 - k ** 6))]
  }
  const upperPoints = [
    [A, belt(A)],
    [A + 0.22, mix(belt(A), H - dip, 0.29)],
    [P - 0.19, H - dip - 0.063],
    [P, H - dip],
    [P + 0.25, H - 0.035],
    [Q - 0.17, H - 0.032],
    [Q, H - dip + 0.01],
    [Q + 0.27, H - dip - 0.066],
    [B - 0.14, belt(B) + 0.073],
    [B, belt(B)],
  ]
  const cap = (d) => curve(upperPoints, d, 0.97)
  function rail(d) {
    return curve(
      [
        [A, width(A) * halfRoof],
        [P, ra],
        [P + 0.35, ra - 0.008],
        [Q, rb],
        [B, width(B) * halfRoof],
      ],
      d,
      0.8,
    )
  }
  const windowPoint = (d, t, s, offset = 0) => {
    const a = width(d) * halfRoof
    return [s * (mix(a, rail(d), t) + 0.01 * sin(pi * t) + offset), mix(belt(d), cap(d), t), z(d)]
  }
  return {
    m,
    id,
    af,
    ar,
    R,
    center,
    lip,
    halfRoof,
    archR,
    g,
    grand,
    classic,
    z,
    Z,
    phys,
    belt,
    width,
    wrap,
    top,
    side,
    bottom,
    dist,
    flank,
    profile,
    cap,
    rail,
    windowPoint,
  }
}
function deck(p, hood, boot, M, D, c) {
  const {
    m: { A, B, L },
    top,
    belt,
    width,
    z,
    halfRoof: r,
    classic,
    g,
    grand,
  } = D
  const start = g ? 0.058 : classic ? 0.026 : 0.067
  const depth = (d) =>
    mix(g ? 0.55 : classic ? 0.515 : 0.565, 0.802, Math.pow(clamp((d - start) / (A - start)), 0.72))
  const panel = (root, mat, d0, d1, x0, x1, n = 36, k = 24) =>
    surface(
      root,
      mat,
      n,
      k,
      (u, v) => {
        const d = mix(d0, d1, v)
        return top(d, mix(x0(d), x1(d), u))
      },
      [4, 4],
    )
  panel(hood, c.hood ? M.carb : M.paint, start, A, (d) => -depth(d), depth, 64, 44)
  panel(
    p,
    M.paint,
    0,
    start,
    () => -r,
    () => r,
    50,
    5,
  )
  const end = L - 0.008
  const tw = (d) => mix(0.724, 0.62, smooth((d - B) / (L - B)))
  panel(boot, M.paint, B, end, (d) => -tw(d), tw)
  panel(boot, M.paint, end, L, (d) => -tw(d), tw, 32, 2)
  for (const s of sides) {
    panel(
      p,
      M.paint,
      start,
      A,
      (d) => s * depth(d),
      () => s * r,
      16,
      40,
    )
    panel(
      p,
      M.paint,
      B,
      L,
      (d) => s * tw(d),
      () => s * r,
      10,
      26,
    )
    for (const [root, a, b, f] of [
      [hood, start, A, depth],
      [boot, B, L, tw],
    ]) {
      const line = samples(46, (t) => top(mix(a, b, t), s * f(mix(a, b, t))))
      tube(root, M.seam, line, 0.0031)
      surface(root, M.black, 46, 1, (u, v, i) => {
        const [x, y, z] = line[i]
        return [x, y - v * 0.026, z]
      })
      surface(p, M.black, 46, 2, (u, v, i) => {
        const [x, y, z] = line[i]
        return [x - v * 0.042 * s, y - v * 0.04, z]
      })
      rod(p, M.iron, [s * 0.57, belt(a) - 0.11, z(a + 0.12)], [s * 0.55, belt(b) - 0.04, z(b - 0.08)], 0.012)
    }
  }
  for (const [root, d, r] of [
    [hood, start, depth(start)],
    [hood, A, depth(A)],
    [boot, B, tw(B)],
  ]) {
    const edge = samples(42, (t) => top(d, (2 * t - 1) * r))
    tube(root, M.seam, edge, 0.003)
    surface(root, M.black, 42, 1, (u, v, i) => {
      const [x, y, z] = edge[i]
      return [x, y - v * 0.029, z]
    })
  }
  const d = start + 0.055,
    [, y, Z] = top(d, 0)
  badge(hood, M, [0, y + 0.004, Z], 0.084, [-1.24, 0, 0])
  // Underside ribs follow the bulged hood.
  surface(hood, M.rubber, 24, 16, (u, v) => {
    const d = mix(start + 0.049, A - 0.066, v),
      p = top(d, (u * 2 - 1) * (depth(d) - 0.05))
    p[1] -= 0.028
    return p
  })
  for (const s of sides)
    tube(
      hood,
      M.black,
      samples(20, (t) => {
        const d = mix(start + 0.11, A - 0.15, t),
          p = top(d, s * (0.092 + 0.46 * t))
        p[1] -= 0.033
        return p
      }),
      0.019,
    )
}
function canopy(p, M, D, c) {
  const {
    m: { A, B, P, Q, L, H, kink, doors, roof },
    classic,
    grand,
    cap,
    z,
    belt,
    rail,
    windowPoint: wp,
  } = D
  function span(d, u) {
    const v = 1 - u * u
    const bow = curve(
      [
        [A, 0],
        [P, 0.094],
        [Q, 0.09],
        [B, 0],
      ],
      d,
    )
    const crown = curve(
      [
        [A, 0],
        [P, roof[2] - 0.021],
        [(P + Q) / 2, 0.035],
        [Q, roof[2] - 0.019],
        [B, 0],
      ],
      d,
    )
    return [u * rail(d), cap(d) + crown * v, z(d) + bow * v * (1 - 2 * smooth((d - P) / (Q - P)))]
  }
  for (const [a, b, mat] of [
    [A, P, M.glass],
    [P, Q, c.roof ? M.carb : M.paint],
    [Q, B, M.glass],
  ]) {
    surface(p, mat, 40, 30, (u, v) => span(mix(a, b, v), u * 2 - 1), [3, 3])
    for (const d of [a, b])
      tube(
        p,
        M.black,
        samples(30, (t) => span(d, 2 * t - 1)),
        0.009,
      )
  }
  for (const s of sides) {
    const edge = (d, inset) => {
      const p = span(d, s * (1 - inset / rail(d)))
      p[1] += 0.006
      return p
    }
    surface(p, M.paint, 8, 56, (u, v) =>
      edge(
        mix(A, B, v),
        u *
          curve(
            [
              [A, 0.038],
              [P, 0.057],
              [Q, 0.071],
              [B, 0.224],
            ],
            mix(A, B, v),
          ),
      ),
    )
    tube(
      p,
      M.paint,
      samples(60, (t) => span(mix(A, B, t), s)),
      0.016,
    )
    tube(
      p,
      M.piano,
      samples(54, (v) => {
        const d = mix(A, B, v)
        return edge(
          d,
          curve(
            [
              [A, 0.04],
              [P, 0.058],
              [Q, 0.072],
              [B, 0.225],
            ],
            d,
          ),
        )
      }),
      0.005,
    )
    const cstart = Q + 0.012
    const boundary = (t) =>
      curve(
        [
          [0, kink - 0.098],
          [0.13, kink - 0.008],
          [0.22, kink],
          [0.54, kink - 0.088],
          [0.81, mix(kink, cstart, 0.54)],
          [1, cstart],
        ],
        t,
      )
    surface(p, M.paint, 25, 26, (u, v) => wp(mix(boundary(v), B, u), v, s))
    tube(
      p,
      M.black,
      samples(35, (t) => wp(boundary(t), t, s, 0.001)),
      0.012,
    )
    // Back quarter window and the rising rear return.
    const e = doors.at(-1)
    if (e < kink - 0.09) {
      surface(p, M.glass, 20, 20, (u, v) => wp(mix(Math.min(e, boundary(v)), boundary(v), u), v, s))
      tube(
        p,
        M.piano,
        samples(17, (u) => wp(mix(e, kink - 0.098, u), 0, s)),
        0.009,
      )
      surface(p, M.dash, 16, 5, (u, v) => {
        const d = mix(e, kink - 0.098, u)
        return [s * (D.width(d) * 0.859 - 0.1 * v), belt(d) - 0.348 * v, z(d)]
      })
    }
    tube(
      p,
      M.black,
      samples(47, (t) => wp(mix(A, cstart, t), 1, s)),
      0.018,
    )
    tube(
      p,
      classic ? M.rubber : M.piano,
      samples(47, (t) => wp(mix(A, cstart, t), 1, s, 0.012)),
      0.007,
    )
    tube(
      p,
      M.paint,
      samples(18, (t) => wp(mix(A, P - 0.04, t), 1, s)),
      0.028,
    )
    for (const d of doors.slice(1)) {
      surface(p, M.black, 2, 10, (u, v) => wp(d + 0.078 * (u - 0.5), v, s, -0.024))
    }
  }
  if (!classic) {
    const d = Q - 0.14,
      y = span(d, 0)[1]
    ball(p, M.piano, [0, y + 0.014, z(d) - 0.08], [0.039, 0.021, 0.106])
    ball(p, M.piano, [0, y + 0.036, z(d) - 0.088], [0.022, 0.03, 0.072], [-0.32, 0, 0])
  }
  for (const s of sides)
    tube(
      p,
      M.black,
      samples(12, (t) => {
        const pos = span(A + 0.054 + 0.022 * t, s * (0.017 + 0.75 * t))
        pos[1] += 0.004
        return pos
      }),
      0.009,
    )
}
function skin(o, M, D, s, a, b) {
  const { belt, side, flank, bottom, dist, archR, af, ar, phys, z, lip, classic } = D
  const N = Math.ceil((b - a) * 67)
  // Refine sampling around the vertical tangents of the arch cutouts.
  const ds = samples(N, (u) => mix(a, b, u))
  for (const axle of [af, ar])
    for (const dir of sides)
      for (let k = -8; k < 23; k++) {
        const target = axle + dir * archR * (k < 0 ? 1 - k * 0.012 : cos(k * 0.069))
        if (phys(a) >= target || phys(b) <= target) continue
        let lo = a,
          hi = b
        for (let n = 0; n < 18; n++) {
          let mid = (lo + hi) / 2
          if (phys(mid) < target) lo = mid
          else hi = mid
        }
        ds.push((lo + hi) / 2)
      }
  ds.sort((x, y) => x - y)
  const steps = [
    0, 0.006, 0.013, 0.024, 0.038, 0.057, 0.076, 0.094, 0.108, 0.122, 0.136, 0.15, 0.166, 0.183, 0.21, 0.25,
    0.32, 0.4, 0.48, 0.56, 0.63, 0.69, 0.74, 0.77, 0.795, 0.812, 0.84, 0.86, 0.89, 0.92, 0.966, 1,
  ]
  surface(o, M.paint, ds.length - 1, steps.length - 1, (u, v, i, j) => side(ds[i], steps[j], s))
  const path = ds.map((d) => side(d, 1, s))
  surface(o, M.paint, ds.length - 1, 1, (u, v, i) => {
    const [x, y, Z] = path[i]
    return [x - s * 0.024 * v, y + v * 0.003, Z]
  })
  surface(o, M.rubber, ds.length - 1, 1, (u, v, i) => {
    const [x, y, Z] = path[i]
    return [x - s * (0.022 + 0.16 * v), y + v * 0.015, Z]
  })
  if (classic) {
    const trim = ds.map((d) => flank(d, Math.max(belt(d) - 0.166, bottom(d) + 0.022), s, -0.004))
    tube(o, M.paint, trim, 0.014)
    tube(
      o,
      M.rubber,
      trim.map(([x, y, z]) => [x, y - 0.014, z]),
      0.003,
    )
  }
}
function door(o, M, D, s, i) {
  const {
    m: { doors, A, Q, kink },
    z,
    belt,
    side,
    flank,
    windowPoint: wp,
    classic,
    g,
    grand,
  } = D
  const a = doors[i],
    b = doors[i + 1],
    w0 = i ? a : A
  skin(o, M, D, s, a, b)
  for (const d of [a, b]) {
    const seam = samples(58, (t) => side(d, t, s))
    tube(o, M.seam, seam, 0.0032)
    surface(o, M.paint, 2, 58, (u, v, j, k) => {
      const [x, y, z] = seam[k]
      return [x - u * 0.098 * s, y, z]
    })
  }
  const rear = i === 1
  const wend = (v) =>
    rear
      ? Math.min(
          b,
          curve(
            [
              [0, kink - 0.098],
              [0.13, kink - 0.008],
              [0.22, kink],
              [0.54, kink - 0.088],
              [0.81, mix(kink, Q + 0.012, 0.54)],
              [1, Q + 0.012],
            ],
            v,
          ),
        )
      : b
  surface(o, M.glass, 36, 16, (u, v) => wp(mix(w0, wend(v), u), v, s))
  for (const [d, dir] of [
    [w0, 1],
    [b, -1],
  ]) {
    if (!i && dir === 1) continue
    const w = d === doors[1] ? 0.046 : 0.022
    surface(o, M.piano, 2, 12, (u, v) => wp((dir < 0 ? wend(v) : d) + dir * u * w, v, s, 0.004))
  }
  tube(
    o,
    M.piano,
    samples(30, (t) => wp(mix(w0, b, t), 0, s, 0.005)),
    0.012,
  )
  tube(
    o,
    M.seam,
    samples(28, (t) => side(mix(a, b, t), 1, s)),
    0.003,
  )
  const d = b - (rear ? 0.163 : 0.205),
    h = belt(d) - (classic ? 0.117 : g ? 0.141 : grand ? 0.165 : 0.134)
  const [x, y, Z] = flank(d, h, s, 0.005)
  ball(o, M.rubber, [x, y, Z], [0.006, 0.032, 0.092])
  box(o, M.paint, [x + s * 0.013, y, Z], [0.037, 0.033, 0.179], 0.014, [0.038, 0, 0])
  box(o, M.piano, [x + 0.032 * s, y, Z - 0.055], [0.002, 0.021, 0.006])
  if (!i) {
    const [x, y, Z] = wp(A + 0.159, 0.076, s)
    const cap = (c) => (c ? M.carb : classic ? M.paint : M.piano)
    ball(o, M.black, [x, y + 0.018, Z], [0.045, 0.055, 0.105], [0.4, 0, 0])
    rod(o, M.piano, [x, y + 0.016, Z], [x + s * 0.165, y + 0.097, Z - 0.05], 0.026, 12, 0.034)
    const mx = x + s * 0.19,
      my = y + 0.105,
      mz = Z - 0.04
    ball(o, M.piano, [mx, my, mz], [0.141, 0.07, 0.092], [0, s * 0.14, s * 0.13])
    ball(o, cap(D.conf.mirrors), [mx, my + 0.028, mz + 0.009], [0.143, 0.056, 0.091], [0, s * 0.14, s * 0.13])
    ball(o, M.chrome, [mx, my, mz - 0.057], [0.123, 0.053, 0.025], [0, s * 0.14, s * 0.13])
    if (!classic) {
      tube(
        o,
        M.piano,
        [
          [x + 0.018 * s, my + 0.06, Z],
          [mx - 0.063 * s, my + 0.039, mz],
          [mx, my + 0.029, mz],
        ],
        0.013,
      )
      tube(
        o,
        M.alum,
        [
          [mx + 0.025 * s, my, mz + 0.093],
          [mx + 0.105 * s, my + 0.008, mz + 0.057],
          [mx + 0.139 * s, my + 0.019, mz - 0.004],
        ],
        0.006,
      )
    }
  }
  doorCard(o, M, D, s, a, b, i)
}
function detail(p, M, D, c) {
  const {
    m: { L, doors },
    width,
    af,
    ar,
    flank,
    lip,
    belt,
    z,
    g,
    grand,
    classic,
    id,
  } = D
  for (const s of sides) {
    const aero = c.aero ? M.carb : M.piano
    const a = af + 0.416,
      b = ar - 0.418
    const sill = (u, v) => {
      const d = mix(a, b, u),
        edge = sin(u * pi)
      return [s * (width(d) * 0.929 + 0.02 * edge + 0.026 * v), lip + 0.007 + 0.003 * edge - 0.023 * v, z(d)]
    }
    surface(p, M.piano, 30, 3, sill)
    if (c.skirts) {
      const n = c.skirts
      surface(p, aero, 36, 5, (u, v) => {
        const [x, y, Z] = sill(u, v)
        return [x + s * (0.022 + 0.024 * n) * v, y - 0.012 + 0.076 * (n - 1) * u ** 13 * v, Z]
      })
      tube(
        p,
        aero,
        samples(36, (t) => {
          const [x, y, Z] = sill(t, 1)
          return [x + s * (0.022 + n * 0.024), y - 0.012 + 0.076 * (n - 1) * t ** 13, Z]
        }),
        0.014,
      )
    }
    const d = af + (classic ? 0.468 : 0.473),
      h = belt(d) - (grand ? 0.172 : 0.166)
    const coords = classic
      ? [
          [-0.086, 0],
          [0.091, 0],
          [0.105, -0.077],
          [-0.068, -0.077],
        ]
      : grand
        ? [
            [-0.044, 0.05],
            [0.092, 0.039],
            [0.055, -0.024],
            [0.011, -0.275],
          ]
        : g
          ? [
              [-0.041, 0],
              [0.143, 0.012],
              [0.074, -0.021],
              [-0.025, -0.111],
            ]
          : id === 'F90'
            ? [
                [-0.061, 0.012],
                [0.107, 0.023],
                [0.091, -0.025],
                [-0.051, -0.058],
              ]
            : [
                [-0.057, 0.008],
                [0.116, 0.02],
                [0.065, -0.015],
                [-0.026, -0.036],
                [-0.051, -0.154],
              ]
    const edge = rounded(coords, 0.085, 2)
    const pt = (u, v, e = 0.005) => flank(d + u, h + v, s, e)
    patch(p, M.piano, edge, pt)
    tube(
      p,
      classic ? M.chrome : M.piano,
      edge.map((x) => pt(...x, 0.005)),
      0.005,
      true,
    )
    if (classic)
      for (let k = 1; k < 5; k++)
        rod(p, M.alum, pt(-0.071, -0.014 * k, 0.01), pt(0.084, -0.014 * k, 0.01), 0.003)
    mark(p, M, pt(0.024, -0.009, 0.014), 0.062, [0, (s * pi) / 2, 0])
    for (const ax of [af, ar]) {
      // The inboard faces of the wheel tubs stop the opposite sill and rear
      // upholstery showing through the running clearance above the tires.
      const tub = s * (width(ax) - 0.329)
      surface(p, M.rubber, 38, 2, (u, v) => [
        tub,
        mix(0.172, 0.342 + 0.428 * sin(u * pi), v),
        z(ax + 0.421 * cos(u * pi)),
      ])
      for (const end of sides) {
        box(p, M.rubber, [s * (width(ax) - 0.219), 0.251, z(ax + end * 0.421)], [0.254, 0.184, 0.012])
      }
      surface(p, M.rubber, 38, 1, (u, v) => [
        s * (width(ax) - 0.054 - 0.3 * v),
        0.34 + 0.428 * sin(u * pi),
        z(ax + 0.42 * cos(u * pi)),
      ])
    }
  }
  box(p, M.black, [0, 0.183, 0], [1.35, 0.067, L - 0.34], 0.02)
}
export function buildBody(parent, M, D, c) {
  const {
    m: { doors },
    z,
    belt,
    width,
  } = D
  D.conf = c
  const parts = {}
  const hinge = (key, at, axis, angle) => {
    const [obj, p] = pivot(parent, at)
    obj.name = key
    parts[key] = { obj, axis, angle, inner: p }
    return p
  }
  const hood = hinge('hood', [0, belt(D.m.A), z(D.m.A)], 'x', -0.99)
  const boot = hinge('trunk', [0, belt(D.m.B), z(D.m.B)], 'x', 1.125)
  // Keep a separate batch for each configurable assembly. A wing change leaves
  // the doors, interior, headlights and their buffers intact, even while open.
  const components = []
  function component(keys, anchors, build) {
    let nodes = []
    const update = (cfg, initial) => {
      if (!initial && !keys.some((k) => cfg[k] !== c[k])) return false
      for (const node of nodes) release(node)
      nodes = anchors.map((g) => group(g))
      build(cfg, ...nodes)
      nodes.forEach(batch)
      return true
    }
    update(c, true)
    components.push(update)
  }
  component(['hood'], [parent, hood, boot], (cfg, f, h, b) => deck(f, h, b, M, D, cfg))
  component(['roof'], [parent], (cfg, f) => canopy(f, M, D, cfg))
  const fixed = group(parent)
  for (const s of sides) {
    skin(fixed, M, D, s, 0, doors[0])
    skin(fixed, M, D, s, doors.at(-1), D.m.L)
    for (let i = 0; i < doors.length - 1; i++) {
      const a = doors[i],
        name = (s > 0 ? 'left' : 'right') + (i ? 'Rear' : '')
      const panel = hinge(name, [s * (width(a) - 0.099), 0, z(a)], 'y', s * (i ? -1.07 : -1.16))
      component(i ? [] : ['mirrors'], [panel], (cfg, o) => door(o, M, D, s, i))
    }
  }
  batch(fixed)
  component(['skirts', 'aero'], [parent], (cfg, o) => detail(o, M, D, cfg))
  component(['front', 'splitter', 'aero'], [parent], (cfg, o) => nose(o, M, D, cfg))
  component(['rear', 'wing', 'diffuser', 'aero'], [parent, boot], (cfg, f, b) => tail(f, b, M, D, cfg))
  component(['steering', 'seats'], [parent], (cfg, o) => cockpit(o, M, D, cfg))
  parent.userData.configure = (cfg) => {
    D.conf = cfg
    let dirty = false
    for (const update of components) dirty = update(cfg, false) || dirty
    c = { ...cfg }
    return dirty
  }
  c = { ...c }
  return parts
}
