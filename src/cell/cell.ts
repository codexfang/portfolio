import * as THREE from 'three'
import * as C from 'cannon-es'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { Arm, HOT, hot } from './arm'

/** Something the arm can pick up and people can throw. */
export type Thing = {
  mesh: THREE.Object3D
  body: C.Body
  half: THREE.Vector3
  name: string
  /** Seconds it has been lying still. */
  rest: number
  held: boolean
  dragged: boolean
}
type Drop = { at: THREE.Vector3; turn?: THREE.Quaternion; snap?: boolean }
export type Plan = {
  setup(cell: Cell): void
  /** Where a thing belongs, or null when it is already there. */
  home(t: Thing): Drop | null
  frame(camera: THREE.PerspectiveCamera, w: number, h: number, pointer: { x: number; y: number }): void
  each?(dt: number, cell: Cell): void
  arm: { z: number; span: number; L1: number; L2: number; shoulder: number }
  walls: { x: number; back: number; front: number }
  /** Lowest the arm holds its head while idle. */
  gaze: number
  /** Shadow reach. */
  reach: number
}

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const DOWN = v(0, -1, 0)
const clamp = THREE.MathUtils.clamp

export class Cell {
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100)
  world = new C.World({ gravity: new C.Vec3(0, -24, 0) })
  arm: Arm
  things: Thing[] = []
  still = matchMedia('(prefers-reduced-motion: reduce)')
  width = 1
  height = 1
  /** What the arm is working on. */
  target: Thing | null = null
  /** True once someone has touched the page. */
  touched = false

  private renderer: THREE.WebGLRenderer
  private lamp = new THREE.DirectionalLight('#ffffff', 2.4)
  private ray = new THREE.Raycaster()
  private pointer = { x: 0.2, y: 0.2, seen: false }
  private drag: { t: Thing; plane: THREE.Plane; off: THREE.Vector3; to: THREE.Vector3; moved: number; sx: number; sy: number } | null = null
  private job: Generator<void, void, number> | null = null
  private frame = 0
  private last = 0
  private visible = false
  private dead = false
  private clock = 0
  private level = 0
  private count = 0
  private spent = 0
  private stop: (() => void)[] = []

  constructor(private canvas: HTMLCanvasElement, private plan: Plan) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    r.shadowMap.enabled = true
    r.shadowMap.type = THREE.PCFShadowMap
    r.toneMapping = THREE.NeutralToneMapping
    const pm = new THREE.PMREMGenerator(r)
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
    this.scene.environmentIntensity = 0.35
    pm.dispose()

    // The page itself is the floor: only shadows are drawn on it.
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.ShadowMaterial({ color: '#000000', opacity: 0.62 }))
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    const L = this.lamp, reach = plan.reach
    L.position.set(-6, 13, 8)
    L.castShadow = true
    L.shadow.mapSize.setScalar(innerWidth < 800 ? 1024 : 2048)
    Object.assign(L.shadow.camera, { left: -reach, right: reach, top: reach * 0.8, bottom: -reach * 0.8, near: 1, far: 40 })
    L.shadow.radius = 4; L.shadow.bias = -0.0004; L.shadow.normalBias = 0.02
    this.scene.add(floor, L, new THREE.HemisphereLight('#ffffff', '#4a5070', 1.1))

    this.world.allowSleep = true
    this.world.defaultContactMaterial.friction = 0.45
    this.world.defaultContactMaterial.restitution = 0.22
    ;(this.world.solver as C.GSSolver).iterations = 14
    const wall = (x: number, y: number, z: number, rx: number, ry: number) => {
      const b = new C.Body({ mass: 0, shape: new C.Plane() })
      b.position.set(x, y, z); b.quaternion.setFromEuler(rx, ry, 0); this.world.addBody(b)
    }
    const W = plan.walls
    wall(0, 0, 0, -Math.PI / 2, 0)
    wall(-W.x, 0, 0, 0, Math.PI / 2); wall(W.x, 0, 0, 0, -Math.PI / 2)
    wall(0, 0, W.back, 0, 0); wall(0, 0, W.front, 0, Math.PI)

    this.arm = new Arm(plan.arm)
    this.scene.add(this.arm.group)
    this.resize()
    plan.setup(this)
    this.listen()
  }

  add(mesh: THREE.Object3D, half: THREE.Vector3, name: string, mass = 1) {
    const body = new C.Body({ mass, shape: new C.Box(new C.Vec3(half.x, half.y, half.z)), angularDamping: 0.25, linearDamping: 0.05, sleepSpeedLimit: 0.25, sleepTimeLimit: 0.35 })
    const t: Thing = { mesh, body, half, name, rest: 0, held: false, dragged: false }
    mesh.traverse((m) => { m.userData.thing = t; if (m instanceof THREE.Mesh) m.castShadow = m.receiveShadow = true })
    this.scene.add(mesh); this.world.addBody(body); this.things.push(t)
    return t
  }
  remove(t: Thing) {
    this.scene.remove(t.mesh); this.world.removeBody(t.body)
    this.things.splice(this.things.indexOf(t), 1)
    if (this.target === t) { this.target = null; this.job = null }
  }

  /** Half-size of a thing along the world axes, as it lies now. */
  extent(t: Thing) {
    const m = new THREE.Matrix4().makeRotationFromQuaternion(t.mesh.quaternion).elements, h = t.half
    return v(
      Math.abs(m[0]) * h.x + Math.abs(m[4]) * h.y + Math.abs(m[8]) * h.z,
      Math.abs(m[1]) * h.x + Math.abs(m[5]) * h.y + Math.abs(m[9]) * h.z,
      Math.abs(m[2]) * h.x + Math.abs(m[6]) * h.y + Math.abs(m[10]) * h.z,
    )
  }

  // ---- The pick: approach, descend, grip, lift, carry, place, release ----
  private *pick(t: Thing): Generator<void, void, number> {
    const arm = this.arm, w = arm.want, BITE = 0.24
    const until = function* (done: () => boolean, limit: number): Generator<void, void, number> {
      let s = 0
      while (!done() && s < limit) s += yield
    }
    const over = (h: number) => {
      const e = this.extent(t), across = e.x < e.z
      w.tip.set(t.mesh.position.x, t.mesh.position.y + e.y + h, t.mesh.position.z)
      w.dir.copy(DOWN)
      w.roll = across ? Math.PI / 2 : 0
      return Math.min(e.x, e.z)
    }
    const grip = Math.min(over(0.9), 0.46)
    w.jaw = 0.5
    yield* until(() => { over(0.9); return arm.tip.distanceTo(w.tip) < 0.16 }, 2.2)
    if (t.dragged) return
    yield* until(() => { over(-BITE); return arm.tip.distanceTo(w.tip) < 0.05 }, 1)
    if (t.dragged) return
    w.jaw = grip
    yield* until(() => false, 0.14)
    const drop = this.plan.home(t)
    if (t.dragged || !drop) return

    t.held = true
    t.body.type = C.Body.KINEMATIC
    t.body.velocity.setZero(); t.body.angularVelocity.setZero()
    const q = new THREE.Quaternion().copy(t.mesh.quaternion), end = drop.turn ?? q.clone()
    const spin = q.clone()
    let k = 0
    const carry = (dt: number, turn: boolean) => {
      if (turn) k = Math.min(1, k + dt * 1.9)
      spin.slerpQuaternions(q, end, k * k * (3 - 2 * k))
      t.mesh.quaternion.copy(spin)
      const p = arm.tip, e = this.extent(t)
      t.body.quaternion.set(spin.x, spin.y, spin.z, spin.w)
      t.body.position.set(p.x, p.y - e.y + BITE, p.z)
    }
    const hold = function* (done: () => boolean, limit: number, turn: boolean): Generator<void, void, number> {
      let s = 0
      while (!done() && s < limit && t.held) { const dt = yield; s += dt; carry(dt, turn) }
    }
    const top = drop.turn ? t.half.y : this.extent(t).y
    const clear = Math.max(w.tip.y, drop.at.y + top) + 1.5
    w.tip.y = clear
    yield* hold(() => arm.tip.y > clear - 0.7, 1, false)
    w.tip.set(drop.at.x, clear, drop.at.z); w.roll = drop.turn ? 0 : w.roll
    yield* hold(() => k === 1 && Math.hypot(arm.tip.x - w.tip.x, arm.tip.z - w.tip.z) < 0.1, 2.6, true)
    w.tip.y = drop.at.y + top - BITE
    yield* hold(() => arm.tip.distanceTo(w.tip) < 0.03, 1.1, true)
    if (!t.held) return
    this.letGo(t)
    if (drop.snap) {
      t.body.position.set(drop.at.x, drop.at.y, drop.at.z)
      t.body.quaternion.set(end.x, end.y, end.z, end.w)
      t.body.sleep()
    }
    w.jaw = 0.5
    yield* until(() => false, 0.1)
    w.tip.y += 1.1
    yield* until(() => arm.tip.distanceTo(w.tip) < 0.5, 0.6)
  }
  private letGo(t: Thing) {
    t.held = false; t.rest = 0
    t.body.type = C.Body.DYNAMIC
    t.body.velocity.setZero(); t.body.angularVelocity.setZero()
    t.body.wakeUp()
  }

  /** With nothing to do, the arm watches the pointer. */
  private watch() {
    const w = this.arm.want, p = this.at(this.pointer.x, this.pointer.y, 1.6)
    const calm = !this.pointer.seen
    if (calm) p.set(Math.sin(this.clock * 0.6) * 3, 1.6 + Math.sin(this.clock * 0.9) * 0.5, 2)
    const max = this.plan.arm.span + 0.6
    w.tip.set(clamp(p.x * 0.72, -max, max), clamp(p.y * 0.42 + this.plan.gaze + Math.sin(this.clock * 1.7) * 0.05, this.plan.gaze, this.plan.gaze + 2.2), 0.35)
    w.dir.set(p.x - w.tip.x, p.y - w.tip.y - 0.9, 2.2).normalize()
    w.roll = clamp((p.x - w.tip.x) * -0.18, -0.6, 0.6)
    w.jaw = 0.24 + Math.max(0, Math.sin(this.clock * 2.1)) ** 12 * 0.22
  }

  private at(x: number, y: number, z: number) {
    this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera)
    const o = this.ray.ray.origin, d = this.ray.ray.direction
    return o.clone().addScaledVector(d, (z - o.z) / d.z)
  }

  private tick(dt: number) {
    this.clock += dt
    if (this.drag) {
      const { t, to } = this.drag, b = t.body
      b.wakeUp()
      const go = v(to.x - b.position.x, Math.max(to.y, 0.25) - b.position.y, to.z - b.position.z).multiplyScalar(15).clampLength(0, 26)
      b.velocity.set(go.x, go.y, go.z)
      b.angularVelocity.scale(0.93, b.angularVelocity)
    }
    this.world.step(1 / 60, dt, 3)
    for (const t of this.things) {
      if (!t.held) { t.mesh.position.copy(t.body.position); t.mesh.quaternion.copy(t.body.quaternion) }
      const speed = t.body.velocity.length() + t.body.angularVelocity.length() * 0.4
      t.rest = t.held || t.dragged || speed > 0.35 ? 0 : t.rest + dt
    }
    if (!this.job && !this.still.matches) {
      const rank = (t: Thing) => t.mesh.position.distanceTo(this.arm.tip) + (Math.abs(t.mesh.quaternion.w) > 0.98 ? 30 : 0)
      const next = this.things
        .filter((t) => t.rest > 0.45 && this.plan.home(t))
        // Whatever fell over comes first, then whatever is closest.
        .sort((a, b) => rank(a) - rank(b))[0]
      if (next) { this.target = next; this.job = this.pick(next) }
    }
    if (this.job && this.job.next(dt).done) { this.job = null; this.target = null }
    if (!this.job && !this.still.matches) this.watch()
    this.arm.step(dt)
    for (const t of this.things) if (t.held) t.mesh.position.copy(t.body.position)
    this.plan.each?.(dt, this)
  }

  private loop = (now: number) => {
    this.frame = 0
    if (this.dead) return
    const ms = this.last ? now - this.last : 16
    this.last = now
    if (ms < 1000 && this.level < 2) {
      this.spent += ms
      if (++this.count >= 40) {
        // Slow machine: fewer pixels first, then no shadows.
        if (this.spent / this.count > (this.level ? 55 : 32)) { this.level++; if (this.level === 2) this.lamp.castShadow = false; this.resize() }
        this.count = this.spent = 0
      }
    }
    // Small steps keep the physics steady when frames are slow.
    let left = Math.min(ms / 1000, 0.12)
    while (left > 0) { const dt = Math.min(left, 1 / 50); this.tick(dt); left -= dt }
    this.plan.frame(this.camera, this.width, this.height, this.pointer)
    this.renderer.render(this.scene, this.camera)
    this.canvas.dataset.ready = ''
    this.wake()
  }
  private wake() {
    if (!this.frame && this.visible && this.parked() && !document.hidden && !this.dead) this.frame = requestAnimationFrame(this.loop)
  }

  /** On the 3D road, only run while the car is parked here. Two scenes at once is slow. */
  private parked() { return !document.documentElement.classList.contains('drive') || !!this.canvas.closest('[data-on]') }

  /** Draw the first picture before anyone arrives, with work already on the bench. */
  prime() {
    this.resize()
    for (let i = 0; i < 70; i++) this.tick(1 / 50)
    this.plan.frame(this.camera, this.width, this.height, this.pointer)
    this.renderer.render(this.scene, this.camera)
    this.canvas.dataset.ready = ''
  }

  private resize() {
    // Layout size, not screen size: the sign this sits on may be far down the road.
    this.width = Math.max(1, this.canvas.offsetWidth); this.height = Math.max(1, this.canvas.offsetHeight)
    this.renderer.setPixelRatio(this.level ? 1 : Math.min(devicePixelRatio, 2))
    this.renderer.setSize(this.width, this.height, false)
    this.camera.aspect = this.width / this.height
    this.plan.frame(this.camera, this.width, this.height, this.pointer)
  }

  private find(e: PointerEvent) {
    this.aim(e)
    this.ray.setFromCamera(new THREE.Vector2(this.pointer.x, this.pointer.y), this.camera)
    const hit = this.ray.intersectObjects(this.things.map((t) => t.mesh), true)[0]
    return hit ? { t: hit.object.userData.thing as Thing, p: hit.point } : null
  }
  private aim(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect()
    this.pointer.x = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1.3, 1.3)
    this.pointer.y = clamp(-(((e.clientY - r.top) / r.height) * 2 - 1), -1.3, 1.3)
    this.pointer.seen = true
  }

  private listen() {
    const c = this.canvas
    const on = <K extends keyof WindowEventMap>(el: Window | HTMLElement | Document, type: K | string, fn: (e: never) => void, opt?: AddEventListenerOptions) => {
      el.addEventListener(type, fn as EventListener, opt); this.stop.push(() => el.removeEventListener(type, fn as EventListener, opt))
    }
    on(c, 'pointerdown', (e: PointerEvent) => {
      const hit = this.find(e)
      if (!hit) return
      e.preventDefault()
      c.setPointerCapture(e.pointerId)
      this.touched = true
      const { t, p } = hit
      if (t.held) this.letGo(t) // tug it out of the jaws
      t.dragged = true
      if (this.target === t) { this.job = null; this.target = null }
      const face = this.camera.getWorldDirection(v()).setY(0).normalize().negate()
      this.drag = { t, plane: new THREE.Plane().setFromNormalAndCoplanarPoint(face, p), off: t.mesh.position.clone().sub(p), to: t.mesh.position.clone(), moved: 0, sx: e.clientX, sy: e.clientY }
      c.style.cursor = 'grabbing'
    })
    on(window, 'pointermove', (e: PointerEvent) => {
      if (!this.visible) return
      if (!this.drag) {
        if (e.target === c && e.pointerType === 'mouse') c.style.cursor = this.find(e) ? 'grab' : ''
        else this.aim(e)
        return
      }
      this.aim(e)
      const d = this.drag
      d.moved = Math.max(d.moved, Math.hypot(e.clientX - d.sx, e.clientY - d.sy))
      this.ray.setFromCamera(new THREE.Vector2(this.pointer.x, this.pointer.y), this.camera)
      const hit = this.ray.ray.intersectPlane(d.plane, v())
      if (hit) d.to.copy(hit.add(d.off))
    }, { passive: true })
    const end = () => {
      const d = this.drag
      if (!d) return
      d.t.dragged = false; d.t.rest = 0
      const b = d.t.body
      if (d.moved < 6) { // a tap knocks it over
        const r = Math.random() - 0.5
        b.wakeUp(); b.velocity.set(r * 4, 7.5, 1.5); b.angularVelocity.set(-5 - Math.random() * 4, r * 6, r * 12)
      } else b.angularVelocity.set(b.velocity.z * 0.3, 0, -b.velocity.x * 0.35)
      this.drag = null
      c.style.cursor = ''
    }
    on(window, 'pointerup', end); on(window, 'pointercancel', end)
    // Let a finger scroll the page unless it starts on something it can grab.
    on(c, 'touchstart', (e: TouchEvent) => { if (this.drag) e.preventDefault() }, { passive: false })
    on(c, 'touchmove', (e: TouchEvent) => { if (this.drag) e.preventDefault() }, { passive: false })
    on(window, 'palette', () => {
      this.scene.traverse((x) => {
        const m = x instanceof THREE.Mesh && (x.material as THREE.MeshStandardMaterial)
        if (!m || !m.color) return
        m.userData.hot ??= `#${m.color.getHexString()}` === HOT.toLowerCase()
        if (m.userData.hot) m.color.set(hot())
      })
    })
    on(document, 'visibilitychange', () => { this.last = 0; this.wake() })
    const stop = this.canvas.closest('.stop'), mo = new MutationObserver(() => { this.last = 0; this.wake() })
    if (stop) { mo.observe(stop, { attributes: true, attributeFilter: ['data-on'] }); on(window, 'pagehide', () => mo.disconnect()) }
    const io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.last = 0; this.wake() })
    io.observe(c)
    const ro = new ResizeObserver(() => this.resize())
    ro.observe(c)
    this.stop.push(() => io.disconnect(), () => ro.disconnect())
  }

  close() {
    this.dead = true
    cancelAnimationFrame(this.frame)
    this.stop.forEach((f) => f())
    this.scene.traverse((x) => { if (x instanceof THREE.Mesh) { x.geometry.dispose(); ([] as THREE.Material[]).concat(x.material).forEach((m) => m.dispose()) } })
    this.renderer.dispose()
  }
}
