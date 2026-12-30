import type { Metadata } from 'next'
import Link from 'next/link'
import PageHead from '@/components/site/PageHead'
import { formatDay } from '@/lib/cases/format'
import { loadCases } from '@/lib/cases/load'
import { findGaps, summarise } from '@/lib/cases/summary'
import { STATUS_COLOR } from '@/lib/cases/types'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Case summaries' }

const LISTED = 40

export default async function AnalysisPage({ searchParams }: { searchParams: { case?: string | string[] } }) {
  const { cases, failed } = await loadCases()
  const record = cases.find((item) => item.id === searchParams.case) ?? cases[0]

  return (
    <div className="wrap pb-20 pt-11">
      <PageHead label="Case summaries" title="The record in plain words, and what it leaves out">
        <p>Each summary is put together from the record by fixed rules. No AI writes it, and nothing is guessed.</p>
      </PageHead>

      {!record ? (
        <p className="panel p-8 text-[17px] text-stn-soft">
          {failed ? 'The case records could not be loaded. Please try again later.' : 'There are no cases to summarise yet.'}
        </p>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[280px_1fr] xl:grid-cols-[280px_1fr_330px]">
          <nav aria-label="Pick a case" className="panel max-h-[260px] overflow-y-auto lg:max-h-[720px] lg:row-span-2 xl:row-span-1">
            <h2 className="eyebrow sticky top-0 border-b border-stn-line bg-stn-panel px-5 py-4">Pick a case</h2>
            {cases.slice(0, LISTED).map((item) => (
              <Link
                key={item.id}
                href={`/analysis?case=${item.id}`}
                scroll={false}
                aria-current={item.id === record.id ? 'true' : undefined}
                className="block border-b border-l-2 border-stn-hair border-l-transparent px-5 py-3 hover:bg-stn-raised aria-[current=true]:border-l-stn-ember aria-[current=true]:bg-stn-raised"
              >
                <span className="block font-serif text-[18px] font-semibold leading-tight">{item.name}</span>
                <span className="text-[14px] text-stn-dim">{item.place}</span>
              </Link>
            ))}
          </nav>

          <article className="panel min-w-0 p-6 sm:p-9">
            <div className="mb-3 flex flex-wrap gap-3 text-[14px] font-semibold">
              <span style={{ color: STATUS_COLOR[record.status] }}>{record.status}</span>
              <span className="text-stn-dim">{record.caseNumber}</span>
            </div>
            <h2 className="mb-7 font-serif text-[clamp(30px,3.4vw,40px)] font-semibold leading-tight">{record.name}</h2>
            <ol className="mb-9 flex flex-col gap-5">
              {summarise(record).map((line, index) => (
                <li key={line} className="grid grid-cols-[30px_1fr] text-[17px] leading-relaxed text-stn-body">
                  <span className="font-serif font-semibold text-stn-ember">{index + 1}</span>
                  <span>{line}</span>
                </li>
              ))}
            </ol>
            <h3 className="eyebrow mb-3">What the record does not say</h3>
            <ul className="mb-8 flex flex-col gap-2 rounded-2xl border border-stn-line bg-stn-raised p-5 text-[16px] text-stn-soft">
              {(findGaps(record).length ? findGaps(record) : ['Every field we look for is filled in.']).map((gap) => (
                <li key={gap}>{gap}</li>
              ))}
            </ul>
            <Link href={`/cases/${record.id}`} className="btn-line">
              Open the case
            </Link>
          </article>

          <aside className="flex flex-col gap-4 lg:col-start-2 xl:col-start-auto">
            <section className="panel p-6">
              <h3 className="eyebrow mb-2">Where it comes from</h3>
              <dl>
                {[
                  ['Source', record.sourceName],
                  ['Agency', record.agency ?? 'Not named'],
                  ['Reported', formatDay(record.reported)],
                  ['Last updated', formatDay(record.updated)]
                ].map(([label, value]) => (
                  <div key={label} className="fact">
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className="panel p-6">
              <h3 className="eyebrow mb-3">What this cannot do</h3>
              <p className="text-[15.5px] leading-relaxed text-stn-mute">
                It cannot tell you what happened, who is involved, or where someone is now. It only repeats the record. If the record is wrong,
                the summary is wrong too.
              </p>
            </section>
          </aside>
        </div>
      )}
    </div>
  )
}
