import { useEffect, useRef, useState, type RefObject } from 'react'

/** Starts a 3D scene once the page has settled, and only when it is about to be seen. */
export function useCell<T extends { close(): void }>(canvas: RefObject<HTMLCanvasElement>, open: (el: HTMLCanvasElement) => Promise<T>) {
  const cell = useRef<T | null>(null)
  const [flat, setFlat] = useState(false)
  useEffect(() => {
    const el = canvas.current!
    let gone = false
    let begun = false
    const begin = () => {
      if (begun || gone) return
      begun = true; io.disconnect(); here.disconnect()
      open(el).then((c) => { if (gone) c.close(); else cell.current = c }).catch(() => setFlat(true))
    }
    // On the road, get ready while the car is still parked at the start.
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && (!document.documentElement.classList.contains('drive') || el.closest('[data-on]'))) begin() }, { rootMargin: '500px' })
    addEventListener('built', begin)
    // Got here before that? Start straight away.
    const stop = el.closest('.stop'), here = new MutationObserver(() => { if (stop!.hasAttribute('data-on')) begin() })
    if (stop) here.observe(stop, { attributes: true, attributeFilter: ['data-on'] })
    const start = () => io.observe(el)
    const wait = 'requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 600 }) : setTimeout(start, 150)
    return () => {
      gone = true; removeEventListener('built', begin); io.disconnect(); here.disconnect(); cell.current?.close(); cell.current = null
      if ('cancelIdleCallback' in window) cancelIdleCallback(wait as number); else clearTimeout(wait)
    }
  }, [])
  return { cell, flat }
}
