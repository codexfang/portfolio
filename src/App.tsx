import { useEffect, useRef, useState } from 'react'
import { site } from './data/site'
import { roles, datesOf } from './data/experience'
import { projects } from './data/projects'
import { skills } from './data/skills'
import type { Drive as Driving } from './world/drive'
import Blueprint from './components/Blueprint'
import Sorter from './components/Sorter'
import Contact from './components/Contact'

type Drive = Awaited<Driving>
const demos: Record<string, () => JSX.Element> = { alterect: Blueprint, stratus: Sorter }

/** Every stop on the road, in order. */
const stops = [
  { id: 'top', name: 'Home' }, { id: 'about', name: 'About' }, { id: 'skills', name: 'Skills' }, { id: 'experience', name: 'Experience' },
  ...roles.map((r) => ({ id: r.slug, name: r.company })), ...projects.map((p) => ({ id: p.slug, name: p.title })), { id: 'contact', name: 'Get in touch' },
]
/** The stops named in the header. */
const route = [
  { id: 'top', name: 'Home' }, { id: 'about', name: 'About' }, { id: 'skills', name: 'Skills' }, { id: 'experience', name: 'Experience' },
  { id: projects[0].slug, name: 'Projects' }, { id: 'contact', name: 'Contact' },
].map((r) => ({ ...r, at: stops.findIndex((s) => s.id === r.id) }))

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null), world = useRef<HTMLElement>(null)
  const line = useRef<HTMLDivElement>(null), speed = useRef<HTMLElement>(null), hud = useRef<HTMLDivElement>(null), drive = useRef<Drive>(null)
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let gone = false
    import('./world/drive').then(async ({ startDrive, whereIs }) => {
      if (gone) return
      const marks = route.map((r) => whereIs(r.id))
      let shown = -1
      const d = await startDrive({
        canvas: canvas.current!, world: world.current!,
        onReady: () => { canvas.current!.dataset.on = '' },
        onFail: () => { delete canvas.current?.dataset.on; drive.current = null },
        onStatus({ s, index, mph, busy }) {
          if (index !== shown) { shown = index; setIndex(index) }
          hud.current!.toggleAttribute('data-away', busy || index === stops.length - 1)
          let k = 0
          while (k < marks.length - 2 && s >= marks[k + 1]) k++
          line.current!.style.setProperty('--done', String((k + Math.min(1, Math.max(0, (s - marks[k]) / (marks[k + 1] - marks[k])))) / (marks.length - 1)))
          speed.current!.textContent = String(Math.round(mph))
        },
      })
      if (gone) d?.close(); else drive.current = d
    }).catch((e) => console.error(e))
    return () => { gone = true; drive.current?.close(); drive.current = null }
  }, [])

  const here = route.reduce((a, r, i) => (index >= r.at ? i : a), 0), ahead = stops[index + 1]

  return (
    <>
      <a className="skip" href="#about">Skip to content</a>
      <canvas className="road" ref={canvas} aria-hidden="true" />
      <header className="dash">
        <a className="mark" href="#top"><img src="/jason-fang-thumb.webp" width="160" height="160" alt="" />{site.name}</a>
        <nav aria-label="Route">
          <div className="line" ref={line} aria-hidden="true"><i /><b /></div>
          <ol>{route.map((r, i) => <li key={r.id}><a href={`#${r.id}`} aria-current={i === here ? 'location' : undefined} data-past={i < here || undefined}>{r.name}</a></li>)}</ol>
        </nav>
        <a className="button" href="#contact">Get in touch</a>
      </header>

        <main className="world" ref={world}>
          <section className="stop home" id="top">
            <img className="shot" src="/jason-fang-960.webp" srcSet="/jason-fang-480.webp 480w, /jason-fang-960.webp 960w" sizes="(max-width: 800px) 1px, 34vw" width="960" height="1006" alt="Jason Fang" {...{ fetchpriority: 'high' }} />
            <div>
              <h1>{site.name}</h1>
              <div className="plate">
                <p>{site.intro}</p>
                <p className="row"><a className="button" href="#about">Start driving</a><a className="button line-only" href="#contact">Get in touch</a><a href={site.linkedin} rel="me">LinkedIn</a><a href={site.github} rel="me">GitHub</a></p>
              </div>
            </div>
          </section>

          <section className="stop sign about" id="about">
            <h2>About</h2>
            <div>
              {site.about.map((p) => <p key={p}>{p}</p>)}
              <dl>{site.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>
            </div>
          </section>
          <section className="stop sign skills" id="skills">
            <h2>Skills</h2>
            {skills.map((g) => <div key={g.group}><h3>{g.group}</h3><ul>{g.items.map((x) => <li key={x}>{x}</li>)}</ul></div>)}
          </section>

          <section className="stop sign exits" id="experience">
            <h2>Experience</h2>
            <ol>{roles.map((r) => <li key={r.slug}><a href={`#${r.slug}`}><b>{r.company}</b><span>{r.role}</span><i>{datesOf(r)}</i></a></li>)}</ol>
          </section>
          {roles.map((r) => (
            <article className="stop sign role" id={r.slug} key={r.slug}>
              <h3>{r.company}{r.short && <> <span>({r.short})</span></>}</h3>
              <p className="job">{r.role}</p>
              <p className="when">{r.type}, {r.upcoming ? 'incoming summer 2027' : datesOf(r)}</p>
              <p>{r.text}</p>
              {r.links && <p className="row">{r.links.map((l) => <a key={l.url} href={l.url}>{l.label}</a>)}</p>}
            </article>
          ))}
          {projects.map((p) => {
            const Demo = demos[p.slug]
            return (
              <article className="stop sign project" id={p.slug} key={p.slug}>
                <header>
                  <h2>{p.title}</h2>
                  <div><p className="job">{p.line}</p><p>{p.text}</p><p className="row">{p.links.map((l) => <a key={l.url} href={l.url}>{l.label}</a>)}</p></div>
                </header>
                {Demo && <><Demo /><p className="try">{p.demo}</p></>}
                <ul>{p.highlights.map((h) => <li key={h.title}><h3>{h.title}</h3><p>{h.text}</p></li>)}</ul>
              </article>
            )
          })}

          <Contact />
        </main>

      <div className="hud" ref={hud}>
        <p className="keys" aria-hidden="true"><kbd data-dir="up" /> drive <kbd data-dir="left" /><kbd data-dir="right" /> steer</p>
        <div className="wheel" aria-hidden="true">
          <button tabIndex={-1} data-key="left"><kbd data-dir="left" /></button><button tabIndex={-1} data-key="right"><kbd data-dir="right" /></button>
        </div>
        <p className="mph" aria-hidden="true"><b ref={speed}>0</b> mph</p>
        {ahead && <button className="next" onClick={() => drive.current?.next()}><span>Next stop</span><b>{ahead.name}</b></button>}
      </div>
    </>
  )
}
