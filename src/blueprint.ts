/**
 * Alterect's detection steps and risk formula, ported from its Python backend
 * (backend/app/api/diff.py and risk_proxy.py) to run on a canvas.
 */
export const W = 720
export const H = 450

export type Trade = 'structural' | 'architectural' | 'electrical' | 'plumbing' | 'hvac'
export type Piece = {
  id: string
  name: string
  trade: Trade
  /** Position in the first revision. */
  x: number
  y: number
  w: number
  h: number
  /** Walls slide one way. Everything else moves freely. */
  slide?: 'x' | 'y'
  draw: (c: CanvasRenderingContext2D) => void
}
export type Region = { x: number; y: number; w: number; h: number; kind: 'added' | 'removed' | 'modified' }

const line = (c: CanvasRenderingContext2D, ...p: number[]) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke() }
const ring = (c: CanvasRenderingContext2D, x: number, y: number, r: number, a = 0, b = Math.PI * 2) => { c.beginPath(); c.arc(x, y, r, a, b); c.stroke() }
const outlet = (c: CanvasRenderingContext2D) => { c.lineWidth = 2; ring(c, 12, 12, 9); line(c, 8, 0, 8, 24); line(c, 16, 0, 16, 24) }

export const pieces: Piece[] = [
  { id: 'wall-a', name: 'Load-bearing wall', trade: 'structural', x: 262, y: 34, w: 11, h: 206, slide: 'x', draw: (c) => c.fillRect(0, 0, 11, 206) },
  { id: 'wall-b', name: 'Partition', trade: 'architectural', x: 430, y: 262, w: 255, h: 8, slide: 'y', draw: (c) => { c.lineWidth = 2; c.strokeRect(1, 1, 253, 6) } },
  { id: 'column', name: 'Column', trade: 'structural', x: 408, y: 150, w: 26, h: 26, draw: (c) => { c.lineWidth = 2; c.strokeRect(1, 1, 24, 24); line(c, 1, 1, 25, 25); line(c, 25, 1, 1, 25) } },
  { id: 'door', name: 'Door', trade: 'architectural', x: 288, y: 268, w: 52, h: 52, draw: (c) => { c.lineWidth = 3; line(c, 1, 0, 1, 50); c.lineWidth = 1.5; ring(c, 1, 0, 50, 0, Math.PI / 2) } },
  { id: 'duct', name: 'Supply duct', trade: 'hvac', x: 470, y: 66, w: 176, h: 36, draw: (c) => { c.lineWidth = 2; c.strokeRect(1, 1, 174, 34); c.lineWidth = 1.2; for (const x of [16, 70, 124]) { c.strokeRect(x, 7, 34, 22); line(c, x, 7, x + 34, 29); line(c, x + 34, 7, x, 29) } } },
  { id: 'pipe', name: 'Waste pipe', trade: 'plumbing', x: 74, y: 292, w: 142, h: 92, draw: (c) => { c.lineWidth = 2; line(c, 2, 0, 2, 90, 142, 90); line(c, 12, 0, 12, 80, 142, 80); ring(c, 100, 85, 5); ring(c, 7, 40, 5) } },
  { id: 'sink', name: 'Sink', trade: 'plumbing', x: 470, y: 372, w: 60, h: 40, draw: (c) => { c.lineWidth = 2; c.strokeRect(1, 1, 58, 38); c.beginPath(); c.ellipse(30, 22, 20, 12, 0, 0, Math.PI * 2); c.stroke(); line(c, 30, 1, 30, 14) } },
  { id: 'outlet-a', name: 'Outlet', trade: 'electrical', x: 128, y: 96, w: 24, h: 24, draw: outlet },
  { id: 'outlet-b', name: 'Outlet', trade: 'electrical', x: 604, y: 182, w: 24, h: 24, draw: outlet },
]

/** Walls, windows and room names that never change. */
export function shell(c: CanvasRenderingContext2D) {
  c.lineWidth = 2
  c.strokeRect(24, 24, 672, 402); c.strokeRect(34, 34, 652, 382)
  for (const x of [90, 540]) { c.strokeRect(x, 24, 86, 10); line(c, x, 29, x + 86, 29) }
  c.fillRect(34, 262, 178, 6)
  c.font = '600 13px "Chakra", sans-serif'
  c.fillText('Office', 60, 64); c.fillText('Workshop', 300, 64); c.fillText('Washroom', 560, 306); c.fillText('Plant room', 232, 402)
}

function render(place: (p: Piece) => [number, number]) {
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const x = c.getContext('2d', { willReadFrequently: true })!
  x.strokeStyle = x.fillStyle = '#000'
  shell(x)
  for (const p of pieces) { const [a, b] = place(p); x.save(); x.translate(Math.round(a), Math.round(b)); p.draw(x); x.restore() }
  return x.getImageData(0, 0, W, H).data
}

