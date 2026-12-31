import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { FXAAPass } from 'three/examples/jsm/postprocessing/FXAAPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { Pass } from 'three/examples/jsm/postprocessing/Pass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { projects } from '../data/projects'
import { roles } from '../data/experience'
import { stopAt, stops as places } from '../data/stops'
import { bars } from './bars'
import { lettering } from './kit'
import { makeCar } from './car'
import { CONTACT, GATES, PROJECT, STOP, place, spot } from './route'
import { SIDE, accents, makeWorld, type World } from './worlds'

/**
 * Scrolling (or the keys, or the pedal) drives a car down one long road through six
 * worlds. A gate stands between each pair, and the next world is really there on the
 * other side of it. Every section of the page is a screen standing at a stop: it's
 * placed by the same camera as the street, and sits flat and sharp once you've parked.
 */
type Stop = { el: HTMLElement; id: string; s: number; side: number; w: number; h: number; left: number; top: number; from: number; to: number; over: number; fit: number; lift: number; cam: THREE.Matrix4; at: THREE.Matrix4 }
export type Status = { s: number; index: number; mph: number; busy: boolean; parked: boolean; world: number }
export type Drive = ReturnType<typeof startDrive>

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const smooth = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k) }
const unsmooth = (x: number) => 0.5 - Math.sin(Math.asin(1 - 2 * clamp(x)) / 3)
/** The same two shapes the stylesheet uses: taller than wide, and a phone on its side. */
const TALL = '(max-width: 800px) and (max-aspect-ratio: 13/10), (max-aspect-ratio: 1/1)', SHORT = '(max-height: 520px) and (min-aspect-ratio: 13/10)'
const REACH = 11 // how far in front of a parked camera its screen stands

export const whereIs = (id: string) => {
  const p = projects.findIndex((q) => id.startsWith(q.slug))
  return ({ top: STOP.top, about: STOP.about, skills: STOP.skills, experience: STOP.experience, contact: CONTACT } as Record<string, number>)[id]
    ?? (p >= 0 ? PROJECT[p][id.endsWith('-build') ? 1 : 0] : STOP.role(roles.findIndex((r) => r.slug === id)))
}

