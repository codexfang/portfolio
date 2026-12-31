import * as THREE from 'three'

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const css = (name: string, or: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || or
export const hot = () => css('--hot', '#3df58b')
export const HOT = hot()
const BODY = '#eef0f8'
const DARK = '#23263a'
const DOWN = v(0, -1, 0)

const mat = (color: string, roughness = 0.45) => new THREE.MeshStandardMaterial({ color, roughness })
const cast = <T extends THREE.Mesh>(m: T) => { m.castShadow = m.receiveShadow = true; return m }

/** Two circles joined by straight edges, cut from plate: one robot link. */
function plate(length: number, r1: number, r2: number, depth: number) {
  const outline = (a: number, b: number) => {
    const p = new THREE.Path()
    p.absarc(0, 0, a, Math.PI, Math.PI * 2, false)
    p.lineTo(b, length)
    p.absarc(0, length, b, 0, Math.PI, false)
    p.closePath()
    return p
  }
  const shape = new THREE.Shape(outline(r1, r2).getPoints(24))
  const slot = new THREE.Path(), w = Math.min(r1, r2) * 0.42, from = r1 * 1.55, to = length - r2 * 1.55
  slot.absarc(0, from, w, Math.PI, Math.PI * 2, false)
  slot.absarc(0, to, w, 0, Math.PI, false)
  slot.closePath()
  shape.holes.push(slot)
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 24 })
  return g.translate(0, 0, -depth / 2).rotateY(Math.PI / 2)
}
function hinge(r: number, width: number, color = DARK) {
  const g = new THREE.Group()
  g.add(cast(new THREE.Mesh(new THREE.CylinderGeometry(r, r, width, 40).rotateZ(Math.PI / 2), mat(color, 0.35))))
  for (const s of [-1, 1]) {
    const cap = cast(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.04, 24).rotateZ(Math.PI / 2), mat(HOT, 0.4)))
    cap.position.x = s * (width / 2 + 0.01)
    g.add(cap)
  }
  return g
}

export type Pose = { tip: THREE.Vector3; dir: THREE.Vector3; roll: number; jaw: number }

/**
 * A six-axis arm on a rail. Set `want` and it gets there: the rail carries the
 * base sideways, two links solve the reach, and the wrist points the jaws.
 */
export class Arm {
  group = new THREE.Group()
  want: Pose = { tip: v(0, 3, 1), dir: DOWN.clone(), roll: 0, jaw: 0.5 }
  tip = v(0, 3.4, 0.6)
  private vel = v()
  private dir = DOWN.clone()
  private roll = 0
  private jaw = 0.5
  private bx = 0
  private bv = 0
  private carriage = new THREE.Group()
  private turret = new THREE.Group()
  private upper = new THREE.Group()
  private fore = new THREE.Group()
  private hand = new THREE.Group()
  private jaws: THREE.Mesh[] = []
  /** Top speed, in units per second. */
  pace = 13

