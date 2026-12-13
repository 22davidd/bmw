import { studio } from '../src/studio.js'
import { factory, cars } from '../src/catalog.js'
const s = studio(document.querySelector('canvas'))
s.size(504, 248, 1)
s.camera.fov = 17.75
s.camera.updateProjectionMatrix()
function renderCard(id) {
  s.change(factory(id))
  const a = 0.952,
    r = (8.28 * s.design.m.L) / 4.794
  s.camera.position.set(Math.sin(a) * r - 0.107, 0.672 + 0.154 * r, Math.cos(a) * r + 0.19)
  s.camera.lookAt(-0.107, 0.694, 0.19)
  s.render()
  return s.canvas.toDataURL('image/webp', 0.94)
}
const picker = document.querySelector('select')
for (const id in cars) picker.add(new Option('BMW ' + cars[id].name + ' ' + id, id))
function draw() {
  const a = document.querySelector('a')
  a.href = renderCard(picker.value)
  a.download = picker.value + '.webp'
  a.textContent = 'Download ' + a.download
}
picker.addEventListener('change', draw)
draw()
