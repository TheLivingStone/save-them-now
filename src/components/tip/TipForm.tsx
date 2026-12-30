'use client'

import { useMemo, useState } from 'react'

interface TipCase {
  id: string
  name: string
  caseNumber: string
  place: string
  agency?: string
  agencyPhone?: string
}

export default function TipForm({ record }: { record?: TipCase }) {
  const [saw, setSaw] = useState('')
  const [where, setWhere] = useState('')
  const [when, setWhen] = useState('')
  const [certain, setCertain] = useState('Not sure')
  const [note, setNote] = useState('')

  const text = useMemo(
    () =>
      [
        record ? `Tip about ${record.name}, ${record.caseNumber}` : 'Tip about a missing person',
        record?.agency && `Case held by: ${record.agency}`,
        `What I saw: ${saw.trim() || '…'}`,
        `Where: ${where.trim() || '…'}`,
        `When: ${when.trim() || '…'}`,
        `How sure I am: ${certain}`
      ]
        .filter(Boolean)
        .join('\n'),
    [record, saw, where, when, certain]
  )

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setNote('Copied. Now call one of the numbers on this page.')
    } catch {
      setNote('Your browser blocked the copy. Select the text above and copy it.')
    }
  }

  return (
    <div className="panel p-6 sm:p-9">
      {record && (
        <p className="mb-6 border-b border-stn-hair pb-5 text-[16px] text-stn-mute">
          About <strong className="font-serif text-[20px] font-semibold text-stn-bone">{record.name}</strong>
          <span className="block text-[14.5px]">
            {record.caseNumber} · {record.place}
          </span>
        </p>
      )}
      <div className="flex flex-col gap-5">
        <div>
          <label htmlFor="saw" className="mb-2 block text-[16px] font-semibold">
            What did you see?
          </label>
          <textarea id="saw" rows={5} className="field" value={saw} onChange={(event) => setSaw(event.target.value)} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="where" className="mb-2 block text-[16px] font-semibold">
              Where?
            </label>
            <input id="where" className="field" placeholder="Street, shop or landmark" value={where} onChange={(event) => setWhere(event.target.value)} />
          </div>
          <div>
            <label htmlFor="when" className="mb-2 block text-[16px] font-semibold">
              When, roughly?
            </label>
            <input id="when" className="field" placeholder="Tuesday evening" value={when} onChange={(event) => setWhen(event.target.value)} />
          </div>
        </div>
        <fieldset>
          <legend className="mb-2 text-[16px] font-semibold">How sure are you?</legend>
          <div className="flex flex-wrap gap-2">
            {['Not sure', 'Fairly sure', 'Certain'].map((option) => (
              <button key={option} type="button" className="chip" aria-pressed={certain === option} onClick={() => setCertain(option)}>
                {option}
              </button>
            ))}
          </div>
        </fieldset>
        <div>
          <h2 className="mb-2 text-[16px] font-semibold">Your note</h2>
          <pre className="whitespace-pre-wrap break-words rounded-[14px] border border-stn-line bg-stn-raised p-5 font-sans text-[15.5px] leading-relaxed text-stn-body">
            {text}
          </pre>
        </div>
        <button type="button" className="btn-solid" onClick={copy}>
          Copy my note
        </button>
        <p role="status" className="min-h-[22px] text-[15px] text-stn-mute">
          {note}
        </p>
      </div>
    </div>
  )
}
