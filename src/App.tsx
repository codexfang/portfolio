import { Fragment, memo, useCallback, useEffect, useRef, useState, type MouseEvent, type RefObject } from 'react'
import { ChevronRight } from 'lucide-react'
import { site } from './data/site'
import { roles, datesOf } from './data/experience'
import { projects } from './data/projects'
import { skills } from './data/skills'
import { stopAt, stops, titleOf, to, type Stop } from './data/stops'
import type { Drive as Driving } from './world/drive'
import Blueprint, { Report } from './components/Blueprint'
import Sorter from './components/Sorter'
import Contact, { Connect } from './components/Contact'

type Drive = Awaited<Driving>
const demos: Record<string, () => JSX.Element> = { alterect: Blueprint, stratus: Sorter }

/** The stops named in the header. */
const route = [
  { id: 'top', name: 'Home' }, { id: 'about', name: 'About' }, { id: 'experience', name: 'Experience' },
  { id: projects[0].slug, name: 'Projects' }, { id: 'skills', name: 'Skills' }, { id: 'contact', name: 'Contact' },
].map((r) => ({ ...r, at: stops.findIndex((s) => s.id === r.id) }))

/** On a phone these fold up into a list you tap. Everywhere else they're always open. */
function Highlight({ title, text }: { title: string; text: string }) {
  const [open, setOpen] = useState(false)
  return <li data-open={open || undefined}><h3><button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{title}</button></h3><p>{text}</p></li>
}

/** Phones only: the button in the corner of every box that drives on to the next one. */
function Onward({ from }: { from: string }) {
  const next = stops[stops.findIndex((s) => s.id === from) + 1]
  return <a className="onward" href={to(next.id)} aria-label={`Next stop: ${next.name}`}>Next<ChevronRight aria-hidden="true" strokeWidth={3} /></a>
}

/** No 3D here: take the still picture away and show the page itself. */
function plain() {
  const h = document.documentElement.classList, waiting = h.contains('loading'), stop = stopAt(location)
  h.remove('loading', 'settling', 'first')
  if (waiting && stop && stop.id !== 'top') document.getElementById(stop.id)?.scrollIntoView()
}

/** Shows a stop's address and title in the browser. `quiet` adds nothing to the back button. */
function address(stop: Stop, quiet = false) {
  if (import.meta.env.BASE_URL !== '/') return
  if (document.title !== titleOf(stop)) document.title = titleOf(stop)
  if (location.pathname + location.hash === to(stop.id)) return
  try { history[quiet ? 'replaceState' : 'pushState'](null, '', to(stop.id) + location.search) } catch { /* too many changes at once, or an embedded page */ }
}

/** Phones only: under every box, the way back to the one before. */
function Back({ from }: { from: string }) {
  const last = stops[stops.findIndex((s) => s.id === from) - 1]
  return <a className="back" href={to(last.id)} aria-label={`Back to ${last.name}`}><i /><i /><i />Back</a>
}

