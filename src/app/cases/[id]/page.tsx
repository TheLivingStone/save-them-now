import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import CaseActions from '@/components/cases/CaseActions'
import Portrait from '@/components/cases/Portrait'
import UsCaseMap from '@/components/map/UsCaseMap'
import { ageAndSex, formatDay, missingLabel } from '@/lib/cases/format'
import { loadCase, loadCases } from '@/lib/cases/load'
import { findNearby } from '@/lib/cases/nearby'
import { timeline } from '@/lib/cases/summary'
import { STATUS_COLOR, toCard } from '@/lib/cases/types'

export const dynamic = 'force-dynamic'

interface CasePageProps {
  params: { id: string }
}

export async function generateMetadata({ params }: CasePageProps): Promise<Metadata> {
  const record = await loadCase(params.id)
  return { title: record ? `${record.name}, ${record.place}` : 'Case not found' }
}

export default async function CasePage({ params }: CasePageProps) {
  const record = await loadCase(params.id)
  if (!record) notFound()

  const { cases } = await loadCases()
  const nearby = findNearby(record, cases)
  const looks: Array<[string, string | undefined]> = [
    ['Height', record.height],
    ['Weight', record.weight],
    ['Hair', record.hair],
    ['Eyes', record.eyes],
    ['Race or ethnicity', record.ethnicity]
  ]

  return (
    <div className="wrap pb-20 pt-5">
      <Link href="/browse" className="mb-4 inline-flex items-center text-[14.5px] text-stn-dim hover:text-stn-ember">
        ← All cases
      </Link>
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_300px] xl:grid-cols-[290px_1fr_320px]">
        <section className="panel p-6 lg:col-start-1 xl:col-start-auto" aria-label="Photo and description">
          <Portrait record={record} size="large" className="mx-auto mb-6 aspect-[4/5] w-full max-w-[300px]" />
          <h2 className="eyebrow mb-2">Description</h2>
          <dl>
            {looks.map(([label, value]) => (
              <div key={label} className="fact">
                <dt>{label}</dt>
                <dd className={value ? '' : 'text-stn-dim'}>{value ?? 'Not in the record'}</dd>
              </div>
            ))}
          </dl>
        </section>

        <article className="panel order-first min-w-0 p-6 sm:p-9 lg:col-start-1 xl:order-none xl:col-start-auto">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span className="rounded-full px-3 py-1 text-[13px] font-bold text-stn-ink" style={{ background: STATUS_COLOR[record.status] }}>
              {record.status}
            </span>
            <span className="text-[14px] text-stn-dim">{record.caseNumber}</span>
          </div>
          <h1 className="font-serif text-[clamp(34px,4vw,51px)] font-bold leading-none tracking-[-.01em]">{record.name}</h1>
          <p className="mb-7 mt-3 text-[17.5px] text-stn-soft">{ageAndSex(record)}</p>
          <dl className="mb-8 grid gap-3 sm:grid-cols-3">
            {[
              ['Last contact', formatDay(record.lastContact)],
              ['Where', record.place],
              ['Time', missingLabel(record)]
            ].map(([label, value]) => (
              <div key={label} className="tile">
                <dt className="eyebrow mb-2">{label}</dt>
                <dd className="font-serif text-[21px] font-semibold leading-tight">{value}</dd>
              </div>
            ))}
          </dl>

          <h2 className="eyebrow mb-3">What happened</h2>
          <p className="mb-9 max-w-[640px] text-[17px] leading-relaxed text-stn-body">
            {record.circumstances ?? 'The record does not say.'}
          </p>

          <h2 className="eyebrow mb-3">Last known place</h2>
          <div className="mb-9 overflow-hidden rounded-2xl border border-stn-line bg-stn-ground p-3">
            <UsCaseMap cases={[toCard(record)]} state={record.state} label={`Map showing ${record.place}`} />
            <p className="px-2 pb-1 pt-2 text-[14px] text-stn-dim">
              {record.lat === undefined ? 'We could not place this record on the map.' : `${record.place}. The dot marks the city, not an address.`}
            </p>
          </div>

          <h2 className="eyebrow mb-2">Dates in the record</h2>
          <ol>
            {timeline(record).map((entry) => (
              <li key={entry.title} className="grid gap-1 border-t border-stn-hair py-4 sm:grid-cols-[120px_1fr] sm:gap-5">
                <span className="text-[14.5px] font-semibold text-stn-glow">{formatDay(entry.day)}</span>
                <div>
                  <h3 className="text-[16px] font-semibold">{entry.title}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-stn-mute">{entry.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </article>

        <aside className="flex flex-col gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 xl:col-start-auto xl:row-span-1 xl:row-start-auto">
          <section className="panel p-6">
            <h2 className="mb-2 font-serif text-[23px] font-semibold leading-tight">Know something?</h2>
            <p className="mb-5 text-[15.5px] leading-relaxed text-stn-mute">We help you write it down, then show you who to call.</p>
            <Link href={`/tip?case=${record.id}`} className="btn-solid w-full">
              Give a tip
            </Link>
          </section>
          <section className="panel p-6">
            <h2 className="eyebrow mb-3">Who holds the case</h2>
            <p className="font-serif text-[20px] font-semibold leading-tight">{record.agency ?? 'Not named in the record'}</p>
            {record.agencyPhone && <p className="mt-2 text-[15.5px] text-stn-mute">{record.agencyPhone}</p>}
            <p className="mt-4 border-t border-stn-hair pt-4 text-[14.5px] text-stn-dim">
              Source:{' '}
              <a
                href={record.sourceUrl}
                className="text-stn-body underline decoration-stn-edge underline-offset-4 hover:text-stn-ember"
                {...(record.isSample ? {} : { target: '_blank', rel: 'noreferrer' })}
              >
                {record.sourceName}
              </a>
            </p>
          </section>
          <section className="panel p-6">
            <CaseActions id={record.id} name={record.name} />
          </section>
          {nearby.length > 0 && (
            <section className="panel p-6">
              <h2 className="eyebrow mb-2">Closest other cases</h2>
              <ul>
                {nearby.map(({ record: other, miles }) => (
                  <li key={other.id} className="border-b border-stn-hair last:border-b-0">
                    <Link href={`/cases/${other.id}`} className="block py-3 hover:text-stn-ember">
                      <span className="block font-serif text-[18px] font-semibold">{other.name}</span>
                      <span className="text-[14px] text-stn-dim">
                        {other.place}, about {miles.toLocaleString('en-US')} miles
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}
