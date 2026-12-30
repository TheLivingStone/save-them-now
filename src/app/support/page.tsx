import type { Metadata } from 'next'
import Link from 'next/link'
import PageHead from '@/components/site/PageHead'

export const metadata: Metadata = { title: 'Support' }

const WAYS = [
  { title: 'Share a case', body: 'Open a case and press “Share this case”. One link is easier to pass on than a poster.', href: '/browse', action: 'Browse cases' },
  { title: 'Follow a case', body: 'Keep the people near you in one list, and look at it now and then.', href: '/map', action: 'Open the map' },
  { title: 'Know what to do', body: 'See how to write a tip down, and which number to call.', href: '/tip', action: 'See the numbers' }
]

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-20 pt-11 sm:px-7">
      <PageHead label="Support" title="Help without spending anything">
        <p>We are not taking money yet. When we do, this page will show what it costs to run and where the money goes.</p>
      </PageHead>
      <div className="grid gap-4 md:grid-cols-3">
        {WAYS.map((way) => (
          <section key={way.title} className="panel flex flex-col p-7">
            <h2 className="mb-3 font-serif text-[25px] font-semibold">{way.title}</h2>
            <p className="mb-6 grow text-[16.5px] leading-relaxed text-stn-mute">{way.body}</p>
            <Link href={way.href} className="btn-line self-start">
              {way.action}
            </Link>
          </section>
        ))}
      </div>
    </div>
  )
}