/** Ink mask: 3 x 3 blur, threshold at 200, then a small dilation. */
function ink(rgba: Uint8ClampedArray) {
  const m = new Uint8Array(W * H), out = new Uint8Array(W * H)
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x, a = (n: number) => rgba[n * 4 + 3]
    const s = 4 * a(i) + 2 * (a(i - 1) + a(i + 1) + a(i - W) + a(i + W)) + a(i - W - 1) + a(i - W + 1) + a(i + W - 1) + a(i + W + 1)
    if (s > 55 * 16) m[i] = 1
  }
  for (let i = W + 1; i < m.length; i++) out[i] = m[i] | m[i - 1] | m[i - W]
  return out
}
/** Grow (or, with grow false, shrink) a mask by r pixels each way. */
function morph(src: Uint8Array, r: number, grow: boolean) {
  const mid = new Uint8Array(src.length), out = new Uint8Array(src.length), hit = grow ? 1 : 0
  for (const [from, to, step, limit] of [[src, mid, 1, W], [mid, out, W, H]] as const)
    for (let i = 0; i < from.length; i++) {
      const at = step === 1 ? i % W : (i / W) | 0
      let v = 1 - hit
      for (let d = -r; d <= r; d++) if (at + d >= 0 && at + d < limit && from[i + d * step] === hit) { v = hit; break }
      to[i] = v
    }
  return out
}

let before: Uint8Array | null = null

export function compare(at: Record<string, [number, number]>) {
  before ??= ink(render((p) => [p.x, p.y]))
  const after = ink(render((p) => at[p.id]))
  const n = W * H, added = new Uint8Array(n), removed = new Uint8Array(n), changed = new Uint8Array(n)
  let pixels = 0
  for (let i = 0; i < n; i++) {
    if (after[i] && !before[i]) added[i] = changed[i] = 1
    else if (before[i] && !after[i]) removed[i] = changed[i] = 1
    pixels += changed[i]
  }
  // Join neighbours, drop specks, then box each island.
  const mask = morph(morph(morph(morph(changed, 2, true), 2, false), 1, false), 1, true)
  const seen = new Uint8Array(n), stack: number[] = [], regions: Region[] = []
  for (let s = 0; s < n; s++) {
    if (!mask[s] || seen[s]) continue
    let x0 = W, x1 = 0, y0 = H, y1 = 0
    stack.push(s); seen[s] = 1
    while (stack.length) {
      const i = stack.pop()!, x = i % W, y = (i / W) | 0
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y
      for (const j of [i - 1, i + 1, i - W, i + W, i - W - 1, i - W + 1, i + W - 1, i + W + 1]) if (j >= 0 && j < n && mask[j] && !seen[j]) { seen[j] = 1; stack.push(j) }
    }
    const w = x1 - x0 + 1, h = y1 - y0 + 1
    if (w * h < 200) continue
    let a = 0, r = 0
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { a += added[y * W + x]; r += removed[y * W + x] }
    regions.push({ x: x0, y: y0, w, h, kind: a > r * 2 ? 'added' : r > a * 2 ? 'removed' : 'modified' })
  }
  return { added, removed, regions, percent: Math.round((pixels / n) * 10000) / 100 }
}

const WEIGHT: Record<Trade, number> = { structural: 25, electrical: 20, plumbing: 20, hvac: 15, architectural: 10 }
const step = (v: number, table: [number, number][], rest: number) => table.find(([over]) => v > over)?.[1] ?? rest

export function risk(regions: Region[], percent: number, trades: Trade[]) {
  const n = regions.length
  if (!n) return { score: 0, level: 'No changes', factors: [['Extent', 0, 30], ['Volume', 0, 20], ['Trade impact', 0, 25], ['Composition', 0, 15], ['Concentration', 0, 10]] as [string, number, number][] }
  const share = (k: Region['kind']) => regions.filter((r) => r.kind === k).length / n
  const average = regions.reduce((s, r) => s + (r.w * r.h) / (W * H), 0) / n * 100
  const factors: [string, number, number][] = [
    ['Extent', step(percent, [[20, 30], [10, 22], [5, 14], [2, 6]], 1), 30],
    ['Volume', step(n, [[30, 20], [15, 15], [8, 10], [3, 5]], 1), 20],
    ['Trade impact', Math.max(5, ...trades.map((t) => WEIGHT[t])), 25],
    ['Composition', share('removed') > 0.4 ? 15 : share('removed') > 0.2 ? 10 : share('modified') > 0.6 ? 8 : share('added') > 0.6 ? 4 : 6, 15],
    ['Concentration', step(average, [[5, 10], [2, 6], [0.5, 3]], 1), 10],
  ]
  const score = factors.reduce((s, f) => s + f[1], 0)
  return { score, level: score >= 65 ? 'High risk' : score >= 35 ? 'Medium risk' : 'Low risk', factors }
}
