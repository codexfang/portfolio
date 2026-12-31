/**
 * One object per role, newest first. To add a role, copy one and edit it.
 * `company` can be any length: the type narrows to fit, so write the full name.
 */
export type Role = {
  slug: string
  company: string
  /** Short name or acronym, shown beside the full one and read by search engines. */
  short?: string
  role: string
  /** YYYY-MM. Leave `end` out for a current role. */
  start: string
  end?: string
  /** Replaces the dates worked out from start and end. */
  dates?: string
  upcoming?: boolean
  type: string
  text: string
  links?: { label: string; url: string }[]
}

export const roles: Role[] = [
  {
    slug: 'amazon',
    company: 'Amazon',
    role: 'Software Development Engineer',
    start: '2027-06', end: '2027-08', dates: 'Incoming, summer 2027', upcoming: true,
    type: 'Internship',
    text: 'I will be designing and building scalable backend services and distributed systems that power Amazon’s global e-commerce platform, working alongside senior engineers on software that serves millions of customers worldwide.',
  },
  {
    slug: 'techside-news',
    company: 'Techside News',
    role: 'Founder, Editor-in-Chief',
    start: '2026-12', type: 'Part-time',
    text: 'I lead editorial coverage of tech, startups and financial markets. I built Techside Watch to track cyberattacks on U.S. public infrastructure, and Techside Guard to help families spot phishing attempts and online impersonation scams.',
    links: [
      { label: 'Read Techside News', url: 'https://www.techsidedaily.com/' },
      { label: 'Open Techside Watch', url: 'https://www.techsidedaily.com/watch/' },
    ],
  },
  {
    slug: 'mlt-career-prep',
    company: 'MLT Career Prep',
    role: 'Software Engineering Fellow',
    start: '2026-10', type: 'Apprenticeship',
    text: 'I sharpen my analytical, communication and leadership skills through case studies and simulations that prepare me for engineering roles. The fellowship is selective, connects me with Fortune 500 partners, and runs from interview prep through to the job itself.',
  },
  {
    slug: 'ipmd',
    company: 'IPMD, Inc.',
    role: 'Member of Technical Staff',
    start: '2026-08', type: 'Internship',
    text: 'I build immersive extended reality experiences that bring virtual galleries and digital exhibitions to life. I lead cross-functional feature planning and coordinate with design and hardware teams to ship AR and VR work toward the XR Gallery.',
  },
  {
    slug: 'idx-exchange',
    company: 'IDX Exchange LLC',
    role: 'Software Development Engineer',
    start: '2026-09', end: '2026-12', type: 'Internship',
    text: 'I developed property search infrastructure that makes real estate discovery fast and precise for agents and buyers. I created the data pipelines and listing features behind the search engine, from the first query through closing.',
  },
  {
    slug: 'seeed-studio',
    company: 'Seeed Studio',
    role: 'Embedded Systems Engineer',
    start: '2026-06', end: '2026-08', type: 'Internship',
    text: 'I built computer vision pipelines and edge AI deployments that bring intelligent processing to hardware. I designed voice interfaces and control systems that integrate NVIDIA Jetson and the DeepStream SDK to power physical applications.',
  },
  {
    slug: 'true-nature-environmental-restoration-foundation',
    company: 'True Nature Environmental Restoration Foundation',
    short: 'TNERF',
    role: 'Founder, Executive Director',
    start: '2024-08', end: '2026-05', type: 'Part-time',
    text: 'I founded TNERF and led 120+ volunteers in restoring Bay Area parks and trails. I built Green Metrics Scope with Python and SQL to track 3,000+ volunteer hours and map changes in vegetation.',
  },
  {
    slug: 'pilotcity',
    company: 'PilotCity',
    role: 'Platform Development Engineer',
    start: '2026-04', end: '2026-04', type: 'Contract',
    text: 'I architected the internal operations tooling and digital infrastructure that keep startup teams working efficiently. I built platforms and workflows that streamline daily operations at PilotCity, from idea to full execution.',
  },
  {
    slug: 'techtuality-global',
    company: 'Techtuality Global',
    role: 'Founder, Chief Executive Officer',
    start: '2022-06', end: '2025-08', type: 'Part-time',
    text: 'I led the development of workflow automation tools for 30+ organizations and maintained 99.8% uptime. I grew a community of 20,000+ members and hosted the 2025 Code for Change, a global hackathon that drew more than 500 participants from around the world.',
  },
  {
    slug: 'san-leandro-2050',
    company: 'San Leandro 2050',
    role: 'Data Systems Engineer',
    start: '2024-10', end: '2025-05', type: 'Internship',
    text: 'I designed reliable data pipelines and cloud-based infrastructure to support urban planning analytics. I turned raw municipal data into structured insights that inform community development and long-term strategy across the city.',
  },
]

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const month = (ym: string) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`

export function datesOf(r: Role) {
  if (r.dates) return r.dates
  if (!r.end) return `${month(r.start)} to now`
  return r.end === r.start ? month(r.start) : `${month(r.start)} to ${month(r.end)}`
}
