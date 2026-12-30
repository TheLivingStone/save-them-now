import type { CaseCardData } from '@/lib/cases/types'

interface PortraitProps {
  record: Pick<CaseCardData, 'name' | 'initials' | 'photo'>
  className?: string
  size?: 'small' | 'card' | 'large'
}

const TEXT = { small: 'text-[20px]', card: 'text-[36px]', large: 'text-[64px]' }

export default function Portrait({ record, className = '', size = 'card' }: PortraitProps) {
  return (
    <div className={`relative grid shrink-0 place-items-center overflow-hidden rounded-[18px] border border-stn-line bg-stn-portrait ${className}`}>
      {record.photo ? (
        // Photos come from many public sites, so the image optimiser's allow-list does not fit
        // eslint-disable-next-line @next/next/no-img-element
        <img src={record.photo} alt={`Photo of ${record.name}`} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <>
          <span aria-hidden="true" className={`font-serif font-semibold text-stn-dim ${TEXT[size]}`}>
            {record.initials}
          </span>
          {size !== 'small' && (
            <span className="absolute bottom-0 left-0 px-3 py-2 text-[12px] text-stn-dim">No photo in the record</span>
          )}
        </>
      )}
    </div>
  )
}
