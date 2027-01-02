// Runs after `vite build`. Writes the finished page, its search data, the sitemap
// and the redirects into dist/, all from the files in src/data.
import { readFile, writeFile, mkdir, rm, readdir } from 'node:fs/promises'
import { render, renderGuides, guides, guidesPage, site, roles, datesOf, projects, stops, titleOf, to } from '../dist-ssr/entry-server.js'

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
// Google wants a time and a time zone on dateModified, and only the day in the sitemap.
const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z')
const today = now.slice(0, 10)
const me = `${site.url}/#jason-fang`
const share = `${site.url}/share.jpg`

const person = {
  '@type': 'Person',
  '@id': me,
  name: site.name, alternateName: site.handle, givenName: 'Jason', familyName: 'Fang',
  url: `${site.url}/`,
  image: { '@type': 'ImageObject', url: `${site.url}/jason-fang.jpg`, width: 960, height: 1006 },
  jobTitle: site.jobTitle,
  description: site.summary,
  disambiguatingDescription: site.known,
  award: site.award,
  email: `mailto:${site.email}`,
  homeLocation: { '@type': 'Place', name: site.region },
  affiliation: { '@type': 'CollegeOrUniversity', name: 'University of California, Berkeley', sameAs: 'https://www.berkeley.edu/' },
  worksFor: roles.filter((r) => !r.end && !r.upcoming).map((r) => ({
    '@type': 'EmployeeRole', roleName: r.role, startDate: r.start,
    worksFor: { '@type': 'Organization', name: r.company, ...(r.links && { url: r.links[0].url }) },
  })),
  knowsAbout: site.knowsAbout,
  sameAs: [site.linkedin, site.github, site.instagram, site.tiktok, site.youtube, site.facebook, site.threads],
}
const graph = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': `${site.url}/#site`, url: `${site.url}/`, name: site.name, alternateName: site.handle, publisher: { '@id': me } },
    { '@type': 'ProfilePage', '@id': `${site.url}/#page`, url: `${site.url}/`, name: site.title, description: site.description, dateModified: now, isPartOf: { '@id': `${site.url}/#site` }, mainEntity: { '@id': me } },
    person,
    ...roles.filter((r) => r.role.startsWith('Founder')).map((r) => ({
      '@type': 'Organization', '@id': `${site.url}${to(r.slug)}`, name: r.company, ...(r.short && { alternateName: r.short }), ...(r.links && { url: r.links[0].url }), foundingDate: r.start, founder: { '@id': me },
    })),
    {
      '@type': 'ItemList', name: 'Experience', itemListElement: roles.map((r, i) => ({
        '@type': 'ListItem', position: i + 1, url: site.url + to(r.slug),
        name: `${r.role}, ${r.company}${r.short ? ` (${r.short})` : ''}, ${datesOf(r)}`,
      })),
    },
    ...projects.map((p) => ({
      '@type': 'SoftwareSourceCode', '@id': site.url + to(p.slug), name: p.title, alternateName: p.line, description: p.text,
      url: p.links[0].url, codeRepository: p.links.at(-1).url, programmingLanguage: p.tools[0], keywords: p.tools.join(', '), author: { '@id': me },
    })),
  ],
}

/** Descriptions end at a whole word. */
const short = (t) => (t.length <= 200 ? t : `${t.slice(0, 199).replace(/[\s,.]+\S*$/, '')}…`)
// Every stop is the same page opened at a different place, so they all name the home page as the original.
const headFor = (stop) => `<title>${esc(titleOf(stop))}</title>
    <meta name="description" content="${esc(short(stop.about))}" />
    <link rel="canonical" href="${site.url}/" />
    <meta name="author" content="${site.name}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta name="theme-color" content="#06060a" />
    <meta property="og:type" content="profile" />
    <meta property="profile:first_name" content="Jason" />
    <meta property="profile:last_name" content="Fang" />
    <meta property="og:site_name" content="${site.name}" />
    <meta property="og:title" content="${esc(titleOf(stop))}" />
    <meta property="og:description" content="${esc(short(stop.about))}" />
    <meta property="og:url" content="${site.url}${to(stop.id)}" />
    <meta property="og:image" content="${share}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="Jason Fang’s portfolio: his photo and name beside a self-driving car on a city street at night" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${JSON.stringify(graph).replace(/</g, '\\u003c')}</script>`

let html = await readFile('dist/index.html', 'utf8')
const font = html.match(/href="([^"]+\.css)"/)?.[1]
const css = font && await readFile(`dist${font}`, 'utf8')
const woff = css?.match(/url\((\/[^)]+\.woff2)\)/)?.[1]
const app = render()
// The 3D takes a moment to start. Until then every page shows a still of the scene it opens on (public/scene), with a tiny
// blurred copy in the page itself for the instant before that loads. Visitors without 3D, and search engines, get the plain page.
const scene = JSON.parse(await readFile('scripts/scene.json', 'utf8'))
const early = (await readdir('dist/assets')).filter((f) => /^(drive|three).*\.js$/.test(f)).map((f) => `/assets/${f}`)
const UPRIGHT = '(max-width: 800px) and (max-aspect-ratio: 13/10), (max-aspect-ratio: 1/1)'
const opening = (stop) => {
  const n = stop.path || 'home', s = scene[n], bg = (k) => `background-image:url(/scene/${n}-${k}.webp),url(${s[k]})`
  return s ? `
    <link rel="preload" as="image" href="/scene/${n}-tall.webp" media="${UPRIGHT}" fetchpriority="high" />
    <link rel="preload" as="image" href="/scene/${n}-wide.webp" media="(min-width: 801px) and (min-aspect-ratio: 1001/1000)" fetchpriority="high" />
    <style>.still{${bg('wide')}}@media ${UPRIGHT}{.still{${bg('tall')}}html.loading,.loading body{background-color:${s.ground}}}</style>
    <script>(function(h){if(!window.WebGL2RenderingContext||matchMedia('(prefers-reduced-motion: reduce)').matches)return;h.classList.add('loading');if(location.pathname==='/'&&location.hash.length<2)h.classList.add('first');${JSON.stringify(early)}.forEach(function(f){var l=document.createElement('link');l.rel='modulepreload';l.href=f;document.head.appendChild(l)});setTimeout(function(){if(!h.classList.contains('loading'))return;h.classList.remove('loading','first');document.getElementById('${stop.id}').scrollIntoView()},12000)})(document.documentElement)</script>` : ''
}
const page = (stop) => html
  .replace('<!--head-->', () => headFor(stop) + (woff ? `\n    <link rel="preload" href="${woff}" as="font" type="font/woff2" crossorigin />` : '') + opening(stop))
  .replace('<!--still-->', '<div class="still" aria-hidden="true"></div>')
  // Opened at a stop: start there straight away, before the 3D is ready
  .replace('<!--app--></div>', () => `${app}</div>${stop.path ? `\n    <script>document.getElementById('${stop.id}').scrollIntoView()</script>` : ''}`)
