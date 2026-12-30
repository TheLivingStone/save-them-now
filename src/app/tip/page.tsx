import type { Metadata } from 'next'
import PageHead from '@/components/site/PageHead'
import TipForm from '@/components/tip/TipForm'
import { loadCase } from '@/lib/cases/load'
import { HOTLINES } from '@/lib/site'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Give a tip' }

export default async function TipPage({ searchParams }: { searchParams: { case?: string | string[] } }) {
  const found = typeof searchParams.case === 'string' ? await loadCase(searchParams.case) : undefined
  const record = found && {
    id: found.id,
    name: found.name,
    caseNumber: found.caseNumber,
    place: found.place,
    agency: found.agency,
    agencyPhone: found.agencyPhone
  }

  return (
    <div className="mx-auto max-w-[1180px] px-5 pb-20 pt-11 sm:px-7">
      <PageHead label="Give a tip" title="Write it down, then call">
        <p>
          <strong className="font-semibold text-stn-bone">This site does not send tips.</strong> What you write stays on your screen. Copy it, so you
          have it ready when you call.
        </p>
      </PageHead>
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_350px]">
        <TipForm record={record} />
        <aside className="order-first flex flex-col gap-4 lg:order-none">
          <section className="panel p-6">
            <h2 className="mb-3 font-serif text-[23px] font-semibold">Who to call</h2>
            {HOTLINES.map((line) => (
              <a key={line.name} href={line.href} className="fact min-h-[50px] items-center hover:text-stn-ember">
                <span>{line.label}</span>
                <strong className={line.urgent ? 'text-stn-ember' : 'text-stn-bone'}>{line.name}</strong>
              </a>
            ))}
            {record?.agency && (
              <p className="mt-4 text-[15px] leading-relaxed text-stn-mute">
                This case is held by {record.agency}
                {record.agencyPhone ? `, ${record.agencyPhone}` : ''}.
              </p>
            )}
          </section>
          <section className="panel hidden p-6 lg:block">
            <h2 className="eyebrow mb-3">Stay safe</h2>
            <p className="text-[15.5px] leading-relaxed text-stn-mute">
              Do not follow or approach anyone. Do not post a name or a place online. Call first.
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}
