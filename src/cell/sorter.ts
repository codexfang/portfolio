import * as THREE from 'three'
import * as C from 'cannon-es'
import { Cell, type Thing } from './cell'
import { HOT } from './arm'

export type Kind = 'laptop' | 'phone' | 'battery' | 'cable'
export const kinds: { kind: Kind; bin: number }[] = [
  { kind: 'laptop', bin: 0 }, { kind: 'phone', bin: 0 }, { kind: 'cable', bin: 1 }, { kind: 'battery', bin: 2 },
]
export const bins = ['Refurbish', 'Recover', 'Dispose']

const m = (color: string, roughness = 0.45) => new THREE.MeshStandardMaterial({ color, roughness })
const box = (w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m(color)); b.position.set(x, y, z); return b
}

const make: Record<Kind, () => { g: THREE.Group; half: THREE.Vector3 }> = {
  laptop() {
    const g = new THREE.Group()
    g.add(box(1.5, 0.08, 1, '#e8e8f4', 0, -0.44, 0), box(1.3, 0.02, 0.42, '#14151f', 0, -0.4, -0.14), box(0.42, 0.02, 0.24, '#b9bccd', 0, -0.4, 0.28))
    const lid = new THREE.Group(); lid.position.set(0, -0.42, -0.48); lid.rotation.x = -0.12
    lid.add(box(1.5, 0.94, 0.06, '#e8e8f4', 0, 0.45, 0), box(1.36, 0.78, 0.02, '#14151f', 0, 0.47, 0.04), box(0.5, 0.06, 0.01, HOT, -0.32, 0.66, 0.055), box(0.8, 0.06, 0.01, '#ffffff', -0.17, 0.52, 0.055), box(0.64, 0.06, 0.01, '#ffffff', -0.25, 0.38, 0.055))
    g.add(lid)
    return { g, half: new THREE.Vector3(0.75, 0.48, 0.5) }
  },
  phone() {
    const g = new THREE.Group()
    g.add(box(0.62, 0.1, 1.2, '#14151f'), box(0.54, 0.02, 1.08, '#dfe3f5', 0, 0.05, 0), box(0.16, 0.022, 0.05, '#14151f', 0, 0.051, -0.48))
    return { g, half: new THREE.Vector3(0.31, 0.06, 0.6) }
  },
  battery() {
    const g = new THREE.Group()
    const cyl = (r: number, l: number, c: string, x: number) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 32).rotateZ(Math.PI / 2), m(c)); b.position.x = x; return b }
    g.add(cyl(0.24, 0.66, HOT, -0.12), cyl(0.241, 0.3, '#14151f', 0.35), cyl(0.09, 0.09, '#e8e8f4', 0.54))
    return { g, half: new THREE.Vector3(0.52, 0.23, 0.23) }
  },
  cable() {
    const g = new THREE.Group()
    for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.36 + (i % 2) * 0.03, 0.055, 12, 40).rotateX(Math.PI / 2), m('#ffffff')); r.position.y = -0.14 + i * 0.09; g.add(r) }
    g.add(box(0.22, 0.12, 0.3, HOT, 0.42, 0.02, 0.3), box(0.12, 0.05, 0.14, '#e8e8f4', 0.42, 0.02, 0.5))
    return { g, half: new THREE.Vector3(0.45, 0.2, 0.45) }
  },
}

