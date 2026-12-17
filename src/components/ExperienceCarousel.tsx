import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

const experiences = [
  {
    logo: 'AZ', company: 'Amazon', role: 'Software Development Engineer', date: 'Incoming Summer 2027', type: 'Internship', color: '#ff9900',
    desc: 'I will be designing and building scalable backend services and distributed systems that power Amazon\'s global e-commerce platform. I will be working alongside senior engineers to deliver high-impact solutions for millions of customers worldwide.',
  },
  {
    logo: 'TS', company: 'Techside News', role: 'Founder, Editor-in-Chief', date: 'Dec 2026 - Present', type: 'Part-Time', color: '#a3e635',
    desc: 'I lead editorial coverage of tech, startups, and financial markets at Techside News. I build Techside Watch to track cyberattacks on U.S. public infrastructure and Techside Guard to help families spot phishing attempts and impersonation scams.',
  },
  {
    logo: 'MT', company: 'MLT Career Prep', role: 'Software Engineering Fellow', date: 'Oct 2026 - Present', type: 'Apprenticeship', color: '#eab308',
    desc: 'I sharpen my analytical, communication and leadership skills through case studies and simulations that prepare me for engineering roles. I engage with Fortune 500 partners in a selective fellowship that guides me from interview prep to career success.',
  },
  {
    logo: 'MD', company: 'IPMD, Inc.', role: 'Member of Technical Staff', date: 'Aug 2026 - Present', type: 'Internship', color: '#8b5cf6',
    desc: 'I build immersive extended reality experiences that bring virtual galleries and digital exhibitions to life. I lead cross-functional feature planning and coordinate with design and hardware teams to ship AR/VR experiences toward the XR Gallery.',
  },
  {
    logo: 'DX', company: 'IDX Exchange LLC', fitTitle: true, role: 'Software Development Engineer', date: 'Sep 2026 - Dec 2026', type: 'Internship', color: '#22c55e',
    desc: 'I engineer property search infrastructure that makes real estate discovery fast and precise for agents and buyers. I develop robust data pipelines and listing features that power the property search engine from initial query through closing.',
  },
  {
    logo: 'SS', company: 'Seeed Studio', role: 'Embedded Systems Engineer', date: 'Jun 2026 - Aug 2026', type: 'Internship', color: '#06b6d4',
    desc: 'I build computer vision pipelines and edge AI deployments that bring intelligent processing to hardware. I design voice interfaces and control systems that integrate NVIDIA Jetson and DeepStream SDK to power Physical AI applications.',
  },
  {
    logo: 'TN', company: 'True Nature Environmental Restoration Foundation', shortName: 'True Nature Foundation',
    role: 'Founder, Executive Director', date: 'Aug 2024 - May 2026', type: 'Part-Time', color: '#34d399',
    desc: 'I led 120+ volunteers in restoring parks and trails across the San Francisco Bay Area. I built Green Metrics Scope with Python, SQL and PostGIS to track 3,000+ volunteer hours and map changes in vegetation across restoration sites.',
  },
  {
    logo: 'PC', company: 'PilotCity', role: 'Platform Development Engineer', date: 'Apr 2026', type: 'Contract', color: '#f43f5e',
    desc: 'I architect internal operations tooling and digital infrastructure that keep startup teams working efficiently every single day. I craft robust platforms and workflows that streamline day-to-day operations at PilotCity from idea to full execution.',
  },
  {
    logo: 'TG', company: 'Techtuality Global', role: 'Founder, Chief Executive Officer', date: 'Jun 2022 - Aug 2025', type: 'Part-Time', color: '#818cf8',
    desc: 'I led the development of workflow automation tools for 30+ organizations and maintained 99.8% uptime. I grew a community of 20,000+ members and hosted Code for Change, a global hackathon that drew more than 500 participants in 2025.',
  },
  {
    logo: 'SL', company: 'San Leandro 2050', role: 'Data Systems Engineer', date: 'Oct 2024 - May 2025', type: 'Internship', color: '#3b82f6',
    desc: 'I design reliable data pipelines and cloud-based infrastructure to support urban planning analytics. I turn raw municipal data into structured and actionable insights that inform community development and long-term strategic initiatives across the city.',
  },
]

function getVisibleCount() {
  if (typeof window === 'undefined') return 3
  if (window.innerWidth < 640) return 1
  if (window.innerWidth < 1024) return 2
  return 3
}

export default function ExperienceCarousel() {
  const [[page, dir], setPage] = useState([0, 0])
  const visible = getVisibleCount()
  const maxPage = Math.max(0, experiences.length - visible)

  const paginate = (newDir: number) => {
    setPage(([prev]) => {
      const next = Math.max(0, Math.min(maxPage, prev + newDir))
      return [next, newDir]
    })
  }

  return (
    <div className="relative">
      <div className="overflow-hidden">
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.div
            key={page}
            custom={dir}
            variants={{
              enter: (dir: number) => ({ x: dir > 0 ? 300 : -300, opacity: 0 }),
              center: { x: 0, opacity: 1 },
              exit: (dir: number) => ({ x: dir < 0 ? 300 : -300, opacity: 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {experiences.slice(page, page + visible).map((exp) => (
              <div
                key={exp.company}
                className="glass-card rounded-2xl p-8 card-hover transition-all cursor-default flex flex-col"
              >
                <div className="flex items-center gap-5 mb-5">
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-bold shrink-0"
                    style={{ background: `linear-gradient(135deg, ${exp.color}25, ${exp.color}50)`, color: exp.color }}
                  >
                    {exp.logo}
                  </div>
                  <div className={exp.fitTitle || exp.shortName ? 'flex-1 [container-type:inline-size]' : undefined}>
                    <h3
                      className={`font-semibold text-white ${exp.fitTitle || exp.shortName
                        ? 'whitespace-nowrap text-[clamp(0.875rem,8.4cqw,1.125rem)] leading-7 tracking-tight'
                        : 'text-lg'}`}
                      title={exp.shortName ? exp.company : undefined}
                      aria-label={exp.shortName ? exp.company : undefined}
                    >
                      {exp.shortName ?? exp.company}
                    </h3>
                    <p className="text-sm text-white/80">{exp.role}</p>
                  </div>
                </div>
                <p className="text-sm text-white/70 leading-relaxed flex-1">{exp.desc}</p>
                <div className="flex items-center justify-between mt-5">
                  <span className="text-sm text-white/60">{exp.date}</span>
                  <span className="text-sm px-3 py-1 rounded-full bg-white/10 text-white/80">
                    {exp.type}
                  </span>
                </div>
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-center gap-4 mt-6">
        <button
          onClick={() => paginate(-1)}
          disabled={page === 0}
          className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors disabled:opacity-30 disabled:cursor-not-allowed text-white"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="flex gap-2">
          {Array.from({ length: maxPage + 1 }).map((_, i) => (
            <button
              key={i}
              onClick={() => setPage([i, i > page ? 1 : -1])}
              className={`w-2 h-2 rounded-full transition-all ${
                i === page ? 'bg-cyan-400 w-6' : 'bg-white/20'
              }`}
            />
          ))}
        </div>
        <button
          onClick={() => paginate(1)}
          disabled={page >= maxPage}
          className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors disabled:opacity-30 disabled:cursor-not-allowed text-white"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  )
}
