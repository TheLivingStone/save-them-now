import Link from 'next/link'
import { ageAndSex, formatDay, missingLabel } from '@/lib/cases/format'
import { STATUS_COLOR, type CaseCardData } from '@/lib/cases/types'
import Portrait from './Portrait'

export default function CaseCard({ record }: { record: CaseCardData }) {
  return (
    <Link href={`/cases/${record.id}`} className="panel flex flex-col gap-4 p-5 transition-colors hover:bg-stn-hover">
      <div className="flex items-center justify-between gap-3 text-[12.5px] font-semibold">
        <span className="truncate text-stn-dim">{record.caseNumber}</span>
        <span className="shrink-0" style={{ color: STATUS_COLOR[record.status] }}>
          {record.status}
        </span>
      </div>
      <Portrait record={record} className="aspect-[4/3] w-full" />
      <div className="flex grow flex-col">
        <h3 className="font-serif text-[22px] font-semibold leading-tight">{record.name}</h3>
        <p className="mt-1 text-[14.5px] text-stn-mute">{ageAndSex(record)}</p>
        <p className="text-[14.5px] text-stn-mute">{record.place}</p>
        <div className="mt-4 flex grow flex-wrap items-end justify-between gap-x-3 border-t border-stn-line pt-3 text-[13.5px]">
          <span className="text-stn-dim">{formatDay(record.lastContact)}</span>
          <span className="font-semibold" style={{ color: record.status === 'Resolved' ? STATUS_COLOR.Resolved : '#EE7654' }}>
            {missingLabel(record)}
          </span>
        </div>
      </div>
    </Link>
  )
}
