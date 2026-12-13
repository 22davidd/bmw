import { cars, factory, normalize, paintName, paintHex } from './catalog.js'
import { icon } from './icons.js'
import { escape, sections, content, metrics, comparison, value } from './controls.js'
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)]
const btn = (key) => $('[data-act="' + key + '"]')
const memory = 'm-studio:1:',
  body = document.body,
  aside = $('aside'),
  dialog = $('dialog')
const tabs = ['Exterior', 'Interior', 'Tuning'],
  panel = $('#config')
const toolLabels = {
  hood: 'Hood',
  trunk: 'Trunk',
  left: 'Driver door',
  right: 'Passenger door',
  leftRear: 'Left rear door',
  rightRear: 'Right rear door',
}
let rig,
  views,
  current,
  history = [],
  future = [],
  garage = [],
  tab = 0,
  section = 'paint',
  pop = '',
  timer,
  dragState,
  compare = null,
  reference = -1,
  side = 0
let drafts = {},
  available = true
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(memory + key))
  } catch {
    return null
  }
}
function write(key, val) {
  try {
    localStorage.setItem(memory + key, JSON.stringify(val))
    return true
  } catch {
    if (available || key === 'saved') toast('Browser storage unavailable. Changes are in this tab only.')
    available = false
    return false
  }
}
function remember() {
  drafts[current.id] = { ...current }
  write('drafts', drafts)
  write('last', current.id)
}
function hydrate() {
  const v = read('saved')
  if (Array.isArray(v))
    garage = v
      .filter((r) => r && typeof r.name === 'string' && normalize(r.cfg))
      .map((r) => ({ name: r.name.slice(0, 44), cfg: normalize(r.cfg) }))
  const saved = read('drafts')
  for (const id in cars) drafts[id] = saved?.[id]?.id === id ? normalize(saved[id]) : factory(id)
  current = { ...(drafts[read('last')]?.id ? drafts[read('last')] : drafts.G80) }
}
function toast(msg) {
  const t = $('#toast')
  t.hidden = false
  t.textContent = msg
  clearTimeout(timer)
  timer = setTimeout(() => (t.hidden = true), 2900)
}
const display = () => (compare && side ? compare : current)
function controls() {
  btn('undo').disabled = !history.length
  btn('redo').disabled = !future.length
  btn('spin').setAttribute('aria-pressed', String(rig.spin))
  btn('spin').hidden = rig.inside
  btn('parts').hidden = rig.inside
  btn('compare').setAttribute('aria-pressed', String(Boolean(compare)))
  body.classList.toggle('inside', rig.inside)
  $('#hint span').textContent = rig.inside ? 'Drag to look around' : 'Drag to rotate'
  const n = display().id,
    m = cars[n]
  $('#model').innerHTML =
    '<button data-act="models" title="Change model" aria-label="Change model, BMW ' +
    m.name +
    ' ' +
    n +
    '" ' +
    (compare ? 'disabled' : '') +
    '><span>BMW ' +
    m.name +
    '</span>' +
    (compare ? '' : '<i>' + icon('down', 18) + '</i>') +
    '</button><div>' +
    n +
    '<b></b>' +
    m.type +
    '</div>'
  $('#stats').innerHTML = metrics(display())
}
function paintPanel(scroll = false) {
  controls()
  const top = panel.scrollTop
  aside.classList.toggle('comparing', !!compare)
  $('.switcher').hidden = !compare
  if (compare) {
    $('#tabs').innerHTML =
      '<button class="leave" data-act="endCompare">' +
      icon('back', 17) +
      ' Comparison</button><button data-act="endCompare" aria-label="Close comparison">' +
      icon('x') +
      '</button>'
    const swap =
      '<button data-side="0" aria-pressed="' +
      !side +
      '">A · Current</button><button data-side="1" aria-pressed="' +
      !!side +
      '">B · Reference</button>'
    $('.switcher').innerHTML = swap
    panel.innerHTML =
      '<div class="compare-panel"><label for="reference">Compare with</label><select id="reference"><option value="-1">Factory ' +
      current.id +
      '</option>' +
      garage
        .map(
          (item, k) =>
            '<option value="' +
            k +
            '" ' +
            (reference === k ? 'selected' : '') +
            '>' +
            escape(item.name) +
            ' · ' +
            item.cfg.id +
            '</option>',
        )
        .join('') +
      '</select><div class="segments">' +
      swap +
      '</div>' +
      comparison(current, compare) +
      '</div>'
  } else {
    $('#tabs').innerHTML = tabs
      .map(
        (label, i) =>
          '<button data-tab="' + i + '" aria-pressed="' + (tab === i) + '">' + label + '</button>',
      )
      .join('')
    panel.innerHTML = content(current, tab, section)
  }
  if (scroll) {
    const row = panel.querySelector('[aria-expanded="true"]')
    panel.scrollTop = row ? row.parentNode.offsetTop : 0
  } else panel.scrollTop = top
}
function edit(next, origin = current, refresh = true) {
  if (JSON.stringify(origin) === JSON.stringify(next)) return
  history.push({ ...origin })
  if (history.length > 60) history.shift()
  future = []
  current = next
  rig.apply(current)
  remember()
  if (refresh) paintPanel()
  else controls()
}
function restore(from, to) {
  if (!from.length) return
  to.push({ ...current })
  current = from.pop()
  rig.apply(current)
  remember()
  paintPanel()
}
function switchModel(cfg) {
  popover('')
  endCompare()
  dialog.close()
  history = []
  future = []
  current = { ...cfg }
  tab = 0
  section = 'paint'
  remember()
  rig.apply(current)
  rig.closeParts()
  rig.go(0, true)
  $('#hint').classList.remove('faded')
  paintPanel(true)
}
function selectTab(i) {
  tab = i
  section = sections[tab][0][0]
  if ((i === 1) !== rig.inside) rig.go(i === 1 ? 6 : 0)
  paintPanel(true)
}
function popover(key) {
  pop = key
  const el = $('#popover')
  for (const name of ['views', 'parts']) btn(name).setAttribute('aria-expanded', String(name === pop))
  el.hidden = !key
  if (!key) return
  let html = ''
  const choice = (data, label, active) =>
    '<button ' +
    data +
    ' aria-pressed="' +
    active +
    '">' +
    label +
    (active ? icon('check', 16) : '') +
    '</button>'
  if (key === 'views') {
    for (const [i, group] of views.entries()) {
      html +=
        '<h4>' +
        tabs[i] +
        '</h4>' +
        group
          .map((name, j) => {
            const at = i * 6 + j
            return choice('data-view="' + at + '"', name, rig.view === at)
          })
          .join('')
    }
  } else {
    html = rig.parts.map((k) => choice('data-part="' + k + '"', toolLabels[k], !!rig.opened[k])).join('')
    html +=
      '<button data-part="all">' +
      (rig.parts.every((k) => rig.opened[k]) ? 'Close all' : 'Open all') +
      '</button>'
  }
  el.innerHTML = html
}
function modal(title, html, wide = false) {
  popover('')
  dialog.classList.toggle('models', wide)
  dialog.innerHTML =
    '<div class="dialogtitle"><h2 id="modal-title">' +
    title +
    '</h2><button aria-label="Close dialog" data-act="close">' +
    icon('x', 21) +
    '</button></div>' +
    html
  dialog.setAttribute('aria-labelledby', 'modal-title')
  if (!dialog.open) dialog.showModal()
}
function models() {
  modal(
    'Choose a model',
    '<div class="modelgrid">' +
      Object.entries(cars)
        .map(
          ([id, m]) =>
            '<button class="card" data-id="' +
            id +
            '" aria-pressed="' +
            (current.id === id) +
            '"><img alt="" src="./models/' +
            id +
            '.webp"><span>BMW ' +
            m.name +
            ' <small>' +
            id +
            '</small></span><i>' +
            m.type +
            '</i></button>',
        )
        .join('') +
      '</div><p class="note">Each car keeps its current settings on this device. Images show factory colors.</p>',
    true,
  )
}
function save() {
  modal(
    'Save build',
    '<form id="save-form"><label for="build-name">Build name</label><input id="build-name" required maxlength="44" autocomplete="off" value="' +
      escape(cars[current.id].name + ' ' + current.id + ' · ' + paintName(current)) +
      '"><p class="note">Saved in this browser on this device.</p><button class="solid wide" type="submit">' +
      icon('save', 17) +
      ' Save to garage</button></form>',
  )
  $('#build-name').select()
}
function showGarage() {
  const list = garage
    .map(
      ({ cfg, name }, i) =>
        '<div class="savedrow"><button data-load="' +
        i +
        '"><i style="background:' +
        paintHex(cfg) +
        '"></i><span>' +
        escape(name) +
        '<small>BMW ' +
        cars[cfg.id].name +
        ' · ' +
        cfg.id +
        ' · ' +
        paintName(cfg) +
        '</small></span></button><button data-pair="' +
        i +
        '" aria-label="Compare ' +
        escape(name) +
        '" title="Compare">' +
        icon('compare') +
        '</button><button data-remove="' +
        i +
        '" aria-label="Delete ' +
        escape(name) +
        '" title="Delete">' +
        icon('trash', 17) +
        '</button></div>',
    )
    .join('')
  modal(
    'My garage',
    list
      ? list +
          '<p class="note">Saved locally. Select a build to load it or compare it with your current build.</p>'
      : '<div class="empty">' +
          icon('garage', 39) +
          '<h3>Your garage is empty</h3><p>Save a build to return to it later.</p><button class="solid" data-act="save">Save current build</button></div>',
  )
}
function compareWith(n = -1) {
  reference = n
  side = 0
  compare = garage[n]?.cfg || factory(current.id)
  dialog.close()
  popover('')
  rig.apply(current)
  rig.closeParts()
  rig.go(0)
  paintPanel(true)
}
function endCompare() {
  if (!compare) return
  compare = null
  side = 0
  reference = -1
  rig.apply(current)
  tab = rig.inside ? 1 : 0
  section = sections[tab][0][0]
  paintPanel(true)
}
function focus() {
  const f = body.classList.toggle('focus')
  btn('expand').innerHTML = icon(f ? 'contract' : 'expand')
  btn('expand').setAttribute('aria-label', f ? 'Exit focus mode' : 'Focus mode')
  btn('expand').title = f ? 'Exit focus mode' : 'Focus mode'
  rig.resize()
}
function action(k) {
  switch (k) {
    case 'models':
      models()
      break
    case 'save':
      if (compare) endCompare()
      save()
      break
    case 'garage':
      showGarage()
      break
    case 'compare':
      compare ? endCompare() : compareWith()
      break
    case 'endCompare':
      endCompare()
      break
    case 'undo':
      restore(history, future)
      break
    case 'redo':
      restore(future, history)
      break
    case 'reset':
      edit(factory(current.id))
      rig.closeParts()
      rig.go(0)
      tab = 0
      section = 'paint'
      paintPanel(true)
      toast('Factory settings restored')
      break
    case 'close':
      dialog.close()
      break
    case 'views':
    case 'parts':
      popover(k === pop ? '' : k)
      break
    case 'expand':
      focus()
      break
    case 'minus':
    case 'plus':
      rig.zoomStep(k === 'plus' ? 1.18 : 1 / 1.18)
      break
    case 'spin':
      rig.auto()
      controls()
      break
    case 'camera':
      btn('camera').disabled = true
      toast('Rendering PNG…')
      rig
        .snapshot()
        .then(() => toast('PNG exported'))
        .catch(() => toast('Could not export image'))
        .finally(() => (btn('camera').disabled = false))
      break
    case 'bump':
      rig.bump()
      break
  }
}
document.addEventListener('click', (e) => {
  if (!rig) return
  if (
    e.target === dialog &&
    !(
      e.clientX > dialog.getBoundingClientRect().left &&
      e.clientX < dialog.getBoundingClientRect().right &&
      e.clientY > dialog.getBoundingClientRect().top &&
      e.clientY < dialog.getBoundingClientRect().bottom
    )
  ) {
    dialog.close()
    return
  }
  if (!e.target.closest('#tools')) popover('')
  const button = e.target.closest('button')
  if (!button || button.disabled) return
  const d = button.dataset
  if (d.act) {
    action(d.act)
    return
  }
  if (d.tab !== undefined) selectTab(+d.tab)
  if (d.group) {
    section = section === d.group ? '' : d.group
    paintPanel(true)
  }
  if (d.k) {
    const n = +d.v
    let next = { ...current, [d.k]: n }
    if (d.k === 'finish' && n === 2 && current.color === factory(current.id).color)
      next.color = paintHex(current)
    if (['rear', 'wing', 'diffuser', 'tips'].includes(d.k) && ![3, 4].includes(rig.view)) rig.go(4)
    if (['front', 'splitter', 'light'].includes(d.k) && ![0, 1].includes(rig.view)) rig.go(0)
    if (['seats', 'material', 'leather'].includes(d.k) && ![9, 10].includes(rig.view)) rig.go(9)
    if (d.k === 'steering' && rig.view !== 7) rig.go(7)
    if (['trim', 'ambient'].includes(d.k) && ![6, 7, 8].includes(rig.view)) rig.go(6)
    edit(next)
  }
  if (d.toggle) {
    if (d.toggle === 'roof' && rig.view !== 5) rig.go(5)
    if ((d.toggle === 'hood' || d.toggle === 'mirrors') && rig.view !== 0) rig.go(0)
    edit({ ...current, [d.toggle]: !current[d.toggle] })
  }
  if (d.id) switchModel(drafts[d.id])
  if ('view' in d) {
    const k = +d.view
    if (!compare && k >= 6 !== (tab === 1)) {
      tab = k >= 6 ? 1 : 0
      section = sections[tab][0][0]
    }
    rig.go(k)
    popover('')
    paintPanel(true)
  }
  if (d.part) {
    rig.part(d.part)
    if (rig.opened[d.part]) {
      if (d.part === 'trunk' && ![3, 4].includes(rig.view)) rig.go(4)
      if (d.part === 'hood' && ![0, 1].includes(rig.view)) rig.go(0)
    }
    popover('parts')
    controls()
  }
  if ('load' in d) switchModel(garage[+d.load].cfg)
  if ('pair' in d) compareWith(+d.pair)
  if ('remove' in d) {
    if (!button.classList.contains('pending')) {
      button.classList.add('pending')
      button.innerHTML = 'Delete?'
      return
    }
    const idx = +d.remove,
      next = garage.filter((v, i) => i !== idx)
    if (write('saved', next)) {
      garage = next
      if (compare) {
        if (idx === reference) endCompare()
        else if (idx < reference) reference--
        paintPanel()
      }
      showGarage()
    }
  }
  if ('side' in d) {
    side = +d.side
    rig.apply(display(), true)
    paintPanel()
  }
})
document.addEventListener('input', (e) => {
  const el = e.target,
    k = el.id
  if (!['range', 'color'].includes(el.type)) return
  if (!dragState) dragState = { ...current }
  current[k] = el.type === 'range' ? +el.value : el.value
  if (el.type === 'range')
    el.style.setProperty('--pct', ((el.value - el.min) * 100) / (el.max - el.min) + '%')
  $('#out-' + k).value = k === 'color' ? paintName(current) : value(current, k)
  rig.apply(current)
  $('#stats').innerHTML = metrics(current)
})
document.addEventListener('change', (e) => {
  if (e.target.id === 'reference') {
    compareWith(+e.target.value)
    return
  }
  if (dragState) {
    edit({ ...current }, dragState, false)
    dragState = null
  }
})
document.addEventListener('submit', (e) => {
  e.preventDefault()
  const name = $('#build-name').value.trim()
  if (!name) {
    $('#build-name').focus()
    return
  }
  const next = [{ name, cfg: { ...current } }, ...garage]
  if (write('saved', next)) {
    garage = next
    dialog.close()
    toast('Build saved to My garage')
  }
})
document.addEventListener('keydown', (e) => {
  if (dialog.open || !rig) return
  if (e.key === 'Escape') {
    if (pop) popover('')
    else if (body.classList.contains('focus')) focus()
    else if (compare) endCompare()
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !compare) {
    e.preventDefault()
    action(e.shiftKey ? 'redo' : 'undo')
  }
})
function progress(n) {
  const items = [
    'Loading studio',
    'Preparing type',
    'Loading 3D engine',
    'Lighting studio',
    'Building vehicle',
    'Rendering first frame',
    'Ready',
  ]
  $('progress').value = n
  $('#loading small').innerHTML =
    '<span>' + items[n] + '</span><span>' + Math.round((n * 100) / 6) + '%</span>'
}
function failed(err) {
  console.error(err)
  $('#loading').innerHTML =
    '<h2>3D studio unavailable</h2><p>Use a WebGL 2 browser with graphics acceleration enabled.</p><button class="solid" onclick="location.reload()">Try again</button>'
  $('#loading').hidden = false
}
async function boot() {
  hydrate()
  progress(1)
  for (const el of all('[data-icon]'))
    el.outerHTML = icon(el.dataset.icon, el.dataset.icon === 'down' ? 14 : 19)
  const lib = import('./view.js')
  await document.fonts.load('500 16px Inter').catch(() => {})
  progress(2)
  const { viewer, exteriorViews, interiorViews } = await lib
  views = [exteriorViews, interiorViews]
  progress(3)
  await new Promise((r) => requestAnimationFrame(r))
  rig = viewer($('canvas'), $('#stage'), () => {
    $('#hint').classList.add('faded')
    btn('spin').setAttribute('aria-pressed', 'false')
    if (pop) popover('')
  })
  $('canvas').addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    failed(new Error('WebGL context lost'))
  })
  await rig.start(current, progress)
  paintPanel()
  $('#loading').hidden = true
}
boot().catch(failed)
