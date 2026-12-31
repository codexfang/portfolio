import * as THREE from 'three'
import { roles } from '../data/experience'
import { skills } from '../data/skills'
import { Batch, GLASS, GRID, METAL, PULSE, WINDOWS, lettering, rand, type Uniforms } from './kit'
import { CONTACT, GATES, PROJECT, STOP, frame, place, spot } from './route'
import { bake, makeCar } from './car'

export type Knock = { mesh: THREE.Object3D; s: number; x: number; y: number; at: THREE.Vector3; turn: THREE.Quaternion; v: THREE.Vector3; w: THREE.Vector3; loose: boolean }
export type World = {
  scene: THREE.Scene; sky: THREE.Mesh; sun: THREE.DirectionalLight; lamp: THREE.SpotLight; fill: THREE.PointLight; u: Uniforms; color: THREE.Color; night: number; bloom: number
  knocks: Knock[]; update: (t: number, dt: number, car: number) => void
}
type Look = {
  top: string; mid?: string; horizon: string; fog: [number, number]; hemi: [string, string, number]; sun: [string, number, number, number, number]; disc?: number; stars?: number; clouds?: number
  scan: string; window: string; road: string; line: string; lit: number; dark: boolean; stay?: number; night: number; bloom: number; accent: string
}

/** Which of the looks below each world on the road uses. */
const ORDER = [0, 2, 3, 4, 1, 5]
const LOOKS: Look[] = [
  // The laser-scanned city
  { top: '#04050d', horizon: '#141a44', fog: [50, 210], hemi: ['#5a6cc8', '#0a0c18', 1.1], sun: ['#8ea2ff', 1.2, -0.5, 1, 0.3], stars: 1, scan: '#3df58b', window: '#69e6ff', road: '#0b0d1a', line: '#3df58b', lit: 0.1, dark: true, stay: 1, night: 1, bloom: 0.34, accent: '#3df58b' },
  // The circuit board
  { top: '#01140f', horizon: '#12805a', fog: [60, 200], hemi: ['#a6ffdc', '#0a3a2a', 1.5], sun: ['#fff0c0', 2.2, 0.5, 1, 0.5], scan: '#ffe14d', window: '#ffe14d', road: '#04231a', line: '#ffe14d', lit: 0.4, dark: true, night: 0.7, bloom: 0.26, accent: '#ffe14d' },
  // The city of organizations, at dusk
  { top: '#2b1a78', mid: '#a04fd0', horizon: '#ff9ac6', fog: [80, 260], hemi: ['#c9a8ff', '#5a3a80', 1.7], sun: ['#ffc2dd', 3, -0.75, 0.55, 0.35], disc: 1, stars: 0.35, scan: '#ffffff', window: '#fff0b0', road: '#2c2250', line: '#ffffff', lit: 0.55, dark: false, night: 0.4, bloom: 0.16, accent: '#ff7ac0' },
  // Inside a blueprint
  { top: '#0722b8', horizon: '#3f7bff', fog: [70, 230], hemi: ['#ffffff', '#2a5cff', 1.9], sun: ['#ffffff', 1.6, 0.4, 1, 0.5], scan: '#ffffff', window: '#ffffff', road: '#0b2fcc', line: '#ffffff', lit: 0.5, dark: true, night: 0.2, bloom: 0.22, accent: '#ffffff' },
  // The robot factory
  { top: '#b9c9c5', horizon: '#d5e0dd', fog: [70, 210], hemi: ['#ffffff', '#b4c2be', 0.85], sun: ['#ffffff', 1.7, -0.4, 1, 0.45], scan: '#9be800', window: '#dfffff', road: '#2a2f33', line: '#c6ff1a', lit: 0.5, dark: false, night: 0, bloom: 0.05, accent: '#c6ff1a' },
  // Above the clouds
  { top: '#2f7be8', mid: '#9cc8ff', horizon: '#ffe6ee', fog: [120, 420], hemi: ['#d8e8ff', '#ff9fc6', 1], sun: ['#fff0d8', 2.1, 0.25, 0.42, -1], disc: 1.4, clouds: 1, scan: '#ffffff', window: '#ffffff', road: '#3b4a86', line: '#ffffff', lit: 0.5, dark: false, night: 0.05, bloom: 0.1, accent: '#5aa2ff' },
]
export const accents = ORDER.map((i) => LOOKS[i].accent)
const span = (i: number) => [i === 0 ? -90 : GATES[i - 1], i === 5 ? CONTACT + 44 : GATES[i]] as const
/** The side of the road each stop's landmark stands on. Its screen is on the other. */
export const SIDE: Record<string, number> = { about: 1, skills: 1, experience: 1, alterect: 1, stratus: 1, contact: 1, 'alterect-build': 1, 'stratus-build': 1, ...Object.fromEntries(roles.map((r, i) => [r.slug, i % 2 ? 1 : -1])) }

