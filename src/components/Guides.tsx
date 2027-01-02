import { Instagram, Youtube } from 'lucide-react'
import { guides, page, type Guide } from '../data/guides'
import { site } from '../data/site'
import { Tiktok } from './Contact'

const out = { target: '_blank', rel: 'noopener' }
const youtubeId = (url = '') => url.match(/(?:shorts\/|v=|youtu\.be\/)([\w-]{11})/)?.[1]

function Video({ title, video }: { title: string; video: NonNullable<Guide['video']> }) {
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

function Entry({ g }: { g: Guide }) {
  return (
    <article className="sign">
      <div>
        <h1>{g.title}</h1>
        <p>{g.text}</p>
        {g.closed ? <p className="closed">This one has closed.</p> : g.link && <a className="button" href={g.link.url} {...(g.link.download ? { download: true } : out)}>{g.link.label}</a>}
      </div>
      <dl>
        {g.facts.map((f) => (
          <div key={f.label}>
            <dt>{f.url ? <a href={f.url} {...out}>{f.label}</a> : f.label}</dt>
            <dd>{f.value}</dd>
          </div>
        ))}
      </dl>
      {g.sections.map((s) => (
        <section key={s.title}>
          <h3>{s.title}</h3>
          <ul>{s.points.map((t) => <li key={t}>{t}</li>)}</ul>
          {s.link && !g.closed && <a className="button" href={s.link.url} {...out}>{s.link.label}</a>}
          {s.prompt && (
            <div className="guide-snippet">
              <p className="guide-prompt">{s.prompt}</p>
              <div className="guide-actions">
                <button type="button" hidden aria-label={`Copy prompt for ${s.title}`}>Copy prompt</button>
                {s.tool && <a href={g.facts.find(f => f.label === s.tool)?.url} {...out}>Open {s.tool} ↗</a>}
              </div>
              <span role="status" />
            </div>
          )}
        </section>
      ))}
      {g.video && <Video title={g.title} video={g.video} />}
      <p className="checked">Last checked {g.checked}.{!g.link?.download && ' Details can change, so read the official page too.'}</p>
    </article>
  )
}

/** jasonships.com/guides lists every guide, newest first. With an id, it's that guide's own page.
    The guide is readable even if the copy buttons cannot load. */
export default function Guides({ id }: { id?: string }) {
  const shown = guides.find((g) => g.id === id)
  const others = guides.filter((g) => g !== shown)
  return (
    <>
      <header>
        <a className="mark" href="/" aria-label="JF, home"><i aria-hidden="true" /><b aria-hidden="true">JF</b></a>
        <a href={id ? '/guides' : '/'}>{id ? 'All guides' : 'Portfolio'}</a>
      </header>
      <main>
        {shown ? <Entry g={shown} /> : (
          <>
            <h1>{page.title}</h1>
            <p>{page.text}</p>
            <table className="all" role="table" aria-label="All guides">
              <thead role="rowgroup"><tr role="row">{['Guide', 'What’s in it', 'Video', 'Keyword', 'Updated'].map((c) => <th key={c} role="columnheader" scope="col">{c}</th>)}</tr></thead>
              <tbody role="rowgroup">
                {guides.map((g) => (
                  <tr role="row" key={g.id}>
                    <th role="rowheader" scope="row"><a href={`/guides/${g.id}`}>{g.title}</a>{g.closed && <span>Closed</span>}</th>
                    <td role="cell" data-name="What’s in it">{g.row.has}</td>
                    <td role="cell" data-name="Video">{g.row.videoUrl ? <a href={g.row.videoUrl} {...out}>{g.row.video}</a> : g.row.video}</td>
                    <td role="cell" data-name="Keyword"><b>{g.row.word}</b></td>
                    <td role="cell" data-name="Updated">{g.checked.replace(/^(\w{3})\w*/, '$1')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
        {shown && others.length > 0 && <nav aria-labelledby="more"><h2 id="more">More guides</h2><ul>{others.map((g) => <li key={g.id}><a href={`/guides/${g.id}`}>{g.title}{g.closed && <span>Closed</span>}</a></li>)}</ul></nav>}
      </main>
      <footer>
        <p>© {new Date().getUTCFullYear()} {site.name}</p>
        <ul><li><a href={site.instagram} rel="me">Instagram</a></li><li><a href={site.tiktok} rel="me">TikTok</a></li><li><a href={site.youtube} rel="me">YouTube</a></li><li><a href={site.facebook} rel="me">Facebook</a></li><li><a href={site.threads} rel="me">Threads</a></li></ul>
      </footer>
    </>
  )
}
