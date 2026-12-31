import { useState } from 'react'
import { site } from '../data/site'

export default function CopyEmail() {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try { await navigator.clipboard.writeText(site.email); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* the address is on screen */ }
  }
  return <span className="mail"><a href={`mailto:${site.email}`}>{site.email}</a> <button type="button" onClick={copy} aria-live="polite" aria-label={copied ? 'Email address copied' : 'Copy email address'}>{copied ? 'Copied' : 'Copy'}</button></span>
}
