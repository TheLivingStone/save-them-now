import Link from 'next/link'

/** Shown on every page while the site runs on made-up cases */
export default function SampleNotice() {
  return (
    <div role="note" className="border-b border-stn-line bg-stn-amber/10 px-5 py-[9px] text-center text-[13.5px] leading-snug text-stn-body">
      <strong className="font-semibold text-stn-amber">Sample site.</strong> Every case here is made up. No real person is shown.{' '}
      <Link href="/about#sample-data" className="whitespace-nowrap underline decoration-stn-edge underline-offset-4 hover:text-stn-ember">
        Why?
      </Link>
    </div>
  )
}
