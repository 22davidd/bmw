import {
  cars,
  stats,
  options,
  paintName,
  paintHex,
  paints,
  rims,
  brakes,
  ambients,
  hideColors,
  ranges,
} from './catalog.js'
import { icon } from './icons.js'
export const escape = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[k],
  )
export const labels = {
  finish: 'Finish',
  paint: 'Paint',
  front: 'Front bumper',
  rear: 'Rear bumper',
  splitter: 'Front splitter',
  skirts: 'Side skirts',
  wing: 'Rear spoiler',
  diffuser: 'Diffuser',
  tips: 'Exhaust tips',
  wheel: 'Wheel design',
  rim: 'Rim finish',
  brake: 'Brake calipers',
  tire: 'Tire profile',
  roof: 'Roof',
  hood: 'Hood',
  mirrors: 'Mirror caps',
  aero: 'Aero parts',
  light: 'Daytime running lights',
  tint: 'Window tint',
  leather: 'Leather color',
  material: 'Upholstery',
  seats: 'Front seats',
  steering: 'Steering wheel',
  trim: 'Dashboard trim',
  ambient: 'Ambient lighting',
  ride: 'Ride height',
  spring: 'Suspension stiffness',
  camber: 'Wheel camber',
  track: 'Track width',
  stage: 'Engine tune',
}
export const sections = [
  [
    ['paint', 'Paint'],
    ['body', 'Bodywork & aero'],
    ['wheels', 'Wheels & brakes'],
    ['carbon', 'Carbon fiber'],
    ['lights', 'Lights & glass'],
  ],
  [
    ['seats', 'Seats & upholstery'],
    ['cockpit', 'Steering & trim'],
    ['ambient', 'Ambient lighting'],
  ],
  [
    ['engine', 'Engine tuning'],
    ['suspension', 'Suspension'],
    ['move', 'Wheel alignment'],
  ],
]
const palette = { paint: paints, rim: rims, brake: brakes, leather: hideColors, ambient: ambients }
export function value(c, k) {
  const n = c[k]
  if (k === 'paint') return paintName(c)
  if (k === 'ambient' && c.id === 'E46') return '—'
  if (options[k]) return options[k][n]
  if (palette[k]) return palette[k][n][0]
  if (typeof n === 'boolean') return n ? 'On' : 'Off'
  if (k === 'spring' || k === 'tint') return n + '%'
  return (n > 0 ? '+' : '') + (k === 'camber' ? n.toFixed(1) + '°' : n + ' mm')
}
function segments(c, key, hide = false) {
  const v = c[key],
    items = options[key]
  return (
    '<div class="field">' +
    (hide ? '' : '<label>' + labels[key] + '</label>') +
    '<div role="group" aria-label="' +
    labels[key] +
    '" class="segments ' +
    (key === 'wing' || key === 'material' ? 'double' : '') +
    '">' +
    items
      .map(
        (s, i) =>
          '<button data-k="' +
          key +
          '" data-v="' +
          i +
          '" aria-pressed="' +
          (v === i) +
          '">' +
          s +
          '</button>',
      )
      .join('') +
    '</div></div>'
  )
}
function swatches(c, key) {
  const paint = key === 'paint'
  const list = palette[key]
  const title =
    '<div class="label">' +
    (paint ? '' : '<span>' + labels[key] + '</span>') +
    '<span>' +
    value(c, key) +
    '</span></div>'
  const grid =
    '<div class="swatches ' +
    (paint ? 'full' : '') +
    '">' +
    list
      .map(
        ([name, color], i) =>
          '<button style="--sw:' +
          color +
          '" aria-label="' +
          name +
          '" title="' +
          name +
          '" data-k="' +
          key +
          '" data-v="' +
          i +
          '" aria-pressed="' +
          (c[key] === i) +
          '"><span></span></button>',
      )
      .join('') +
    '</div>'
  return (
    '<div class="field ' +
    (paint ? 'finish ' + (c.finish === 1 ? 'matte' : '') : '') +
    '">' +
    (paint ? grid + title : title + grid) +
    '</div>'
  )
}
function toggles(c, keys) {
  return keys
    .map(
      (k) =>
        '<button class="toggle" role="switch" aria-checked="' +
        c[k] +
        '" data-toggle="' +
        k +
        '">' +
        labels[k] +
        '<i></i></button>',
    )
    .join('')
}
function slider(c, k) {
  const [a, b, step] = ranges[k]
  return (
    '<div class="field"><label for="' +
    k +
    '">' +
    labels[k] +
    '<output id="out-' +
    k +
    '">' +
    value(c, k) +
    '</output></label><input id="' +
    k +
    '" type="range" min="' +
    a +
    '" max="' +
    b +
    '" step="' +
    step +
    '" value="' +
    c[k] +
    '" style="--pct:' +
    (100 * (c[k] - a)) / (b - a) +
    '%"><div class="ends"><span>' +
    value({ ...c, [k]: a }, k) +
    '</span><span>' +
    value({ ...c, [k]: b }, k) +
    '</span></div></div>'
  )
}
function field(c, k) {
  return ranges[k] ? slider(c, k) : palette[k] ? swatches(c, k) : segments(c, k)
}
const note = (s) => '<p class="note">' + s + '</p>'
function groupBody(c, section) {
  const m = cars[c.id],
    fields = (...keys) => keys.map((k) => field(c, k)).join('')
  switch (section) {
    case 'paint':
      return (
        segments(c, 'finish', true) +
        (c.finish === 2
          ? '<div class="field"><label for="color">Custom paint<output id="out-color">' +
            paintName(c) +
            '</output></label><input type="color" id="color" value="' +
            c.color +
            '"></div>' +
            note('Select the color strip to mix a bespoke metallic finish.')
          : fields('paint'))
      )
    case 'body':
      return fields('front', 'rear', 'splitter', 'skirts', 'wing', 'diffuser', 'tips')
    case 'wheels':
      return (
        '<div class="wheel-list">' +
        options.wheel
          .map(
            (name, i) =>
              '<button data-k="wheel" data-v="' +
              i +
              '" aria-pressed="' +
              (c.wheel === i) +
              '">' +
              spokes(i) +
              '<span>' +
              name +
              '</span>' +
              icon('check', 16) +
              '</button>',
          )
          .join('') +
        '</div>' +
        fields('rim', 'tire', 'brake')
      )
    case 'carbon':
      return (
        toggles(c, ['roof', 'hood', 'mirrors', 'aero']) +
        note('Aero finish applies to fitted blades, lip spoilers, wings and sport diffusers.')
      )
    case 'lights':
      return fields('light', 'tint')
    case 'seats':
      return fields('leather', 'material', 'seats')
    case 'cockpit':
      return fields('steering', 'trim')
    case 'ambient':
      return fields('ambient')
    case 'engine':
      return (
        '<div class="powertrain">' +
        m.engine +
        '  ·  ' +
        (m.engine === 'S63' ? '4.4 L V8' : m.engine === 'S54' ? '3.2 L inline-six' : '3.0 L inline-six') +
        '  ·  ' +
        m.drive +
        '</div>' +
        fields('stage') +
        '<div class="estimates">' +
        metrics(c) +
        '</div>' +
        note(
          'Tuned output and acceleration are illustrative estimates. Changes in grip and chassis setup affect the estimated sprint time.',
        )
      )
    case 'suspension':
      return (
        fields('ride', 'spring') +
        '<button class="soft wide" data-act="bump">' +
        icon('suspension', 17) +
        ' Test suspension</button>' +
        note('Watch the body settle after a simulated bump. Stiffness changes the bounce rate and damping.')
      )
    case 'move':
      return (
        fields('camber', 'track') +
        note('Track width is the total change across each axle. Extreme setups may cause tire overlap.')
      )
  }
}
function spokes(i) {
  const path = [
    'M-1 0 L0 -10 L6 -18 M0 -10 L-3 -18',
    'M-1 -2 L-2 -18 M2 -2 L4 -18',
    'M0 0 L5 -18 M3 -10 L9 -16',
    'M0 0 L3 -18',
  ][i]
  const n = [5, 5, 5, 8][i]
  return (
    '<svg viewBox="-23 -23 46 46" width="36" height="36" fill="none" stroke="#62656b"><circle r="20" stroke-width="4" stroke="#222429"/><circle r="17.5" stroke-width="1"/>' +
    Array.from(
      { length: n },
      (_, j) => '<path d="' + path + '" stroke-width="2.3" transform="rotate(' + (360 * j) / n + ')"/>',
    ).join('') +
    '<circle r="4" fill="#222429"/><circle r="1.5" fill="#abb1b5"/></svg>'
  )
}
export function content(c, tab, section) {
  return sections[tab]
    .filter(([key]) => !(c.id === 'E46' && key === 'ambient'))
    .map(([key, title]) => {
      const active = key === section
      return (
        '<section class="fold"><button class="row" data-group="' +
        key +
        '" aria-expanded="' +
        active +
        '">' +
        icon(key, 20) +
        title +
        icon(active ? 'up' : 'down', 16) +
        '</button>' +
        (active ? '<div class="fold-body">' + groupBody(c, key) + '</div>' : '') +
        '</section>'
      )
    })
    .join('')
}
export function metrics(c) {
  const { power, torque, time } = stats(c)
  return [
    [power, 'hp', 'Power'],
    [torque, 'Nm', 'Torque'],
    [time, 's', '0–100 km/h'],
  ]
    .map(
      ([n, unit, label]) =>
        '<div><strong>' + n + ' <small>' + unit + '</small></strong><span>' + label + '</span></div>',
    )
    .join('')
}
export function comparison(a, b) {
  const ma = cars[a.id],
    mb = cars[b.id],
    sa = stats(a),
    sb = stats(b)
  const list = [
    ['Model', ma.name + ' ' + a.id, mb.name + ' ' + b.id],
    ['Power', sa.power + ' hp', sb.power + ' hp'],
    ['Torque', sa.torque + ' Nm', sb.torque + ' Nm'],
    ['0–100 km/h', sa.time + ' s', sb.time + ' s'],
  ]
  for (const k of Object.keys(labels)) {
    const va = value(a, k),
      vb = value(b, k)
    if (va !== vb) list.push([labels[k], va, vb])
  }
  return (
    '<table><thead><tr><th>Specification</th><th>A · Current</th><th>B · Reference</th></tr></thead><tbody>' +
    list
      .map(
        ([k, a, b]) =>
          '<tr class="' +
          (a !== b ? 'diff' : '') +
          '"><td>' +
          k +
          '</td><td>' +
          a +
          '</td><td>' +
          b +
          '</td></tr>',
      )
      .join('') +
    '</tbody></table>' +
    note(
      list.length === 4 && a.id === b.id
        ? 'These builds match. Choose another reference or make changes to your build.'
        : 'Changes are highlighted. Modified performance figures are estimates.',
    )
  )
}
