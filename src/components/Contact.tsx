import { useRef, useState, type FormEvent } from 'react'
import { site } from '../data/site'
import CopyEmail from './CopyEmail'

const topics = [
  { name: 'Hiring', ask: 'Tell me about the role and the team.' },
  { name: 'Collaboration', ask: 'Tell me what you’re building and where I’d fit in.' },
  { name: 'Techside News', ask: 'Send the story, a link, and why it matters.' },
  { name: 'Something else', ask: 'Questions, feedback, or just a hello.' },
]

export default function Contact() {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')
  const [topic, setTopic] = useState(1)
  const name = useRef<HTMLInputElement>(null)

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    setState('sending')
    try {
      const res = await fetch(site.formspree, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      if (!res.ok) throw new Error(String(res.status))
      form.reset()
      setState('sent')
    } catch {
      setState('failed')
    }
  }

  return (
    <section className="stop sign contact" id="contact">
      <header>
        <h2>You’ve arrived.<br />Let’s talk.</h2>
        <p>Hiring, building something, or just curious? Email me directly or send the form below.</p>
      </header>
      <ul className="ways">
        <li><span>Email</span><CopyEmail /></li>
        <li><span>LinkedIn</span><a href={site.linkedin} rel="me">in/jasonfangz</a></li>
        <li><span>GitHub</span><a href={site.github} rel="me">codexfang</a></li>
      </ul>
      <form onSubmit={send}>
        <fieldset>
          <legend>What’s it about?</legend>
          {topics.map((t, i) => (
            <label key={t.name}>
              <input type="radio" name="subject" value={t.name} checked={topic === i} onChange={() => setTopic(i)} />
              <span><b>{t.name}</b>{t.ask}</span>
            </label>
          ))}
        </fieldset>
        <div className="fields">
          <label>Your name<input ref={name} name="name" autoComplete="name" required /></label>
          <label>Your email<input name="email" type="email" autoComplete="email" required /></label>
          <label>Company or school (optional)<input name="company" autoComplete="organization" /></label>
          <label className="wide">Message<textarea name="message" rows={6} placeholder={topics[topic].ask} required /></label>
          <input className="trap" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          <div className="wide send">
            <button className="button" disabled={state === 'sending'}>{state === 'sending' ? 'Sending' : 'Send message'}</button>
            <p role="status">
              {state === 'sent' && 'Message sent. Thank you.'}
              {state === 'failed' && <>That didn’t send. Check your connection and try again, or email <a href={`mailto:${site.email}`}>{site.email}</a>.</>}
            </p>
          </div>
        </div>
      </form>
      <footer><p>© 2026 {site.name}</p><a href="#top">Drive back to the start</a></footer>
    </section>
  )
}