  constructor(private o: { z: number; span: number; L1: number; L2: number; shoulder: number }) {
    const { z, span, L1, L2, shoulder } = o
    const rail = new THREE.Group()
    for (const dz of [-0.36, 0.36]) {
      const bar = cast(new THREE.Mesh(new THREE.BoxGeometry(span * 2 + 2.4, 0.12, 0.12), mat(DARK)))
      bar.position.set(0, 0.06, z + dz); rail.add(bar)
    }
    const base = cast(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 1.3), mat(DARK)))
    base.position.y = 0.22
    const drum = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.72, shoulder - 0.33, 48), mat(BODY)))
    drum.position.y = 0.33 + (shoulder - 0.33) / 2
    this.carriage.add(base, drum, this.turret)
    this.turret.position.y = shoulder
    const link1 = cast(new THREE.Mesh(plate(L1, 0.56, 0.42, 0.46), mat(BODY)))
    this.upper.add(link1, hinge(0.4, 1.08))
    const link2 = cast(new THREE.Mesh(plate(L2, 0.42, 0.27, 0.36), mat(BODY)))
    this.fore.position.y = L1
    this.fore.add(link2, hinge(0.3, 0.9))
    this.upper.add(this.fore)
    this.turret.add(this.upper)

    const wrist = cast(new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 24), mat(DARK, 0.35)))
    const neck = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.3, 32), mat('#ffffff')))
    neck.position.y = -0.26
    const palm = cast(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 1.0), mat(DARK)))
    palm.position.y = -0.46
    this.hand.add(wrist, neck, palm)
    for (const s of [-1, 1]) {
      const shape = new THREE.Shape([[0, 0], [0.13, 0], [0.13, -0.32], [0.05, -0.62], [0, -0.62]].map(([x, y]) => new THREE.Vector2(x * s, y)))
      const g = new THREE.ExtrudeGeometry(shape, { depth: 0.34, bevelEnabled: false }).translate(0, 0, -0.17).rotateY(-Math.PI / 2)
      const jaw = cast(new THREE.Mesh(g, mat(HOT)))
      jaw.position.y = -0.5
      this.jaws.push(jaw); this.hand.add(jaw)
    }
    this.hand.scale.setScalar(1.28)
    this.group.add(rail, this.carriage, this.hand)
    this.carriage.position.z = z
  }

  /** Distance from wrist to jaw tips. */
  static HAND = 1.06 * 1.28

  step(dt: number) {
    const { z, span, L1, L2, shoulder } = this.o, w = this.want
    // Critically damped, with a speed limit, so every move starts and stops softly.
    const k = 11
    const pull = v().copy(w.tip).sub(this.tip).clampLength(0, this.pace / k * 2)
    const acc = pull.multiplyScalar(k * k).addScaledVector(this.vel, -2 * k)
    this.vel.addScaledVector(acc, dt)
    this.tip.addScaledVector(this.vel, dt)
    const e = 1 - Math.exp(-9 * dt)
    this.dir.lerp(w.dir, e)
    if (this.dir.lengthSq() < 0.01) this.dir.copy(DOWN)
    this.dir.normalize()
    this.roll += (w.roll - this.roll) * e
    this.jaw += (w.jaw - this.jaw) * (1 - Math.exp(-16 * dt))

    const wrist = v().copy(this.tip).addScaledVector(this.dir, -Arm.HAND)
    const goal = THREE.MathUtils.clamp(wrist.x * 0.86, -span, span)
    this.bv += ((goal - this.bx) * 40 - this.bv * 12.6) * dt
    this.bx += this.bv * dt

    const dx = wrist.x - this.bx, dz = wrist.z - z, dy = wrist.y - shoulder
    const r = Math.hypot(dx, dz)
    const d = THREE.MathUtils.clamp(Math.hypot(r, dy), Math.abs(L1 - L2) + 0.15, L1 + L2 - 0.02)
    const lift = Math.atan2(dy, r)
    const a1 = lift + Math.acos(THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1))
    const er = L1 * Math.cos(a1), eh = L1 * Math.sin(a1)
    const a2 = Math.atan2(d * Math.sin(lift) - eh, d * Math.cos(lift) - er)
    this.carriage.position.x = this.bx
    this.turret.rotation.y = Math.atan2(dx, dz)
    this.upper.rotation.x = Math.PI / 2 - a1
    this.fore.rotation.x = a1 - a2
    this.group.updateMatrixWorld()
    // Put the hand exactly where the forearm ends, even at full stretch.
    this.hand.position.set(0, L2, 0).applyMatrix4(this.fore.matrixWorld)
    this.group.worldToLocal(this.hand.position)
    this.hand.quaternion.setFromUnitVectors(DOWN, this.dir).multiply(new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), this.roll))
    this.jaws[0].position.z = (-this.jaw - 0.02) / 1.28
    this.jaws[1].position.z = (this.jaw + 0.02) / 1.28
  }
}
