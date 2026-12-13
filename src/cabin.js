import * as T from 'three'
import {
  pi,
  cos,
  sin,
  box,
  ball,
  rod,
  cyl,
  tube,
  surface,
  samples,
  mesh,
  group,
  sides,
  mix,
  curve,
  ring,
  extrude,
  rounded,
} from './mesh.js'
import { badge, mark, mMark } from './finish.js'
// The cockpit is built in dashboard coordinates, facing the driver.
function screen(p, m, x, y, w, h, z, rot = [0, 0, 0]) {
  return mesh(p, new T.PlaneGeometry(w, h), m, [x, y, z], rot)
}
export function instruments(M, m, tex, unlit) {
  const analog = ['E46', 'F87', 'F82'].includes(m.family)
  const panel = (name, w, h, draw) =>
    unlit(name, 0xffffff, {
      map: tex(w, h, (g, w, h) => {
        g.fillStyle = '#07090d'
        g.fillRect(0, 0, w, h)
        g.textAlign = 'center'
        g.fillStyle = 'white'
        const text = (s, x, y, n, color = '#fff') => {
          g.fillStyle = color
          g.font = '500 ' + n + 'px Arial'
          g.fillText(s, x, y)
        }
        draw(g, text, w, h)
      }),
    })
  panel('gauges', 1024, 396, (g, text) => {
    for (let i = 0; i < 2; i++) {
      const x = i ? 798 : 226,
        y = 202
      const ticks = i ? 80 : 60
      for (let j = 0; j <= ticks; j++) {
        const a = pi * (0.749 + (j / ticks) * 1.5)
        const tx = (r) => x + r * cos(a),
          ty = (r) => y + r * sin(a)
        g.lineWidth = j % 5 ? 2.3 : 5
        g.strokeStyle = i && j > 64 ? '#ff1f19' : analog ? '#efefed' : '#eb493b'
        g.beginPath()
        g.moveTo(tx(176), ty(176))
        g.lineTo(tx(j % 5 ? 164 : 155), ty(j % 5 ? 164 : 155))
        g.stroke()
        if (j % 10 === 0) text(i ? j / 10 : j * 5, tx(128), ty(128) + 8, 25)
      }
      text(i ? '1/min × 1000' : 'km/h', x, 270, 18)
      if (analog) {
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x - 131, y + 89 - i * 81)
        g.strokeStyle = '#ff4026'
        g.lineWidth = 7
        g.stroke()
        g.fillStyle = '#666'
        g.beginPath()
        g.arc(x, y, 18, 0, pi * 2)
        g.fill()
      } else text(i ? 'P' : '0', x, y + 20, 78)
    }
    mMark(g, 453, 89, 52, m.name[1])
    text('SPORT', 511, 229, 32, '#ff553b')
    text('21.0 °C', 511, 324, 26)
  })
  panel('media', 920, 330, (g, text) => {
    const grad = g.createLinearGradient(0, 0, 880, 340)
    grad.addColorStop(0, '#1b2432')
    grad.addColorStop(0.52, '#0e1116')
    grad.addColorStop(1, '#243349')
    g.fillStyle = grad
    g.fillRect(0, 0, 920, 330)
    text(analog ? 'iDrive' : 'M  SETUP', 135, 49, 32)
    text(m.family, 843, 44, 23, '#c7c9cb')
    g.fillStyle = '#f53936'
    g.fillRect(55, 70, 812, 4)
    g.fillStyle = '#363e4b'
    g.fillRect(55, 104, 382, 47)
    const list = analog
      ? ['Multimedia', 'Radio', 'Telephone', 'Navigation']
      : ['Engine', 'Chassis', 'Steering', 'Brake']
    list.forEach((s, i) => text(s, 154, 138 + i * 49, 28))
    mMark(g, 568, 126, 83, m.name[1])
    text(m.drive, 675, 266, 25, '#d7dcdf')
  })
  panel('climate', 720, 100, (g, text) => {
    text('21.0°', 78, 67, 48, '#fb8753')
    text('AUTO    A/C    AUTO', 360, 62, 29)
    text('21.0°', 641, 67, 48, '#fb8753')
  })
  panel('buttons', 384, 114, (g, text) => {
    text('+       −', 185, 45, 46)
    text('‹      MODE      ›', 185, 100, 38)
  })
}
// Superelliptic cross-sections form a round edge at the shoulder and
// taper gently into the waist. Each station is [height, x, z, half width, depth].
function cushion(p, material, sections) {
  const curves = [1, 2, 3, 4].map((i) => sections.map((row) => [row[0], row[i]]))
  const soft = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.62)
  surface(p, material, 24, 17, (u, v) => {
    const y = mix(sections[0][0], sections.at(-1)[0], v)
    const [x, z, w, d] = curves.map((pts) => curve(pts, y, 0.86))
    return [x + w * soft(sin(2 * pi * u)), y, z + d * soft(cos(2 * pi * u))]
  })
}
function seating(p, M, D, c) {
  const {
    m: { A, doors },
    classic,
    grand,
    ar,
  } = D
  const two = doors.length === 2,
    bucket = c.seats === 1
  const back = ar - A - 0.084
  for (const s of sides) {
    const front = group(p, [s * 0.385, 0, grand ? 1.12 : 1.04])
    box(front, M.black, [0, 0.299, -0.21], [0.478, 0.12, 0.485], 0.036)
    box(front, M.hide, [0, 0.397, -0.217], [0.49, 0.148, 0.536], 0.06, [-0.068, 0, 0])
    surface(front, M.insert, 16, 14, (u, v) => {
      const k = u * 2 - 1
      return [
        k * (0.17 + 0.007 * v),
        0.47 + 0.019 * k * k + 0.026 * v + 0.015 * sin(pi * v),
        -0.463 + v * 0.4,
      ]
    })
    for (const a of sides) {
      box(front, M.hide, [a * 0.203, 0.47, -0.219], [0.095, 0.128, 0.479], 0.041, [-0.076, 0, a * 0.136])
      tube(
        front,
        M.stitch,
        samples(19, (v) => [
          a * (0.159 + 0.007 * v),
          0.487 + 0.026 * v + 0.015 * sin(pi * v),
          -0.463 + v * 0.4,
        ]),
        0.0011,
      )
    }
    const chair = group(front, [0, 0.458, 0])
    chair.rotation.x = 0.175
    const shoulder = bucket ? 0.535 : 0.508
    cushion(chair, bucket ? M.carb : M.dash, [
      [-0.014, 0, 0.027, 0, 0],
      [0.022, 0, 0.026, 0.188, 0.052],
      [0.165, 0, 0.026, 0.216, 0.057],
      [0.3, 0, 0.029, 0.21, 0.057],
      [0.427, 0, 0.021, bucket ? 0.266 : 0.239, 0.063],
      [shoulder, 0, 0.018, 0.193, 0.054],
      [0.564, 0, 0.018, 0.096, 0.037],
      [0.575, 0, 0.015, 0, 0],
    ])
    cushion(chair, M.hide, [
      [-0.01, 0, -0.017, 0, 0],
      [0.026, 0, -0.015, 0.206, 0.063],
      [0.19, 0, -0.013, 0.216, 0.066],
      [0.31, 0, -0.015, 0.199, 0.06],
      [0.435, 0, -0.018, 0.217, 0.071],
      [0.506, 0, -0.012, 0.154, 0.064],
      [0.565, 0, -0.016, 0.098, 0.061],
      [0.581, 0, -0.008, 0, 0],
    ])
    const pad = (u, v) => {
      const k = u * 2 - 1,
        w = curve(
          [
            [0, 0.134],
            [0.22, 0.16],
            [0.73, 0.141],
            [0.902, 0.163],
            [1, 0.126],
          ],
          v,
        )
      return [
        k * w,
        0.016 + v * 0.444,
        -0.079 - 0.022 * k * k - 0.016 * sin(v * 2.7) - 0.006 * cos(v * 3 * pi),
      ]
    }
    surface(chair, M.insert, 20, 20, pad)
    for (const a of sides) {
      const X = bucket ? 0.208 : 0.196,
        rz = bucket ? 0.094 : 0.062
      cushion(chair, M.hide, [
        [-0.024, 0.175 * a, -0.072, 0, 0],
        [0.016, X * a, -0.078, 0.051, rz * 0.94],
        [0.132, X * a, -0.072, 0.062, rz],
        [0.294, 0.183 * a, -0.059, 0.047, rz * 0.89],
        [0.413, X * a, -0.044, 0.059, rz * 0.94],
        [0.478, 0.181 * a, -0.036, 0.068, rz * 0.88],
        [0.522, 0.119 * a, -0.024, 0.064, 0.045],
        [0.54, 0.095 * a, -0.017, 0, 0],
      ])
      for (const inset of [0.013, 0.028])
        tube(
          chair,
          M.stitch,
          samples(17, (v) => {
            const pt = pad(a > 0 ? 1 - inset : inset, v)
            pt[2] -= 0.001
            return pt
          }),
          0.00084,
        )
      if (bucket) {
        box(chair, M.carb, [a * 0.113, 0.464, -0.107], [0.122, 0.067, 0.028], 0.014, [0, 0, a * 0.18])
        box(chair, M.void, [a * 0.113, 0.464, -0.123], [0.089, 0.041, 0.013], 0.006, [0, 0, a * 0.18])
      } else if (classic) rod(chair, M.chrome, [a * 0.071, 0.52, 0], [a * 0.071, 0.676, 0], 0.011)
    }
    if (!classic || bucket) box(chair, M.hide, [0, 0.542, 0], [0.226, 0.155, 0.118], 0.054)
    const hw = bucket ? 0.141 : 0.13
    cushion(chair, M.hide, [
      [0.508, 0, 0, 0, 0],
      [0.53, 0, 0.001, hw - 0.026, 0.065],
      [0.593, 0, 0, hw, 0.083],
      [0.673, 0, -0.002, hw - 0.01, 0.074],
      [0.713, 0, 0, hw - 0.035, 0.052],
      [0.726, 0, 0, 0, 0],
    ])
    if (!classic) mark(chair, M, [0, 0.608, -0.085], 0.115, [0, pi, 0], M.logo)
    if (bucket) box(chair, M.carb, [0, 0.568, 0.054], [0.212, 0.177, 0.061], 0.029)
    const x = s * (two ? 0.346 : 0.39)
    box(p, M.hide, [x, 0.681, back], [0.548, 0.534, 0.162], 0.06, [0.23, 0, 0])
    box(p, M.insert, [x, 0.655, back - 0.08], [0.38, 0.415, 0.077], 0.037, [0.23, 0, 0])
    box(p, M.hide, [x, 0.477, back - 0.245], [0.552, 0.137, 0.552], 0.054)
    box(p, M.hide, [x, 0.949, back + 0.03], [0.236, 0.179, 0.146], 0.06)
    tube(
      p,
      M.rubber,
      [
        [s * 0.576, 0.963, back - 0.002],
        [s * 0.575, 0.57, back - 0.124],
        [s * 0.512, 0.49, back - 0.18],
      ],
      0.019,
    )
    box(p, M.belt, [s * 0.155, 0.471, 0.882], [0.04, 0.061, 0.049], 0.01, [0.29, 0, 0])
  }
  box(p, M.hide, [0, 0.653, back - 0.02], [0.314, 0.492, 0.139], 0.051, [0.23, 0, 0])
  box(p, M.dash, [0, 0.877, back + 0.301], [1.339, 0.105, 0.55], 0.039)
  box(p, M.black, [0, 0.449, back + 0.059], [1.35, 0.392, 0.28], 0.038)
}
function steering(p, M, D, c) {
  const { classic, grand } = D
  const wheel = group(p, [-0.372, 0.776, 0.66])
  wheel.rotation.x = -0.29
  cyl(wheel, M.rubber, [0, 0, -0.116], 0.062, 0.211)
  const R = classic ? 0.18 : 0.173
  const arc = samples(64, (t) => [
    cos(pi * 2 * t) * R,
    Math.max(c.steering ? -0.137 : -R, sin(pi * 2 * t) * R),
    0.005,
  ]).slice(0, -1)
  tube(wheel, c.steering ? M.rubber : M.dash, arc, 0.021, true, 88, 10)
  tube(
    wheel,
    M.stitch,
    arc.map(([x, y, z]) => [x * 0.913, y * 0.913, 0.017]),
    0.0015,
    true,
    72,
    5,
  )
  if (!classic)
    for (const i of [-1, 0, 1])
      box(wheel, [M.blue, M.piano, M.belt][i + 1], [i * 0.006, R, 0.006], [0.006, 0.043, 0.045], 0.002)
  for (const s of sides) {
    box(wheel, M.rubber, [s * 0.108, 0.004, 0.0], [0.113, 0.052, 0.04], 0.015, [0, 0, s * 0.044])
    box(wheel, M.alum, [s * 0.1, -0.027, 0.001], [0.107, 0.013, 0.028], 0.006, [0, 0, s * 0.114])
    box(wheel, M.black, [s * 0.103, 0.004, 0.02], [0.069, 0.041, 0.015], 0.007)
    screen(wheel, M.buttons, s * 0.103, 0.005, 0.066, 0.029, 0.028)
    ball(wheel, M.dash, [s * 0.155, 0.04, 0.004], [0.024, 0.039, 0.022])
    if (!classic) {
      box(wheel, M.alum, [s * 0.105, 0.036, -0.047], [0.036, 0.124, 0.021], 0.008, [0.036, 0, -s * 0.2])
      box(wheel, M.belt, [s * 0.082, 0.033, 0], [0.036, 0.019, 0.016], 0.005, [0, 0, -s * 0.282])
    }
  }
  const bottom = c.steering ? -0.138 : -R
  for (const s of sides) rod(wheel, M.alum, [s * 0.016, bottom, 0], [s * 0.061, -0.036, 0.007], 0.012, 8)
  box(wheel, c.steering ? M.carb : M.black, [0, bottom * 0.61, 0], [0.048, 0.09, 0.024], 0.01)
  cyl(wheel, M.dash, [0, 0, 0.01], classic ? 0.083 : 0.071, 0.041, undefined, 52, classic ? 0.086 : 0.078)
  ring(wheel, M.black, [0, 0, 0.031], 0.068, 0.003)
  badge(wheel, M, [0, 0.006, 0.035], 0.044)
  mark(wheel, M, [0, -0.112, 0.017], 0.028, [0, 0, 0], M.logo)
}
function vent(p, M, x, y, Z, w = 0.127) {
  box(p, M.alum, [x, y, Z], [w + 0.01, 0.066, 0.031], 0.01)
  box(p, M.void, [x, y, Z + 0.016], [w, 0.055, 0.013], 0.006)
  for (let j = -2; j <= 2; j++) box(p, M.iron, [x, y + 0.01 * j, Z + 0.024], [w - 0.006, 0.003, 0.006])
  box(p, M.alum, [x, y, Z + 0.026], [0.032, 0.006, 0.008])
}
function consoleTrim(p, M, D) {
  const { classic, grand, g, id } = D
  const rim = classic ? M.iron : M.alum
  box(p, M.black, [0, 0.46, 0.666], [0.294, 0.232, 1.001], 0.052, [-0.14, 0, 0])
  box(p, M.decor, [0, 0.566, 0.646], [0.277, 0.051, 0.591], 0.022, [-0.084, 0, 0])
  box(p, M.hide, [0, 0.562, 1.171], [0.276, 0.152, 0.498], 0.037)
  box(p, M.black, [0, 0.597, 0.747], [0.221, 0.046, 0.319], 0.023, [-0.047, 0, 0])
  const at = group(p, [-0.048, 0.615, 0.742])
  box(at, M.rubber, [0, 0, 0], [0.114, 0.024, 0.185], 0.011)
  cyl(at, rim, [0, 0.036, 0.004], 0.022, 0.094, [0, 0, 0])
  if (classic) ball(at, M.black, [0, 0.099, 0], [0.034, 0.044, 0.036])
  else {
    box(at, M.dash, [0, 0.088, 0], [0.055, 0.091, 0.069], 0.021, [0.256, 0, 0])
    box(at, M.piano, [0, 0.111, 0.022], [0.045, 0.066, 0.039], 0.017, [0.257, 0, 0])
    mark(at, M, [0, 0.109, 0.043], 0.028, [0.26, 0, 0], M.logo)
    cyl(p, M.alum, [0.059, 0.628, 0.776], 0.043, 0.038, [0, 0, 0])
    cyl(p, M.black, [0.059, 0.649, 0.776], 0.04, 0.009, [0, 0, 0])
    ring(p, M.iron, [0.059, 0.654, 0.776], 0.035, 0.0018, [pi / 2, 0, 0])
    for (let i = 0; i < 3; i++)
      box(p, M.iron, [0.061, 0.624, 0.657 + 0.023 * i], [0.076, 0.009, 0.017], 0.004)
  }
}
export function doorCard(p, M, D, s, a, b, i) {
  const { z, belt, classic, flank, bottom } = D
  const len = b - a
  // Window sill and inset card are lofted against the actual outer skin, also on short rear doors.
  const pos = (u, v, inset = 0) => {
    const d = mix(a + 0.008, b - 0.008, u),
      h = mix(belt(d) - 0.014, Math.max(bottom(d) + 0.022, 0.244), v)
    const [x, y, Z] = flank(d, h, s)
    return [s * (Math.min(0.753, Math.abs(x) - 0.073) - inset), y, Z]
  }
  surface(p, M.dash, 28, 12, (u, v) => pos(u, v))
  surface(p, M.black, 28, 2, (u, v) => {
    const d = mix(a + 0.008, b - 0.008, u)
    return [mix(s * D.width(d) * 0.86, pos(u, 0)[0], v), belt(d) - 0.013 * v, z(d)]
  })
  for (const u of [0, 1])
    surface(p, M.black, 2, 18, (q, v) => {
      const d = mix(a + 0.008, b - 0.008, u),
        pt = pos(u, v)
      return [mix(pt[0], flank(d, pt[1], s)[0] - 0.008 * s, q), pt[1], pt[2]]
    })
  surface(p, M.dash, 24, 2, (u, v) => {
    const d = mix(a + 0.008, b - 0.008, u)
    return [mix(s * D.width(d) * 0.858, pos(u, 0)[0], v), belt(d) - 0.088 + 0.074 * v, z(d)]
  })
  surface(p, M.hide, 24, 7, (u, v) => pos(0.046 + 0.88 * u, mix(0.225, 0.593, v) + 0.01 * sin(pi * u), 0.005))
  surface(p, M.decor, 18, 2, (u, v) => pos(u, 0.113 + 0.102 * v, 0.009))
  if (!classic)
    tube(
      p,
      M.ambient,
      samples(20, (t) => pos(t, 0.217, 0.015)),
      0.0038,
    )
  const [x, y, Z] = pos(0.31, 0.28, 0.036)
  box(p, M.black, [x, y, Z], [0.051, 0.065, 0.201], 0.021)
  rod(p, M.alum, [x - s * 0.041, y, Z - 0.054], [x - s * 0.021, y + 0.01, Z + 0.08], 0.012)
  tube(
    p,
    M.dash,
    [pos(0.197, 0.468, 0.033), pos(0.31, 0.553, 0.052), pos(0.576, 0.588, 0.043), pos(0.76, 0.581, 0.027)],
    0.036,
  )
  const center = pos(0.164, 0.727, 0.018)
  cyl(p, M.rubber, center, 0.081, 0.013, [0, 0, pi / 2])
  ring(p, M.iron, [center[0] - s * 0.008, center[1], center[2]], 0.084, 0.003, [0, pi / 2, 0])
}
export function cockpit(parent, M, D, c) {
  const {
    m: { A, B, Q, P, doors },
    z,
    classic,
    grand,
    g,
    id,
    cap,
    belt,
  } = D
  const p = group(parent, [0, 0, z(A)])
  p.rotation.y = pi
  const analog = classic || id === 'F87' || id === 'F82'
  box(p, M.dash, [0, 0.244, 1.224], [1.39, 0.097, 2.38], 0.032)
  box(p, M.black, [0, 0.526, 0.082], [1.48, 0.599, 0.184], 0.041)
  box(p, M.dash, [0, 0.776, 0.21], [1.491, 0.243, 0.424], 0.087)
  box(p, M.dash, [0, 0.883, 0.203], [1.494, 0.084, 0.368], 0.038)
  surface(p, M.dash, 26, 2, (u, v) => [(u - 0.5) * 1.532, mix(belt(A) - 0.003, 0.905, v), -0.005 + 0.163 * v])
  box(p, M.hide, [0.363, 0.631, 0.264], [0.651, 0.144, 0.281], 0.048)
  box(p, M.decor, [0.436, 0.795, 0.424], [0.615, 0.096, 0.035], 0.014)
  box(p, M.decor, [-0.602, 0.79, 0.423], [0.272, 0.079, 0.031], 0.012)
  box(p, M.iron, [0.412, 0.749, 0.439], [0.479, 0.009, 0.012], 0.004)
  if (!classic) {
    tube(
      p,
      M.ambient,
      [
        [0.14, 0.757, 0.448],
        [0.472, 0.757, 0.448],
        [0.591, 0.757, 0.448],
        [0.712, 0.748, 0.438],
      ],
      0.0033,
    )
    tube(
      p,
      M.ambient,
      [
        [-0.727, 0.743, 0.44],
        [-0.587, 0.743, 0.44],
        [-0.492, 0.747, 0.438],
      ],
      0.0033,
    )
  }
  for (const s of sides) {
    vent(p, M, s * 0.643, 0.803, 0.439, 0.118)
    vent(p, M, s * 0.083, 0.808, 0.444, 0.133)
    tube(
      p,
      M.dash,
      [
        [s * 0.712, 0.865, 0.082],
        [s * 0.728, 0.97, 0.175],
        [s * 0.627, cap(P) - 0.037, P - A],
      ],
      0.039,
    )
    box(p, M.black, [s * 0.67, 0.61, doors.at(-1) - A + 0.09], [0.074, 0.607, 0.24], 0.023)
    box(p, M.black, [s * 0.663, 0.526, doors[1] - A], [0.068, 0.548, 0.079], 0.022)
    box(p, M.dash, [s * 0.697, 0.267, 1.078], [0.084, 0.117, 2.145], 0.03)
  }
  const cluster = group(p, [-0.372, 0.843, 0.434])
  cluster.rotation.x = -0.119
  box(cluster, M.black, [0, 0, 0], [0.386, 0.164, 0.155], 0.05)
  box(cluster, M.dash, [0, 0.086, 0.004], [0.392, 0.034, 0.195], 0.014)
  screen(cluster, M.gauges, 0, 0, 0.35, 0.139, 0.079)
  if (analog) for (const d of sides) ring(cluster, M.iron, [d * 0.098, 0.0, 0.08], 0.067, 0.004)
  const width = classic
    ? 0.244
    : id === 'F87'
      ? 0.245
      : analog
        ? 0.305
        : grand
          ? 0.357
          : id === 'F90'
            ? 0.389
            : 0.403
  const center = group(p, [
    0.018,
    classic ? 0.686 : grand ? 0.924 : 0.944,
    classic ? 0.446 : grand ? 0.416 : 0.369,
  ])
  center.rotation.x = -0.137
  center.rotation.y = -0.095
  box(center, M.black, [0, 0, 0], [width + 0.013, classic ? 0.129 : 0.159, 0.037], 0.014)
  screen(center, M.media, 0, 0, width, width * 0.354, 0.02)
  if (classic) {
    // Deep-set display and button rails on the older center stack.
    for (const a of sides) {
      for (let j = 0; j < 5; j++)
        box(p, M.iron, [a * 0.144, 0.726 - j * 0.022, 0.474], [0.019, 0.011, 0.01], 0.003)
      ring(p, M.iron, [a * 0.101, 0.811, 0.475], 0.022, 0.003)
    }
  } else if (grand || id === 'F90') {
    for (const a of sides) {
      tube(
        p,
        M.alum,
        [
          [0.146 * a, 0.833, 0.459],
          [0.191 * a, 0.763, 0.457],
          [0.175 * a, 0.631, 0.483],
          [0.153 * a, 0.536, 0.918],
        ],
        0.006,
      )
      if (grand)
        tube(
          p,
          M.hide,
          [
            [0.169 * a, 0.733, 0.471],
            [0.154 * a, 0.576, 0.599],
            [0.155 * a, 0.541, 0.889],
          ],
          0.021,
        )
    }
  } else if (id === 'F82' || id === 'F87') {
    box(p, M.dash, [0.014, 0.881, 0.379], [width + 0.067, 0.032, 0.098], 0.012)
    for (let i = 0; i < 5; i++)
      box(p, M.iron, [0.323 + i * 0.014, 0.796, 0.443], [0.006, 0.049, 0.004], 0.001, [0, 0, -0.27])
  }
  const y = classic ? 0.555 : 0.697
  box(p, M.black, [0, y, 0.427], [0.33, 0.115, 0.108], 0.035)
  screen(p, M.climate, 0, y + 0.021, 0.213, 0.033, 0.485)
  for (const s of sides) {
    cyl(p, M.alum, [s * 0.129, y + 0.018, 0.489], 0.023, 0.022)
    cyl(p, M.rubber, [s * 0.129, y + 0.018, 0.502], 0.02, 0.007)
  }
  for (let i = 0; i < 8; i++) {
    box(p, M.iron, [-0.117 + 0.033 * i, y - 0.021, 0.483], [0.03, 0.016, 0.009], 0.003)
    box(p, M.alum, [-0.117 + 0.033 * i, y - 0.021, 0.488], [0.007, 0.002, 0.001])
  }
  cyl(p, M.iron, [-0.19, 0.727, 0.445], 0.023, 0.027)
  cyl(p, M.belt, [-0.19, 0.727, 0.462], 0.017, 0.02)
  const mirrorY = cap(P) - 0.114
  rod(p, M.black, [0, cap(P) - 0.043, P - A - 0.124], [0, mirrorY, 0.564], 0.011)
  box(p, M.black, [0, mirrorY, 0.566], [0.244, 0.079, 0.039], 0.018)
  box(p, M.iron, [0, mirrorY, 0.585], [0.228, 0.065, 0.009], 0.004)
  consoleTrim(p, M, D)
  steering(p, M, D, c)
  seating(p, M, D, c)
}
