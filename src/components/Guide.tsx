import { Instagram, Youtube } from 'lucide-react'
import { guides, type Guide as Entry } from '../data/guide'
import { site } from '../data/site'
import { Tiktok } from './Contact'

const out = { target: '_blank', rel: 'noopener' }
const youtubeId = (url = '') => url.match(/(?:shorts\/|v=|youtu\.be\/)([\w-]{11})/)?.[1]

function Video({ title, video }: { title: string; video: NonNullable<Entry['video']> }) {
  const id = youtubeId(video.youtube)
  const links = [
    { name: 'Instagram', url: video.instagram, Icon: Instagram }, { name: 'TikTok', url: video.tiktok, Icon: Tiktok }, { name: 'YouTube', url: video.youtube, Icon: Youtube },
  ].filter((l) => l.url)
  return (
    <div className="watch">
      {id && <iframe src={`https://www.youtube-nocookie.com/embed/${id}`} title={`Video: ${title}`} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" />}
      <div>
        <h3>Watch the video</h3>
        <ul>{links.map(({ name, url, Icon }) => <li key={name}><a href={url} {...out}><Icon aria-hidden="true" strokeWidth={1.75} />{name}</a></li>)}</ul>
      </div>
    </div>
  )
}

/** jasonships.com/guide. Plain HTML with no script, so it opens right away from a message. */
export default function Guide() {
  return (
    <>
      <header>
        <a className="mark" href="/" aria-label="JF, home"><i aria-hidden="true" /><b aria-hidden="true">JF</b></a>
        <a href="/">Portfolio</a>
      </header>
      <main>
        <h1>The guide</h1>
        <p>Links and details from my videos, newest first.</p>
        {guides.length > 1 && <nav aria-label="In this guide"><ul>{guides.map((g) => <li key={g.id}><a href={`#${g.id}`}>{g.title}</a></li>)}</ul></nav>}
        {guides.map((g) => (
          <article className="sign" id={g.id} key={g.id}>
            <div>
              <h2>{g.title}</h2>
              <p>{g.text}</p>
              {g.closed ? <p className="closed">This one has closed.</p> : <a className="button" href={g.link.url} {...out}>{g.link.label}</a>}
            </div>
            <dl>{g.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>
            {g.sections.map((s) => <section key={s.title}><h3>{s.title}</h3><ul>{s.points.map((t) => <li key={t}>{t}</li>)}</ul></section>)}
            {g.video && <Video title={g.title} video={g.video} />}
            <p className="checked">Last checked {g.checked}. Details can change, so read the official page too.</p>
          </article>
        ))}
      </main>
      <footer>
        <p>© 2026 {site.name}</p>
        <ul><li><a href={site.instagram} rel="me">Instagram</a></li><li><a href={site.tiktok} rel="me">TikTok</a></li><li><a href={site.youtube} rel="me">YouTube</a></li></ul>
      </footer>
    </>
  )
}
