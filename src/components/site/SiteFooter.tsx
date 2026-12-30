import Link from 'next/link'
import { HOTLINES } from '@/lib/site'

const GROUPS = [
  {
    title: 'Cases',
    links: [
      ['/map', 'Case map'],
      ['/browse', 'Browse cases'],
      ['/analysis', 'Case summaries'],
      ['/dashboard', 'Cases you follow']
    ]
  },
  {
    title: 'Project',
    links: [
      ['/about', 'About and method'],
      ['/support', 'Support'],
      ['/tip', 'Give a tip'],
      ['/profile', 'Your settings']
    ]
  }
]

export default function SiteFooter() {
  return (
    <footer className="border-t border-stn-line bg-stn-deep">
      <div className="wrap grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.4fr]">
        <div>
          <div className="mb-4 flex items-center gap-[11px]">
            <span className="h-[11px] w-[11px] bg-stn-ember" />
            <span className="font-serif text-[21px] font-bold leading-none tracking-[.028em]">SAVETHEMNOW</span>
          </div>
          <p className="max-w-[330px] text-[14.5px] leading-relaxed text-stn-dim">
            Missing-person records on one map, each with its case number and its source.
          </p>
        </div>
        {GROUPS.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="eyebrow mb-2">{group.title}</h2>
            {group.links.map(([href, label]) => (
              <Link key={href} href={href} className="flex items-center text-[15px] text-stn-mute hover:text-stn-ember">
                {label}
              </Link>
            ))}
          </nav>
        ))}
        <div>
          <h2 className="eyebrow mb-2">Who to call</h2>
          {HOTLINES.map((line) => (
            <a key={line.name} href={line.href} className="fact min-h-[44px] items-center hover:text-stn-ember">
              <span>{line.label}</span>
              <strong className={line.urgent ? 'text-stn-ember' : 'text-stn-bone'}>{line.name}</strong>
            </a>
          ))}
        </div>
      </div>
      <div className="wrap pb-9 text-[13px] text-stn-dim">© 2026 The Livingstone Solution LLC. All rights reserved.</div>
    </footer>
  )
}
