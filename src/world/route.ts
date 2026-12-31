import { Matrix4, Vector3 } from 'three'
import { roles } from '../data/experience'

/** The road: one long curve over hills, described by distance from the start in metres. */
const FROM = -120, TO = 780 + roles.length * 38
const heading = (s: number) => 0.85 * Math.sin(s / 100) + 0.25 * Math.sin(s / 47 + 1) - 0.21
const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }

/** Where things are along it. The order: home, experience, projects, skills, contact. */
const FIRST = 154, STEP = 38, LAST = FIRST + (roles.length - 1) * STEP
export const PROJECT = [[LAST + 78, LAST + 114], [LAST + 190, LAST + 226]]
export const STOP = { top: 0, about: 46, experience: 116, role: (i: number) => FIRST + i * STEP, skills: LAST + 302 }
export const CONTACT = LAST + 424
/** Worlds, in order. Each begins at a gate. */
export const GATES = [84, LAST + 44, LAST + 156, LAST + 268, LAST + 342]

const height = (s: number) => 4.6 * Math.sin(s / 70) + 2 * Math.sin(s / 31) + 18 * smooth((s - GATES[4] - 4) / 74)
const xs: number[] = [], zs: number[] = []
{
  let x = 0, z = 0
  for (let s = FROM; s <= TO; s++) { xs.push(x); zs.push(z); const h = heading(s + 0.5); x += Math.sin(h); z -= Math.cos(h) }
}
export type Spot = { x: number; y: number; z: number; h: number; pitch: number; bend: number }
export function spot(s: number): Spot {
  const c = Math.min(TO - 1.001, Math.max(FROM, s)), i = Math.floor(c - FROM), f = c - FROM - i
  return {
    x: xs[i] + (xs[i + 1] - xs[i]) * f, y: height(c), z: zs[i] + (zs[i + 1] - zs[i]) * f,
    h: heading(c), pitch: Math.atan(height(c + 0.5) - height(c - 0.5)), bend: heading(c + 0.5) - heading(c - 0.5),
  }
}
/** A point beside the road: `right` metres across, `up` metres above it. */
export function place(s: number, right = 0, up = 0, out = new Vector3()) {
  const p = spot(s)
  return out.set(p.x + Math.cos(p.h) * right, p.y + up, p.z + Math.sin(p.h) * right)
}
const m = new Matrix4()
/** A level frame beside the road. Local +z points at `face`, or back down the road. */
export function frame(s: number, right = 0, face?: Vector3) {
  const o = place(s, right), h = face ? Math.atan2(face.x - o.x, face.z - o.z) : -spot(s).h
  return new Matrix4().makeTranslation(o.x, o.y, o.z).multiply(m.makeRotationY(h))
}
