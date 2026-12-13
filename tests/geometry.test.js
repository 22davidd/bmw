import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { cars, factory, stats, normalize } from '../src/catalog.js'
import { design, buildBody } from '../src/body.js'
import { buildWheels } from '../src/wheels.js'
import { release } from '../src/mesh.js'

function validate(group) {
  const seen = new Set()
  group.traverse((mesh) => {
    if (!mesh.geometry || seen.has(mesh.geometry)) return
    const g = mesh.geometry
    seen.add(g)
    for (const attr of Object.values(g.attributes))
      assert.ok(attr.array.every(Number.isFinite), 'finite coordinates')
    assert.ok(
      g.index.array.every((i) => i < g.attributes.position.count),
      'valid indices',
    )
  })
  assert.ok(seen.size > 6)
}
for (const [id, m] of Object.entries(cars)) {
  test(id + ' specifications, tuning and serialization', () => {
    const base = factory(id)
    assert.deepEqual(normalize(JSON.parse(JSON.stringify(base))), base)
    assert.deepEqual(stats(base), { power: m.hp, torque: m.torque, time: String(m.time) })
    for (let stage = 1; stage <= 3; stage++) {
      const tuned = stats({ ...base, stage })
      assert.ok(tuned.power > m.hp && tuned.torque > m.torque)
      assert.ok(+tuned.time < m.time)
    }
  })
  test(id + ' topology, articulation and axle changes', () => {
    const D = design(m),
      root = new T.Group()
    assert.ok(Math.abs(D.ar - D.af - m.base) < 1e-8)
    const M = new Proxy({}, { get: (obj, k) => (obj[k] ??= new T.MeshStandardMaterial({ name: k })) })
    for (const c of [
      factory(id),
      {
        ...factory(id),
        seats: 1,
        steering: 1,
        front: 2,
        rear: 2,
        skirts: 2,
        tire: 2,
        wing: 3,
        diffuser: 2,
        splitter: 2,
        hood: true,
        roof: false,
      },
    ]) {
      const parts = buildBody(root, M, D, c)
      assert.equal(Object.keys(parts).length, 2 * m.doors.length)
      const wheels = buildWheels(root, M, D, c)
      wheels.update(c)
      assert.equal(wheels.mounts.children.length, 4)
      const first = wheels.mounts.children[0],
        x0 = first.position.x
      wheels.update({ ...c, track: 20, camber: -4 })
      assert.ok(Math.abs(first.position.x - x0 + 0.01) < 1e-8)
      assert.ok(Math.abs(first.rotation.z) > 0.05)
      for (const [name, { obj, axis, angle }] of Object.entries(parts)) {
        // Track the free edge. A tall wing can rotate forward while the trunk lid rises.
        const edge = new T.Vector3(...D.top(name === 'hood' ? 0.067 : m.L, 0))
        const local = parts[name].inner
        const start = local.localToWorld(edge.clone())
        obj.rotation[axis] = angle
        const end = new T.Box3().setFromObject(obj)
        if (axis === 'x') assert.ok(local.localToWorld(edge.clone()).y > start.y + 0.4, name + ' lifts')
        else assert.ok(end.getSize(new T.Vector3()).x > 0.6, name + ' swings out')
      }
      validate(root)
      release(root)
      root.clear()
    }
    Object.values(M).forEach((m) => m.dispose())
  })
}
test('Reject or repair invalid saved options', () => {
  assert.equal(normalize({ id: 'invalid' }), null)
  const c = normalize({ id: 'F87', stage: -2, paint: 31, ride: 123, color: '<x>' })
  assert.deepEqual(c, factory('F87'))
})
test('Replacing parts preserves open hinges and independent assemblies', () => {
  const M = new Proxy({}, { get: (obj, k) => (obj[k] ??= new T.MeshStandardMaterial({ name: k })) })
  const cfg = factory('G80'),
    node = new T.Group()
  const parts = buildBody(node, M, design(cars.G80), cfg)
  parts.left.obj.rotation.y = parts.left.angle
  const glass = parts.left.inner.children[0]
  assert.equal(node.userData.configure({ ...cfg, paint: 0 }), false)
  assert.equal(node.userData.configure({ ...cfg, wing: 3 }), true)
  assert.equal(parts.left.inner.children[0], glass)
  assert.equal(node.userData.configure({ ...cfg, mirrors: true }), true)
  assert.notEqual(parts.left.inner.children[0], glass)
  assert.equal(parts.left.obj.rotation.y, parts.left.angle)
  validate(node)
  release(node)
})