/** Every stop. Kept apart from the header, so passing one doesn't draw them all again. */
const Stops = memo(function Stops({ world, connect }: { world: RefObject<HTMLElement>; connect: (e: MouseEvent) => void }) {
  return (
    <main className="world" ref={world}>
      <section className="stop home" id="top">
        <img className="shot" src="/jason-fang-960.webp" srcSet="/jason-fang-480.webp 480w, /jason-fang-960.webp 960w" sizes="(max-width: 800px) 50vw, 38vw" width="960" height="1006" alt="Jason Fang, software engineer and founder at UC Berkeley" {...{ fetchpriority: 'high' }} />
        <div>
          <h1>{site.name}</h1>
          <p>{site.intro}</p>
          <p className="row"><a className="button" href={to('about')}>Start driving</a><a className="button line-only" href={to('contact')} onClick={connect}>Get in touch</a></p>
        </div>
      </section>

      <section className="stop sign about" id="about">
        <Onward from="about" />
        <h2>About</h2>
        <p>{site.about}</p>
        <dl>{site.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>
        <Back from="about" />
      </section>

      <section className="stop sign exits" id="experience">
        <Onward from="experience" />
        <h2>Experience</h2>
        <ol>{roles.map((r) => <li key={r.slug}><a href={to(r.slug)}><b>{r.short ?? r.company}</b><span>{r.role}</span><i>{datesOf(r)}</i></a></li>)}</ol>
        <Back from="experience" />
      </section>
      {roles.map((r) => (
        <article className={`stop sign role${(r.short ?? r.company).length > 24 ? ' long' : ''}`} id={r.slug} key={r.slug}>
          <Onward from={r.slug} />
          <h3>{r.short ?? r.company}</h3>
          <p className="job">{r.role}</p>
          <p className="when"><span>{r.type}</span><span>{datesOf(r)}</span></p>
          <p>{r.text}</p>
          {r.links && <p className="row">{r.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener">{l.label}</a>)}</p>}
          <Back from={r.slug} />
        </article>
      ))}
      {projects.map((p) => {
        const Demo = demos[p.slug]
        return (
          <Fragment key={p.slug}>
            <article className="stop sign project" id={p.slug}>
              <div>
                <Onward from={p.slug} />
                <h2>{p.title}</h2>
                <p className="job">{p.line}</p>
                <p>{p.text}</p>
                <p className="row">{p.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener">{l.label}</a>)}</p>
              </div>
              <div className="demo"><Demo /></div>
              <Back from={p.slug} />
            </article>
            <section className="stop sign build" id={`${p.slug}-build`}>
              <Onward from={`${p.slug}-build`} />
              <h2>How {p.title} works</h2>
              {p.slug === 'alterect' && <Report />}
              <ul>{p.highlights.map((h) => <Highlight key={h.title} {...h} />)}</ul>
              <Back from={`${p.slug}-build`} />
            </section>
          </Fragment>
        )
      })}

      <section className="stop sign skills" id="skills">
        <Onward from="skills" />
        <h2>Skills</h2>
        <div>{skills.map((g) => <section key={g.group}><h3>{g.group}</h3><ul>{g.items.map((x) => <li key={x}>{x}</li>)}</ul></section>)}</div>
        <Back from="skills" />
      </section>

      <Contact back={<Back from="contact" />} />
    </main>
  )
})

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null), world = useRef<HTMLElement>(null)
  const line = useRef<HTMLDivElement>(null), speed = useRef<HTMLElement>(null), hud = useRef<HTMLDivElement>(null), mark = useRef<HTMLAnchorElement>(null), tip = useRef<HTMLParagraphElement>(null), drive = useRef<Drive>(null)
  const [index, setIndex] = useState(0), [open, setOpen] = useState(false)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let gone = false
    import('./world/drive').then(async ({ startDrive, whereIs }) => {
      if (gone) return
      const marks = route.map((r) => whereIs(r.id))
      let shown = -1, done = '', shownMph = -1
      const d = await startDrive({
        canvas: canvas.current!, world: world.current!,
        onReady: () => { canvas.current!.dataset.on = ''; const h = document.documentElement.classList; if (h.replace('loading', 'settling')) setTimeout(() => h.remove('settling', 'first'), 1000) },
        onFail: () => { delete canvas.current?.dataset.on; drive.current = null; plain() },
        onStatus({ s, index, mph, busy, parked }) {
          if (parked) address(stops[index], true)
          if (index !== shown) { shown = index; setIndex(index) }
          tip.current!.toggleAttribute('data-away', s > 1.5)
          hud.current!.toggleAttribute('data-away', busy || index === stops.length - 1)
          let k = 0
          while (k < marks.length - 2 && s >= marks[k + 1]) k++
          const now = ((k + Math.min(1, Math.max(0, (s - marks[k]) / (marks[k + 1] - marks[k])))) / (marks.length - 1)).toFixed(4), fast = Math.round(mph)
          if (now !== done) { done = now; line.current!.style.setProperty('--done', now) }
          if (fast !== shownMph) { shownMph = fast; speed.current!.textContent = String(fast); mark.current!.style.setProperty('--v', String(Math.min(1, fast / 85))) }
        },
      })
      if (gone) d?.close(); else drive.current = d
    }).catch((e) => { console.error(e); plain() })
    return () => { gone = true; drive.current?.close(); drive.current = null }
  }, [])

  // Every stop has its own address. Links drive there, and so do the back and forward buttons.
  useEffect(() => {
    const visit = (id: string, now: boolean) => { if (!drive.current?.go(id, now)) document.getElementById(id)?.scrollIntoView({ behavior: now ? 'instant' : 'auto' }) }
    const click = (e: globalThis.MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="/"]')
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const stop = stopAt({ pathname: a.getAttribute('href')!, hash: '' }); if (!stop) return
      e.preventDefault(); visit(stop.id, false); address(stop)
    }
    const back = () => { const stop = stopAt(location); if (stop) { visit(stop.id, true); address(stop, true) } }
    const start = stops.indexOf(stopAt(location)!)
    if (start > 0) { setIndex(start); line.current!.style.setProperty('--done', String(route.reduce((a, r, i) => (start >= r.at ? i : a), 0) / (route.length - 1))) }
    if (start >= 0) back()
    document.addEventListener('click', click); addEventListener('popstate', back)
    return () => { document.removeEventListener('click', click); removeEventListener('popstate', back) }
  }, [])

  const here = route.reduce((a, r, i) => (index >= r.at ? i : a), 0), ahead = stops[index + 1]

  /** Opens the message popup. Without scripts the link still goes to the contact section. */
  const connect = useCallback((e: MouseEvent) => { e.preventDefault(); setOpen(true) }, [])

  return (
    <>
      <a className="skip" href={to('about')}>Skip to content</a>
      <canvas className="road" ref={canvas} aria-hidden="true" />
      <header className="dash">
        <a className="mark" ref={mark} href={to('top')} aria-label="JF, back to the start"><i aria-hidden="true" /><b aria-hidden="true">JF</b></a>
        <nav aria-label="Route">
          <div className="line" ref={line} aria-hidden="true"><i /><b /></div>
          <ol>{route.map((r, i) => <li key={r.id}><a href={to(r.id)} aria-current={i === here ? 'location' : undefined} data-past={i < here || undefined}>{r.name}</a></li>)}</ol>
        </nav>
        <a className="button" href={to('contact')} onClick={connect}>Get in touch</a>
      </header>

        <Stops world={world} connect={connect} />

      <p className="tip" ref={tip}><b>Tap to drive.</b> Hold to keep going.</p>
      <div className="hud" ref={hud}>
        <p className="mph" aria-hidden="true"><b ref={speed}>0</b> mph</p>
        {ahead && <button className="next" onClick={() => drive.current?.next()}><span>Next stop:</span><b>{ahead.name}</b></button>}
      </div>
      <Connect open={open} onClose={() => setOpen(false)} />
    </>
  )
}
