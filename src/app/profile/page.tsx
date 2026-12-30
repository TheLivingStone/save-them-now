import type { Metadata } from 'next'
import Settings from '@/components/account/Settings'
import PageHead from '@/components/site/PageHead'

export const metadata: Metadata = { title: 'Your settings' }

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-[1000px] px-5 pb-20 pt-11 sm:px-7">
      <PageHead label="Settings" title="Your settings" />
      <Settings />
    </div>
  )
}