/** GitHub Pages serves /about from about.html and /about/ from about/index.html, so write both. */
async function put(path, text) {
  await mkdir(`dist/${path}`, { recursive: true })
  await writeFile(`dist/${path}.html`, text)
  await writeFile(`dist/${path}/index.html`, text)
}
const home = page(stops[0])
await writeFile('dist/index.html', home)
for (const stop of stops.slice(1)) await put(stop.path, page(stop))

// The guides from the videos: /guides, and a page for each one. Only the copy buttons need JavaScript.
const guidePage = (path, title, about, body) => put(path, `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>${esc(title)} | ${site.name}</title>
    <meta name="description" content="${esc(short(about))}" />
    <link rel="canonical" href="${site.url}/${path}" />
    <meta name="author" content="${site.name}" />
    <meta name="theme-color" content="#06060a" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${site.name}" />
    <meta property="og:title" content="${esc(title)} | ${site.name}" />
    <meta property="og:description" content="${esc(short(about))}" />
    <meta property="og:url" content="${site.url}/${path}" />
    <meta property="og:image" content="${share}" />
    <meta name="twitter:card" content="summary_large_image" />
    ${html.match(/<link rel="(?:icon|apple-touch-icon)"[^>]*>/g).join('\n    ')}
    ${woff ? `<link rel="preload" href="${woff}" as="font" type="font/woff2" crossorigin />` : ''}
    <link rel="stylesheet" href="${font}" />
  </head>
  <body class="guide">${body}<script defer src="/guide-copy.js"></script></body>
</html>
`)
await guidePage('guides', guidesPage.title, guidesPage.text, renderGuides())
for (const g of guides) {
  await guidePage(`guides/${g.id}`, g.title, g.text, renderGuides(g.id))
  // Keep the offline copy in sync with the prompts readers see on the page.
  if (g.link?.download) {
    const kit = [
      g.title, `${site.name} | ${site.url}/guides/${g.id}`, '',
      ...g.facts.map(f => `${f.label} (${f.value}) ${f.url ?? ''}`), '',
      'MY TEAM BRIEF', 'User: ___', 'Problem: ___', 'Constraints: ___', 'Pass/fail test: ___',
      'Decisions: ___', 'Open questions: ___', 'Next task: ___', '',
      ...g.sections.flatMap(s => [s.title, ...s.points.map(line => '- ' + line), '',
        ...(s.prompt ? [s.tool ? `PASTE INTO ${s.tool.toUpperCase()}` : 'PASTE INTO ANY CHAT', s.prompt, ''] : [])]),
    ]
    await writeFile(`dist${g.link.url}`, kit.join('\n'))
  }
}

await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`)
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${site.url}/</loc>
    <lastmod>${today}</lastmod>
    <image:image><image:loc>${site.url}/jason-fang.jpg</image:loc></image:image>
  </url>
${['guides', ...guides.map((g) => `guides/${g.id}`)].map((path) => `  <url>
    <loc>${site.url}/${path}</loc>
    <lastmod>${today}</lastmod>
  </url>
`).join('')}</urlset>
`)

// Addresses that moved. The old site had one page for all projects, which goes to the first one.
const moved = (path, url, label) => put(path, `<!doctype html><html lang="en"><meta charset="utf-8"><title>${site.name}</title><link rel="icon" href="/favicon.svg"><link rel="canonical" href="${site.url}${url}"><meta http-equiv="refresh" content="0; url=${url}"><a href="${url}">${label}</a></html>\n`)
await moved('projects', to(projects[0].slug), 'Go to projects')
await moved('guide', '/guides', 'Go to the guides')
await moved('guides/stripe', '/guides', 'Go to the guides')
await writeFile('dist/404.html', `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Page not found | ${site.name}</title>
<style>body{margin:0;min-height:100vh;display:grid;align-content:center;padding:6vw;background:#06060a;color:#fff;font:400 1.25rem/1.4 "Helvetica Neue",Arial,sans-serif}h1{font-size:clamp(2.5rem,8vw,6rem);line-height:.95;letter-spacing:-.04em;margin:0 0 1.5rem}a{color:inherit;font-weight:700}</style></head>
<body><h1>Wrong turn</h1><p>That page doesn’t exist. <a href="/">Drive home</a></p></body></html>
`)
await rm('dist-ssr', { recursive: true, force: true })
console.log(`Prerendered ${roles.length} roles and ${projects.length} projects (${(home.length / 1024).toFixed(0)} KB of HTML), at ${stops.length} addresses`)
