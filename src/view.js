import { studio } from './studio.js'
import { pi, clamp, sin, cos, mix, smooth } from './mesh.js'
import * as T from 'three'
export const exteriorViews = ['Three-quarter', 'Front', 'Side', 'Rear', 'Rear three-quarter', 'Overhead']
export const interiorViews = ['Cockpit', 'Driver', 'Passenger', 'Seats', 'Rear cabin']
export function viewer(canvas, area, onMove) {
  const s = studio(canvas),
    cam = s.camera,
    move = new Map()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let cfg,
    requested = false,
    needsSize = true,
    spin = false,
    animation = null,
    bounce = -1,
    lastTime = 0,
    moving = false,
    finishTimer,
    previous = null
  let view = 0,
    yaw = 0.918,
    pitch = 0.178,
    zoom = 1
  const resetPose = (k) => {
    view = k
    zoom = 1
    const defs = [
      [0.918, 0.178],
      [0, 0.126],
      [pi / 2, 0.095],
      [pi, 0.139],
      [2.281, 0.194],
      [pi / 2, 1.505],
      [0.041, -0.385],
      [-0.206, -0.505],
      [0.34, -0.383],
      [pi, -0.421],
      [3.18, -0.224],
    ]
    ;[yaw, pitch] = defs[k]
  }
  const interior = () => view >= 6
  function ideal() {
    const m = s.design.m,
      h = cam.aspect,
      F = m.L * 0.5
    const eye = new T.Vector3(),
      aim = new T.Vector3(),
      lift = s.ride
    let fov = 0
    if (interior()) {
      const viewPoint = [
        [0.019, 1.102, 1.126],
        [0.372, 1.107, 0.924],
        [-0.395, 1.112, 0.917],
        [0, 1.08, 0.384],
        [0, 1.188, 1.132],
      ][view - 6]
      eye.set(viewPoint[0], viewPoint[1] + lift, F - m.A - viewPoint[2])
      aim.set(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)).add(eye)
      fov = clamp(([80, 73, 71, 82, 80][view - 6] + (1.34 - h) * 12) / zoom, 31, 104)
    } else {
      const any = Object.values(s.target).some(Boolean),
        increase = any ? 1.14 : 1
      const span = m.L * (any ? 1.18 : 1.027)
      const fit = Math.max(span / (h * 0.91), any ? 3.65 : 2.9)
      const distance = 1.69 * m.L * increase
      const r = distance / zoom
      const xview = sin(yaw),
        zview = cos(yaw)
      const bias = 0.234 * sin(2 * yaw) * cos(pitch)
      aim.set(
        -zview * bias,
        0.71 +
          (m.H - 1.42) * 0.5 +
          (-0.134 * Math.abs(sin(yaw * 2)) - 0.041) * cos(pitch) +
          (any ? 0.125 : 0),
        xview * bias,
      )
      eye.set(r * xview * cos(pitch), r * sin(pitch), r * zview * cos(pitch)).add(aim)
      fov = (2 * Math.atan((fit * 0.5) / distance) * 180) / pi
    }
    return { eye, aim, fov }
  }
  const resize = () => {
    needsSize = true
    request()
  }
  new ResizeObserver(resize).observe(area)
  const request = () => {
    if (!requested) {
      requested = true
      requestAnimationFrame(step)
    }
  }
  function step(t) {
    requested = false
    const dt = Math.max(0.001, Math.min(0.1, (t - lastTime) / 1000))
    lastTime = t
    const w = Math.max(area.clientWidth, 1),
      h = Math.max(area.clientHeight, 1)
    if (needsSize) {
      s.size(w, h, moving ? Math.min(1, Math.sqrt(650000 / (w * h))) : undefined)
      needsSize = false
    }
    if (spin && !interior()) yaw += dt * 0.32
    let more = false,
      off = 0
    if (bounce > 0) {
      const elapsed = (t - bounce) / 1000
      const k = cfg.spring / 100
      off = -0.042 * sin(2 * pi * elapsed * 1.72 * Math.sqrt(k)) * Math.exp(-2.925 * k * elapsed)
      if (elapsed > 1.92) {
        bounce = -1
        off = 0
      } else more = true
    }
    if (s.pose(reduced ? 1 : dt, off)) more = true
    const dest = ideal()
    if (animation) {
      const q = clamp((t - animation.t) / animation.ms)
      const u = smooth(q),
        from = animation.from
      if (animation.orbit) {
        const targetYaw = yaw,
          targetPitch = pitch,
          targetZoom = zoom
        yaw = mix(animation.yaw, targetYaw, u)
        pitch = mix(animation.pitch, targetPitch, u)
        zoom = mix(animation.zoom, targetZoom, u)
        const v = ideal()
        yaw = targetYaw
        pitch = targetPitch
        zoom = targetZoom
        Object.assign(dest, v)
      } else if (animation.look) {
        const targetYaw = yaw,
          targetPitch = pitch
        yaw = mix(animation.yaw, targetYaw, u)
        pitch = mix(animation.pitch, targetPitch, u)
        dest.aim.copy(ideal().aim)
        yaw = targetYaw
        pitch = targetPitch
        dest.eye.lerp(from.eye, 1 - u)
        dest.aim.sub(ideal().eye).add(dest.eye)
        dest.fov = mix(from.fov, dest.fov, u)
      } else {
        dest.eye.lerp(from.eye, 1 - u)
        dest.aim.lerp(from.aim, 1 - u)
        dest.fov = mix(from.fov, dest.fov, u)
      }
      if (q < 1) more = true
      else animation = null
    }
    previous = dest
    cam.position.copy(dest.eye)
    cam.lookAt(dest.aim)
    cam.fov = dest.fov
    cam.updateProjectionMatrix()
    s.render()
    if (more || spin) request()
  }
  function transition(ms = 480, orbit = false, look = false, old = [yaw, pitch, zoom]) {
    if (previous && !reduced)
      animation = {
        t: performance.now(),
        from: previous,
        ms,
        orbit,
        look,
        yaw: old[0],
        pitch: old[1],
        zoom: old[2],
      }
    request()
  }
  function go(k, instant = false) {
    const old = [yaw, pitch, zoom],
      wasInside = interior()
    spin = false
    resetPose(k)
    const delta = Math.atan2(sin(old[0] - yaw), cos(old[0] - yaw))
    old[0] = yaw + delta
    if (instant) {
      animation = null
      request()
    } else
      transition(
        wasInside === interior() ? 530 : 720,
        !wasInside && !interior(),
        wasInside && interior(),
        old,
      )
  }
  function interact() {
    spin = false
    animation = null
    onMove()
    if (!moving) {
      moving = true
      needsSize = true
    }
    clearTimeout(finishTimer)
    finishTimer = setTimeout(() => {
      moving = false
      resize()
    }, 205)
    request()
  }
  function scale(n) {
    zoom = clamp(zoom * n, interior() ? 0.71 : 0.68, interior() ? 2 : 3.85)
    interact()
  }
  function rotate(x, y) {
    yaw += (x * (interior() ? 1 : -1) * 3.91) / area.clientWidth / Math.sqrt(zoom)
    pitch = clamp(
      pitch + (y * (interior() ? -0.0038 : 0.0046)) / Math.sqrt(zoom),
      interior() ? -1.42 : -0.072,
      interior() ? 1.37 : 1.548,
    )
    interact()
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    move.set(e.pointerId, [e.clientX, e.clientY])
    canvas.classList.add('grabbing')
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!move.has(e.pointerId)) return
    const old = move.get(e.pointerId)
    if (move.size === 2) {
      const other = [...move.entries()].find(([i]) => i !== e.pointerId)[1]
      scale(
        Math.hypot(e.clientX - other[0], e.clientY - other[1]) /
          Math.max(1, Math.hypot(old[0] - other[0], old[1] - other[1])),
      )
    } else rotate(e.clientX - old[0], e.clientY - old[1])
    move.set(e.pointerId, [e.clientX, e.clientY])
  })
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(n, (e) => {
      move.delete(e.pointerId)
      if (!move.size) canvas.classList.remove('grabbing')
    })
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      scale(Math.exp(-clamp(e.deltaY, -200, 200) * 0.00128))
    },
    { passive: false },
  )
  canvas.addEventListener('dblclick', () => go(interior() ? 6 : 0))
  canvas.addEventListener('keydown', (e) => {
    const delta = { ArrowDown: [0, 28], ArrowUp: [0, -28], ArrowLeft: [36, 0], ArrowRight: [-36, 0] }[e.key]
    if (delta) {
      rotate(...delta)
      e.preventDefault()
    }
    if (e.key === '+' || e.key === '=') scale(1.16)
    if (e.key === '-') scale(1 / 1.16)
    if (e.key === 'Home') go(interior() ? 6 : 0)
  })
  function apply(c, keepView = false) {
    if (!cfg || (!keepView && cfg.id !== c.id)) {
      spin = false
      animation = null
      resetPose(0)
    }
    cfg = { ...c }
    s.change(c)
    request()
  }
  async function start(c, progress) {
    apply(c)
    progress(4)
    await new Promise((r) => requestAnimationFrame(r))
    progress(5)
    const gl = s.renderer.getContext()
    // The first complete draw, including shader compilation, must reach the GPU.
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    gl.flush()
    if (sync) {
      await new Promise((resolve, reject) => {
        function probe() {
          const state = gl.clientWaitSync(sync, 0, 0)
          if (state === gl.TIMEOUT_EXPIRED) requestAnimationFrame(probe)
          else if (state === gl.WAIT_FAILED) reject(new Error('WebGL initialization failed.'))
          else resolve()
        }
        probe()
      })
      gl.deleteSync(sync)
    }
    progress(6)
  }
  function part(key) {
    const value = key === 'all' ? +!Object.keys(s.hinges).every((k) => s.target[k]) : +!s.target[key]
    for (const k of Object.keys(s.hinges)) if (key === 'all' || key === k) s.target[k] = value
    if (interior()) go(0)
    else transition(465)
  }
  function closeParts() {
    for (const k in s.target) s.target[k] = 0
    request()
  }
  function snapshot() {
    // Produce a fresh frame, even when the canvas drawing buffer has been released.
    const scale = Math.min(
      2.6,
      Math.max(1, 1900 / area.clientWidth),
      Math.sqrt(4200000 / (area.clientWidth * area.clientHeight)),
    )
    s.size(area.clientWidth, area.clientHeight, scale)
    s.render()
    const file = 'BMW-' + cfg.id + '-' + (interior() ? 'interior' : 'exterior') + '.png'
    const result = new Promise((resolve, reject) =>
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('The image could not be encoded.'))
          return
        }
        const url = URL.createObjectURL(blob),
          a = document.createElement('a')
        a.href = url
        a.download = file
        document.body.append(a)
        a.click()
        a.remove()
        setTimeout(() => URL.revokeObjectURL(url), 20000)
        resolve()
      }, 'image/png'),
    )
    resize()
    return result
  }
  return {
    start,
    go,
    apply,
    scale,
    part,
    closeParts,
    snapshot,
    resize,
    get parts() {
      return Object.keys(s.hinges)
    },
    get opened() {
      return s.target
    },
    get view() {
      return view
    },
    get spin() {
      return spin
    },
    get inside() {
      return interior()
    },
    auto() {
      spin = !spin
      request()
    },
    bump() {
      bounce = performance.now()
      request()
    },
    zoomStep(k) {
      const old = [yaw, pitch, zoom]
      zoom = clamp(zoom * k, interior() ? 0.71 : 0.68, interior() ? 2 : 3.85)
      transition(186, !interior(), false, old)
    },
  }
}
