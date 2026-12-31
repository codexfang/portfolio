import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { place, spot } from './route'

/**
 * Building blocks. Everything in a world is baked into a few big meshes whose shader
 * does the trick: ahead of the car a thing is only laser points, and as the car gets
 * near, the solid version rises out of the ground.
 */
export const TURBO = `vec3 turbo(float x) { x = clamp(x, 0., 1.); vec4 a = vec4(1., x, x*x, x*x*x); vec2 b = a.zw * a.z;
  return clamp(vec3(dot(a, vec4(.13572138, 4.6153926, -42.66032258, 132.13108234)) + dot(b, vec2(-152.94239396, 59.28637943)),
              dot(a, vec4(.09140261, 2.19418839, 4.84296658, -14.18503333)) + dot(b, vec2(4.27729857, 2.82956604)),
              dot(a, vec4(.1066733, 12.64194608, -60.58204836, 110.36276771)) + dot(b, vec2(-89.90310912, 27.34824973))), 0., 1.); }`

export type Uniforms = Record<'uFront' | 'uCar' | 'uTime' | 'uScan' | 'uWindow' | 'uRoad' | 'uLine' | 'uLit', { value: any }>
/** How a surface behaves. Glow is a number from 0 to 1 instead. */
export const WINDOWS = 2, METAL = 3, ROAD = 4, PULSE = 5, GRID = 6, GLASS = 7
type Opt = { mode?: number; glow?: number; seed?: number; still?: boolean; edge?: boolean; flat?: boolean; rot?: [number, number, number] }

const GROW = `float grown = clamp((uFront - aG.y - aG.z * 12.) / 15., 0., 1.);
  float up = grown <= 0. ? 0. : 1. + 2.1 * pow(grown - 1., 3.) + 1.1 * pow(grown - 1., 2.);`
function rise(shader: { vertexShader: string; uniforms: any }, u: Uniforms) {
  Object.assign(shader.uniforms, u)
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec3 aG; attribute vec3 aW; varying vec3 vW; varying vec3 vG; uniform float uFront;')
    .replace('#include <begin_vertex>', `vec3 transformed = position; ${GROW} transformed.y = mix(aG.x - 1.2, position.y, up); vW = aW; vG = vec3(grown, aG.y, aG.z);`)
}

