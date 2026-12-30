'use client'

import { getHomepageTruthStats } from '@/lib/truth/statRegistry'

const stats = getHomepageTruthStats()
const primarySource = stats[0].source

export default function KidnappingCounter() {
  return (
    <div className="signal-frame rounded-[1.75rem] border border-white/10 bg-[linear-gradient(180deg,rgba(10,14,24,0.96),rgba(16,22,34,0.94))] p-5 shadow-signal backdrop-blur-xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.32em] text-mission-gray-500">
            U.S. headline statistics
          </p>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.05em] text-white">
            Current FBI missing-person context
          </h2>
        </div>
        <div className="rounded-full border border-mission-primary/20 bg-mission-primary/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.28em] text-mission-gray-200">
          Cited public data
        </div>
      </div>

      <div className="mt-6 grid gap-4">
        <div className="grid gap-4 md:grid-cols-3">
          {stats.map((stat) => (
            <div key={stat.statId} className="rounded-[1.35rem] border border-white/10 bg-black/28 px-4 py-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-mission-gray-500">
                {stat.asOfDate}
              </p>
              <div className="mt-3 font-display text-4xl font-semibold tracking-[-0.06em] text-white">
                {stat.displayValue}
              </div>
              <p className="mt-3 text-sm leading-6 text-mission-gray-300">
                {stat.label}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-[1.35rem] border border-white/10 bg-black/28 px-4 py-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-mission-gray-500">
            Source and scope
          </p>
          <p className="mt-3 text-sm leading-6 text-mission-gray-300">
            Headline metrics on this page use federal U.S. statistics, not a live countdown and not unresolved-case totals.
            The current homepage figures come from the FBI NCIC annual report for 2025, published on {primarySource.publicationDate}.
          </p>
          <a
            href={primarySource.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex text-sm font-medium text-cyan-200 transition hover:text-cyan-100"
          >
            Review the FBI source
          </a>
        </div>
      </div>
    </div>
  )
}
