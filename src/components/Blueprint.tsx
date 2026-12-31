import { useEffect, useRef, useSyncExternalStore, type PointerEvent } from 'react'
import { W, H, pieces, shell, compare, risk, type Piece, type Trade } from '../blueprint'

type At = Record<string, [number, number]>
const original = (): At => Object.fromEntries(pieces.map((p) => [p.id, [p.x, p.y]]))
const FT = 0.06 // feet in a pixel
const ADDED = '#3df58b'
const COLOR = { added: ADDED, removed: '#ff5470', modified: '#ffffff' }
/** A hex colour as one little-endian pixel. */
const pixel = (hex: string) => { const n = parseInt(hex.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0 }
const LABEL = { added: 'Added', removed: 'Removed', modified: 'Modified' }
const clampTo = (p: Piece, x: number, y: number): [number, number] => [
  p.slide === 'y' ? p.x : Math.max(38, Math.min(682 - p.w, x)),
  p.slide === 'x' ? p.y : Math.max(38, Math.min(412 - p.h, y)),
]

type Result = { score: ReturnType<typeof risk>; count: number; moved: { id: string; name: string; trade: Trade; by: string }[] }
/** The latest comparison, shared by the drawing and its report. */
let latest: Result | null = null
const readers = new Set<() => void>()
const setResult = (r: Result) => { latest = r; readers.forEach((f) => f()) }
const useResult = () => useSyncExternalStore((f) => { readers.add(f); return () => { readers.delete(f) } }, () => latest, () => null)

/** A floor plan you can rearrange, with the change detection running as you do. */
export default function Blueprint() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const at = useRef<At>({ ...original(), 'wall-a': [304, 34], 'outlet-b': [560, 206], pipe: [96, 306] })
  const goal = useRef<At | null>(null)
  const drag = useRef<{ p: Piece; dx: number; dy: number } | null>(null)
  const over = useRef<string | null>(null)
  const kick = useRef(() => {})

  useEffect(() => {
    const el = canvas.current!, c = el.getContext('2d')!
    const layer = document.createElement('canvas'); layer.width = W; layer.height = H
    const lc = layer.getContext('2d')!, img = lc.createImageData(W, H)
    let regions: ReturnType<typeof compare>['regions'] = [], frame = 0, dirty = true, ran = 0, visible = false

    function detect() {
      const r = compare(at.current)
      regions = r.regions
      const px = new Uint32Array(img.data.buffer), add = pixel(COLOR.added), cut = pixel(COLOR.removed)
      for (let i = 0; i < px.length; i++) px[i] = r.added[i] ? add : r.removed[i] ? cut : 0
      lc.putImageData(img, 0, 0)
      const moved = pieces.flatMap((p) => {
        const [x, y] = at.current[p.id], d = Math.hypot(x - p.x, y - p.y)
        return d < 2 ? [] : [{ id: p.id, name: p.name, trade: p.trade, by: (d * FT).toFixed(1) }]
      })
      setResult({ score: risk(regions, r.percent, moved.map((m) => m.trade)), count: regions.length, moved })
    }
    function draw(now: number) {
      frame = 0
      const g = goal.current
      if (g) {
        let near = true
        for (const p of pieces) {
          const a = at.current[p.id], b = g[p.id]
          a[0] += (b[0] - a[0]) * 0.16; a[1] += (b[1] - a[1]) * 0.16
          if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.6) near = false
          else { a[0] = b[0]; a[1] = b[1] }
        }
        dirty = true
        if (near) goal.current = null
      }
      const settled = !g && !drag.current
      if (dirty && (settled || now - ran > 45)) { detect(); ran = now; dirty = false }
      const s = el.width / W
      c.setTransform(s, 0, 0, s, 0, 0)
      c.clearRect(0, 0, W, H)
      c.strokeStyle = 'rgb(255 255 255 / .1)'; c.lineWidth = 1
      c.beginPath()
      for (let x = 24; x <= W; x += 24) { c.moveTo(x, 0); c.lineTo(x, H) }
      for (let y = 18; y <= H; y += 24) { c.moveTo(0, y); c.lineTo(W, y) }
      c.stroke()
      c.strokeStyle = c.fillStyle = '#fff'
      shell(c)
      for (const p of pieces) {
        const [x, y] = at.current[p.id]
        c.save(); c.translate(x, y); p.draw(c); c.restore()
        if (over.current === p.id || drag.current?.p === p) { c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.setLineDash([5, 4]); c.strokeRect(x - 8, y - 8, p.w + 16, p.h + 16); c.setLineDash([]) }
      }
      c.drawImage(layer, 0, 0, W, H)
      const size = Math.max(11, 9.5 * (W / el.clientWidth)) // stays readable on a phone
      c.font = `700 ${size}px "Chakra", sans-serif`
      for (const r of regions) {
        c.strokeStyle = c.fillStyle = COLOR[r.kind]; c.lineWidth = 1.5
        c.strokeRect(r.x - 5, r.y - 5, r.w + 10, r.h + 10)
        const w = c.measureText(LABEL[r.kind]).width + 10, tall = size + 5, y = r.y - 5 - tall < 2 ? r.y + r.h + 5 : r.y - 5 - tall
        c.fillRect(r.x - 5.75, y, w, tall)
        c.fillStyle = '#120b0e'; c.fillText(LABEL[r.kind], r.x - 0.75, y + size)
      }
      if (visible && (goal.current || dirty)) kick.current()
    }
    kick.current = () => { frame ||= requestAnimationFrame(draw) }
    const touch = () => { dirty = true; kick.current() }
    el.addEventListener('changed', touch)
    const ro = new ResizeObserver(() => { el.width = el.clientWidth * Math.min(devicePixelRatio, 2); el.height = (el.width / W) * H; kick.current() })
    ro.observe(el)
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick.current() }, { rootMargin: '200px' })
    io.observe(el)
    document.fonts?.ready.then(touch)
    return () => { cancelAnimationFrame(frame); ro.disconnect(); io.disconnect(); el.removeEventListener('changed', touch) }
  }, [])

  const spot = (e: PointerEvent) => { const r = canvas.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H] }
  const find = (x: number, y: number) => {
    const pad = 11
    return [...pieces].sort((a, b) => a.w * a.h - b.w * b.h).find((p) => { const [a, b] = at.current[p.id]; return x > a - pad && x < a + p.w + pad && y > b - pad && y < b + p.h + pad })
  }
  const changed = () => canvas.current!.dispatchEvent(new Event('changed'))
  const move = (to: At) => { goal.current = to; changed() }

  function shuffle() {
    const to = original()
    const picks = [...pieces].sort(() => Math.random() - 0.5).slice(0, 2 + Math.floor(Math.random() * 3))
    for (const p of picks) to[p.id] = clampTo(p, p.x + (Math.random() - 0.5) * 190, p.y + (Math.random() - 0.5) * 150)
    move(to)
  }

  return (
    <div className="sheet">
      <canvas
        ref={canvas} role="img" aria-label="A floor plan with changes since the last revision marked in green and red"
        onPointerDown={(e) => { const [x, y] = spot(e), p = find(x, y); if (!p) return; e.currentTarget.setPointerCapture(e.pointerId); goal.current = null; const [a, b] = at.current[p.id]; drag.current = { p, dx: x - a, dy: y - b }; e.currentTarget.style.cursor = 'grabbing' }}
        onPointerMove={(e) => {
          const [x, y] = spot(e), d = drag.current
          if (d) { at.current[d.p.id] = clampTo(d.p, x - d.dx, y - d.dy); return changed() }
          const p = find(x, y)
          if (over.current !== (p?.id ?? null)) { over.current = p?.id ?? null; e.currentTarget.style.cursor = p ? (p.slide ? (p.slide === 'x' ? 'ew-resize' : 'ns-resize') : 'grab') : ''; kick.current() }
        }}
        onPointerUp={(e) => { drag.current = null; e.currentTarget.style.cursor = ''; changed() }}
        onPointerCancel={() => { drag.current = null }}
        onPointerLeave={() => { over.current = null; kick.current() }}
        onTouchStart={() => {}}
      />
      <p className="buttons">
        <button onClick={shuffle}>Shuffle the revision</button>
        <button onClick={() => move(original())}>Undo all changes</button>
      </p>
    </div>
  )
}

/** The risk score for whatever the drawing looks like right now. */
export function Report() {
  const result = useResult(), s = result?.score
  return (
    <div className="report" aria-live="polite">
      <p className="score"><b>{s?.score ?? 0}</b><span>{s?.level ?? 'No changes'}<br />{result?.count === 1 ? '1 region' : `${result?.count ?? 0} regions`} flagged</span></p>
      <ul className="factors">
        {(s?.factors ?? []).map(([n, v, max]) => <li key={n}><span>{n}</span><i><i style={{ width: `${(v / max) * 100}%` }} /></i><b>{v}/{max}</b></li>)}
      </ul>
      <ul className="alerts">
        {result?.moved.map((m) => <li key={m.id}><b>#{m.trade}</b> {m.name} moved {m.by} ft</li>)}
        {result && !result.moved.length && <li>Both revisions match. Nobody gets an alert.</li>}
      </ul>
    </div>
  )
}