export function solid(u: Uniforms) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 })
  mat.onBeforeCompile = (sh) => {
    rise(sh, u)
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vW; varying vec3 vG; uniform float uCar, uTime, uLit; uniform vec3 uScan, uWindow, uRoad, uLine;
        float rnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float grid(vec2 p, float w) { vec2 g = abs(fract(p - .5) - .5) / max(fwidth(p), vec2(1e-4)); return 1. - min(min(g.x, g.y) / w, 1.); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float kind = floor(vW.z + .01); vec3 glow = vec3(0.); float rough = -1., metal = 0.;
        if (vW.z > 0. && vW.z < 1.5) glow = diffuseColor.rgb * vW.z * 2.2;
        else if (kind == 2.) {
          vec2 c = vW.xy / vec2(1.9, 3.1), f = fract(c); float pane = step(.16, f.x) * step(f.x, .84) * step(.26, f.y) * step(f.y, .8) * step(1., c.y);
          float on = step(1. - uLit, rnd(floor(c) + floor(vG.z * 91.)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .06, .1), pane); glow = uWindow * pane * on * (.45 + .55 * rnd(floor(c) * 1.7 + 3.)); rough = mix(.8, .12, pane);
        } else if (kind == 3.) { rough = .28; metal = .85; }
        else if (kind == 4.) {
          float x = vW.x, y = vW.y, aa = fwidth(x) + .001;
          float dash = smoothstep(.09 + aa, .09, abs(x)) * step(fract(y / 6.), .5), side = smoothstep(.09 + aa, .09, abs(abs(x) - 5.1));
          float mark = max(dash, side); diffuseColor.rgb = mix(uRoad * (.94 + .06 * rnd(floor(vW.xy * 9.))), uLine, mark); glow = uLine * mark * .55;
        } else if (kind == 5.) glow = diffuseColor.rgb * (.35 + 3.2 * smoothstep(.86, 1., fract(vW.x * .035 - uTime * .55 + vG.z)));
        else if (kind == 6.) { float g = max(grid(vW.xy / 2.5, 1.) * .28, grid(vW.xy / 12.5, 1.3) * .8); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), g); glow = vec3(g * .35); }
        else if (kind == 7.) { rough = .06; metal = .35; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (rough >= 0.) roughnessFactor = rough;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = max(metalnessFactor, metal);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float ahead = vG.y + (vG.z < -.5 ? 400. : 0.) - uCar, sweep = exp(-pow((ahead - mod(uTime * 48., 170.)) * .3, 2.)) * step(0., ahead);
        totalEmissiveRadiance += glow + uScan * (sweep * .22 + (1. - vG.x) * step(.001, vG.x) * 1.4);`)
  }
  return mat
}
export function shade(u: Uniforms) {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  mat.onBeforeCompile = (sh) => rise(sh, u)
  return mat
}
function lines(u: Uniforms) {
  const mat = new THREE.LineBasicMaterial({ color: '#ffffff' })
  mat.onBeforeCompile = (sh) => rise(sh, u)
  return mat
}
const scan = (u: Uniforms, o: { stay: number; dark: boolean; dpr: { value: number } }) => new THREE.ShaderMaterial({
  uniforms: { ...u, stay: { value: o.stay }, dpr: o.dpr }, transparent: true, depthWrite: false, clipping: true,
  blending: o.dark ? THREE.AdditiveBlending : THREE.NormalBlending,
  vertexShader: `#include <clipping_planes_pars_vertex>
    attribute vec3 aP; uniform float uFront, uCar, uTime, stay, dpr; varying vec4 c; ${TURBO}
    void main() {
      vec4 mvPosition = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
      float ahead = aP.y - uCar, solid = clamp((uFront - aP.y - aP.z * 12.) / 15., 0., 1.);
      float sweep = exp(-pow((ahead - mod(uTime * 48., 170.)) * .16, 2.));
      float a = max((1. - solid), stay) * smoothstep(230., 120., ahead) * smoothstep(-20., 0., ahead + 14.);
      c = vec4(turbo(.1 + aP.x / 22.) * (${o.stay > 0.9 ? '1.15' : o.dark ? '.75' : '.62'} + sweep * 1.6), a * (${o.dark ? '.8' : '.9'}));
      gl_PointSize = dpr * clamp(70. / -mvPosition.z, 1.6, 5.) * (1. + sweep * .7);
      if (a < .02) gl_Position = vec4(2., 2., 2., 1.);
    }`,
  fragmentShader: `#include <clipping_planes_pars_fragment>
    varying vec4 c; void main() { 
      #include <clipping_planes_fragment>
      if (length(gl_PointCoord - .5) > .5) discard; gl_FragColor = c; }`,
})

const tint = new THREE.Color(), v = new THREE.Vector3(), e = new THREE.Euler(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), local = new THREE.Matrix4()
let count = 0
/** Deterministic noise, so the world is the same on every visit. */
export const rand = (() => { let a = 7; return (lo = 0, hi = 1) => { a = (a * 16807) % 2147483647; return lo + (a / 2147483647) * (hi - lo) } })()

export class Batch {
  private chunks = new Map<number, THREE.BufferGeometry[]>()
  private edges: number[] = []
  private edgeG: number[] = []
  /** `s` is where along the road this appears. `at` places the piece in the world. */
  constructor(private s: number, private at = new THREE.Matrix4()) {}
  move(s: number, at: THREE.Matrix4) { this.s = s; this.at = at; count++; return this }

  add(geo: THREE.BufferGeometry, x: number, y: number, z: number, color: THREE.ColorRepresentation, o: Opt = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone()
    if (o.flat) g.computeVertexNormals()
    local.compose(v.set(x, y, z), q.setFromEuler(e.set(...(o.rot ?? [0, 0, 0]))), one).premultiply(this.at)
    g.applyMatrix4(local)
    const n = g.attributes.position.count, c = new Float32Array(n * 3), G = new Float32Array(n * 3), W = new Float32Array(n * 3)
    const uv = g.attributes.uv, base = this.at.elements[13], seed = o.seed ?? (Math.sin(count * 12.9) * 43758.5) % 1
    tint.set(color)
    for (let i = 0; i < n; i++) {
      c[i * 3] = tint.r; c[i * 3 + 1] = tint.g; c[i * 3 + 2] = tint.b
      G[i * 3] = base; G[i * 3 + 1] = o.still ? -9999 : this.s; G[i * 3 + 2] = Math.abs(seed)
      if (uv) { W[i * 3] = uv.getX(i); W[i * 3 + 1] = uv.getY(i) }
      W[i * 3 + 2] = o.glow ?? o.mode ?? 0
    }
    if (o.edge) {
      const l = new THREE.EdgesGeometry(geo).applyMatrix4(local).attributes.position.array as Float32Array
      for (let i = 0; i < l.length; i += 3) { this.edges.push(l[i], l[i + 1], l[i + 2]); this.edgeG.push(base, this.s, Math.abs(seed)) }
    }
    const out = new THREE.BufferGeometry()
    out.setAttribute('position', g.attributes.position); out.setAttribute('normal', g.attributes.normal)
    out.setAttribute('color', new THREE.BufferAttribute(c, 3)); out.setAttribute('aG', new THREE.BufferAttribute(G, 3)); out.setAttribute('aW', new THREE.BufferAttribute(W, 3))
    const key = Math.floor(this.s / 45)
    this.chunks.has(key) ? this.chunks.get(key)!.push(out) : this.chunks.set(key, [out])
    return this
  }
  /** A box standing on y. Window walls get their panes in metres, so any size works. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: THREE.ColorRepresentation, o: Opt = {}) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv
    for (let i = 0; i < 24; i++) { const face = i >> 2, side = face < 2 ? d : w; uv.setXY(i, uv.getX(i) * side, face === 2 || face === 3 ? 0 : uv.getY(i) * h) }
    return this.add(g, x, y + h / 2, z, color, o)
  }
  tube(x: number, y: number, z: number, top: number, bottom: number, h: number, color: THREE.ColorRepresentation, o: Opt = {}, sides = 18) {
    return this.add(new THREE.CylinderGeometry(top, bottom, h, sides), x, y + h / 2, z, color, o)
  }
  ball(x: number, y: number, z: number, r: number, color: THREE.ColorRepresentation, o: Opt = {}, detail = 2) {
    return this.add(new THREE.IcosahedronGeometry(r, detail), x, y, z, color, o)
  }
  tree(x: number, z: number, h: number, color: THREE.ColorRepresentation, trunk: THREE.ColorRepresentation = '#5a4038') {
    this.tube(x, 0, z, 0.14, 0.24, h * 0.4, trunk, {}, 6)
    for (let i = 0; i < 3; i++) this.add(new THREE.ConeGeometry(h * (0.3 - i * 0.065), h * 0.42, 7), x, h * (0.45 + i * 0.22), z, tint.set(color).offsetHSL(0, 0, i * 0.035).getHex(), { flat: true, rot: [0, i, 0] })
    return this
  }
  /** Ground on both sides of the road. */
  ground(from: number, to: number, color: (s: number, x: number) => THREE.ColorRepresentation, lift: (s: number, x: number) => number, mode = 0) {
    const across = [-78, -62, -48, -36, -27, -20, -14.5, -10, -7, -5.6, 5.6, 7, 10, 14.5, 20, 27, 36, 48, 62, 78]
    for (let a = from; a < to; a += 45) this.strip(a, Math.min(to, a + 45), across, (s, x) => (Math.abs(x) < 6 ? -0.35 : -0.06) + lift(s, x), color, mode)
    return this
  }
  road(from: number, to: number) {
    for (let a = from; a < to; a += 45) this.strip(a, Math.min(to, a + 45), [-5.6, -2.8, 0, 2.8, 5.6], () => 0, () => '#ffffff', ROAD)
    return this
  }
  strip(from: number, to: number, across: number[], lift: (s: number, x: number) => number, color: (s: number, x: number) => THREE.ColorRepresentation, mode: number) {
    const rows = Math.ceil((to - from) / 3), pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = []
    for (let r = 0; r <= rows; r++) for (const x of across) {
      const s = from + ((to - from) * r) / rows
      place(s, x, lift(s, x), v); pos.push(v.x, v.y, v.z); uv.push(x, s); tint.set(color(s, x)); col.push(tint.r, tint.g, tint.b)
    }
    const n = across.length
    for (let r = 0; r < rows; r++) for (let i = 0; i < n - 1; i++) { const a = r * n + i; idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n) }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.setIndex(idx); g.computeVertexNormals()
    const out = g.toNonIndexed(), m = out.attributes.position.count, G = new Float32Array(m * 3), W = new Float32Array(m * 3)
    for (let i = 0; i < m; i++) { G[i * 3 + 1] = -9999; W[i * 3] = out.attributes.uv.getX(i); W[i * 3 + 1] = out.attributes.uv.getY(i); W[i * 3 + 2] = mode }
    // The laser sweep runs along the road too
    for (let i = 0; i < m; i++) { G[i * 3 + 1] = W[i * 3 + 1] - 400; G[i * 3 + 2] = -1 }
    out.deleteAttribute('uv'); out.setAttribute('aG', new THREE.BufferAttribute(G, 3)); out.setAttribute('aW', new THREE.BufferAttribute(W, 3))
    const key = Math.floor(from / 45)
    this.chunks.has(key) ? this.chunks.get(key)!.push(out) : this.chunks.set(key, [out])
  }

  build(scene: THREE.Object3D, u: Uniforms, o: { points: number; stay: number; dark: boolean; dpr: { value: number } }) {
    const mat = solid(u), depth = shade(u), all: THREE.BufferGeometry[] = []
    const parts: { mesh: THREE.Mesh; from: number; first: number }[] = []
    for (const [key, list] of [...this.chunks].sort((a, b) => a[0] - b[0])) {
      const g = mergeGeometries(list)
      const mesh = new THREE.Mesh(g, mat)
      mesh.customDepthMaterial = depth; mesh.castShadow = mesh.receiveShadow = true
      scene.add(mesh); all.push(g); parts.push({ mesh, from: key * 45, first: 0 })
    }
    if (this.edges.length) {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.edges, 3)); g.setAttribute('aG', new THREE.Float32BufferAttribute(this.edgeG, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(new Float32Array(this.edgeG.length), 3))
      scene.add(new THREE.LineSegments(g, lines(u)))
    }
    // Laser points, spread evenly over every surface
    const area: number[] = [], tri: [THREE.BufferGeometry, number][] = []
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
    let sum = 0
    for (const g of all) { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); const flat = g.attributes.aG.getY(i) < -200 ? 0.25 : 1; sum += b.sub(a).cross(c.sub(a)).length() * 0.5 * flat; area.push(sum); tri.push([g, i]) } }
    const P = new Float32Array(o.points * 3), A = new Float32Array(o.points * 3)
    let k = 0, now = -1
    for (let n = 0; n < o.points; n++) {
      const want = ((n + Math.random()) / o.points) * sum
      while (k < area.length - 1 && area[k] < want) k++
      while (now < parts.length - 1 && (now < 0 || all[now] !== tri[k][0])) { now++; parts[now].first = n }
      const [g, i] = tri[k], p = g.attributes.position, G = g.attributes.aG
      let r1 = Math.random(), r2 = Math.random(); if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2 }
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a)
      a.addScaledVector(b, r1).addScaledVector(c, r2)
      P.set([a.x, a.y, a.z], n * 3)
      const land = G.getY(i) < -200, s = land ? G.getY(i) + 400 : G.getY(i)
      A.set([land ? 0.4 : a.y - G.getX(i), s, land ? 0 : G.getZ(i)], n * 3)
    }
    const pg = new THREE.BufferGeometry()
    pg.setAttribute('position', new THREE.BufferAttribute(P, 3)); pg.setAttribute('aP', new THREE.BufferAttribute(A, 3))
    const pts = new THREE.Points(pg, scan(u, o))
    pts.frustumCulled = false; pts.renderOrder = 2
    scene.add(pts)
    for (let i = now + 1; i < parts.length; i++) parts[i].first = o.points
    /** Leave out everything behind the car or lost in the fog. */
    return (from: number, to: number) => {
      let first = o.points, last = 0
      parts.forEach((p, i) => { const on = p.from + 45 + 12 > from && p.from < to; p.mesh.visible = on; if (on) { first = Math.min(first, p.first); last = Math.max(last, parts[i + 1]?.first ?? o.points) } })
      pg.setDrawRange(first, Math.max(0, last - first))
    }
  }
}

/** Lettering painted on a plane. `width` is in metres; the height follows from the text. */
export function lettering(text: string[], o: { color: string; width: number; bg?: string; weight?: number; glow?: number; pad?: number; align?: CanvasTextAlign }) {
  const c = document.createElement('canvas'), x = c.getContext('2d')!, size = 120, pad = (o.pad ?? 0.25) * size
  const font = `${o.weight ?? 700} ${size}px Chakra, sans-serif`
  x.font = font
  const w = Math.max(...text.map((t) => x.measureText(t).width)) + pad * 2, h = size * 1.02 * text.length + pad * 1.5, k = Math.min(1, 2048 / w)
  c.width = Math.ceil(w * k); c.height = Math.ceil(h * k)
  x.scale(k, k); x.font = font; x.textBaseline = 'middle'; x.textAlign = o.align ?? 'center'
  if (o.bg) { x.fillStyle = o.bg; x.fillRect(0, 0, w, h) }
  x.fillStyle = o.color
  text.forEach((t, i) => x.fillText(t, o.align === 'left' ? pad : w / 2, pad * 0.75 + size * (0.55 + i * 1.02)))
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const mat = new THREE.MeshBasicMaterial({ map, transparent: !o.bg, side: o.bg ? THREE.FrontSide : THREE.DoubleSide, alphaTest: o.bg ? 0 : 0.02 })
  mat.color.setScalar(o.glow ?? 1)
  return new THREE.Mesh(new THREE.PlaneGeometry(o.width, (o.width * h) / w), mat)
}
export { spot }
