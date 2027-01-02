import { skills } from './skills'

/** Everything about you that is not a role or a project. */
export const site = {
  url: 'https://www.jasonships.com',
  name: 'Jason Fang',
  /** The name used on social media. Search engines read it, the page doesn't show it. */
  handle: 'jasonships',
  jobTitle: 'Software Engineer',
  email: 'hello@jasonships.com',
  title: 'Jason Fang | Software Engineer',
  description: 'A software engineer studying applied mathematics and computer science at UC Berkeley.',
  region: 'San Francisco Bay Area',
  linkedin: 'https://www.linkedin.com/in/jasonships/',
  github: 'https://github.com/jasonshipscode',
  instagram: 'https://www.instagram.com/jasonships/',
  tiktok: 'https://www.tiktok.com/@jasonships',
  youtube: 'https://www.youtube.com/@jasonships',
  facebook: 'https://www.facebook.com/jasonships/',
  threads: 'https://www.threads.com/@jasonships',
  /** The contact form sends through web3forms.com. This key is meant to be public. */
  form: { url: 'https://api.web3forms.com/submit', key: '8da33b6c-3133-47e4-9172-92c90c49366c' },

  intro:
    'I’m a founder and engineer studying at UC Berkeley. I’ve built robots that sort hardware, software that reads blueprints, and a newsroom that covers tech.',

  /** Third person, for search engines. */
  summary:
    'Jason Fang is a software engineer, founder and UC Berkeley student studying applied mathematics and computer science as a Regents’ and Chancellor’s Scholar.',

  about:
    'I study applied mathematics and computer science at UC Berkeley as a Regents’ and Chancellor’s Scholar. Since 2022 I’ve founded three organizations and shipped work in robotics, computer vision and extended reality. I like problems where code has to hold up in the real world, whether that’s a robotic arm sorting old electronics or an engine that spots what changed in a building’s plans.',

  facts: [
    { label: 'Studying at', value: 'UC Berkeley' },
    { label: 'Builds with', value: `${Math.floor(skills.flatMap((g) => g.items).length / 10) * 10}+ tools` },
    { label: 'Grew a community of', value: '20,000+ members' },
  ],

  /** Tells search engines which Jason Fang this is. There are several, some also from Berkeley. */
  known: 'Founder of Techside News, creator of Alterect and Stratus, and applied mathematics and computer science student at UC Berkeley',
  award: 'Regents’ and Chancellor’s Scholar, UC Berkeley',

  knowsAbout: [
    'Software engineering', 'Artificial intelligence', 'Machine learning', 'Edge AI', 'Computer vision', 'Robotics',
    'Distributed systems', 'Data engineering', 'Extended reality', 'Cybersecurity', 'Technology journalism',
  ],
}