/** Stratus in small: things land on a bench, the arm finds each one and bins it. */
export function openSorter(canvas: HTMLCanvasElement, on: {
  /** The box around what the arm is looking at, in canvas pixels. */
  sight: (s: { name: string; x: number; y: number; w: number; h: number } | null) => void
  binAt: (i: number, x: number, y: number) => void
  sorted: (kind: Kind, bin: number) => void
}) {
  // A squarish canvas puts the bins in front of the arm. A wide one puts them beside it.
  const phone = canvas.offsetWidth / Math.max(1, canvas.offsetHeight) < 1.75
  const BIN = { w: 1.05, d: 1.05, h: 0.95 }
  const spots = phone ? [[-2.6, 2.7], [0, 2.7], [2.6, 2.7]] : [[0.9, 0.55], [3.5, 0.55], [6.1, 0.55]]
  const inside = (t: Thing) => spots.findIndex(([x, z]) => Math.abs(t.mesh.position.x - x) < BIN.w && Math.abs(t.mesh.position.z - z) < BIN.d && t.mesh.position.y < 3.2)
  const binOf = (t: Thing) => kinds.find((k) => k.kind === t.name)!.bin
  const done = new Set<Thing>(), leaving = new Map<Thing, number>()
  let wait = 0.2, queue: Kind[] = ['laptop', 'battery', 'cable', 'phone'], cell: Cell
  const fitted = { w: 0, h: 0, d: 12, up: 0 }

  function drop(kind: Kind) {
    const { g, half } = make[kind]()
    const t = cell.add(g, half, kind, 0.8)
    t.body.position.set(phone ? (Math.random() - 0.5) * 3.4 : -4.4 + (Math.random() - 0.5) * 3.6, 5 + Math.random(), phone ? 0.2 + Math.random() * 0.4 : 0.6 + (Math.random() - 0.5) * 1.2)
    t.body.quaternion.setFromEuler((Math.random() - 0.5) * 0.5, Math.random() * 6, (Math.random() - 0.5) * 0.5)
    t.body.angularVelocity.set((Math.random() - 0.5) * 3, 0, (Math.random() - 0.5) * 3)
  }

  cell = new Cell(canvas, {
    arm: { z: phone ? -2.6 : -2, span: phone ? 2.6 : 5.6, L1: 3.1, L2: 2.8, shoulder: 1.25 },
    walls: { x: phone ? 4.2 : 7.6, back: -1.2, front: phone ? 4 : 2.1 },
    gaze: 2.6,
    reach: phone ? 8 : 10,
    setup(c) {
      spots.forEach(([x, z]) => {
        const g = new THREE.Group(), T = 0.07, { w, d, h } = BIN
        const body = new C.Body({ mass: 0 })
        for (const [sx, sy, sz, px, py, pz] of [[w, T, d, 0, T, 0], [w, h / 2, T, 0, h / 2, d], [w, h / 2, T, 0, h / 2, -d], [T, h / 2, d, w, h / 2, 0], [T, h / 2, d, -w, h / 2, 0]]) {
          const side = box(sx * 2, sy * 2, sz * 2, '#4b5070', px, py, pz)
          side.castShadow = side.receiveShadow = true; g.add(side)
          body.addShape(new C.Box(new C.Vec3(sx, sy, sz)), new C.Vec3(px, py, pz))
        }
        g.position.set(x, 0, z); body.position.set(x, 0, z)
        c.scene.add(g); c.world.addBody(body)
      })
    },
    home(t) {
      if (leaving.has(t)) return null
      const bin = binOf(t)
      if (inside(t) === bin) return null
      const [x, z] = spots[bin]
      return { at: new THREE.Vector3(x + (Math.random() - 0.5) * 0.3, BIN.h + 0.75, z + (Math.random() - 0.5) * 0.2) }
    },
    each(dt, c) {
      wait -= dt
      const loose = c.things.filter((t) => !done.has(t)).length
      if (wait < 0 && loose < 3 && !c.still.matches) {
        const k = queue.shift()!
        queue.push(k); drop(k); wait = 1.7
      }
      for (const t of c.things) {
        const right = inside(t) === binOf(t)
        if (right && !done.has(t) && t.rest > 0.2) { done.add(t); on.sorted(t.name as Kind, binOf(t)) }
        else if (!right && done.has(t) && t.rest > 0.2) done.delete(t)
      }
      // Empty the bins as they fill.
      for (const i of [0, 1, 2]) {
        const full = [...done].filter((t) => binOf(t) === i && !leaving.has(t))
        if (full.length > 3) leaving.set(full[0], 1)
      }
      for (const [t, k] of leaving) {
        const next = k - dt * 2.5
        if (next <= 0 || t.dragged) { leaving.delete(t); if (!t.dragged) { done.delete(t); c.remove(t) } else t.mesh.scale.setScalar(1) }
        else { leaving.set(t, next); t.mesh.scale.setScalar(next) }
      }
      const s = c.target
      if (!s) return on.sight(null)
      const e = c.extent(s), p = new THREE.Vector3()
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
      for (let i = 0; i < 8; i++) {
        p.set(i & 1 ? e.x : -e.x, i & 2 ? e.y : -e.y, i & 4 ? e.z : -e.z).add(s.mesh.position).project(c.camera)
        const x = ((p.x + 1) / 2) * c.width, y = ((1 - p.y) / 2) * c.height
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
      }
      on.sight({ name: s.name, x: x0 - 8, y: y0 - 8, w: x1 - x0 + 16, h: y1 - y0 + 16 })
    },
    frame(cam, w, h, pointer) {
      if (phone) {
        // Back away until the arm, the bins and the labels under them all fit, then centre them.
        const see = [-3.75, 3.75].flatMap((x) => [[x, 0, 3.85], [x, 0.95, 3.85], [x, 0.95, 1.6]]).concat([[-1.5, 4.7, -2.6], [1.5, 4.7, -2.6]]), v = new THREE.Vector3(), label = 58 / h
        if (fitted.w !== w || fitted.h !== h) {
          cam.clearViewOffset(); cam.aspect = w / h; cam.updateProjectionMatrix()
          for (fitted.d = 7; fitted.d < 40; fitted.d += 0.25) {
            cam.position.set(0, Math.sin(0.72) * fitted.d + 1, Math.cos(0.72) * fitted.d + 0.6); cam.lookAt(0, 1, 0.3); cam.updateMatrixWorld()
            let side = 0, lo = 9, hi = -9
            for (const p of see) { v.set(p[0], p[1], p[2]).project(cam); side = Math.max(side, Math.abs(v.x)); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y) }
            if (side < 0.95 && hi - lo + label < 1.94) { fitted.up = (hi + lo - label) / 2; break }
          }
          fitted.w = w; fitted.h = h
        }
        cam.position.set(pointer.x * 0.4, Math.sin(0.72) * fitted.d + 1, Math.cos(0.72) * fitted.d + 0.6); cam.lookAt(0, 1, 0.3)
        cam.setViewOffset(w, h, 0, (-fitted.up * h) / 2, w, h); cam.updateProjectionMatrix(); cam.updateMatrixWorld()
        spots.forEach(([x, z], i) => { v.set(x, 0, z + BIN.d).project(cam); on.binAt(i, ((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h) })
        return
      }
      const wide = 16.4, half = Math.tan((cam.fov * Math.PI) / 360)
      const dist = Math.max(wide / 2 / (half * cam.aspect), 5.2 / half / 2)
      const a = 0.42
      cam.position.set(pointer.x * 0.5, Math.sin(a) * dist + 1, Math.cos(a) * dist + 0.6)
      cam.lookAt(0, 1, 0.3)
      cam.setViewOffset(w, h, 0, -h * 0.16, w, h)
      cam.updateProjectionMatrix(); cam.updateMatrixWorld()
      const p = new THREE.Vector3()
      spots.forEach(([x, z], i) => { p.set(x, 0, z + BIN.d).project(cam); on.binAt(i, ((p.x + 1) / 2) * w, ((1 - p.y) / 2) * h) })
    },
  })
  cell.prime()
  return { drop: (k: Kind) => { cell.touched = true; drop(k) }, close: () => cell.close() }
}
