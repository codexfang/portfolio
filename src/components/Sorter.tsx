import { useEffect, useRef, useState } from 'react'
import { useCell } from './useCell'

const labels = ['Refurbish', 'Recover', 'Dispose']
const kinds = ['laptop', 'phone', 'cable', 'battery'] as const

export default function Sorter() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const sight = useRef<HTMLDivElement>(null)
  const tags = useRef<(HTMLParagraphElement | null)[]>([])
  const [tally, setTally] = useState([0, 0, 0])
  // Fetch the code early, so only the drawing is left to do
  useEffect(() => { const t = setTimeout(() => void import('../cell/sorter'), 1200); return () => clearTimeout(t) }, [])
  const { cell, flat } = useCell(canvas, (el) => import('../cell/sorter').then((m) => m.openSorter(el, {
    sight(s) {
      const d = sight.current
      if (!d) return
      d.hidden = !s
      if (!s) return
      d.style.transform = `translate(${s.x}px, ${s.y}px)`; d.style.width = `${s.w}px`; d.style.height = `${s.h}px`
      if (d.firstElementChild!.textContent !== s.name) d.firstElementChild!.textContent = s.name
    },
    binAt(i, x, y) { const t = tags.current[i]; if (t) t.style.transform = `translate(${x}px, ${y}px) translate(-50%, .3rem)` },
    sorted: (_, bin) => setTally((t) => t.map((n, i) => (i === bin ? n + 1 : n))),
  })))
  return (
    <div className="sorter" data-flat={flat || undefined}>
      <div className="bench">
        <canvas ref={canvas} role="img" aria-label="A robotic arm picking hardware off a bench and sorting it into three bins" />
        <div className="sight" ref={sight} hidden><span /></div>
        {labels.map((l, i) => <p className="tag" key={l} ref={(el) => { tags.current[i] = el }}>{l} <b>{tally[i]}</b></p>)}
      </div>
      <p className="buttons">
        {kinds.map((k) => <button key={k} onClick={() => cell.current?.drop(k)}>Drop a {k}</button>)}
      </p>
    </div>
  )
}