export async function startDrive(o: { canvas: HTMLCanvasElement; world: HTMLElement; onReady: () => void; onStatus: (s: Status) => void; onFail: () => void }) {
  await Promise.all(['700 40px Chakra', '600 40px Chakra'].map((f) => document.fonts.load(f))).catch(() => {})
  const html = document.documentElement, lite = Math.min(innerWidth, innerHeight) < 700
  const renderer = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: false, powerPreference: 'high-performance' })
  renderer.autoClear = false; renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05
  const camera = new THREE.PerspectiveCamera(50, 1, 0.3, 900), dprU = { value: 1 }

  // ---- Worlds and gates
  const worlds: (World | undefined)[] = [], need = (i: number) => (worlds[i] ??= makeWorld(i, renderer, lite, dprU))
  need(0)
  const names = ['Experience', 'Alterect', 'Stratus', 'Skills', 'Contact']
  const gates = GATES.map((s, i) => {
    const g = new THREE.Group(), p = place(s, 0, 4.4), h = spot(s).h, color = new THREE.Color(accents[i + 1])
    g.position.copy(p); g.rotation.y = -h
    const frame = new THREE.Mesh(new THREE.TorusGeometry(8.7, 0.55, 18, 90), new THREE.MeshStandardMaterial({ color: '#e8ecfa', metalness: 0.7, roughness: 0.25 }))
    const glow = new THREE.Mesh(new THREE.TorusGeometry(8.12, 0.12, 8, 90), new THREE.MeshBasicMaterial({ color: color.clone().multiplyScalar(2.6) }))
    const iris = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 90), new THREE.MeshBasicMaterial({ color: color.clone().multiplyScalar(3) }))
    const name = lettering([names[i]], { color: '#ffffff', width: Math.max(9, names[i].length * 1.75), glow: 1.6 }); name.position.set(0, 11.6, 0)
    // Sparks pulled into the opening
    const n = 700, a = new Float32Array(n * 3); for (let k = 0; k < n; k++) a.set([Math.random() * 6.283, Math.random(), Math.random()], k * 3)
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(a, 3))
    const sparks = new THREE.Points(sg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, open: { value: 0 }, dpr: dprU, color: { value: color.clone().lerp(new THREE.Color('#ffffff'), 0.25) } },
      vertexShader: `uniform float t, open, dpr; varying float a; void main() { float f = fract(position.y + t * (.12 + position.z * .16)), r = mix(13. + position.z * 5., 8.1 * open + .1, f * f), q = position.x + f * 2.6 + t * .15;
        a = smoothstep(0., .25, f) * (1. - smoothstep(.9, 1., f)); vec4 m = modelViewMatrix * vec4(cos(q) * r, sin(q) * r, (1. - f) * 5. * position.z, 1.); gl_Position = projectionMatrix * m; gl_PointSize = dpr * clamp(150. / -m.z, 1.5, 9.) * (.4 + position.z); }`,
      fragmentShader: 'uniform vec3 color; varying float a; void main() { float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(color * 1.5, a * (1. - d * 2.)); }',
    })); sparks.frustumCulled = false
    g.add(frame, glow, iris, name, sparks); g.updateMatrixWorld()
    const fwd = new THREE.Vector3(Math.sin(h), 0, -Math.cos(h))
    return { s, p, fwd, g, iris, sparks, plane: new THREE.Plane(fwd, -fwd.dot(p)) }
  })
  gates[0] && worlds[0]!.scene.add(gates[0].g)
  const hole = new THREE.Mesh(new THREE.CircleGeometry(1, 80), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })), holeScene = new THREE.Scene()
  holeScene.add(hole)
  const never = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6)]
  renderer.clippingPlanes = never

  // ---- Car
  const car = makeCar('#f4f7ff', '#3df58b', true), rig = new THREE.Group()
  const plate = lettering(['JASON'], { color: '#0b0e16', bg: '#ffffff', width: 0.56 }); plate.position.set(-2.345, 0.64, 0); plate.rotation.y = -Math.PI / 2; car.tilt.add(plate)
  const lineN = 150, lp = new Float32Array(lineN * 6)
  for (let k = 0; k < lineN; k++) { const a = Math.random() * 6.283, r = 5 + Math.random() * 11, z = Math.random(); lp.set([a, r, z, a, r, z + 10], k * 6) }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(lp, 3))
  const streaks = new THREE.LineSegments(sg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { go: { value: 0 }, rush: { value: 0 }, color: { value: new THREE.Color('#ffffff') } },
    vertexShader: 'uniform float go, rush; varying float a; void main() { float tail = step(5., position.z), z = position.z - tail * 10.; z = fract(z - go * .016) * 64. - 46.; a = 1. - tail; vec3 p = vec3(cos(position.x) * position.y, abs(sin(position.x)) * position.y * .8 + .4, -z - tail * rush * 9.); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: 'uniform float rush; uniform vec3 color; varying float a; void main() { gl_FragColor = vec4(color, a * rush * .5); }',
  })); streaks.frustumCulled = false
  rig.add(car.group, streaks)

  // ---- Picture
  let w = 1, h = 1, cur = 0, opening = 0, tick = 0, still = false
  const fresh = new Set<number>(), rim = new THREE.Vector3()
  class WorldPass extends Pass {
    constructor() { super(); this.needsSwap = false }
    render(r: THREE.WebGLRenderer, _w: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget) {
      r.setRenderTarget(read); r.clippingPlanes = never; r.clear()
      const here = need(cur); tick++
      if (opening > 0.001 && cur < 5) {
        // The next world is drawn only inside the box its opening covers on screen.
        const next = need(cur + 1), g = gates[cur], R = 8.1 * opening; let x0 = 1, x1 = -1, y0 = 1, y1 = -1, all = false
        for (let k = 0; k < 12; k++) { rim.set(Math.cos(k * 0.5236) * R * 1.04, Math.sin(k * 0.5236) * R * 1.04, 0).applyMatrix4(g.g.matrixWorld).applyMatrix4(camera.matrixWorldInverse); if (rim.z > -0.5) { all = true; break } rim.applyMatrix4(camera.projectionMatrix); x0 = Math.min(x0, rim.x); x1 = Math.max(x1, rim.x); y0 = Math.min(y0, rim.y); y1 = Math.max(y1, rim.y) }
        if (all) { x0 = y0 = -1; x1 = y1 = 1 }
        const c = (v: number) => clamp(v * 0.5 + 0.5), W = read.width, H = read.height, sx = Math.floor(c(x0) * W), sy = Math.floor(c(y0) * H), sw = Math.ceil(c(x1) * W) - sx, sh = Math.ceil(c(y1) * H) - sy
        if (sw > 0 && sh > 0) {
          read.scissor.set(sx, sy, sw, sh); read.scissorTest = true; r.setRenderTarget(read)
          r.shadowMap.needsUpdate = !fresh.has(cur + 1) || tick % 8 === 3; fresh.add(cur + 1)
          r.clippingPlanes = [g.plane]; next.scene.add(rig); next.sky.position.copy(camera.position); r.render(next.scene, camera); r.clippingPlanes = never
          read.scissorTest = false; r.setRenderTarget(read); r.clearDepth()
        }
        hole.position.copy(g.p); hole.quaternion.copy(g.g.quaternion); hole.scale.setScalar(R); r.render(holeScene, camera)
      }
      // Shadows change slowly, so they don't need drawing on every frame.
      r.shadowMap.needsUpdate = !fresh.has(cur) || tick % (still ? Math.max(5, LEVELS[tier][3]) : LEVELS[tier][3]) === 0; fresh.add(cur)
      here.scene.add(rig); here.sky.position.copy(camera.position); r.render(here.scene, camera)
    }
  }
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: lite ? 2 : 4 }))
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.4, 0.5, 1)
  const full = bloom.setSize.bind(bloom); bloom.setSize = (x, y) => full(x / 2, y / 2) // a glow is soft anyway
  const sharp = new FXAAPass() // cheap smooth edges, for when the good ones cost too much
  composer.addPass(new WorldPass()); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(sharp)
  /**
   * How much to draw, best first: pixels on a computer and on a phone (in millions), edge samples, frames between shadows.
   * Smooth edges cost the most by far, so they go first and the effects stay. Nothing here makes a shader compile again,
   * so changing level is quick.
   */
  const LEVELS = [[2.1, 0.9, 4, 2], [1.7, 0.8, 2, 2], [1.5, 0.72, 0, 3], [1.05, 0.55, 0, 4], [0.7, 0.4, 0, 6], [0.36, 0.26, 0, 12]] as const, WORST = LEVELS.length - 1
  const kept = () => { try { return Number(sessionStorage.getItem('level') ?? -1) } catch { return -1 } }
  const locked = 'quality' in html.dataset
  let tier = locked ? Math.min(WORST, Number(html.dataset.quality)) : Math.max(0, kept()), spent = 0, frames = 0, slow = 0, strikes = 0, drawn = -1
  function resize() {
    w = Math.max(1, o.canvas.clientWidth); h = Math.max(1, o.canvas.clientHeight)
    // A budget of pixels, whatever the size of the screen
    const dpr = Math.min(devicePixelRatio, 1.75, Math.sqrt((LEVELS[tier][lite ? 1 : 0] * 1e6) / (w * h))); dprU.value = dpr
    const samples = Math.min(LEVELS[tier][2], lite ? 2 : 4)
    if (samples !== drawn) { drawn = samples; for (const t of [composer.renderTarget1, composer.renderTarget2]) { t.samples = samples; t.dispose() } }
    sharp.enabled = samples === 0
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); composer.setPixelRatio(dpr); composer.setSize(w, h)
    bloom.enabled = tier < WORST; fresh.clear()
  }

  // ---- Stops
  const stops: Stop[] = ([...o.world.children] as HTMLElement[]).map((el) => ({ el, id: el.id, s: whereIs(el.id), side: SIDE[el.id] ?? 0, w: 0, h: 0, left: 0, top: 0, from: 0, to: 0, over: 0, fit: 1, lift: 0, cam: new THREE.Matrix4(), at: new THREE.Matrix4() }))
  let runOn = 0 // how far the picture runs on below the page, behind an iPhone's browser bar
  let vw = 1, vh = 1, small = false, short = false, page = 0, length = 1
  const probe = new THREE.Object3D(), tmp = new THREE.Vector3(), aim = new THREE.Vector3(), M = new THREE.Matrix4(), P = new THREE.Matrix4(), V = new THREE.Matrix4()
  const baseFov = () => (small ? 60 : 50)
  const look = (from: THREE.Vector3, to: THREE.Vector3) => { M.lookAt(from, to, probe.up); probe.position.copy(from); probe.quaternion.setFromRotationMatrix(M) }
  /** The parked view: the car and the landmark on one side, the screen on the other. */
  function parked(st: Stop) {
    const p = spot(st.s)
    if (st.id === 'top') {
      const back = small ? 9.6 : 7.4, x = small ? -4.2 : -3.6; place(0, x, small ? 2 : 1.5, tmp); tmp.x += Math.sin(p.h) * back; tmp.z -= Math.cos(p.h) * back
      place(0, 0, 0, aim); const dir = aim.clone().sub(tmp).setY(0).normalize(), left = new THREE.Vector3(dir.z, 0, -dir.x)
      aim.addScaledVector(left, small ? 0.2 : short ? 3.2 : 2); aim.y += small ? 4.5 : short ? 2.3 : 2.8; look(tmp, aim)
    } else {
      place(st.s - 9.5, st.side * -4.4, 3.5, tmp); tmp.y = Math.max(tmp.y, p.y + 2.9)
      const a = p.h + st.side * (small ? 0.52 : 0.33 - clamp((st.w / vw - 0.45) / 0.3) * 0.23); aim.set(tmp.x + Math.sin(a) * 10, tmp.y - (small ? 0.2 : 0.35), tmp.z - Math.cos(a) * 10); look(tmp, aim)
    }
    probe.updateMatrix()
    return probe.matrix.clone()
  }
  function measure() {
    vw = Math.max(1, html.clientWidth); vh = Math.max(1, innerHeight)
    small = matchMedia(TALL).matches; short = matchMedia(SHORT).matches
    const phone = CSS.supports('-webkit-touch-callout', 'none') && (small || short), tallest = small ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height)
    runOn = phone ? Math.round(clamp(tallest - vh, 0, 140)) : 0; html.style.setProperty('--under', `${runOn}px`)
    // Leave room for whatever the header and the buttons take up on this screen
    const dash = document.querySelector<HTMLElement>('.dash')!, hud = document.querySelector<HTMLElement>('.hud')!, gap = small || short ? 9 : 14
    const top = dash.offsetHeight + gap, foot = parseFloat(getComputedStyle(hud).bottom || '0'), withHud = Math.max(120, vh - top - hud.offsetHeight - foot - gap), F = vh / 2 / Math.tan((baseFov() * Math.PI) / 360), edge = parseFloat(getComputedStyle(dash).paddingLeft)
    // On phones the home page starts just under the "tap to drive" note, and boxes sit near the top, within easy reach
    const tip = document.querySelector<HTMLElement>('.tip'), under = tip?.offsetHeight ? Math.max(0, tip.offsetTop + tip.offsetHeight + 34 - top) : vh * 0.06
    let y = 0
    stops.forEach((s, i) => {
      s.el.style.width = ''
      let w0 = s.el.offsetWidth, h0 = s.el.offsetHeight; const home = s.id === 'top'
      // On phones the speed and next button slide away at every box, so the box gets that space, less a line for the back link
      const room = (small || short) && !home ? Math.max(120, vh - top - (small ? 58 : 38)) : withHud
      // Computers: scale to fit, so nothing scrolls. Tablets: scale up to fill the width. Phones: full-size text, and long screens scroll.
      const size = (w: number, h: number) => small ? clamp(Math.min((room * (home ? 0.7 : 0.86)) / h, (vw - edge * 2) / w), 1, 1.5)
        : Math.max(short ? 0.84 : 0.6, Math.min(home || short ? 1 : 1.25, room / h, (home || short ? vw - edge * 2 : vw * 0.84) / w))
      s.fit = size(w0, h0)
      // One that's too tall gets wider first, which keeps its text large.
      if (!small && !home && room / h0 < 0.98) {
        const first = w0; let best = w0, most = room / h0
        for (const k of [1.12, 1.25, 1.4, 1.6, 1.8, 2.05]) {
          s.el.style.width = `${Math.round(first * k)}px`; const w = s.el.offsetWidth, h = s.el.offsetHeight, f = Math.min(1.25, room / h, (short ? vw - edge * 2 : vw * 0.84) / w)
          if (f > Math.min(most, 1.25) * 1.015) { most = f; best = Math.round(first * k) }
        }
        s.el.style.width = best === first ? '' : `${best}px`; w0 = s.el.offsetWidth; h0 = s.el.offsetHeight; s.fit = size(w0, h0)
      }
      s.w = w0 * s.fit; s.h = h0 * s.fit
      s.over = Math.max(0, s.h - room); if (s.over < 2) s.over = 0
      s.left = s.side && !small && s.w < vw * 0.9 ? (s.side > 0 ? edge : vw - s.w - edge) : (vw - s.w) / 2
      s.top = top + (s.over ? 0 : home ? (small ? Math.min(under, room - s.h) : (room - s.h) * 0.62) : small ? (room - s.h) * 0.2 : (room - s.h) / 2)
      const next = stops[i + 1]
      s.from = y; s.to = y + s.over + vh * (i === 0 ? 0.06 : 0.2)
      y = s.to + (next ? vh * clamp((next.s - s.s) / 52, 0.64, 1.4) : 0)
      s.cam = parked(s)
      // Tilt the view so the parked car shows in the space under the box, or the landmark over it when there's no space
      const below = vh - s.top - s.h
      s.lift = !small || s.id === 'top' ? 0 : 0.2
      if (s.lift && !s.over && below > vh * 0.13) {
        V.copy(s.cam).invert(); const at = place(s.s, 0, 0, tmp).setY(spot(s.s).y + 0.8).applyMatrix4(V)
        s.lift = clamp(0.5 + (at.y / at.z) * (F / vh) - (vh - below * 0.5) / vh, -0.25, 0.2)
      }
      const k = REACH / F, dy = s.lift * vh
      s.at.copy(s.cam).multiply(M.makeTranslation((s.left - vw / 2) * k, -(s.top - vh / 2 + dy) * k, -REACH)).multiply(P.makeScale(k * s.fit, -k * s.fit, k))
    })
    const end = stops[stops.length - 1]; end.to = end.from + end.over
    length = end.to
    resize()
  }
  function locate(y: number) {
    let i = 0; while (i < stops.length - 1 && y >= stops[i + 1].from) i++
    const s = stops[i], next = stops[i + 1]
    if (y <= s.to || !next) return { i, s: s.s, pan: s.over ? clamp((y - s.from) / Math.max(1, s.to - s.from) * 1.1 - 0.03) * s.over : 0, reading: true }
    return { i, s: s.s + (next.s - s.s) * smooth((y - s.to) / Math.max(1, next.from - s.to)), pan: s.over, reading: false }
  }
  /** The page position for a place on the road. */
  function pageAt(m: number) {
    let i = 0; while (i < stops.length - 1 && m >= stops[i + 1].s) i++
    const s = stops[i], next = stops[i + 1]
    return next ? s.to + unsmooth((m - s.s) / (next.s - s.s)) * (next.from - s.to) : s.from
  }
  const rest = (s: Stop) => s.from + (s.over ? 1 : (s.to - s.from) * 0.35)

  // ---- Driving
  // The page itself never scrolls while driving. `page` is how far along you would have scrolled.
  const jump = (y: number) => { page = clamp(y, 0, length) }
  /** Scrolling by hand. A long box holds at its top and bottom. A finger never drives out of one: that's what its buttons and a tap are for. */
  let grab = 0, wheeled = 0
  const slide = (d: number, finger = true) => {
    const p = locate(page), s = stops[p.i], began = locate(grab), same = began.i === p.i && began.reading
    let to = page + d
    if (s.over && p.reading && finger) to = clamp(to, s.from + 1, s.to - 1)
    else if (s.over && p.reading) {
      if (d < 0 && !(same ? began.pan < 2 : grab < s.from)) to = Math.max(to, s.from + 1)
      if (d > 0 && !(same ? began.pan > s.over - 2 : grab > s.to)) to = Math.min(to, s.to - 1)
    }
    jump(to)
  }
  let y = 0, m = 0, was = 0, v = 0, mph = 0, rush = 0, focus = 1, time = 0, last = 0, frame = 0, dead = false, active = 0
  let lane = 0, laneV = 0, steer = 0, roll = 0, dive = 0, quiet = 0, seen = 0, way = 1, held = false, called = false, gas = 0, hold = 0, cruise = 0
  let swipe: { x: number; y: number; id: number; on: boolean; at: number; tap: boolean; held: number; rest: number } | null = null, fling = 0, press = 0
  let auto: { from: number; to: number; stop: Stop; t: number; d: number; y: number; rolling: number } | null = null
  const keys = new Set<string>(), mouse = { x: 0, y: 0, tx: 0, ty: 0 }
  const pos = new THREE.Vector3(), eye = new THREE.Vector3(), turn = new THREE.Quaternion(), clean = new THREE.Object3D(), carAt = new THREE.Vector3()

  function steerAndPedal(dt: number) {
    // Hold the pedal and the car keeps going, straight past every stop, until you let go.
    const go = (keys.has('go') ? 1 : 0) - (keys.has('back') ? 1 : 0)
    if (go) { if (!gas) auto = null; hold += dt; gas += (go * (21 + Math.min(15, hold * 5)) - gas) * (1 - Math.exp(-dt * 2.6)); m = clamp(m + gas * dt, 0, CONTACT); way = go; if (m <= 0 || m >= CONTACT) gas = 0.001 * go }
    else if (gas) { // pull in at the next stop
      const list = way > 0 ? stops : [...stops].reverse(), s = list.find((q) => (q.s - m) * way > Math.min(9, Math.abs(gas) * 0.3)) ?? list[list.length - 1]
      gas = 0; hold = 0; page = clamp(pageAt(m), 0, length); begin(s)
    }
    cruise += ((go ? 1 : 0) - cruise) * (1 - Math.exp(-dt * 3))
    const want = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0), moving = clamp(Math.abs(v) / 9)
    steer += (want * moving - steer) * (1 - Math.exp(-dt * 7))
    laneV += (steer * 9 - laneV) * (1 - Math.exp(-dt * 5))
    lane += laneV * dt
    if (Math.abs(lane) > 3.7) { lane = Math.sign(lane) * 3.7; laneV *= -0.25 }
    const near = cruise < 0.1 && stops.some((s) => Math.abs(s.s - m) < 12)
    if (!want && (near || moving > 0.2)) lane *= Math.exp(-dt * (near ? 2.6 : 0.35)) // self-driving takes the lane back
  }
  function finish(ms: number) {
    // Stopped between two stops? The car drives the rest of the way itself.
    if (Math.abs(page - seen) > 0.5) { way = page > seen ? 1 : -1; seen = page; quiet = 0 } else quiet += ms / 1000
    if (auto || held || keys.has('go') || keys.has('back') || quiet < 0.3) return
    const p = locate(page)
    if (!p.reading) begin(stops[way > 0 ? Math.min(p.i + 1, stops.length - 1) : p.i])
  }
  function begin(stop: Stop, y = rest(stop)) {
    const far = Math.abs(stop.s - m)
    if (far < 0.5) { jump(y); return }
    const d = clamp(1.05 + far / 28, 1.35, 2.8) + clamp((far - 60) / 210, 0, 3)
    // Already rolling? Keep that speed and brake from it.
    const rolling = Math.abs(v) > 5 && Math.sign(v) === Math.sign(stop.s - m) ? Math.abs(v) : 0
    auto = { from: m, to: stop.s, stop, t: 0, d: rolling ? Math.min(d, (2.7 * far) / rolling) : d, y, rolling }
  }
  function knockOver(world: World, dt: number) {
    const p = spot(m)
    for (const k of world.knocks) {
      if (!k.loose && Math.abs(k.s - m) < 2.9 && Math.abs(k.x - lane) < 1.75 && k.y < 2.6 && Math.abs(v) > 3) {
        k.loose = true; const f = clamp(Math.abs(v) * 1.15 + 5, 10, 70) * Math.sign(v)
        k.v.set(Math.sin(p.h) * f * (0.75 + Math.random() * 0.5), 4 + Math.random() * 7, -Math.cos(p.h) * f * (0.75 + Math.random() * 0.5)); const out = (k.x - lane) * 5 + Math.sign(k.x - lane || 1) * (4 + Math.random() * 6); k.v.x += Math.cos(p.h) * out; k.v.z += Math.sin(p.h) * out
        k.w.set(Math.random() * 14 - 7, Math.random() * 10 - 5, Math.random() * 14 - 7)
        for (const q of world.knocks) if (!q.loose && q.y > k.y && Math.abs(q.s - k.s) < 1 && Math.abs(q.x - k.x) < 1.2) { q.loose = true; q.v.copy(k.v).multiplyScalar(0.55 + Math.random() * 0.3); q.v.y = 3 + Math.random() * 5; q.w.copy(k.w).multiplyScalar(-0.8) }
      }
      if (k.loose) {
        k.v.y -= 20 * dt; k.mesh.position.addScaledVector(k.v, dt); k.mesh.rotateX(k.w.x * dt); k.mesh.rotateY(k.w.y * dt); k.mesh.rotateZ(k.w.z * dt)
        const floor = p.y + 0.55 + (k.s - m) * 0
        if (k.mesh.position.y < floor) { k.mesh.position.y = floor; if (k.v.y < 0) k.v.y *= -0.42; k.v.x *= 0.72; k.v.z *= 0.72; k.w.multiplyScalar(0.7) }
        k.mesh.visible = k.mesh.position.distanceTo(camera.position) > 4
        if (Math.abs(k.s - m) > 75) { k.mesh.visible = true; k.loose = false; k.mesh.position.copy(k.at); k.mesh.quaternion.copy(k.turn) }
      }
    }
  }

  function step(now: number) {
    // Two frames can carry the same timestamp on fast displays, so time always moves a little.
    const ms = last ? clamp(now - last, 1, 500) : 16, dt = clamp(ms / 1000, 0.002, 0.05); last = now; time += dt
    if (!swipe && Math.abs(fling) > 8) { slide(fling * dt); fling *= Math.exp(-dt * 3.4) }
    steerAndPedal(dt); finish(ms)
    let at = locate(y)
    if (auto) {
      auto.t += clamp(ms / 1000, 0.002, 0.2)
      const k = clamp(auto.t / auto.d), n = (auto.rolling * auto.d) / Math.max(1, Math.abs(auto.to - auto.from)), e = auto.rolling ? n * (k ** 3 - 2 * k * k + k) + 3 * k * k - 2 * k ** 3 : k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2
      m = auto.from + (auto.to - auto.from) * e
      y = pageAt(clamp(m, 0, CONTACT)); jump(y); seen = page; quiet = 0; at = { ...locate(y), s: m, reading: false }
      if (k === 1) { y = auto.y; jump(y); seen = page; auto = null; at = locate(y) }
    } else if (gas) {
      y = pageAt(m); jump(y); seen = page; quiet = 0; at = { ...locate(y), s: m, reading: false }
    } else {
      y += (page - y) * (1 - Math.exp(-dt * 8)); if (Math.abs(page - y) < 0.3) y = page
      at = locate(y); m = at.s
    }
    still = Math.abs(m - was) < 0.002
    const speed = clamp((m - was) / dt, -400, 400), dv = speed - v; was = m
    v += dv * (1 - Math.exp(-dt * 12))
    rush += (clamp((Math.abs(v) - 9) / 50) - rush) * (1 - Math.exp(-dt * 5)); mph += (Math.min(188, Math.abs(v) * 2.237) - mph) * (1 - Math.exp(-dt * 8))
    focus += ((at.reading ? 1 : 0) - focus) * (1 - Math.exp(-dt * (at.reading ? 7 : 14)))
    mouse.x += (mouse.tx - mouse.x) * (1 - Math.exp(-dt * 4)); mouse.y += (mouse.ty - mouse.y) * (1 - Math.exp(-dt * 4))

    // Heading for the projects already? Tell the Stratus demo to get ready.
    if (!called && m > PROJECT[0][0] - 90) { called = true; dispatchEvent(new Event('built')) }

    // Car
    const p = spot(m), yaw = Math.atan2(laneV, Math.max(9, Math.abs(v)))
    place(m, lane, 0, carAt); car.group.position.copy(carAt); car.group.rotation.set(p.pitch, -(p.h + yaw * 0.9), 0, 'YXZ')
    roll += (clamp(p.bend * v * 0.35 + laneV * 0.011, -0.1, 0.1) - roll) * (1 - Math.exp(-dt * 6)); dive += (clamp(dv * 0.012, -0.05, 0.05) - dive) * (1 - Math.exp(-dt * 7))
    car.tilt.rotation.set(roll, 0, dive); car.tilt.position.y = Math.sin(time * 21) * 0.006 * clamp(Math.abs(v) / 20)
    for (const q of car.wheels) { q.roll.rotation.z -= (v * dt) / 0.37; if (q.front) q.turn.rotation.y = -clamp(p.bend * 9 + yaw * 1.6 + steer * 0.25, -0.5, 0.5) }
    car.spin.rotation.y = time * 11
    streaks.position.copy(carAt); streaks.rotation.y = -p.h; (streaks.material as THREE.ShaderMaterial).uniforms.go.value = m; (streaks.material as THREE.ShaderMaterial).uniforms.rush.value = rush; streaks.visible = rush > 0.02

    // Camera: behind the car, easing over to the parked view near a stop
    const show = auto ? auto.stop : null
    place(m - 7.9, lane * 0.7, 3.25, pos); pos.y = Math.max(pos.y, carAt.y + 2.3 + p.pitch * -3); place(m + 10, lane * 0.45, 1.3, aim); look(pos, aim); eye.copy(pos); turn.copy(probe.quaternion)
    let pull = 0, lift = 0
    for (const s of stops) {
      if (show && s !== show && Math.abs(auto!.from - s.s) > 1) continue
      const d = m - s.s, k = smooth(1 - (d < 0 ? -d / 19 : d / (s.s === 0 ? 22 : 13))) * (s.s === 0 ? 1 : 1 - cruise * 0.72)
      if (k <= 0) continue
      s.cam.decompose(tmp, probe.quaternion, probe.scale)
      if (s.s === 0) { // swing round the car from its nose to its tail
        const off = tmp.clone().sub(place(0)), a0 = Math.atan2(off.x, off.z), b = pos.clone().sub(carAt), a1 = Math.atan2(b.x, b.z); let da = a0 - a1; if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2
        const r = THREE.MathUtils.lerp(Math.hypot(b.x, b.z), Math.hypot(off.x, off.z), k), a = a1 + da * k; eye.set(carAt.x + Math.sin(a) * r, THREE.MathUtils.lerp(pos.y, tmp.y, k), carAt.z + Math.cos(a) * r)
        const f = new THREE.Vector3(0, 0, -1).applyQuaternion(probe.quaternion).multiplyScalar(8).add(tmp), to = aim.clone().lerp(carAt.clone().setY(carAt.y + 1), Math.min(1, k * 2)).lerp(f, clamp(k * 2 - 1)); look(eye, to); if (k > 0.999) s.cam.decompose(eye, probe.quaternion, probe.scale); turn.copy(probe.quaternion)
      } else { eye.lerp(tmp, k); turn.slerp(probe.quaternion, k); if (k > pull) { pull = k; lift = s.lift } }
    }
    camera.fov = baseFov() + rush * 17; camera.aspect = vw / vh
    if (Math.abs(pull * lift) > 0.001) camera.setViewOffset(vw, vh, 0, pull * lift * vh, vw, vh); else { if (camera.view) camera.clearViewOffset(); camera.updateProjectionMatrix() }
    clean.position.copy(eye); clean.quaternion.copy(turn); clean.updateMatrix(); V.copy(clean.matrix).invert(); P.multiplyMatrices(camera.projectionMatrix, V)
    if (runOn) { const off = pull * lift * vh; camera.setViewOffset(vw, vh, 0, off, vw, vh + runOn) } // boxes are placed by the page, the picture runs on below it
    // The view follows the mouse a little. Screens don't, so they stay easy to read.
    camera.position.copy(eye); camera.quaternion.copy(turn); camera.rotateY(-mouse.x * (0.1 - focus * 0.065)); camera.rotateX(-mouse.y * (0.05 - focus * 0.025)); if (!at.reading && rush > 0.1) camera.position.y += Math.sin(time * 37) * 0.018 * rush
    camera.updateMatrixWorld()

    // Which world are we in, and how far has the next gate opened?
    cur = 0
    for (const g of gates) { const d = m - g.s; if (d > 40 || (d > -40 && tmp.copy(camera.position).sub(g.p).dot(g.fwd) > -0.7)) cur++ }
    const g = gates[cur]
    opening = g ? smooth((62 - (g.s - m)) / 34) : 0
    const world = need(cur); world.update(time, dt, m)
    const lit = (q: World) => { place(m + 14, 0, 0, tmp); q.sun.target.position.copy(tmp); q.sun.position.copy(tmp).add(q.sun.userData.dir); q.lamp.position.copy(carAt).add(tmp.set(Math.sin(p.h) * 2, 1, -Math.cos(p.h) * 2)); place(m + 22, lane, 0, q.lamp.target.position); q.fill.position.copy(camera.position).lerp(carAt, 0.35); q.fill.position.y += 2.6 }
    lit(world); knockOver(world, dt)
    if (g) {
      if (!g.g.parent) world.scene.add(g.g)
      g.iris.scale.setScalar(Math.max(0.01, 8.1 * opening)); (g.sparks.material as THREE.ShaderMaterial).uniforms.t.value = time; (g.sparks.material as THREE.ShaderMaterial).uniforms.open.value = opening
      if (opening > 0.001) { const next = need(cur + 1); next.update(time, dt, m); lit(next) }
    }
    if (car.beam) (car.beam.material as THREE.ShaderMaterial).uniforms.power.value = world.night * smooth(m / 20)
    bloom.strength = world.bloom + rush * 0.25
    composer.render(dt)
    screens(at)
    if (lite && at.reading && !auto && !gas && focus > 0.97 && blended !== at.i) { blended = at.i; blend() }
    o.onStatus({ s: m, index: active, mph, busy: (small || short) && at.reading && at.i > 0, parked: at.reading && !auto && !gas && Math.abs(v) < 1, world: cur })
    // Falling behind? Draw a little less. One bad moment doesn't count, unless it's very bad.
    if (!locked && !calm && 'built' in html.dataset && last) {
      spent += ms; frames++; if (ms > 25) slow++
      if (frames === 30 || spent > 1500) {
        const each = spent / frames, bad = each > 19 || slow > frames * 0.2; spent = frames = slow = 0
        strikes = bad ? strikes + 1 : 0
        if (bad && (strikes > 1 || each > 32)) {
          if (tier < WORST) lower(each > 75 ? 3 : each > 38 ? 2 : 1); else if (each > 260) throw new Error('Too slow for 3D here')
        }
      }
    }
  }
  function lower(by: number) {
    tier = Math.min(WORST, tier + by); strikes = 0; resize(); composer.render(0.016) // changing size clears the picture, so draw it again before anyone sees
    try { sessionStorage.setItem('level', String(tier)) } catch { /* private window */ }
  }
  /** Times a few frames before anyone is looking, to begin at a level this device can keep up with. */
  function tryOut() {
    if (locked || kept() >= 0) return
    const gl = renderer.getContext(), px = new Uint8Array(4), time = () => { let best = 1e9; for (let k = 0; k < 3; k++) { const t = performance.now(); composer.render(0.016); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); best = Math.min(best, performance.now() - t) } return best }
    const each = time(); if (each > 11) lower(each > 60 ? 5 : each > 34 ? 4 : each > 22 ? 3 : each > 15 ? 2 : 1)
  }

  /** Colours the browser's own bars like the picture: the page behind them takes the road's colour, the theme the sky's. */
  let blended = -1
  function blend() {
    const c = bars[places.find((q) => q.id === stops[blended].id)?.path || 'home']; if (!c) return
    document.body.style.backgroundColor = html.style.backgroundColor = c[0]
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', c[1])
  }

  const E = new THREE.Matrix4(), S = new THREE.Matrix4()
  function screens(at: ReturnType<typeof locate>) {
    let best = 1e9
    stops.forEach((s, i) => {
      const d = s.s - m, st = s.el.style, near = Math.abs(d)
      if (near < best) { best = near; active = i }
      const seen = auto && s !== auto.stop && Math.abs(auto.from - s.s) > 1 ? 0 : d > 0 ? smooth((35 - d) / 13) : 1 - smooth((-d - (s.s === 0 ? 0.6 : 2)) / 7)
      const pan = i === at.i && at.reading ? at.pan : d > 0 ? 0 : s.over
      if (seen <= 0.01) { if (st.opacity !== '0') { st.opacity = '0'; st.transform = 'translate(-300vw, 0)'; st.pointerEvents = 'none'; s.el.removeAttribute('data-on'); s.el.removeAttribute('data-still') } return }
      const flat = at.reading && i === at.i && focus > 0.985
      s.el.toggleAttribute('data-still', flat && s.fit !== 1) // drawn afresh once, at its final size, instead of on every frame of the way in
      if (flat) st.transform = `translate(${Math.round(s.left)}px, ${Math.round(s.top - pan)}px)${s.fit === 1 ? '' : ` scale(${s.fit.toFixed(4)})`}`
      else {
        // Page pixels → the screen's place in the world → this camera → page pixels
        E.makeTranslation(0, -pan / s.fit, 0); S.set(vw / 2, 0, 0, vw / 2, 0, -vh / 2, 0, vh / 2, 0, 0, 1, 0, 0, 0, 0, 1)
        const e = S.multiply(P).multiply(s.at).multiply(E).elements
        st.transform = `matrix3d(${e.map((n) => n.toFixed(9)).join(',')})`
      }
      s.el.toggleAttribute('data-long', s.over > 0)
      if (s.over) st.setProperty('--pan', `${(pan / s.fit).toFixed(1)}px`) // how far down a long box you are
      st.opacity = seen.toFixed(3); st.zIndex = String(500 - i); st.pointerEvents = near < 1 ? 'auto' : 'none'
      s.el.toggleAttribute('data-on', near < 2)
    })
  }

  // ---- Input
  const on: [EventTarget, string, (e: any) => void, AddEventListenerOptions?][] = []
  const listen = (t: EventTarget, n: string, f: (e: any) => void, x?: AddEventListenerOptions) => { t.addEventListener(n, f, x); on.push([t, n, f, x]) }
  const go = (id: string, now = false, within = 0) => {
    const s = stops.find((q) => q.id === id); if (!s) return false
    const to = s.over && within ? s.from + Math.min(within, s.over) / 1.1 : rest(s)
    if (now) { auto = null; jump(to); y = to; m = was = s.s; seen = page } else begin(s, to)
    return true
  }
  const free = () => { if (auto) { auto = null; seen = page } quiet = 0; fling = 0 }
  const dialog = () => !!document.querySelector('dialog[open]')
  /** One step on: further down a box that's taller than the screen, or else to the next stop. */
  function onward(d: 1 | -1) {
    const p = locate(page), s = stops[p.i], to = page + d * vh * 0.62
    if (s.over && (d > 0 ? p.pan < s.over - 4 : p.pan > 4) && p.reading) jump(clamp(to, s.from + 1, s.to - 1)); else begin(stops[clamp(p.i + (d > 0 ? 1 : p.reading ? -1 : 0), 0, stops.length - 1)])
  }
  const typing = (e: Event) => dialog() || (e.target as HTMLElement).closest?.('input, textarea, select')
  const typingNow = () => /INPUT|TEXTAREA/.test(document.activeElement?.tagName ?? '')
  const KEY: Record<string, string> = { ArrowUp: 'go', w: 'go', W: 'go', ArrowDown: 'back', s: 'back', S: 'back', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' }
  const scrolls = (t: EventTarget | null) => { const a = (t as HTMLElement).closest?.('textarea'); return !!a && a.scrollHeight > a.clientHeight + 2 }
  listen(window, 'wheel', (e: WheelEvent) => { if (e.ctrlKey || dialog() || scrolls(e.target)) return; e.preventDefault(); free(); const now = performance.now(); if (now - wheeled > 260) grab = page; wheeled = now; slide(e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? vh : 1), false) }, { passive: false })
  // On a touch screen the whole screen is the pedal: tap for the next stop, hold to keep going, swipe to move by hand.
  const busyWith = (t: EventTarget | null) => !!(t as HTMLElement).closest?.('a, button, input, textarea, label, .bench, .sheet, .dash, .hud')
  // Rows that lead to another stop still work as links on a tap, but holding one drives like anywhere else.
  const row = (t: EventTarget | null) => !!(t as HTMLElement).closest?.('.stop a[href^="/"]:not(.back)')
  const lift = () => { clearTimeout(press); keys.delete('go') }
  listen(window, 'touchstart', (e: TouchEvent) => {
    lift()
    if (dialog() || (e.target as HTMLElement).closest?.('.hud') || scrolls(e.target) || e.touches.length > 1) { swipe = null; return }
    const t = e.touches[0], coasting = Math.abs(fling) > 8, still = !busyWith(e.target); free(); held = true; grab = page
    const p = locate(page), long = p.reading && stops[p.i].over > 0 // resting a finger on a long box is reading, not driving
    swipe = { x: t.clientX, y: t.clientY, id: t.identifier, on: false, at: performance.now(), tap: still && !coasting, held: 0, rest: long && !(e.target as HTMLElement).closest?.('input, textarea, label, button, .onward, .back') ? e.timeStamp : 0 }
    if (!long && (still || row(e.target))) press = window.setTimeout(() => { if (swipe && !swipe.on) { swipe.tap = false; swipe.held = performance.now(); keys.add('go') } }, 230)
  }, { passive: true })
  listen(window, 'touchmove', (e: TouchEvent) => {
    if (!swipe || e.touches.length > 1) return
    const t = e.touches[0], dx = t.clientX - swipe.x, dy = t.clientY - swipe.y
    if (keys.has('go')) {
      if (performance.now() - swipe.held > 350 || Math.hypot(dx, dy) < 14) { if (e.cancelable) e.preventDefault(); return }
      keys.delete('go'); gas = hold = 0; jump(grab) // it only looked like a hold: the finger is swiping
    }
    if (!swipe.on) {
      if (Math.hypot(dx, dy) < 10) return
      clearTimeout(press); swipe.tap = false
      if (Math.abs(dx) > Math.abs(dy)) { swipe = null; return } // sideways belongs to the demos
      swipe.on = true; (e.target as HTMLElement).dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: 1 }))
    }
    if (e.cancelable) e.preventDefault()
    const now = performance.now(), dt = Math.max(0.004, (now - swipe.at) / 1000); fling += (-dy * 1.25 / dt - fling) * 0.35
    slide(-dy * 1.25); swipe.x = t.clientX; swipe.y = t.clientY; swipe.at = now
  }, { passive: false })
  const drop = (e: TouchEvent) => {
    const rested = !!swipe?.rest && e.timeStamp - swipe.rest > 400, drove = keys.has('go'), tapped = e.type === 'touchend' && swipe?.tap && !drove && !rested; lift()
    if ((drove || rested) && e.cancelable) e.preventDefault() // letting go of the pedal is not a click
    if (swipe && performance.now() - swipe.at > 90) fling = 0
    fling = clamp(fling, -2600, 2600); swipe = null; held = false; quiet = 0
    if (tapped) onward(1)
  }
  listen(window, 'touchend', drop, { passive: false }); listen(window, 'touchcancel', drop)
  listen(window, 'contextmenu', (e: MouseEvent) => { if (swipe && (keys.has('go') || !busyWith(e.target) || row(e.target))) e.preventDefault() })
  listen(window, 'keydown', (e: KeyboardEvent) => {
    if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return
    const k = KEY[e.key]
    if (k) { e.preventDefault(); if (!e.repeat) { if (k === 'go' || k === 'back') free(); keys.add(k) } } else if (e.key === 'Home') begin(stops[0]); else if (e.key === 'End') begin(stops[stops.length - 1])
    else if (e.key === 'PageDown' || e.key === 'PageUp' || (e.key === ' ' && !(e.target as HTMLElement).closest('a, button'))) {
      e.preventDefault(); free(); onward(e.key === 'PageUp' || e.shiftKey ? -1 : 1)
    }
  })
  listen(window, 'keyup', (e: KeyboardEvent) => { const k = KEY[e.key]; if (k) { keys.delete(k); quiet = 0 } })
  listen(window, 'blur', () => keys.clear())
  // The page itself stays put. Links to a section can nudge it, and an iPhone moves it up for its keyboard: put it back.
  const settle = () => { if (!dead && !typingNow() && (scrollX || scrollY)) scrollTo(0, 0) }
  listen(window, 'scroll', settle); listen(window, 'focusout', () => { setTimeout(settle, 60) })
  listen(window, 'pointermove', (e: PointerEvent) => { if (e.pointerType === 'mouse') { mouse.tx = (e.clientX / vw) * 2 - 1; mouse.ty = (e.clientY / vh) * 2 - 1 } }, { passive: true })
  // Tabbing to something on a screen up ahead drives there first
  listen(o.world, 'focusin', (e: FocusEvent) => {
    const el = e.target as HTMLElement, s = stops.find((q) => q.el.contains(el)); if (!s || !el.matches(':focus-visible')) return
    const r = el.getBoundingClientRect(); if (stops[active] === s && r.top > 60 && r.bottom < vh - 20) return
    let n: HTMLElement | null = el, inside = 0; while (n && n !== s.el) { inside += n.offsetTop; n = n.offsetParent as HTMLElement | null }
    go(s.id, true, Math.max(1, inside - vh * 0.35))
  })
  let width = innerWidth
  function keep() {
    const s = stops[active], part = clamp((page - s.from) / Math.max(1, s.to - s.from)), parkedHere = page >= s.from - 1 && page <= s.to + 1, m0 = m
    measure(); const to = parkedHere ? s.from + part * (s.to - s.from) : pageAt(m0); jump(to); y = page; seen = page
  }
  // A phone's keyboard and address bar change only the height. Ignore those.
  listen(window, 'resize', () => { if (matchMedia('(hover: none)').matches && innerWidth === width && /INPUT|TEXTAREA/.test(document.activeElement?.tagName ?? '')) return; width = innerWidth; keep() })
  const fit = new ResizeObserver(() => { if (stops.some((s) => Math.abs(s.h - s.el.offsetHeight * s.fit) > 3 || Math.abs(s.w - s.el.offsetWidth * s.fit) > 3)) keep() })

  function close() {
    if (dead) return; dead = true; cancelAnimationFrame(frame); fit.disconnect(); on.forEach(([t, n, f, x]) => t.removeEventListener(n, f, x))
    stops.forEach((s) => { s.el.removeAttribute('style'); s.el.removeAttribute('data-on') }); html.classList.remove('drive'); document.body.style.backgroundColor = html.style.backgroundColor = ''; stops[active]?.el.scrollIntoView(); renderer.dispose(); composer.dispose()
  }
  const fail = (e?: unknown) => { if (dead) return; if (e) console.error(e); close(); o.onFail() }
  listen(o.canvas, 'webglcontextlost', () => fail('The graphics context was lost'))
  /** Parked at a box on a phone, or behind a popup or the Stratus demo, half the frames are plenty. It keeps the device cool, and a hot phone is a slow one. */
  let calm = false
  const loop = (now: number) => {
    if (dead) return
    frame = requestAnimationFrame(loop)
    const parkedUp = still && focus > 0.99 && !auto && !gas && !swipe && !keys.size && Math.abs(page - y) < 0.3 && Math.abs(fling) < 8
    calm = parkedUp && (dialog() || ((small || short) && active > 0) || stops[active].id === 'stratus')
    // Fast displays ask for up to 240 frames a second. A steady 60 or so looks smoother than a struggling 120.
    if (last && now - last < (calm ? 30 : 10.5)) return
    try { step(now) } catch (e) { cancelAnimationFrame(frame); fail(e) }
  }

  // The page stays an ordinary page until a real picture has been drawn.
  try {
    scrollTo(0, 0); html.classList.add('drive'); measure(); if (!go(stopAt(location)?.id ?? 'top', true)) jump(0)
    step(performance.now())
    const gl = renderer.getContext(), px = new Uint8Array(4 * 64), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight; let light = 0
    for (let k = 1; k < 10; k++) { gl.readPixels(Math.floor(W / 2) - 32, Math.floor((H * k) / 10), 64, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); light = Math.max(light, ...px.filter((_, n) => n % 4 !== 3)) }
    if (light < 12) throw new Error('The scene drew nothing')
    tryOut()
  } catch (e) { fail(e); return null }
  stops.forEach((s) => fit.observe(s.el))
  listen(document, 'visibilitychange', () => { cancelAnimationFrame(frame); last = 0; if (!document.hidden && !dead) frame = requestAnimationFrame(loop) })
  o.onReady(); frame = requestAnimationFrame(loop)
  // Draw each new world once, tiny and unseen, so the first real look at it doesn't stutter
  const speck = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }), warm = (q: World) => {
    const back: THREE.Object3D[] = [], hidden: THREE.Object3D[] = []; q.scene.traverse((x) => { if (x.frustumCulled) { x.frustumCulled = false; back.push(x) } if (!x.visible) { x.visible = true; hidden.push(x) } })
    renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(speck); renderer.render(q.scene, camera); renderer.setRenderTarget(null); back.forEach((x) => { x.frustumCulled = true }); hidden.forEach((x) => { x.visible = false })
  }
  // Build the worlds ahead while the car is parked, where a short pause can't be seen
  void (async () => { for (let i = 1; i < 6; i++) { let waited = 0; do await new Promise((r) => setTimeout(r, 160)); while (!dead && (!still || auto || gas || swipe) && worlds.length > cur + 1 && (waited += 160) < 5000); if (dead) return; try { const q = need(i); await renderer.compileAsync(q.scene, camera); warm(q) } catch (e) { return fail(e) } } html.dataset.built = ''; dispatchEvent(new Event('built')) })()

  return { go, next: () => { const s = stops[Math.min(stops.length - 1, active + 1)]; begin(s) }, close }
}
