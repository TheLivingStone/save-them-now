interface PageHeadProps {
  label: string
  title: string
  children?: React.ReactNode
}

export default function PageHead({ label, title, children }: PageHeadProps) {
  return (
    <div className="mb-8 border-b border-stn-line pb-7">
      <p className="eyebrow mb-3">{label}</p>
      <h1 className="page-title max-w-[820px]">{title}</h1>
      {children && <div className="mt-4 max-w-[680px] text-[17px] leading-relaxed text-stn-soft">{children}</div>}
    </div>
  )
}
