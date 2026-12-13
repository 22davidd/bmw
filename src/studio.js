import { instruments } from './cabin.js'
import * as T from 'three'
import { pi, clamp, sin, cos, smooth, mix, group, release } from './mesh.js'
import { materials, texture } from './finish.js'
import { cars } from './catalog.js'
import { design, buildBody } from './body.js'
import { buildWheels } from './wheels.js'
// Linear radiance map of a photo studio with two strip boxes, ceiling sails and flags.
// Generated once and filtered by the renderer for the physical materials.
function lightRoom() {
  const w = 768,
    h = 384,
    data = new Uint16Array(w * h * 4)
  const soft = (n, s) => smooth(n / s + 0.5)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const a = ((i + 0.5) / w - 0.5) * pi * 2,
        e = ((j + 0.5) / h - 0.5) * pi
      const x = cos(e) * cos(a),
        y = sin(e),
        z = cos(e) * sin(a)
      let v = y < 0 ? 0.043 + 0.259 * Math.sqrt(-y) : 0.09 + 0.29 * y
      const rect = (u, b, hw, hh, r = 0.04) => soft(hw - Math.abs(u), r) * soft(hh - Math.abs(b), r)
      v += 0.41 * rect(0, y - 0.195, 1, 0.092, 0.17)
      if (y > 0.05) {
        v += 3.45 * rect(x / y - 0.71, z / y + 0.16, 0.383, 2.1, 0.14)
        v += 1.93 * rect(x / y + 0.79, z / y - 0.08, 0.357, 2.65, 0.14)
        v += 1.3 * rect(x / y - 0.002, z / y, 1.43, 0.22, 0.21)
      }
      for (const s of [-1, 1]) {
        if (s * x > 0.035) {
          v += 3.1 * rect(z / x + 0.64, y - 0.37, 1.17, 0.094, 0.035)
          v += 1.21 * rect(z / x - 1.1, y - 0.335, 0.355, 0.185, 0.092)
          v += 0.72 * rect(z / x - 0.42, y + 0.073, 1.36, 0.033, 0.047)
        }
        if (s * z > 0.039) {
          v += 3.55 * rect(x / z, y - 0.615, 0.988, 0.123, 0.14)
          v += 2.59 * rect(x / z - 0.696, y - 0.218, 0.118, 0.254, 0.068)
          v += 1.79 * rect(x / z + 0.807, y - 0.224, 0.091, 0.239, 0.04)
        }
      }
      const idx = 4 * (i + w * j)
      for (let n = 0; n < 3; n++) data[idx + n] = T.DataUtils.toHalfFloat(v * [0.966, 0.985, 1.02][n])
      data[idx + 3] = T.DataUtils.toHalfFloat(1)
    }
  const t = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType)
  t.mapping = T.EquirectangularReflectionMapping
  t.needsUpdate = true
  return t
}
function floor(scene) {
  const mat = new T.ShaderMaterial({
    uniforms: {
      len: { value: 4.794 },
      wide: { value: 1.9 },
      axles: { value: new T.Vector2() },
      track: { value: 0.81 },
      rise: { value: 0 },
      view: { value: new T.Vector2() },
    },
    vertexShader:
      'varying vec3 dir; void main(){gl_Position=vec4(position.xy*.01,1.,1.); dir=mat3(transpose(viewMatrix))*(inverse(projectionMatrix)*gl_Position).xyz;}',
    fragmentShader: `
   varying vec3 dir;
   uniform float len,wide,rise,track;
   uniform vec2 axles,view;
   float ao(vec2 p,vec2 size,float s){
    vec2 d=max(abs(p)-size,0.);
    return exp(-dot(d,d)/(s*s));
   }
   void main(){
    vec2 p=cameraPosition.xz+dir.xz*cameraPosition.y/max(-dir.y,0.00001);
    float dist=length(p);
    vec2 uv=gl_FragCoord.xy/view;
    vec3 base=mix(vec3(.787,.80,.816),vec3(.949,.95,.951),1.-smoothstep(.0,.54,uv.y));
    base=mix(base,vec3(.942,.948,.954),smoothstep(.455,.79,uv.y));
    base+=.032*exp(-dot(uv-vec2(.49,.53),uv-vec2(.49,.53))*8.);
    base-=.025*length(uv-.5);
    float rad=.5*len;
    float f=ao(p+vec2(.02,.09),vec2(.75,rad-.35),.63);
    float s=ao(p,vec2(.724,rad-.35),.255+rise);
    float d=ao(p,vec2(.544,rad-.24),.176+rise);
    vec2 q=vec2(abs(p.x)-track,min(abs(p.y-axles.x),abs(p.y-axles.y)));
    float tire=ao(q,vec2(.131,.099),.061);
    float tire2=ao(q,vec2(.109,.062),.033);
    float wideShadow=ao(p+vec2(.05,.4),vec2(.56,rad-.22),1.25);
    base*=1.-.096*wideShadow-.225*f;
    base*=1.-.85*s;
    base*=1.-.79*d;
    base*=(1.-.78*tire)*(1.-.97*tire2);
    base+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.006;
    gl_FragColor=vec4(base,1.);
   }`,
  })
  mat.depthWrite = false
  const o = new T.Mesh(new T.PlaneGeometry(200, 200), mat)
  o.frustumCulled = false
  o.renderOrder = -10
  scene.add(o)
  return mat.uniforms
}
export function studio(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
    preserveDrawingBuffer: false,
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.94
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(26, 1, 0.018, 130)
  scene.background = new T.Color(0xebeef1)
  const hdr = lightRoom(),
    pmrem = new T.PMREMGenerator(renderer)
  const box = pmrem.fromEquirectangular(hdr)
  scene.environment = box.texture
  pmrem.dispose()
  hdr.dispose()
  scene.environmentIntensity = 0.63
  const sun = new T.DirectionalLight(0xfffaf3, 1.41)
  sun.position.set(3.4, 6, 3.8)
  scene.add(sun)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -3.45, right: 3.45, bottom: -3.45, top: 3.45, near: 0.1, far: 16 })
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.bias = -0.00015
  sun.shadow.normalBias = 0.008
  const fill = new T.DirectionalLight(0xf0f6ff, 0.72)
  fill.position.set(-4, 3, -4)
  scene.add(fill)
  const uniform = floor(scene)
  const cabinLight = new T.PointLight(0x54aafe, 0, 1.22, 1.6)
  scene.add(cabinLight)
  let chassis,
    body,
    axles,
    hinges,
    D,
    finish,
    conf,
    lastWidth = 0,
    lastHeight = 0,
    ratio
  const opens = {},
    target = {},
    keys = ['hood', 'trunk', 'left', 'right', 'leftRear', 'rightRear']
  function change(c) {
    const first = !conf || conf.id !== c.id,
      changed = (key) => first || c[key] !== conf[key]
    if (first) {
      if (chassis) {
        release(chassis)
        finish.dispose()
      }
      chassis = group(scene)
      D = design(cars[c.id])
      finish = materials(D.m, c)
      instruments(finish.M, D.m, finish.tex, finish.unlit)
      keys.forEach((k) => {
        opens[k] = target[k] = 0
      })
      uniform.len.value = D.m.L
      uniform.wide.value = D.m.W
      uniform.axles.value.set(D.z(D.af), D.z(D.ar))
    } else finish.update(c)
    if (first || ['wheel', 'tire'].some(changed)) {
      if (!first) release(axles.mounts)
      axles = buildWheels(chassis, finish.M, D, c)
    }
    if (first) {
      body = group(chassis)
      hinges = buildBody(body, finish.M, D, c)
    }
    if (first || body.userData.configure(c) || ['camber', 'track', 'ride', 'wheel', 'tire'].some(changed))
      renderer.shadowMap.needsUpdate = true
    axles.update(c)
    uniform.track.value = D.m.track * 0.5 + c.track * 0.0005
    uniform.rise.value = c.ride * 0.001
    cabinLight.color.copy(finish.M.ambient.color)
    cabinLight.intensity = D.classic || c.ambient === 5 ? 0 : 0.052
    cabinLight.position.set(0, 0.82 + c.ride * 0.001, D.z(D.m.A + 0.67))
    conf = { ...c }
    pose(0)
  }
  function pose(dt, offset = 0) {
    let active = false
    for (const [name, h] of Object.entries(hinges)) {
      const k = opens[name],
        diff = target[name] - k
      if (diff !== 0) {
        opens[name] += clamp(diff, -dt * 1.52, dt * 1.52)
        active = true
      }
      h.obj.rotation[h.axis] = smooth(opens[name]) * h.angle
    }
    if (active || offset || Math.abs(body.position.y - conf.ride * 0.001) > 0.0001)
      renderer.shadowMap.needsUpdate = true
    body.position.y = conf.ride * 0.001 + offset
    return active
  }
  function size(w, h, dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2950000 / (w * h)))) {
    if (w !== lastWidth || h !== lastHeight || dpr !== ratio) {
      ratio = dpr
      lastWidth = w
      lastHeight = h
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      uniform.view.value.set(canvas.width, canvas.height)
    }
  }
  function render() {
    renderer.render(scene, camera)
  }
  return {
    renderer,
    scene,
    camera,
    canvas,
    change,
    pose,
    render,
    size,
    target,
    opens,
    get design() {
      return D
    },
    get hinges() {
      return hinges
    },
    get ride() {
      return body.position.y
    },
    get info() {
      return renderer.info
    },
  }
}
