import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="wrap py-24 text-center">
      <h1 className="page-title mx-auto">We could not find that page</h1>
      <p className="mx-auto mb-8 mt-4 max-w-[460px] text-[17px] leading-relaxed text-stn-soft">
        The link may be old, or the case may have been taken down.
      </p>
      <Link href="/browse" className="btn-solid">
        Browse every case
      </Link>
    </div>
  )
}
