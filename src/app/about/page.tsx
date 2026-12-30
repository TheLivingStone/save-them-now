import type { Metadata } from 'next'
import PageHead from '@/components/site/PageHead'
import { formatDay } from '@/lib/cases/format'
import { IS_DEMO } from '@/lib/cases/load'
import { getHomepageTruthStats } from '@/lib/truth/statRegistry'

export const metadata: Metadata = { title: 'About' }

function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-b border-stn-line py-10 last:border-b-0 md:grid md:grid-cols-[300px_1fr] md:gap-12">
      <h2 className="mb-4 font-serif text-[26px] font-semibold leading-tight">{title}</h2>
      <div className="flex max-w-[660px] flex-col gap-4 text-[17px] leading-relaxed text-stn-soft">{children}</div>
    </section>
  )
}

export default function AboutPage() {
  const stats = getHomepageTruthStats()
  const { source } = stats[0]

  return (
    <div className="mx-auto max-w-[1180px] px-5 pb-16 pt-11 sm:px-7">
      <PageHead label="About and method" title="One place to look for people who are missing">
        <p>Records about missing people sit in many public lists. Save Them Now is a map and a search that bring them together.</p>
      </PageHead>

      {IS_DEMO && (
        <Section id="sample-data" title="Why the cases are made up">
          <p>
            This version is here to show how the site works. The names, police departments, phone numbers and dates are invented, and every case
            number starts with SAMPLE. The cities are real places, used only to put dots on the map.
          </p>
          <p>We do this because missing people and their families should not be used as test data.</p>
        </Section>
      )}

      <Section title="What happens to a record">
        <p>
          The method has four steps. Keep the source and its case number. Put names, dates and places into one format. Hold back a record that
          fails the check. Show the rest on one page per person.
        </p>
        <p>Collecting from public sources on its own is still being built, so this site does not claim to be complete or up to the minute.</p>
      </Section>

      <Section title="What we will not do">
        <p>We do not show a live location. A dot marks the city in the record.</p>
        <p>We do not guess. When a record leaves something out, the page says so.</p>
        <p>We do not send tips. We show who to call, because the agency that holds the case is the one that can act.</p>
      </Section>

      <Section title="The national numbers">
        <dl>
          {stats.map((stat) => (
            <div key={stat.statId} className="border-b border-stn-hair py-4 first:pt-0 last:border-b-0">
              <dt className="font-serif text-[28px] font-semibold leading-none text-stn-bone">{stat.displayValue}</dt>
              <dd className="mt-2 text-[16px]">{stat.definition}</dd>
            </div>
          ))}
        </dl>
        <p className="text-[15.5px]">
          Source: {source.publisher},{' '}
          <a href={source.sourceUrl} target="_blank" rel="noreferrer" className="text-stn-glow underline underline-offset-4">
            report published {formatDay(source.publicationDate)}
          </a>
          .
        </p>
      </Section>

      <Section title="Who made this">
        <p>
          The Livingstone Solution LLC, a small software company in Washington, DC.{' '}
          <a href="https://solution.thelivingstonefoundation.com" target="_blank" rel="noreferrer" className="text-stn-glow underline underline-offset-4">
            Write to us
          </a>{' '}
          about a mistake, or to ask about the code.
        </p>
      </Section>
    </div>
  )
}