function makeSky(l: Look) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(l.top) }, mid: { value: new THREE.Color(l.mid ?? l.top).lerp(new THREE.Color(l.horizon), l.mid ? 0 : 0.35) }, low: { value: new THREE.Color(l.horizon) }, sun: { value: new THREE.Vector3(l.sun[2], l.sun[3] * (l.disc ? 0.42 : 1), l.sun[4]).normalize() }, disc: { value: l.disc ?? 0 }, stars: { value: l.stars ?? 0 }, sunColor: { value: new THREE.Color(l.sun[0]) } },
    vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 top, mid, low, sun, sunColor; uniform float disc, stars;
      float h(vec3 p) { return fract(sin(dot(p, vec3(12.98, 78.23, 37.7))) * 43758.5); }
      void main() { vec3 n = normalize(d); float y = max(n.y, 0.);
        vec3 c = mix(mix(low, mid, smoothstep(0., .28, y)), top, smoothstep(.18, .75, y));
        float a = max(dot(n, sun), 0.); c += sunColor * disc * (smoothstep(.9985, .9992, a) * 3. + pow(a, 60.) * .5 + pow(a, 8.) * .18);
        vec3 g = floor(n * 190.); c += stars * step(.9975, h(g)) * smoothstep(.05, .4, y) * h(g + 7.) * 1.6;
        gl_FragColor = vec4(c, 1.); }`,
  })
  const m = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), mat)
  m.frustumCulled = false; m.renderOrder = -10
  return m
}

export function makeWorld(turn: number, renderer: THREE.WebGLRenderer, lite: boolean, dpr: { value: number }): World {
  const i = ORDER[turn], l = LOOKS[i], [from, to] = span(turn), scene = new THREE.Scene()
  const u: Uniforms = {
    uFront: { value: 0 }, uCar: { value: 0 }, uTime: { value: 0 }, uScan: { value: new THREE.Color(l.scan) }, uWindow: { value: new THREE.Color(l.window).multiplyScalar(1.5) },
    uRoad: { value: new THREE.Color(l.road) }, uLine: { value: new THREE.Color(l.line) }, uLit: { value: l.lit },
  }
  scene.fog = new THREE.Fog(l.horizon, ...l.fog)
  const sky = makeSky(l)
  const pm = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene()
  envScene.add(sky); scene.environment = pm.fromScene(envScene, 0, 1, 1000).texture; scene.environmentIntensity = 0.55; pm.dispose()
  scene.add(sky, new THREE.HemisphereLight(...l.hemi))
  const sun = new THREE.DirectionalLight(l.sun[0], l.sun[1])
  sun.userData.dir = new THREE.Vector3(l.sun[2], l.sun[3], l.sun[4]).normalize().multiplyScalar(70)
  sun.castShadow = true; sun.shadow.mapSize.setScalar(lite ? 1024 : 1536); sun.shadow.normalBias = 0.06; sun.shadow.bias = -0.0004
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 170 })
  const lamp = new THREE.SpotLight('#dff6ff', l.night * 90, 60, 0.5, 0.7, 1.6)
  // Bright worlds don't need the headlamps, and every light costs time on every pixel.
  const fill = new THREE.PointLight('#eaf2ff', 4 + l.night * 12, 16, 1.6)
  scene.add(sun, sun.target)
  if (l.night > 0.3) scene.add(lamp, lamp.target, fill)

  const B = new Batch(from), knocks: Knock[] = [], live: ((t: number, dt: number, car: number) => void)[] = []
  /** Anything that moves, or is lettering, appears with the building it belongs to. */
  const attach = (o: THREE.Object3D, at: THREE.Matrix4, s: number, x: number, y: number, z: number, turn = 0) => {
    const g = new THREE.Group(); g.applyMatrix4(at); o.position.set(x, y, z); o.rotation.y += turn; g.add(o); scene.add(g)
    live.push((_t, _d, car) => { const k = THREE.MathUtils.clamp((car + 58 - s) / 14, 0, 1); g.visible = k > 0 && car - s < 45; if (!g.visible) return; g.scale.setScalar(Math.max(0.001, 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2)) })
    return o
  }
  const knock = (mesh: THREE.Object3D, s: number, x: number, y: number, turn = 0) => {
    const at = place(s, x, y); mesh.position.copy(at); mesh.rotation.y = -spot(s).h + turn
    mesh.traverse((o) => { o.castShadow = true }); scene.add(mesh)
    knocks.push({ mesh, s, x, y, at, turn: mesh.quaternion.clone(), v: new THREE.Vector3(), w: new THREE.Vector3(), loose: false })
  }
  const cone = () => {
    const g = new THREE.Group(), o = new THREE.MeshStandardMaterial({ color: '#ff4f9a', roughness: 0.6 }), w = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.4 })
    const a = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.8, 16), o), b = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.165, 0.16, 16), w), c = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.62), o)
    a.position.y = 0.4; b.position.y = 0.44; c.position.y = 0.03; g.add(a, b, c)
    return g
  }
  /** Where a stop's landmark stands, and a frame that faces the parked car. */
  const landmark = (id: string, s: number, right = 20, on = 23) => { const face = place(s - 8, SIDE[id] * -4), at = frame(s + on, SIDE[id] * right, face); B.move(s + on, at); return { at, s: s + on } }
  /** Buildings either side, leaving room for landmarks. */
  const blocks = (a: number, b: number, free: [number, number][], colors: string[], o: { near: [number, number]; far: [number, number]; mode?: number }) => {
    for (let s = a; s < b; s += 13.5) for (const side of [-1, 1]) {
      const clear = free.some(([at, sd]) => sd === side && s > at - 34 && s < at + 17), pick = () => colors[Math.floor(rand(0, colors.length))]
      if (!clear) { const h = rand(...o.near), w = rand(9, 12); B.move(s, frame(s, side * rand(19, 21))).box(0, -3, 0, w, h + 3, rand(9, 13), pick(), { mode: o.mode ?? WINDOWS }).box(0, h, 0, w * 0.55, rand(0.6, 2), 4, pick()) }
      const h = rand(...o.far); B.move(s + rand(0, 6), frame(s, side * rand(38, 62))).box(0, -6, 0, rand(12, 17), h + 6, rand(11, 15), pick(), { mode: o.mode ?? WINDOWS })
    }
  }
  const wave = (s: number, x: number) => Math.max(0, Math.abs(x) - 16) * 0.09 * (1.2 + Math.sin(s * 0.06 + x * 0.05) + 0.6 * Math.sin(s * 0.021 - x * 0.09))

  if (i === 0) {
    B.ground(from, to + 70, () => '#0c0e1d', () => 0).road(from, to + 70)
    const L = landmark('about', STOP.about)
    // A bell tower, for the campus
    B.box(0, 0, 0, 14, 0.7, 12, '#c9cfec').box(0, 0.7, 0, 5.2, 21, 5.2, '#aeb6df').box(0, 21.7, 0, 5.8, 0.6, 5.8, '#e3e7ff')
    for (const x of [-2, 2]) for (const z of [-2, 2]) B.box(x, 22.3, z, 0.9, 3.8, 0.9, '#e3e7ff')
    B.box(0, 22.4, 0, 2.6, 2.6, 2.6, '#ffe9a0', { glow: 0.8 }).box(0, 26.1, 0, 5.8, 0.5, 5.8, '#e3e7ff').add(new THREE.ConeGeometry(3.7, 5.4, 4), 0, 29.3, 0, '#8d97cf', { rot: [0, Math.PI / 4, 0], flat: true })
    for (const x of [-1.3, 0, 1.3]) B.box(x, 3, 2.62, 0.5, 15, 0.1, '#5662a8')
    B.tube(0, 17.2, 2.4, 1.25, 1.25, 0.5, '#ffffff', { glow: 0.7, rot: [Math.PI / 2, 0, 0] }, 28)
    for (let k = 0; k < 9; k++) B.tree(-11 + k * 2.8, 5 + (k % 2) * 2.4, rand(3.4, 5), '#2c6f77', '#30324c')
    blocks(from, to - 6, [[L.s, SIDE.about]], ['#0b0e22', '#0e1230', '#090c1c', '#10153a'], { near: [8, 22], far: [18, 46] })
    for (let s = -20; s < to - 10; s += 16) for (const x of [-7.4, 7.4]) { B.move(s, frame(s, x)); B.tube(0, 0, 0, 0.07, 0.1, 5.4, '#3a4070', {}, 8).box(-Math.sign(x) * 0.9 * -1, 5.3, 0, 1.9, 0.12, 0.3, '#3a4070').box(Math.sign(x) * 1.2, 5.2, 0, 1, 0.08, 0.24, '#bff6ff', { glow: 1 }) }
  }

  if (i === 1) {
    const board = (s: number, x: number) => (Math.sin(s * 0.5) * Math.sin(x * 0.4) > 0.55 ? '#0d6a4a' : '#0a5a3e')
    B.ground(from - 40, to + 70, board, () => 0).road(from - 40, to + 70)
    // Copper traces with signals running along them
    for (let k = 0; k < 130; k++) {
      const s = rand(from - 20, to + 50), side = rand() < 0.5 ? -1 : 1, x = rand(8, 58), len = rand(10, 34), across = rand(3, 14)
      B.move(s, frame(s, side * x)); const c = rand() < 0.3 ? '#9ff5ff' : '#ffcf3f'
      const g = new THREE.BoxGeometry(0.34, 0.1, len); g.attributes.uv.array.forEach((_, n) => { if (n % 2 === 0) g.attributes.uv.setX(n / 2, g.attributes.position.getZ(n / 2) * 2) })
      B.add(g, 0, 0.05, 0, c, { mode: PULSE }).add(new THREE.BoxGeometry(0.34, 0.1, across), side * across * 0.35, 0.05, -len / 2 - across * 0.35, c, { glow: 0.35, rot: [0, -side * Math.PI / 4, 0] })
      B.tube(0, 0, len / 2, 0.55, 0.55, 0.14, '#ffcf3f', { mode: METAL }, 16)
    }
    const chip = (at: THREE.Matrix4, s: number, name: string, w: number, d: number, lift = 0) => {
      B.move(s, at); B.box(0, 0.35 + lift, 0, w, 1.1, d, '#12161c').box(0, 1.45 + lift, 0, w - 0.5, 0.08, d - 0.5, '#1d232c')
      for (let p = -w / 2 + 0.6; p < w / 2 - 0.3; p += 0.85) for (const z of [-1, 1]) B.box(p, lift, z * (d / 2 + 0.3), 0.34, 0.55, 0.9, '#e6edf0', { mode: METAL })
      const t = lettering([name], { color: '#ffffff', width: Math.min(w - 1.2, name.length * 0.95 + 0.6), glow: 1.15 }); t.rotation.x = -Math.PI / 2; attach(t, at, s, 0, 1.56 + lift, 0)
    }
    // Every skill is a chip beside the road
    const all = skills.flatMap((g) => g.items)
        const shown = skills.flatMap((g) => g.items.slice(0, 5))
    shown.forEach((name, n) => { const s = from + 9 + (n / shown.length) * (to - from + 14), side = n % 2 ? 1 : -1; if (side === SIDE.skills && s > STOP.skills - 12 && s < STOP.skills + 34) return chip(frame(s, side * 33), s, name, Math.max(6, name.length * 0.85), 5); chip(frame(s, side * 12.4), s, name, Math.max(6, Math.min(9, name.length * 0.85)), 5) })
    // The processor: the landmark
    const L = landmark('skills', STOP.skills, 23, 21)
    B.box(0, 0, 0, 19, 0.5, 15, '#e8c04a', { mode: METAL }).box(0, 0.5, 0, 16, 2, 12, '#11151b')
    for (let k = 0; k < 9; k++) B.box(-6.4 + k * 1.6, 2.5, 0, 0.5, 6.5 - Math.abs(k - 4) * 0.35, 10.4, '#d6dfe6', { mode: METAL })
    const ring = new THREE.Mesh(new THREE.TorusGeometry(5, 0.22, 10, 60), new THREE.MeshBasicMaterial({ color: new THREE.Color('#9ff5ff').multiplyScalar(1.8) }))
    attach(ring, L.at, L.s, 0, 12.5, 0)
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 0), new THREE.MeshStandardMaterial({ color: '#ffe14d', emissive: '#ffcf1a', emissiveIntensity: 0.9, flatShading: true }))
    attach(core, L.at, L.s, 0, 12.5, 0)
    live.push((t) => { ring.rotation.set(t * 0.7, t * 0.5, 0); core.rotation.set(t * 0.3, t * 0.6, 0) })
    // Capacitors and coils
    for (let s = from; s < to + 40; s += 9) for (const side of [-1, 1]) {
      const h = rand(5, 15), r = rand(1.4, 3), x = side * rand(27, 58); if (side === SIDE.skills && Math.abs(s - L.s) < 16 && Math.abs(x) < 36) continue
      B.move(s, frame(s, x)); const c = ['#1c2a6b', '#0f1318', '#7b2f8f', '#c2cdd6'][Math.floor(rand(0, 4))]
      B.tube(0, 0, 0, r, r, h, c, { mode: METAL }).tube(0, h, 0, r * 0.86, r * 0.86, 0.12, '#e8eef2', { mode: METAL }).tube(0, 0, 0, r * 1.12, r * 1.12, 0.6, '#0b0e12')
    }
    // Skill blocks stacked in the road. Drive through them.
    const blockTex = (name: string, bg: string, ink: string) => {
      const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!
      x.fillStyle = bg; x.fillRect(0, 0, 256, 256); x.strokeStyle = ink; x.lineWidth = 10; x.strokeRect(14, 14, 228, 228); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'
      const words = name.split(/[ -]/); let size = 74; x.font = `700 ${size}px Chakra, sans-serif`; const w = Math.max(...words.map((t) => x.measureText(t).width)); if (w > 196) { size *= 196 / w; x.font = `700 ${size}px Chakra, sans-serif` }
      words.forEach((t, n) => x.fillText(t, 128, 128 + (n - (words.length - 1) / 2) * size * 1.05)); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; return m
    }
    const cube = new THREE.BoxGeometry(1.36, 1.36, 1.36), paints = [['#ffe14d', '#141204'], ['#ffffff', '#0a5a3e'], ['#9ff5ff', '#06303a'], ['#ff7ad1', '#3a0628']]
    for (const [row, s] of [[0, STOP.skills - 17], [1, STOP.skills + 24]] as const) {
      const names = all.filter((_, n) => n % 2 === row).slice(0, 9); let n = 0
      for (const [y, wide] of [[0, 4], [1, 3], [2, 2]] as const) for (let k = 0; k < wide; k++) { const [bg, ink] = paints[n % 4]; knock(new THREE.Mesh(cube, new THREE.MeshStandardMaterial({ map: blockTex(names[n++ % names.length], bg, ink), roughness: 0.45 })), s + y * 0.02, (k - (wide - 1) / 2) * 1.5, 0.68 + y * 1.37, rand(-0.09, 0.09)) }
    }
  }

  if (i === 2) {
    const hill = (s: number, x: number) => wave(s, x) * 0.55
    B.ground(from - 40, to + 70, (_s, x) => (Math.abs(x) < 9 ? '#a58fd6' : Math.abs(x) < 16 ? '#8471b8' : '#5d4a94'), hill).road(from - 40, to + 70)
    const free: [number, number][] = [[STOP.experience + 23, SIDE.experience], ...roles.map((r, n): [number, number] => [STOP.role(n) + 23, SIDE[r.slug]])]
    blocks(from + 4, to - 4, free, ['#8e6fd8', '#b48af0', '#e7a9e6', '#6a52b8', '#f6d3f0', '#7e8cf0'], { near: [7, 19], far: [16, 48] })
    for (let s = from + 8; s < to; s += 11) for (const side of [-1, 1]) { if (free.some(([at, sd]) => sd === side && s > at - 27 && s < at + 5)) continue; B.move(s, frame(s, side * 8.4)); (Math.round(s / 11) % 2 ? B.tree(0, 0, rand(3.2, 4.4), '#ff8fc6', '#6b4a80') : B.tube(0, 0, 0, 0.06, 0.09, 4.8, '#f3e6ff', {}, 8).ball(0, 4.9, 0, 0.3, '#fff3c0', { glow: 1 }, 1)) }
    const sign = (L: { at: THREE.Matrix4; s: number }, text: string[], width: number, x: number, y: number, z: number, bg = '#1a1240', color = '#ffffff') => {
      const t = lettering(text, { color, bg, width, glow: 1.05 }), h = (t.geometry as THREE.PlaneGeometry).parameters.height
      B.box(x, y - h / 2 - 0.16, z - 0.22, width + 0.32, h + 0.32, 0.34, '#ffffff', { glow: 0.12 }); attach(t, L.at, L.s, x, y, z + 0.02)
    }
    // City entrance
    { const L = landmark('experience', STOP.experience); const c = ['#7e8cf0', '#e7a9e6', '#b48af0', '#f6d3f0', '#8e6fd8']; for (let k = 0; k < 5; k++) B.box(-9 + k * 4.5, 0, -Math.abs(k - 2) * 2, 4, 20 - Math.abs(k - 2) * 4.4, 5, c[k], { mode: WINDOWS, seed: k * 0.13 }); sign(L, ['10 roles this way'], 13, 0, 3, 4.4) }
    const land = roles.map((r, n) => ({ r, ...{ go: () => landmark(r.slug, STOP.role(n)) } }))
    const by = (slug: string) => land.find((x) => x.r.slug === slug)?.go()
    let L = by('amazon')
    if (L) { // A fulfilment warehouse, with parcels coming off a belt
      B.box(0, 0, -5, 23, 8.5, 13, '#f3ecff').box(0, 8.5, -5, 23.6, 0.5, 13.6, '#5b46a8'); for (let k = 0; k < 5; k++) B.box(-9 + k * 4.5, 0, 1.56, 3.2, 3.8, 0.2, '#2a1f55').box(-9 + k * 4.5, 4, 1.62, 3.2, 0.22, 0.2, '#fff0b0', { glow: 0.9 })
      B.box(0, 0.7, 6.4, 20, 0.3, 1.7, '#3c2f72'); const box = new THREE.BoxGeometry(1.25, 1, 1.25), card = new THREE.MeshStandardMaterial({ color: '#e0a878', roughness: 0.9 })
      const ps = Array.from({ length: 6 }, () => attach(new THREE.Mesh(box, card), L!.at, L!.s, 0, 1.5, 6.4)); ps.forEach((p) => { p.castShadow = true }); live.push((t) => ps.forEach((p, k) => { p.position.x = ((t * 1.6 + k * 3.3) % 20) - 10 }))
      for (const x of [-7, 7]) B.box(x, 0.5, 10.4, 5, 2.6, 2.2, '#ffffff').box(x + 3.2, 0.5, 10.4, 1.4, 1.8, 2.1, '#7e8cf0').box(x, 0.1, 10.4, 4, 0.6, 2.3, '#1a1240')
      sign(L, ['Amazon'], 10, 0, 6.7, 1.9)
    }
    L = by('techside-news')
    if (L) { // A newsroom with the day's stories on the wall
      B.box(-6, 0, -3, 7, 19, 8, '#8e6fd8', { mode: WINDOWS }).box(4.5, 0, -3, 14, 12.5, 7, '#f6d3f0', { mode: WINDOWS })
      B.box(4.5, 3.4, 0.7, 12, 6.6, 0.4, '#1a1240'); const rows = ['#ffffff', '#ff7ac0', '#9ff5ff']
      rows.forEach((c, k) => { B.box(1.6, 8.2 - k * 1.8, 0.95, 4.4, 1.2, 0.1, c, { glow: 0.55 }).box(7.1, 8.8 - k * 1.8, 0.95, 5, 0.3, 0.1, '#ffffff', { glow: 0.5 }).box(6.4, 8.25 - k * 1.8, 0.95, 3.6, 0.22, 0.1, '#b9a8f0', { glow: 0.5 }) })
      const dish = new THREE.Mesh(new THREE.SphereGeometry(2.6, 28, 12, 0, Math.PI * 2, 0, 1.05), new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, roughness: 0.4 })); dish.scale.y = 0.55; attach(dish, L.at, L.s, -6, 21, -3).rotation.set(-2.2, 0, 0)
      B.tube(-6, 19, -3, 0.2, 0.3, 2.4, '#ffffff').tube(9, 12.5, -3, 0.06, 0.14, 8, '#ffffff', {}, 6).ball(9, 20.7, -3, 0.34, '#ff5aa8', { glow: 1 }, 1); sign(L, ['Techside News'], 12, 4.5, 11.4, 0.9)
    }
    L = by('mlt-career-prep')
    if (L) { // Steps up to a beacon
      for (let k = 0; k < 8; k++) B.box(-8.4 + k * 2.4, 0, -2, 2.35, 1.5 + k * 1.75, 8, k % 2 ? '#b48af0' : '#e7a9e6').box(-8.4 + k * 2.4, 1.5 + k * 1.75, 1.9, 2.35, 0.16, 0.2, '#ffffff', { glow: 0.9 })
      B.tube(8.4, 13.75, -2, 0.1, 0.16, 6, '#ffffff', {}, 8).box(10, 17.6, -2, 3, 1.9, 0.1, '#ff7ac0', { glow: 0.35 }); sign(L, ['MLT'], 6.4, -5.7, 10.2, -1)
      B.box(-9, 0, -2.4, 0.3, 9, 0.3, '#ffffff').box(-2.4, 0, -2.4, 0.3, 9, 0.3, '#ffffff')
    }
    L = by('ipmd')
    if (L) { // A gallery you walk through in a headset
      B.box(0, 0, -4, 19, 0.6, 12, '#ffffff').box(0, 9.4, -4, 19, 0.6, 12, '#ffffff'); for (const x of [-9, -3, 3, 9]) B.box(x, 0.6, 1.4, 0.45, 8.8, 0.45, '#ffffff'); B.box(0, 0.6, -9.6, 18.4, 8.8, 0.3, '#3a2a78')
      const cs = ['#ff7ac0', '#9ff5ff', '#fff0b0', '#b48af0', '#7dffb8']; cs.forEach((c, k) => { const f = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(2.9, 3.8, 0.16), new THREE.MeshStandardMaterial({ color: '#ffffff' })), b = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.25) })); b.position.z = 0.1; f.add(a, b); attach(f, L!.at, L!.s, -7.2 + k * 3.6, 5, -5); live.push((t) => { f.position.y = 5 + Math.sin(t * 1.1 + k * 1.4) * 0.45; f.rotation.y = Math.sin(t * 0.6 + k) * 0.35 }) })
      B.box(0, 11.4, -3, 7.4, 3.6, 3.2, '#1a1240', { mode: GLASS }).box(0, 12, -1.3, 6.2, 2.4, 0.2, '#9ff5ff', { glow: 0.45 }).add(new THREE.TorusGeometry(3.7, 0.3, 8, 30, Math.PI), 0, 13.2, -4.2, '#ffffff', { rot: [-Math.PI / 2, 0, 0] }); sign(L, ['IPMD, Inc.'], 7.4, 0, 1.75, 2.1)
    }
    L = by('idx-exchange')
    if (L) { // A street of homes, one of them found
      const cs = ['#7e8cf0', '#f6d3f0', '#ff9ac6', '#b48af0']; cs.forEach((c, k) => { const x = -9 + k * 6; B.box(x, 0, -2, 4.8, 5, 6, c).add(new THREE.CylinderGeometry(0.01, 4.1, 3.2, 4), x, 6.6, -2, '#4b358f', { rot: [0, Math.PI / 4, 0], flat: true }).box(x, 0, 1.04, 1.1, 2.4, 0.14, '#2a1f55'); for (const d of [-1.5, 1.5]) B.box(x + d, 2.7, 1.04, 1.1, 1.2, 0.14, '#fff0b0', { glow: k === 2 ? 1 : 0.35 }) })
      const pin = new THREE.Group(), pm2 = new THREE.MeshStandardMaterial({ color: '#ff3f97', emissive: '#ff3f97', emissiveIntensity: 0.5 }), a = new THREE.Mesh(new THREE.SphereGeometry(1.5, 24, 18), pm2), b = new THREE.Mesh(new THREE.ConeGeometry(1.32, 2.7, 24), pm2), d = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffffff' })); b.rotation.x = Math.PI; b.position.y = -1.9; d.position.z = 1.15; pin.add(a, b, d); attach(pin, L.at, L.s, 3, 14, -2); live.push((t) => { pin.position.y = 13.4 + Math.abs(Math.sin(t * 2)) * 1.1 })
      sign(L, ['IDX Exchange LLC'], 12, -2.6, 1.3, 6)
    }
    L = by('seeed-studio')
    if (L) { // A dev board with a camera that watches you drive past
      B.box(0, 0.4, -3, 17, 11.5, 0.9, '#2bb98a'); for (let k = 0; k < 16; k++) B.box(-7.5 + k, 11, -2.4, 0.5, 0.9, 0.5, '#ffe08a', { mode: METAL })
      B.box(-4, 3.6, -2.4, 5.4, 5.4, 0.9, '#171326'); for (let k = 0; k < 6; k++) B.box(-6.1 + k * 0.85, 3.9, -1.5, 0.3, 4.8, 1.4, '#dfe6f2', { mode: METAL }); B.box(3, 7.8, -2.4, 3.4, 1.7, 0.6, '#171326').box(6.6, 3.8, -2.2, 1.9, 3, 1.4, '#e8edf5', { mode: METAL }).box(3, 4, -2.4, 2.4, 2.4, 0.5, '#171326')
      for (let k = 0; k < 5; k++) B.box(-6.8 + k * 0.9, 1.9, -2.4, 0.45, 0.3, 0.3, k % 2 ? '#7dffb8' : '#ff7ac0', { glow: 1 })
      const eye = new THREE.Group(), h = new THREE.Mesh(new THREE.BoxGeometry(3, 2.4, 2.4), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 })), n = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 1.1, 28), new THREE.MeshStandardMaterial({ color: '#171326', roughness: 0.3 })), g = new THREE.Mesh(new THREE.SphereGeometry(0.72, 24, 16), new THREE.MeshPhysicalMaterial({ color: '#2a5cff', roughness: 0.03, metalness: 0.4, clearcoat: 1 })); n.rotation.x = Math.PI / 2; n.position.z = 1.5; g.position.z = 1.75; eye.add(h, n, g); attach(eye, L.at, L.s, 4, 14.2, -2.6); B.tube(4, 11.9, -2.6, 0.24, 0.24, 1.2, '#171326')
      live.push((t) => { eye.rotation.y = Math.sin(t * 0.7) * 0.6; eye.rotation.x = 0.16 + Math.sin(t * 0.9) * 0.08 }); sign(L, ['Seeed Studio'], 9, 0, 1.2, 2.6)
    }
    L = by('true-nature-environmental-restoration-foundation')
    if (L) { // Restored woodland, a creek and a trail sign
      B.add(new THREE.SphereGeometry(15, 30, 10, 0, Math.PI * 2, 0, 0.62), 0, -10.6, -8, '#4fc98a', { flat: true }).add(new THREE.PlaneGeometry(26, 2.6, 1, 1).rotateX(-Math.PI / 2), 0, 0.25, 7.6, '#7fe6ff', { glow: 0.3 })
      for (let k = 0; k < 34; k++) { const x = rand(-13, 13), z = rand(-15, 3.4); if (Math.abs(x) < 6.6 && z > -2) continue; const y = Math.max(0, Math.sqrt(Math.max(0, 225 - x * x - (z + 8) ** 2)) - 10.6); B.move(L.s, L.at.clone().multiply(new THREE.Matrix4().makeTranslation(0, y, 0))).tree(x, z, rand(4, 8), ['#2fa96c', '#3fc47e', '#1f8d63', '#7ddc8a'][k % 4], '#6b4a3a') }
      B.move(L.s, L.at); for (const x of [-2.5, 9.5]) B.box(x, 0, 3.6, 0.5, 6.4, 0.5, '#8a5c40'); sign(L, ['True Nature Environmental', 'Restoration Foundation'], 13.4, 3.5, 4.4, 4.1, '#174a36')
      for (let k = 0; k < 7; k++) B.ball(-9 + k * 3, 0.2, 9.5, rand(0.4, 0.9), '#cfc3e6', { flat: true }, 0)
    }
    L = by('pilotcity')
    if (L) { // A control tower and its runway
      B.tube(5, 0, -4, 1.7, 2.6, 14, '#f6d3f0').tube(5, 14, -4, 4.2, 2.6, 1.6, '#ffffff').tube(5, 15.6, -4, 4.6, 4, 2.6, '#16204a', { mode: GLASS }).tube(5, 18.2, -4, 4.1, 4.7, 0.6, '#ffffff').tube(5, 18.8, -4, 0.06, 0.1, 4, '#ffffff', {}, 6).ball(5, 22.9, -4, 0.3, '#ff5aa8', { glow: 1 }, 1)
      B.box(-5.6, 0, -4, 11, 6, 7, '#8e6fd8', { mode: WINDOWS }); for (let k = 0; k < 9; k++) for (const z of [6, 9.4]) B.ball(-11 + k * 2.8, 0.2, z, 0.2, '#9ff5ff', { glow: 1 }, 1)
      const p = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, flatShading: true })); p.geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 3, -2, 0.35, -2, -0.3, 0, -2, 0, 0, 3, 0.3, 0, -2, 2, 0.35, -2, 0, 0, 3, -0.3, 0, -2, 0, -0.9, -2, 0, 0, 3, 0, -0.9, -2, 0.3, 0, -2], 3)); p.geometry.computeVertexNormals()
      attach(p, L.at, L.s, 0, 12, 0); live.push((t) => { const a = t * 0.7; p.position.set(5 + Math.cos(a) * 9.5, 12.5 + Math.sin(a * 2) * 1.6, -4 + Math.sin(a) * 9.5); p.rotation.set(0, -a, 0.45) }); sign(L, ['PilotCity'], 8.4, -5.6, 7.6, -0.2)
    }
    L = by('techtuality-global')
    if (L) { // Servers around a globe
      for (let k = 0; k < 6; k++) { const x = -9.4 + k * 3.76, h = 6 - Math.abs(k - 2.5) * 0.8; B.box(x, 0, -4, 2.9, h, 3.4, '#1d1545'); for (let y = 0.6; y < h - 0.4; y += 0.62) B.box(x - 0.3, y, -2.28, 1.7, 0.1, 0.05, '#b48af0', { glow: 0.5 }).box(x + 1, y, -2.28, 0.2, 0.16, 0.05, rand() < 0.7 ? '#7dffb8' : '#ff7ac0', { glow: 1 }) }
      const globe = new THREE.Group(), s1 = new THREE.Mesh(new THREE.SphereGeometry(3.6, 32, 22), new THREE.MeshPhysicalMaterial({ color: '#4b6cff', roughness: 0.25, clearcoat: 1 })), s2 = new THREE.Mesh(new THREE.SphereGeometry(3.68, 18, 12), new THREE.MeshBasicMaterial({ color: '#cfe0ff', wireframe: true })), r = new THREE.Mesh(new THREE.TorusGeometry(5.1, 0.13, 8, 70), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff9ad0').multiplyScalar(1.5) })), sat = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffffff' })); r.rotation.x = 1.25; globe.add(s1, s2, r, sat); s1.castShadow = true; attach(globe, L.at, L.s, 0, 11.6, -4); live.push((t) => { s2.rotation.y = t * 0.25; sat.position.set(Math.cos(t) * 5.1, Math.sin(t) * -5.1 * Math.cos(1.25) * -1, Math.sin(t) * 5.1 * Math.sin(1.25)) }); sign(L, ['Techtuality Global'], 12, 0, 1.5, 0.6)
    }
    L = by('san-leandro-2050')
    if (L) { // The city, twenty-five years on
      const cs = ['#ffffff', '#9ff5ff', '#f6d3f0', '#ffffff', '#b48af0', '#cfe0ff']; cs.forEach((c, k) => { const x = -9.5 + k * 3.8, h = [12, 18, 10, 24, 15, 11][k]; B.tube(x, 0, -4 - (k % 2) * 3, 0.7, 1.75, h, c, { mode: k % 2 ? GLASS : 0 }, 24); for (let y = 2.5; y < h - 2; y += 3.4) B.add(new THREE.TorusGeometry(1.9 - (y / h) * 1.02, 0.12, 6, 28).rotateX(Math.PI / 2), x, y, -4 - (k % 2) * 3, '#ff7ac0', { glow: 0.8 }) })
      B.add(new THREE.TorusGeometry(13, 0.24, 8, 60, Math.PI), 0, 0, -1, '#ffffff'); const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 2, 6, 14), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#9ff5ff', emissiveIntensity: 0.7 })); attach(pod, L.at, L.s, 0, 13, -1); live.push((t) => { const a = Math.PI / 2 + Math.sin(t * 0.55) * 1.25; pod.position.set(Math.cos(a) * 13, Math.sin(a) * 13 - 0.8, -1); pod.rotation.z = a })
      sign(L, ['San Leandro 2050'], 11.4, 0, 1.6, 2)
    }
    for (let k = 0; k < roles.length - 1; k++) { const s = STOP.role(k) + 17 + (k % 3) * 2; for (let n = 0; n < 3; n++) knock(cone(), s + n * 2.2, (k % 2 ? 1 : -1) * (3.6 - n * 0.9), 0) }
    // Other traffic, each with the box your car's software sees
    const paints = ['#7e8cf0', '#ffffff', '#ff7ac0', '#2a1f55', '#fff0b0']
    paints.slice(0, lite ? 2 : 3).forEach((c, k) => {
      const npc = makeCar(c, '#ffffff'); npc.group.traverse((o) => { o.castShadow = true })
      npc.group.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.4, 2, 5).translate(0, 1, 0)), new THREE.LineBasicMaterial({ color: '#3df58b' }))); scene.add(npc.group)
      live.push((t, dt, car) => { const len = 240, s = car + 190 - ((t * 13 + k * 80 + car) % len), p = spot(s), ok = s > from + 6 && s < to - 6; npc.group.visible = ok; if (!ok) return; place(s, -2.9, 0, npc.group.position); npc.group.rotation.set(-p.pitch, Math.PI - p.h, 0, 'YXZ'); npc.wheels.forEach((w) => { w.roll.rotation.z -= dt * 30 }) })
    })
  }

  if (i === 3) {
    B.ground(from - 40, to + 70, () => '#1246e0', () => 0, GRID).road(from - 40, to + 70)
    const L = landmark('alterect', PROJECT[0][0], 23, 23), ink = '#ffffff', wall = '#2a62ff'
    // A building going up, drawn in white line. Green was added since the last drawing, red was removed.
    for (let f = 0; f < 4; f++) { B.box(0, f * 4.2, 0, 17, 0.45, 12, wall, { edge: true }); for (const x of [-8, -2.7, 2.7, 8]) for (const z of [-5.5, 5.5]) if (f < 3) B.box(x, f * 4.2 + 0.45, z, 0.55, 3.75, 0.55, wall, { edge: true }) }
    B.box(-5.3, 4.65, 5.5, 4.6, 3.6, 0.35, '#3df58b', { glow: 0.55, edge: true }).box(2.7, 0.45, 5.5, 4.6, 3.6, 0.35, '#3df58b', { glow: 0.55, edge: true }).box(5.3, 8.85, 5.5, 4.6, 3.6, 0.35, '#ff4d6d', { glow: 0.6, edge: true }).box(-2.7, 8.85, -5.5, 4.6, 3.6, 0.35, '#ff4d6d', { glow: 0.6, edge: true })
    B.box(12.5, 0, -4, 1.5, 24, 1.5, wall, { edge: true }); for (let y = 0; y < 24; y += 2.4) B.box(12.5, y, -4, 1.52, 0.12, 1.52, ink, { glow: 0.3 })
    const jib = new THREE.Group(), jm = new THREE.MeshStandardMaterial({ color: wall }), arm = new THREE.Mesh(new THREE.BoxGeometry(24, 1, 1), jm), back = new THREE.Mesh(new THREE.BoxGeometry(3, 2.2, 2), new THREE.MeshStandardMaterial({ color: '#ffffff' })), rope = new THREE.Mesh(new THREE.BoxGeometry(0.08, 8, 0.08), new THREE.MeshBasicMaterial({ color: '#ffffff' })), load = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.4, 0.35), new THREE.MeshStandardMaterial({ color: '#3df58b', emissive: '#3df58b', emissiveIntensity: 0.6 }))
    arm.position.x = -7; back.position.x = 6.2; rope.position.set(-13, -4.4, 0); load.position.set(-13, -10, 0); for (const o of [arm, back, load]) { o.castShadow = true; o.add(new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry), new THREE.LineBasicMaterial({ color: '#ffffff' }))) } jib.add(arm, back, rope, load); attach(jib, L.at, L.s, 12.5, 24.6, -4); live.push((t) => { jib.rotation.y = Math.sin(t * 0.35) * 0.55 + 0.35; load.rotation.y = Math.sin(t * 0.8) * 0.3 })
    // Further on: two revisions of one drawing sliding over each other until they line up
    { const D = landmark('alterect-build', PROJECT[0][1], 20, 23), sheet = (c: string) => {
        const g = new THREE.Group(), glass = new THREE.Mesh(new THREE.PlaneGeometry(15, 10), new THREE.MeshBasicMaterial({ color: '#0b2fcc', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.5) })
        g.add(glass); for (const [x, y, w, h] of [[0, 4.8, 15, 0.22], [0, -4.8, 15, 0.22], [-7.4, 0, 0.22, 9.8], [7.4, 0, 0.22, 9.8], [-1.6, 1.6, 0.3, 6.2], [2.9, -1.4, 8.8, 0.3], [-4.6, -1.4, 5.6, 0.3], [3.4, -3.2, 0.3, 3.4]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), m); o.position.set(x, y, 0); g.add(o) }
        return attach(g, D.at, D.s, 0, 7.4, 0)
      }, was = sheet('#ff4d6d'), now = sheet('#3df58b'); B.box(-8.4, 0, 0, 0.5, 13.5, 0.5, wall, { edge: true }).box(8.4, 0, 0, 0.5, 13.5, 0.5, wall, { edge: true })
      live.push((t) => { const k = 0.5 + 0.5 * Math.cos(t * 0.8); was.position.set(-k * 1.5, 7.4 + k * 0.5, -k * 2.6); now.position.set(k * 1.5, 7.4 - k * 0.5, k * 2.6) }) }
    // Drawings stood up around you: plans, pipes, dimension lines
    for (let s = from + 6; s < to + 30; s += 12) for (const side of [-1, 1]) {
      if (side === SIDE.alterect && s > L.s - 28 && s < PROJECT[0][1] + 44) continue
      B.move(s, frame(s, side * rand(17, 24))); const w = rand(6, 11), h = rand(5, 15), d = rand(6, 10); B.box(0, 0, 0, w, h, d, wall, { edge: true }); for (let y = 3; y < h - 1; y += 3) B.box(0, y, 0, w + 0.04, 0.08, d + 0.04, ink, { glow: 0.35 })
      B.move(s + 3, frame(s, side * rand(40, 60))).box(0, 0, 0, rand(9, 15), rand(14, 34), 10, '#1c50ee', { edge: true })
      if (rand() < 0.6) { B.move(s, frame(s, side * 11)); B.box(0, 0, 0, 0.12, 0.12, 9, ink, { glow: 0.8 }).box(0, 0, -4.5, 1, 0.12, 0.12, ink, { glow: 0.8 }).box(0, 0, 4.5, 1, 0.12, 0.12, ink, { glow: 0.8 }); const t = lettering([`${Math.round(rand(8, 40))}′ ${Math.round(rand(0, 11))}″`], { color: '#ffffff', width: 3 }); t.rotation.x = -Math.PI / 2; attach(t, frame(s, side * 13.2), s, 0, 0.1, 0) }
    }
  }

  if (i === 4) {
    B.ground(from - 40, to + 70, (s, x) => ((Math.floor(s / 6) + Math.floor(x / 6)) % 2 ? '#dbe4e1' : '#cfdad6'), () => 0).road(from - 40, to + 70)
    const frameOf = (s: number) => { B.move(s, frame(s)); for (const x of [-46, 46]) B.box(x, 0, 0, 1.6, 26, 1.6, '#23282c'); B.box(0, 25.5, 0, 94, 1.2, 1, '#23282c').box(0, 22.8, 0, 94, 0.5, 0.6, '#5b666b'); for (let x = -42; x <= 42; x += 6) B.box(x, 23.2, 0, 0.3, 2.4, 0.3, '#5b666b'); for (const x of [-24, 0, 24]) B.box(x, 22.1, 0, 8, 0.3, 1.1, '#ffffff', { glow: 0.8 }) }
    for (let s = from + 6; s < to + 20; s += 17) frameOf(s)
    const orange = '#c6ff1a', arms: { set: (t: number) => void }[] = []
    const robot = (at: THREE.Matrix4, s: number, x: number, z: number, k: number, phase: number) => {
      const white = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.3, clearcoat: 0.6 }), black = new THREE.MeshStandardMaterial({ color: '#1d2226', roughness: 0.5 }), lime = new THREE.MeshStandardMaterial({ color: orange, emissive: orange, emissiveIntensity: 0.35 })
      const mk = (g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D, a = 0, b = 0, c = 0) => { const o = new THREE.Mesh(g, m); o.position.set(a, b, c); o.castShadow = true; p.add(o); return o }
      const root = new THREE.Group(), waist = new THREE.Group(), shoulder = new THREE.Group(), elbow = new THREE.Group(), wrist = new THREE.Group(); root.scale.setScalar(k)
      mk(new THREE.CylinderGeometry(1.5, 1.8, 0.8, 28), black, root, 0, 0.4); root.add(waist); waist.position.y = 0.8; mk(new THREE.CylinderGeometry(1.15, 1.3, 1.5, 28), white, waist, 0, 0.75); shoulder.position.y = 1.7; waist.add(shoulder)
      const joint = new THREE.CylinderGeometry(0.72, 0.72, 1.9, 24).rotateX(Math.PI / 2); mk(joint, black, shoulder); mk(new THREE.CylinderGeometry(0.74, 0.74, 0.34, 24).rotateX(Math.PI / 2), lime, shoulder, 0, 0, 0.82); mk(new THREE.CapsuleGeometry(0.56, 3.6, 6, 18), white, shoulder, 0, 2.4)
      elbow.position.y = 4.8; shoulder.add(elbow); mk(joint, black, elbow).scale.setScalar(0.82); mk(new THREE.CapsuleGeometry(0.42, 2.8, 6, 18), white, elbow, 0, 1.9); wrist.position.y = 3.9; elbow.add(wrist); mk(new THREE.SphereGeometry(0.52, 20, 14), black, wrist); mk(new THREE.BoxGeometry(1.3, 0.3, 0.6), lime, wrist, 0, 0.6)
      const j1 = mk(new THREE.BoxGeometry(0.2, 1, 0.5), black, wrist, -0.5, 1.2), j2 = mk(new THREE.BoxGeometry(0.2, 1, 0.5), black, wrist, 0.5, 1.2)
      wrist.remove(j1, j2); for (const g of [root, waist, shoulder, elbow, wrist]) bake(g); wrist.add(j1, j2); attach(root, at, s, x, 0, z); arms.push({ set: (t0) => { const t = t0 * 0.8 + phase, a = Math.sin(t), b = Math.sin(t * 2 + 0.6); waist.rotation.y = a * 1.1; shoulder.rotation.z = -0.55 - b * 0.22; elbow.rotation.z = -1.25 + b * 0.3; wrist.rotation.z = -1.1 - b * 0.08; const o = 0.34 + 0.18 * Math.cos(t * 2); j1.position.x = -o; j2.position.x = o } })
    }
    const L = landmark('stratus', PROJECT[1][0], 21, 22)
    B.box(0, 0, 0, 24, 0.3, 15, '#b9c6c2').box(0, 1.6, 3.4, 23, 0.5, 2.6, '#1d2226').box(0, 1.2, 3.4, 23, 0.36, 2.9, orange, { glow: 0.25 }); for (const x of [-10, -3.4, 3.4, 10]) B.box(x, 0, 3.4, 0.5, 1.4, 2, '#5b666b')
    ;['#3df58b', '#ffd43d', '#ff5a7a'].forEach((c, k) => { const x = -7 + k * 7; B.box(x, 0.3, 7.6, 4.6, 0.3, 3.2, c).box(x, 0.3, 9.2, 4.6, 2.2, 0.25, c).box(x - 2.3, 0.3, 7.6, 0.25, 2.2, 3.2, c).box(x + 2.3, 0.3, 7.6, 0.25, 2.2, 3.2, c); for (let n = 0; n < 5; n++) B.box(x + rand(-1.4, 1.4), 0.7 + n * 0.25, 7.4 + rand(-0.8, 0.8), 1.2, 0.18, 0.85, ['#1d2226', '#e8eef0', '#7d8a90'][n % 3], { rot: [rand(-0.5, 0.5), rand(0, 3), 0] }) })
    robot(L.at, L.s, -6.5, -1.6, 1.35, 0); robot(L.at, L.s, 6.5, -1.6, 1.35, 2.1)
    const junk = [new THREE.BoxGeometry(1.9, 0.16, 1.3), new THREE.BoxGeometry(0.6, 0.14, 1.1), new THREE.CylinderGeometry(0.34, 0.34, 1, 16).rotateZ(1.57)], jm = ['#dfe6ea', '#1d2226', '#3df58b'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.3 }))
    const bits = Array.from({ length: 8 }, (_, k) => { const m = new THREE.Mesh(junk[k % 3], jm[k % 3]); m.castShadow = true; return attach(m, L.at, L.s, 0, 2.3, 3.4) }); live.push((t) => { arms.forEach((a) => a.set(t)); bits.forEach((b, k) => { b.position.x = ((t * 1.7 + k * 2.9) % 23) - 11.5; b.rotation.y = k * 1.3 }) })
    // Further on: what the camera sees. A laptop, found and boxed.
    { const D = landmark('stratus-build', PROJECT[1][1], 19, 22); B.tube(0, 0, 0, 5, 5.6, 1.6, '#1d2226', {}, 44).tube(0, 1.6, 0, 5.05, 5.05, 0.2, orange, { glow: 0.4 }, 44)
      const lap = new THREE.Group(), shell = new THREE.MeshPhysicalMaterial({ color: '#dfe6ea', metalness: 0.6, roughness: 0.3 }), base = new THREE.Mesh(new THREE.BoxGeometry(6, 0.3, 4), shell), lid = new THREE.Mesh(new THREE.BoxGeometry(6, 4, 0.2), shell), screen = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.6), new THREE.MeshBasicMaterial({ color: '#1d2226' }))
      lid.position.set(0, 1.95, -2.4); lid.rotation.x = -0.24; screen.position.z = 0.11; lid.add(screen); for (let k = 0; k < 4; k++) { const o = new THREE.Mesh(new THREE.PlaneGeometry([3.6, 2.4, 4, 1.8][k], 0.24), new THREE.MeshBasicMaterial({ color: k % 2 ? '#ffffff' : orange })); o.position.set([-0.7, -1.3, -0.5, -1.6][k], 1 - k * 0.62, 0.02); screen.add(o) } base.castShadow = lid.castShadow = true; lap.add(base, lid); attach(lap, D.at, D.s, 0, 4.4, 0)
      const seen = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: new THREE.Color('#2fd873').multiplyScalar(1.2) }); for (const x of [-1, 1]) for (const y of [-1, 1]) { const a = new THREE.Mesh(new THREE.BoxGeometry(2, 0.24, 0.24), m), b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2, 0.24), m); a.position.set(x * 4.1, y * 3.5, 0); b.position.set(x * 5, y * 2.6, 0); seen.add(a, b) }
      const tag = lettering(['laptop'], { color: '#04150b', bg: '#3df58b', width: 3.4 }); tag.position.set(-3.4, 4.3, 0); seen.add(tag); attach(seen, D.at, D.s, 0, 6, 3)
      live.push((t) => { lap.rotation.y = t * 0.6; lap.position.y = 4.4 + Math.sin(t * 1.3) * 0.25; seen.scale.setScalar(1 + Math.sin(t * 3) * 0.025) }) }
    for (let s = from + 14, n = 0; s < to + 10; s += 24, n++) for (const side of [-1, 1]) {
      if (side === SIDE.stratus && s > L.s - 28 && s < PROJECT[1][1] + 42) continue
      const at = frame(s, side * 17, place(s - 4, 0)); robot(at, s, 0, 0, 1.05, n * 1.7 + side); B.move(s, at).box(4, 0, 1, 3, 1.4, 3, '#b9c6c2').box(4, 1.4, 1, 2.6, 0.9, 2.6, '#8fa09b')
      for (let y = 0; y < 4; y++) B.move(s + 8, frame(s + 8, side * 32)).box(0, y * 3.6, 0, 12, 0.24, 4, '#23282c').box(-3.6, y * 3.6 + 0.24, 0, 3, 2.2, 3, '#a8b8b3').box(0.4, y * 3.6 + 0.24, 0, 3, 1.6, 3, orange).box(4.2, y * 3.6 + 0.24, 0, 2.6, 2.6, 3, '#e8eef0')
    }
    for (let k = 0; k < 4; k++) knock(cone(), PROJECT[1][0] + 15 + k * 2, 2.8 - k * 0.9, 0)
  }

  if (i === 5) {
    // A bridge climbing through the clouds
    B.road(from - 40, CONTACT + 36)
    for (let s = from; s < CONTACT + 34; s += 9) { B.move(s, frame(s)); for (const x of [-6.2, 6.2]) B.box(x, -0.7, 0, 0.7, 1.7, 9.4, '#ffffff').box(x, 1, 0, 0.18, 0.1, 9.4, '#ffd3e6', { glow: 0.5 }); if (Math.round((s - from) / 9) % 4 === 0) B.box(0, -46, 0, 5, 45, 2.4, '#e3ecff') }
    B.strip(from - 40, CONTACT + 36, [-6.3, 6.3], () => -0.5, () => '#e3ecff', 0)
    const L = landmark('contact', CONTACT, 19, 19)
    B.tube(0, -46, 0, 11, 9, 46, '#ffffff', {}, 40).tube(0, 0, 0, 11, 11, 0.5, '#e3ecff', {}, 40).tube(0, 0.5, 0, 2, 3, 6, '#ffffff', {}, 28).tube(0, 0.5, 0, 6, 6.6, 0.8, '#7db4ff', {}, 36)
    const dish = new THREE.Group(), white = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.3, side: THREE.DoubleSide, clearcoat: 0.5 }), bowl = new THREE.Mesh(new THREE.LatheGeometry(Array.from({ length: 16 }, (_, k) => new THREE.Vector2((k / 15) * 6.6, (k / 15) ** 2 * 2.5)), 52), white), feed = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.3, 20), new THREE.MeshStandardMaterial({ color: '#2f7be8' }))
    feed.position.y = 4.9; dish.add(bowl, feed); for (let k = 0; k < 3; k++) { const a = (k / 3) * 6.283, g = new THREE.CylinderGeometry(0.07, 0.07, 5.6, 6), o = new THREE.Mesh(g, white); o.position.set(Math.cos(a) * 2.2, 3.4, Math.sin(a) * 2.2); o.rotation.set(-Math.sin(a) * 0.9, 0, Math.cos(a) * 0.9, 'XYZ'); dish.add(o) } bowl.castShadow = true
    const holder = attach(new THREE.Group(), L.at, L.s, 0, 7.4, 0); holder.add(dish); dish.rotation.x = 0.85
    const rings = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(1.6), transparent: true, fog: false, depthWrite: false })); dish.add(m); return m })
    live.push((t) => { holder.rotation.y = Math.sin(t * 0.25) * 0.5; rings.forEach((r, k) => { const f = (t * 0.28 + k / 5) % 1; r.position.y = 5 + f * 26; r.scale.setScalar(1.5 + f * 11); (r.material as THREE.MeshBasicMaterial).opacity = (1 - f) * Math.min(1, f * 8) * 0.9 }) })
    // Clouds
    const puff = new THREE.IcosahedronGeometry(1, 3), n = lite ? 260 : 520, cl = new THREE.InstancedMesh(puff, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#ff9fc6', emissiveIntensity: 0.12 }), n), m = new THREE.Matrix4(), q = new THREE.Quaternion()
    for (let k = 0; k < n; k++) { let s = rand(from - 20, CONTACT + 230); const side = rand() < 0.5 ? -1 : 1, r = rand(4, 14), near = s < CONTACT + 40, p = place(Math.min(s, CONTACT + 60), side * rand(near ? 18 : 0, 120)); if (s > CONTACT + 60) { const a = spot(CONTACT + 60); p.x += Math.sin(a.h) * (s - CONTACT - 60); p.z -= Math.cos(a.h) * (s - CONTACT - 60) } p.y -= rand(7, 17) + r * 0.5; if (s > CONTACT - 30) p.y -= 13; cl.setMatrixAt(k, m.compose(p, q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand(0, 6)), new THREE.Vector3(r * rand(1, 1.7), r * rand(0.5, 0.75), r))) }
    cl.frustumCulled = false; scene.add(cl)
  }

  const only = B.build(scene, u, { points: Math.round((lite ? 0.35 : 1) * [230000, 26000, 70000, 22000, 18000, 6000][i]), stay: l.stay ?? 0, dark: l.dark, dpr })
  return {
    scene, sky, sun, lamp, fill, u, color: new THREE.Color(l.accent), night: l.night, bloom: l.bloom, knocks,
    update(t, dt, car) { u.uTime.value = t; u.uCar.value = car; u.uFront.value = car + 74; only(car - 40, car + l.fog[1] + 20); for (const f of live) f(t, dt, car) },
  }
}
