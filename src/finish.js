import * as T from 'three'
import { pi, cos, sin, box, cyl, ring, mesh } from './mesh.js'
import { paintHex, hideColors, rims, brakes, ambients } from './catalog.js'
export function texture(width, height, draw, linear = false) {
  const el = document.createElement('canvas')
  el.width = width
  el.height = height
  const g = el.getContext('2d')
  draw(g, width, height)
  const t = new T.CanvasTexture(el)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  if (!linear) t.colorSpace = T.SRGBColorSpace
  return t
}
function bmw(g) {
  g.translate(128, 128)
  g.fillStyle = '#0c0c0f'
  g.beginPath()
  g.arc(0, 0, 127, 0, 2 * pi)
  g.fill()
  for (let n = 0; n < 4; n++) {
    g.fillStyle = n % 2 ? '#fdfdfd' : '#187ecc'
    g.beginPath()
    g.moveTo(0, 0)
    g.arc(0, 0, 81, (n * pi) / 2, ((n + 1) * pi) / 2)
    g.fill()
  }
  g.strokeStyle = 'white'
  g.lineWidth = 3
  for (const r of [81, 124]) {
    g.beginPath()
    g.arc(0, 0, r, 0, pi * 2)
    g.stroke()
  }
  g.fillStyle = '#fff'
  g.textAlign = 'center'
  g.font = 'bold 37px Arial'
  for (let i = 0; i < 3; i++) {
    g.save()
    g.rotate((i - 1) * 0.755)
    g.fillText('BMW'[i], 0, -89)
    g.restore()
  }
}
export function mMark(g, x, y, h, label = '') {
  g.save()
  g.translate(x, y)
  g.scale(h / 100, h / 100)
  g.transform(1, 0, -0.51, 1, 0, 0)
  for (let i = 0; i < 3; i++) {
    g.fillStyle = ['#5fa9ec', '#183176', '#ed2436'][i]
    g.fillRect(i * 25, 0, 22, 100)
  }
  g.fillStyle = 'white'
  g.font = '1000 135px Arial'
  g.fillText('M', 71, 99)
  g.font = 'bold 118px Arial'
  g.fillText(label, 192, 99)
  g.restore()
}
export function materials(m, c) {
  const M = {},
    maps = []
  const tex = (...a) => {
    const t = texture(...a)
    maps.push(t)
    return t
  }
  const make = (key, col, metalness = 0, roughness = 0.45, other = {}) => {
    const Mat = other.clearcoat !== undefined ? T.MeshPhysicalMaterial : T.MeshStandardMaterial
    const mat = new Mat({ color: col, metalness, roughness, side: T.DoubleSide, ...other })
    mat.name = key
    M[key] = mat
    return mat
  }
  const unlit = (key, col, opt = {}) =>
    (M[key] = new T.MeshBasicMaterial({ color: col, side: T.DoubleSide, ...opt }))
  let seed = 119
  function noise() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const grain = tex(
    128,
    128,
    (g, w, h) => {
      for (let i = 0; i < w; i++)
        for (let j = 0; j < h; j++) {
          const v = ~~(noise() * 254)
          g.fillStyle = 'rgb(' + [v, v, v] + ')'
          g.fillRect(i, j, 1, 1)
        }
    },
    true,
  )
  grain.repeat.set(3, 3)
  const twill = tex(256, 256, (g, w, h) => {
    g.fillStyle = '#141518'
    g.fillRect(0, 0, w, h)
    for (let y = -1; y < 33; y++)
      for (let x = -1; x < 33; x++) {
        const v = (x + y) % 4 < 2
        for (let j = 0; j < 8; j++) {
          const k = ~~((v ? 25 : 13) + Math.sin((pi * j) / 8) * 22 + noise() * 6)
          g.fillStyle = 'rgb(' + [k, k + 1, k + 3] + ')'
          if (v) g.fillRect(8 * x + j, 8 * y, 1, 8)
          else g.fillRect(8 * x, 8 * y + j, 8, 1)
        }
      }
  })
  twill.repeat.set(4, 4)
  const quilt = tex(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = '#fff'
      g.fillRect(0, 0, w, h)
      g.strokeStyle = '#6d6d6d'
      g.lineWidth = 4
      g.shadowColor = '#343434'
      g.shadowBlur = 17
      for (let j = -4; j < 5; j++)
        for (const i of [-1, 1]) {
          g.beginPath()
          g.moveTo(j * 128, 0)
          g.lineTo(j * 128 + i * 128, 256)
          g.stroke()
          g.save()
          g.strokeStyle = '#e7e7e7'
          g.lineWidth = 2
          g.setLineDash([6, 3])
          g.shadowBlur = 0
          g.stroke()
          g.restore()
        }
    },
    true,
  )
  quilt.repeat.set(2, 2)
  const wood = tex(512, 256, (g, w, h) => {
    g.fillStyle = '#63351d'
    g.fillRect(0, 0, w, h)
    for (let y = -20; y < 270; y++) {
      g.strokeStyle = noise() > 0.45 ? '#e89d6038' : '#21080055'
      g.beginPath()
      g.moveTo(0, y)
      g.bezierCurveTo(180, y + 20 * noise(), 285, y - 17, 512, y)
      g.stroke()
    }
  })
  make('paint', 0x00826b, 0.63, 0.24, { clearcoat: 1, clearcoatRoughness: 0.105 })
  // The shoulder catches a continuous reflected strip above the dark studio skirting.
  M.paint.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 panelPosition;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n panelPosition = position.xyz;',
      )
    shader.fragmentShader =
      'varying vec3 panelPosition;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
   float h=panelPosition.y+0.042*panelPosition.z;
   float strip=exp(-pow(abs((h-.705)/.136),2.));
   float edge=smoothstep(.57,.823,abs(panelPosition.x));
   outgoingLight*=.79+.26*smoothstep(.074,.86,h);
   outgoingLight+=edge*strip*(.106*diffuseColor.rgb+vec3(.006));
   #include <opaque_fragment>`,
      )
  }
  make('carb', 0xc8cacb, 0.55, 0.405, {
    map: twill,
    clearcoat: 0.08,
    clearcoatRoughness: 0.35,
    envMapIntensity: 0.28,
  })
  make('black', 0x090a0d, 0.26, 0.33)
  make('piano', 0x0b0e13, 0.55, 0.18, { clearcoat: 0.6 })
  make('rubber', 0x141519, 0.01, 0.77)
  make('tire', 0x191a1d, 0.04, 0.68, { bumpMap: grain, bumpScale: 0.001 })
  make('iron', 0x393d43, 0.72, 0.44)
  make('alum', 0x999ea3, 0.74, 0.3)
  make('chrome', 0xd6d9db, 0.96, 0.16)
  make('rim', 0x424448, 0.78, 0.26)
  make('polish', 0x98989c, 0.8, 0.24)
  make('brake', 0xed1512, 0.28, 0.24)
  make('tip', 0xaaaaaa, 0.9, 0.22)
  make('disc', 0x77797c, 0.66, 0.42, { bumpMap: grain, bumpScale: 0.0006 })
  unlit('void', 0x050608)
  unlit('seam', 0x0a0c0e)
  make('glass', 0x101923, 0.54, 0.128, {
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    envMapIntensity: 1.03,
  })
  M.glass.forceSinglePass = true
  M.glass.userData.order = 3
  make('lens', 0x8292ae, 0.7, 0.09, {
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    envMapIntensity: 1.8,
  })
  M.lens.userData.order = 4
  make('blue', 0x116bb3, 0.39, 0.2)
  make('red', 0x98060e, 0.36, 0.19, { emissive: 0x5f0005 })
  make('led', 0xbadfff, 0.2, 0.17, { emissive: 0xc2eaff, emissiveIntensity: 2 })
  make('halo', 0xb8daff, 0.1, 0.25, {
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    emissive: 0x68baff,
  })
  M.halo.userData.order = 2
  unlit('tail', 0xff2530)
  unlit('white', 0xf3f3f5)
  make('dash', 0x1e2025, 0.04, 0.69, { bumpMap: grain, bumpScale: 0.0012 })
  make('hide', 0x434243, 0.025, 0.5, { bumpMap: grain, bumpScale: 0.0014 })
  make('insert', 0x323234, 0.025, 0.6, { bumpMap: grain, bumpScale: 0.0013 })
  make('decor', 0xffffff, 0.55, 0.26, { clearcoat: 0.4 })
  make('stitch', 0x9c9b9b, 0.15, 0.4)
  make('belt', 0xad1418, 0.1, 0.42)
  unlit('ambient', 0x45baff)
  unlit('roundel', 0xffffff, { map: tex(256, 256, bmw), transparent: true, alphaTest: 0.5 })
  unlit('m', 0xffffff, { map: tex(320, 108, (g) => mMark(g, 50, 5, 96, m.name[1])), alphaTest: 0.3 })
  unlit('logo', 0xffffff, { map: tex(270, 110, (g) => mMark(g, 60, 8, 95)), alphaTest: 0.3 })
  unlit('letter', 0xffffff, {
    map: tex(768, 144, (g) => {
      g.fillStyle = '#0e1013'
      g.fillRect(0, 0, 768, 144)
      g.textAlign = 'center'
      g.font = '500 79px Arial'
      g.fillStyle = '#f0f1f3'
      g.fillText('BMW  ' + m.name, 384, 100)
    }),
  })
  function update(s) {
    const matte = s.finish === 1
    M.paint.color.set(paintHex(s))
    M.paint.metalness = matte ? 0.46 : 0.68
    M.paint.roughness = matte ? 0.56 : 0.276
    M.paint.clearcoat = matte ? 0.11 : 0.52
    M.paint.clearcoatRoughness = matte ? 0.44 : 0.128
    M.glass.opacity = 0.52 + s.tint * 0.005
    M.rim.color.set(rims[s.rim][1])
    M.brake.color.set(brakes[s.brake][1])
    M.polish.color.set([0x70747a, 0xdddddf, 0xcf9758, 0x75797c][s.rim])
    M.tip.color.set([0xceced2, 0x17181a, 0x3c6cbb][s.tips])
    const color = [0x495065, 0xc0e8ff, 0xffbb10][s.light]
    M.led.color.set(color)
    M.led.emissive.set(color)
    M.led.emissiveIntensity = [0, 2.4, 1.3][s.light]
    M.halo.emissive.set(color)
    M.halo.opacity = s.light ? 0.18 : 0
    M.hide.color.set(hideColors[s.leather][1])
    M.insert.color.copy(M.hide.color).multiplyScalar([0.93, 0.62, 1][s.material])
    M.hide.roughness = [0.48, 0.88, 0.44][s.material]
    M.insert.roughness = [0.55, 0.99, 0.43][s.material]
    const design = s.material === 2 ? quilt : null
    if (M.insert.map !== design) {
      M.insert.map = design
      M.insert.needsUpdate = true
    }
    M.insert.bumpMap = design || grain
    M.insert.bumpScale = [0.0015, 0.003, 0.008][s.material]
    const inlay = [null, twill, wood][s.trim]
    if (M.decor.map !== inlay) {
      M.decor.map = inlay
      M.decor.needsUpdate = true
    }
    M.decor.color.set(s.trim ? 0xffffff : 0xb1b5b8)
    M.decor.metalness = s.trim ? 0.22 : 0.78
    M.ambient.color.set(ambients[s.ambient][1])
  }
  update(c)
  return {
    M,
    tex,
    unlit,
    update,
    dispose: () => {
      Object.values(M).forEach((v) => v.dispose())
      maps.forEach((t) => t.dispose())
    },
  }
}
export function badge(g, M, pos, scale, rot = [0, 0, 0]) {
  const c = new T.Group()
  c.position.set(...pos)
  c.rotation.set(...rot)
  g.add(c)
  cyl(c, M.chrome, [0, 0, 0], scale / 2 + 0.001, 0.005)
  mesh(c, new T.CircleGeometry(scale / 2, 36), M.roundel, [0, 0, 0.003])
}
export function mark(g, M, at, w, rot = [0, 0, 0], mat = M.m) {
  mesh(g, new T.PlaneGeometry(w, w * 0.34), mat, at, rot)
}
