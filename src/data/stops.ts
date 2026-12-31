import { site } from './site'
import { roles } from './experience'
import { projects } from './projects'
import { skills } from './skills'

/** One stop on the road. `path` is its address: "about" is jasonships.com/about. */
export type Stop = { id: string; name: string; path: string; about: string }

/** Shorter addresses for stops whose id is long. */
const SHORT: Record<string, string> = { 'true-nature-environmental-restoration-foundation': 'tnerf', 'mlt-career-prep': 'mlt' }

/** Every stop on the road, in order. `about` is the description shown when its link is shared. */
export const stops: Stop[] = [
  { id: 'top', name: 'Home', path: '', about: site.description },
  { id: 'about', name: 'About', path: 'about', about: site.about },
  { id: 'experience', name: 'Experience', path: 'experience', about: `Where ${site.name} has worked: ${roles.map((r) => r.short ?? r.company).join(', ')}.` },
  ...roles.map((r) => ({ id: r.slug, name: r.short ?? r.company, path: SHORT[r.slug] ?? r.slug, about: `${r.role}, ${r.company}. ${r.text}` })),
  ...projects.flatMap((p) => [
    { id: p.slug, name: p.title, path: p.slug, about: `${p.line}. ${p.text}` },
    { id: `${p.slug}-build`, name: `How ${p.title} works`, path: `how-${p.slug}-works`, about: `How ${p.title} works: ${p.highlights.map((h) => h.title).join(', ')}.` },
  ]),
  { id: 'skills', name: 'Skills', path: 'skills', about: `What ${site.name} works with: ${skills.map((g) => g.items.slice(0, 4).join(', ')).join(', ')} and more.` },
  { id: 'contact', name: 'Contact', path: 'contact', about: `Send ${site.name} a message.` },
]

const byId = new Map(stops.map((s) => [s.id, s]))
/** The address of a stop, for links. */
export const to = (id: string) => `/${byId.get(id)?.path ?? ''}`
export const titleOf = (s: Stop) => (s.id === 'top' ? site.title : `${s.name} | ${site.name}`)
/** Which stop an address points to. Older links like /#about still work. */
export function stopAt({ pathname, hash }: { pathname: string; hash: string }) {
  const key = hash.length > 1 ? hash.slice(1) : pathname.replace(/^\/|\/$|\.html$/g, '')
  return stops.find((s) => s.id === key || s.path === key)
}
