import * as THREE from 'three'
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** Outline of the body from the side, nose at +x. */
function body(points: [number, number][], width: number, bevel: number) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y)), true, 'catmullrom', 0.18)
  const shape = new THREE.Shape(curve.getPoints(90).map((p) => new THREE.Vector2(p.x, p.y)))
  const g = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, steps: 6 })
  g.translate(0, 0, -(width - bevel * 2) / 2)
  return g
}
/** Pull the sides in towards the roof and round the nose in from above. */
function shapeUp(g: THREE.BufferGeometry, roof: number, nose: number) {
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), t = Math.max(0, (y - 0.75) / 0.75)
    p.setZ(i, p.getZ(i) * (1 - t * roof) * (1 - Math.max(0, Math.abs(x) - 1.35) ** 2 * nose))
  }
  g.deleteAttribute('uv'); g.deleteAttribute('normal')
  return toCreasedNormals(mergeVertices(g, 0.002), 0.75)
}

/** Join a group's own meshes into one per material. */
export function bake(group: THREE.Object3D) {
  const by = new Map<THREE.Material, THREE.BufferGeometry[]>()
  for (const o of [...group.children]) {
    if (!(o instanceof THREE.Mesh) || o.children.length || o.material.transparent || o.material.map) continue
    o.updateMatrix(); const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix)
    for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n)
    by.has(o.material) ? by.get(o.material)!.push(g) : by.set(o.material, [g]); group.remove(o)
  }
  for (const [m, list] of by) { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = true; group.add(o) }
}

export function makeCar(paint: THREE.ColorRepresentation, accent: THREE.ColorRepresentation, own = false) {
  const root = new THREE.Group(), tilt = new THREE.Group()
  root.add(tilt)
  const shell = new THREE.MeshPhysicalMaterial({ color: paint, roughness: 0.22, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08 })
  const glass = new THREE.MeshPhysicalMaterial({ color: '#0b0e16', roughness: 0.05, metalness: 0.5, clearcoat: 1 })
  const dark = new THREE.MeshStandardMaterial({ color: '#14161f', roughness: 0.6 })
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color('#e9fbff').multiplyScalar(2.4) })
  const tail = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2348').multiplyScalar(2.2) })
  const strip = new THREE.MeshBasicMaterial({ color: new THREE.Color(accent).multiplyScalar(1.9) })
  const put = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, to: THREE.Object3D = tilt) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; to.add(o); return o }

  put(shapeUp(body([[2.2, 0.42], [2.24, 0.66], [1.95, 0.86], [1.0, 1.0], [-1.55, 1.06], [-2.12, 0.98], [-2.2, 0.6], [-2.1, 0.36], [0, 0.32]], 1.92, 0.13), 0.14, 0.16), shell)
  put(shapeUp(body([[1.18, 0.96], [0.35, 1.42], [-0.45, 1.52], [-1.2, 1.4], [-1.86, 1.02], [0, 0.92]], 1.62, 0.1), 0.2, 0.05), glass)
  put(shapeUp(body([[0.22, 1.46], [-0.45, 1.55], [-1.05, 1.47], [-0.4, 1.44]], 1.2, 0.04), 0.1, 0), shell)
  put(new THREE.BoxGeometry(3.9, 0.12, 1.86), dark, 0, 0.32)
  for (const z of [-1, 1]) {
    put(new THREE.BoxGeometry(0.12, 0.07, 0.52), lamp, 2.3, 0.73, z * 0.56).rotation.y = z * -0.12
    put(new THREE.BoxGeometry(2.3, 0.04, 0.03), strip, 0, 0.46, z * 0.965)
    put(new THREE.BoxGeometry(0.16, 0.12, 0.26), shell, 0.62, 1.03, z * 0.98)
  }
  put(new THREE.BoxGeometry(0.06, 0.07, 1.5), tail, -2.31, 0.86)
  put(new THREE.BoxGeometry(0.1, 0.17, 1.35), dark, -2.29, 0.42); put(new THREE.BoxGeometry(0.1, 0.13, 1.2), dark, 2.33, 0.45)
  put(new THREE.BoxGeometry(0.05, 0.03, 0.9), strip, 2.37, 0.6)

  // The laser scanner on the roof
  const lidar = new THREE.Group(); lidar.position.set(-0.4, 1.56, 0); tilt.add(lidar)
  put(new THREE.CylinderGeometry(0.2, 0.24, 0.1, 20), dark, 0, 0.05, 0, lidar)
  const spin = new THREE.Group(); lidar.add(spin)
  put(new THREE.CylinderGeometry(0.17, 0.17, 0.2, 20), glass, 0, 0.2, 0, spin)
  put(new THREE.BoxGeometry(0.03, 0.12, 0.16), strip, 0.165, 0.2, 0, spin)
  put(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 20), shell, 0, 0.32, 0, lidar)

  const wheels: { turn: THREE.Group; roll: THREE.Group; front: boolean }[] = []
  const tyre = new THREE.CylinderGeometry(0.37, 0.37, 0.26, 28).rotateX(Math.PI / 2), rim = new THREE.CylinderGeometry(0.25, 0.25, 0.27, 20).rotateX(Math.PI / 2), spoke = new THREE.BoxGeometry(0.44, 0.06, 0.285)
  const alloy = new THREE.MeshStandardMaterial({ color: '#cfd5e2', metalness: 0.9, roughness: 0.25 })
  for (const x of [1.36, -1.36]) for (const z of [-0.88, 0.88]) {
    const turn = new THREE.Group(), roll = new THREE.Group()
    turn.position.set(x, 0.37, z); turn.add(roll); root.add(turn)
    put(tyre, dark, 0, 0, 0, roll); put(rim, dark, 0, 0, 0, roll)
    for (let i = 0; i < 3; i++) put(spoke, alloy, 0, 0, 0, roll).rotation.z = (i * Math.PI) / 3
    wheels.push({ turn, roll, front: x > 0 })
  }
  // Light the headlamps throw ahead
  let beam: THREE.Mesh | undefined
  if (own) {
    const g = new THREE.ConeGeometry(2.6, 13, 24, 1, true).rotateZ(Math.PI / 2).translate(6.5, 0, 0)
    beam = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { power: { value: 1 } },
      vertexShader: 'varying float x, f; void main() { x = position.x / 13.; f = abs(normalize(normalMatrix * normal).z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying float x, f; uniform float power; void main() { gl_FragColor = vec4(vec3(.7, .95, 1.) * pow(1. - x, 2.) * f * f * f * .22 * power, 1.); }',
    }))
    beam.position.set(2.2, 0.7, 0); beam.rotation.z = -0.04; tilt.add(beam)
  }
  for (const g of [tilt, lidar, spin, ...wheels.map((w) => w.roll)]) bake(g)
  // Built with its nose at +x. Turn it to face down the road (-z).
  const holder = new THREE.Group(); root.rotation.y = Math.PI / 2; holder.add(root)
  return { group: holder, tilt, spin, wheels, beam, tail }
}
export type Car = ReturnType<typeof makeCar>
