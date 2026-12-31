import { useEffect, useRef, useState, type RefObject } from 'react'

/** Starts a 3D scene once the page has settled, and only when it is about to be seen. */
export function useCell<T extends { close(): void }>(canvas: RefObject<HTMLCanvasElement>, open: (el: HTMLCanvasElement) => Promise<T>) {
  const cell = useRef<T | null>(null)
  const [flat, setFlat] = useState(false)
  useEffect(() => {
    const el = canvas.current!
    let gone = false
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      open(el).then((c) => { if (gone) c.close(); else cell.current = c }).catch(() => setFlat(true))
    }, { rootMargin: '500px' })
    const start = () => io.observe(el)
    const wait = 'requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 600 }) : setTimeout(start, 150)
    return () => {
      gone = true; io.disconnect(); cell.current?.close(); cell.current = null
      if ('cancelIdleCallback' in window) cancelIdleCallback(wait as number); else clearTimeout(wait)
    }
  }, [])
  return { cell, flat }
}
