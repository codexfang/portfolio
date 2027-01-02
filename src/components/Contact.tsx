import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Check, Facebook, Github, Instagram, Linkedin, Mail, X, Youtube, createLucideIcon } from 'lucide-react'
import { site } from '../data/site'
import { to } from '../data/stops'

// Lucide has no TikTok or Threads icon. These are from Tabler Icons (MIT), drawn the same way.
export const Tiktok = createLucideIcon('Tiktok', [['path', { d: 'M21 7.917v4.034a9.948 9.948 0 0 1 -5 -1.951v4.5a6.5 6.5 0 1 1 -8 -6.326v4.326a2.5 2.5 0 1 0 4 2v-11.5h4.083a6.005 6.005 0 0 0 4.917 4.917', key: 'note' }]])
export const Threads = createLucideIcon('Threads', [['path', { d: 'M19 7.5c-1.333 -3 -3.667 -4.5 -7 -4.5c-5 0 -8 2.5 -8 9s3.5 9 8 9s7 -3 7 -5s-1 -5 -7 -5c-2.5 0 -3 1.25 -3 2.5c0 1.5 1 2.5 2.5 2.5c2.5 0 3.5 -1.5 3.5 -5s-2 -4 -3 -4s-1.833 .333 -2.5 1', key: 'at' }]])
const ways = [
  { name: 'Instagram', url: site.instagram, Icon: Instagram }, { name: 'TikTok', url: site.tiktok, Icon: Tiktok }, { name: 'YouTube', url: site.youtube, Icon: Youtube },
  { name: 'Facebook', url: site.facebook, Icon: Facebook },
  { name: 'Threads', url: site.threads, Icon: Threads }, { name: 'LinkedIn', url: site.linkedin, Icon: Linkedin }, { name: 'GitHub', url: site.github, Icon: Github }, { name: 'Email', url: `mailto:${site.email}`, Icon: Mail },
]
function Ways() {
  return <ul className="ways">{ways.map(({ name, url, Icon }) => <li key={name}><a href={url} {...(name !== 'Email' && { target: '_blank', rel: 'me noopener' })} aria-label={name} title={name}><Icon aria-hidden="true" strokeWidth={1.75} /></a></li>)}</ul>
}

function Form({ rows }: { rows: number }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const body = new FormData(form)
    body.set('access_key', site.form.key)
    body.set('subject', `New message from ${body.get('name')} on jasonships.com`)
    if (!body.get('botcheck')) body.delete('botcheck') // people never see this field, bots fill it in
    setState('sending')
    try {
      const res = await fetch(site.form.url, { method: 'POST', body, headers: { Accept: 'application/json' } })
      if (!res.ok || !(await res.json()).success) throw new Error(String(res.status))
      form.reset()
      setState('sent')
    } catch { setState('failed') }
  }
  const thanks = useRef<HTMLDivElement>(null)
  useEffect(() => { if (state === 'sent') thanks.current?.focus() }, [state])
  if (state === 'sent') return (
    <div className="sent" ref={thanks} tabIndex={-1} role="status">
      <Check aria-hidden="true" strokeWidth={3} />
      <p><span>Your message has been received.</span> <span>Please give up to 48 hours for a response.</span> <span>Thanks for checking out my portfolio.</span></p>
      <button type="button" onClick={() => setState('idle')}>Send another message</button>
    </div>
  )
  return (
    <form onSubmit={send}>
      <label>Name<input name="name" autoComplete="name" required /></label>
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <label className="wide">Message<textarea name="message" rows={rows} required /></label>
      <input className="trap" name="botcheck" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <div className="wide send">
        <button className="button" disabled={state === 'sending'}>{state === 'sending' ? 'Sending' : 'Send message'}</button>
        <p role="status">
          {state === 'failed' && <>That didn’t send. Try again, or email <a href={`mailto:${site.email}`}>{site.email}</a>.</>}
        </p>
      </div>
    </form>
  )
}

/** The last stop on the road. */
export default function Contact({ back }: { back: ReactNode }) {
  return (
    <section className="stop sign contact" id="contact">
      <div>
        <h2>You’ve arrived.<br />Let’s talk.</h2>
        <p>Thanks for coming along for the drive. If something here caught your eye, I’d love to hear about it. Leave a quick note and we can take it from there.</p>
        <Ways />
      </div>
      <Form rows={6} />
      <footer><p>© 2026 {site.name}</p><a href={to('top')}>Drive back to the start</a></footer>
      {back}
    </section>
  )
}

/** The same form in a popup, from anywhere on the road. */
export function Connect({ open, onClose }: { open: boolean; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = box.current!; if (open && !d.open) { d.showModal(); if (matchMedia('(hover: hover)').matches) d.querySelector('input')?.focus() } if (!open && d.open) d.close() }, [open])
  return (
    <dialog ref={box} className="connect" aria-labelledby="connect-title" onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div>
        <header><h2 id="connect-title">Let’s connect</h2><button type="button" onClick={onClose} aria-label="Close"><X aria-hidden="true" /></button></header>
        <Form rows={4} />
        <Ways />
      </div>
    </dialog>
  )
}
