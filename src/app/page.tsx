import Link from 'next/link'
import CaseCard from '@/components/cases/CaseCard'
import CaseGlobe from '@/components/map/CaseGlobe'
import { formatDay } from '@/lib/cases/format'
import { IS_DEMO, loadCases } from '@/lib/cases/load'
import { toCard } from '@/lib/cases/types'
import { getHomepageTruthStats } from '@/lib/truth/statRegistry'

export const dynamic = 'force-dynamic'

const STEPS = [
  {
    title: 'Collected',
    body: 'A record comes from a public source and keeps its own case number and a link back.'
  },
  {
    title: 'Checked and placed',
    body: 'Names, ages, dates and places are put into one format. A record that fails the check is held back.'
  },
  {
    title: 'Published as one page',
    body: 'One page per person: what is known, what is missing, and who holds the case.'
  }
]

export default async function HomePage() {
  const { cases, failed } = await loadCases()
  const cards = cases.map(toCard)
  const recent = [...cards]
    .filter((record) => record.status !== 'Resolved')
    .sort((a, b) => (b.lastContact ?? '').localeCompare(a.lastContact ?? ''))
    .slice(0, 4)
  const states = new Set(cards.map((record) => record.state).filter(Boolean)).size
  const open = cards.filter((record) => record.status !== 'Resolved').length
  const stats = getHomepageTruthStats()
  const counts = [
    { value: cards.length, label: IS_DEMO ? 'Sample cases' : 'Cases shown' },
    { value: states, label: 'States' },
    { value: open, label: 'Still missing' }
  ]

  return (
    <>
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-40 -top-56 h-[960px] w-[960px] rounded-full bg-[radial-gradient(circle_at_42%_40%,rgba(226,96,60,.17),rgba(226,96,60,.05)_40%,transparent_58%)]" />
        <div className="wrap relative grid items-center gap-12 pb-16 pt-12 lg:grid-cols-2 lg:gap-16 lg:pb-20 lg:pt-16">
          <div>
            <h1 className="mb-6 text-balance font-serif text-[clamp(38px,4.6vw,68px)] font-semibold leading-[1.04] tracking-[-.018em]">
              Every missing person is a record somewhere. Almost none of them are <em className="text-stn-ember">seen</em>.
            </h1>
            <p className="mb-8 max-w-[520px] text-[19px] leading-relaxed text-stn-soft">
              Save Them Now puts missing-person records on one map, so you can find people by name, by place and by date.
            </p>
            <div className="mb-9 flex flex-wrap gap-3">
              <Link href="/map" className="btn-solid">
                Open the case map
              </Link>
              <Link href="/browse" className="btn-line">
                Browse every case
              </Link>
            </div>
            <dl className="flex max-w-[520px] flex-wrap gap-x-10 gap-y-5 border-t border-stn-hair pt-6">
              {counts.map((count) => (
                <div key={count.label} className="flex flex-col-reverse">
                  <dt className="mt-1 text-[14.5px] text-stn-dim">{count.label}</dt>
                  <dd className="font-serif text-[30px] font-semibold leading-none">{count.value.toLocaleString('en-US')}</dd>
                </div>
              ))}
            </dl>
          </div>
          <CaseGlobe cases={cards} />
        </div>
      </section>

      <section className="border-y border-stn-line bg-stn-band" aria-labelledby="national">
        <div className="wrap py-10">
          <h2 id="national" className="eyebrow mb-6">
            The whole country, from the FBI
          </h2>
          <dl className="grid gap-8 md:grid-cols-3 md:gap-0">
            {stats.map((stat, index) => (
              <div key={stat.statId} className={`flex flex-col-reverse justify-end ${index ? 'md:border-l md:border-stn-line md:pl-9' : ''} md:pr-9`}>
                <dt className="mt-2 max-w-[290px] text-[15.5px] leading-normal text-stn-mute">{stat.label}</dt>
                <dd className="font-serif text-[44px] font-semibold leading-none tracking-[-.01em]">{stat.displayValue}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 max-w-[760px] text-[14.5px] leading-relaxed text-stn-dim">
            These are yearly totals, not a live count. One person can be entered more than once in a year.{' '}
            <a href={stats[0].source.sourceUrl} target="_blank" rel="noreferrer" className="text-stn-glow underline underline-offset-4">
              FBI report, {formatDay(stats[0].source.publicationDate)}
            </a>
          </p>
        </div>
      </section>

      <section className="wrap py-16" aria-labelledby="recent">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 id="recent" className="font-serif text-[34px] font-semibold leading-tight">
            Most recently missing
          </h2>
          <Link href="/browse" className="btn-line">
            See all {cards.length.toLocaleString('en-US')}
          </Link>
        </div>
        {recent.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {recent.map((record) => (
              <CaseCard key={record.id} record={record} />
            ))}
          </div>
        ) : (
          <p className="panel p-8 text-stn-soft">
            {failed ? 'The case records could not be loaded. Please try again later.' : 'There are no open cases to show.'}
          </p>
        )}
      </section>

      <section className="wrap grid items-start gap-10 pb-16 lg:grid-cols-2 lg:gap-16" aria-labelledby="how">
        <div>
          <h2 id="how" className="mb-5 max-w-[460px] font-serif text-[36px] font-semibold leading-tight">
            How a record gets here
          </h2>
          <p className="max-w-[480px] text-[17px] leading-relaxed text-stn-soft">
            This is the path every real record is meant to take. Today the site runs on {IS_DEMO ? 'made-up cases' : 'saved records'}, and
            collecting from public sources on its own is still being built.
          </p>
        </div>
        <ol className="panel overflow-hidden">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex gap-5 border-b border-stn-line p-6 last:border-b-0">
              <span className="pt-1 font-serif text-[19px] font-semibold text-stn-ember">{index + 1}</span>
              <div>
                <h3 className="mb-1 font-serif text-[23px] font-semibold">{step.title}</h3>
                <p className="text-[15.5px] leading-relaxed text-stn-mute">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-stn-line bg-stn-band">
        <div className="wrap grid gap-4 py-14 md:grid-cols-2">
          <div className="panel p-7 sm:p-11">
            <h2 className="mb-3 font-serif text-[28px] font-semibold leading-tight">Saw something?</h2>
            <p className="mb-6 max-w-[430px] text-[16.5px] leading-relaxed text-stn-mute">
              A tip does not need to be certain. We help you write it down and show you who to call.
            </p>
            <Link href="/tip" className="btn-solid">
              Give a tip
            </Link>
          </div>
          <div className="panel p-7 sm:p-11">
            <h2 className="mb-3 font-serif text-[28px] font-semibold leading-tight">Want to help?</h2>
            <p className="mb-6 max-w-[430px] text-[16.5px] leading-relaxed text-stn-mute">
              We are not taking money yet. There are other ways to help, and they are free.
            </p>
            <Link href="/support" className="btn-line">
              Ways to help
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
