'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { useSession } from 'next-auth/react'
import { motion } from 'framer-motion'
import { MobileNavigation } from '@/components/mobile/MobileNavigation'
import { UnifiedHeader } from '@/components/navigation/UnifiedHeader'
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui'
import { LoadingState } from '@/components/ui/LoadingState'
import { useApiCache } from '@/hooks/useCache'
import { MissingPerson } from '@/types/missing-person'
import CaseDetailModal from '@/components/case/CaseDetailModal'
import KidnappingCounter from '@/components/KidnappingCounter'

const MultiViewMap = dynamic(() => import('@/components/map/MultiViewMap'), {
  ssr: false,
  loading: () => <LoadingState type="map" message="Initializing geographic view..." />,
})

const SocialShareOptimizer = dynamic(() => import('@/components/social/SocialShareOptimizer'), {
  ssr: false,
  loading: () => <div className="h-24 rounded-[1.25rem] border border-white/10 bg-white/[0.04] animate-pulse" />,
})

function SearchIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M13.75 13.75L17 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="8.75" cy="8.75" r="5.75" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

function ArrowIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M4 10H16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M11.5 5.5L16 10L11.5 14.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function formatCategoryLabel(category?: string) {
  return category?.replace('Missing ', '') || 'Case'
}

function getStatusTone(status?: string) {
  if (!status) return 'border-white/10 bg-white/[0.04] text-mission-gray-300'
  if (status.toLowerCase().includes('active')) return 'border-mission-primary/25 bg-mission-primary/10 text-white'
  if (status.toLowerCase().includes('cold')) return 'border-amber-400/25 bg-amber-400/10 text-amber-100'
  return 'border-cyan-300/20 bg-cyan-300/10 text-cyan-50'
}

export default function Home() {
  const { data: session } = useSession()
  const [filteredPersons, setFilteredPersons] = useState<MissingPerson[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedPerson, setSelectedPerson] = useState<MissingPerson | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [showAllCases, setShowAllCases] = useState(false)

  const { data: missingPersons, loading, error } = useApiCache<{ data: MissingPerson[] }>(
    '/api/missing-persons',
    { limit: 1500 },
    { ttl: 1000 * 60 * 10, background: true }
  )

  const personsData = useMemo(() => missingPersons?.data || [], [missingPersons?.data])

  const filterPersons = useCallback(() => {
    let filtered = personsData

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        (person) =>
          person.name?.toLowerCase().includes(query) ||
          person.location?.toLowerCase().includes(query) ||
          person.description?.toLowerCase().includes(query)
      )
    }

    if (categoryFilter) {
      filtered = filtered.filter((person) => person.category === categoryFilter)
    }

    if (statusFilter) {
      filtered = filtered.filter((person) => person.status === statusFilter)
    }

    setFilteredPersons(filtered)
  }, [personsData, searchQuery, categoryFilter, statusFilter])

  useEffect(() => {
    filterPersons()
  }, [filterPersons])

  const handleViewDetails = (person: MissingPerson) => {
    setSelectedPerson(person)
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setTimeout(() => setSelectedPerson(null), 300)
  }

  const activeCases = useMemo(
    () => personsData.filter((person) => person.status?.toLowerCase().includes('active')).length,
    [personsData]
  )

  const childCases = useMemo(
    () => personsData.filter((person) => person.category === 'Missing Children').length,
    [personsData]
  )

  const statesCovered = useMemo(() => {
    const states = new Set(
      personsData
        .map((person) => person.location?.split(',').map((part) => part.trim()).filter(Boolean).pop())
        .filter(Boolean)
    )
    return states.size
  }, [personsData])

  const featuredCases = filteredPersons.slice(0, showAllCases ? 12 : 6)

  return (
    <div className="app-shell min-h-screen text-white">
      <MobileNavigation
        currentTier="free"
        isAuthenticated={!!session}
        userName={session?.user?.name || session?.user?.email || undefined}
        onUpgrade={() => window.open('/pricing', '_blank')}
        onSignOut={() => (window.location.href = '/api/auth/signout')}
      />
      <UnifiedHeader className="hidden md:block" />

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-24 md:px-6 md:pt-10">
        <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(180deg,rgba(9,13,22,0.96),rgba(7,9,15,0.98))] shadow-panel">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,59,92,0.16),transparent_30%)]" />
          <div className="absolute inset-x-0 top-0 h-40 bg-[linear-gradient(180deg,rgba(7,9,15,0.88),transparent)]" />
          <div className="relative z-10 p-5 md:p-7">
            <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className="max-w-3xl"
              >
                <span className="eyebrow">US missing persons signal map</span>
                <h1 className="mt-6 text-4xl font-semibold leading-[0.95] tracking-[-0.07em] text-white md:text-6xl xl:text-7xl">
                  Missing people. Verified U.S. context. Geographic visibility.
                </h1>
                <p className="mt-5 max-w-2xl text-lg leading-8 text-mission-gray-300 md:text-xl">
                  This platform presents a curated U.S. public-case dataset, highlights cited national context,
                  and gives users a clearer sense of scale without overstating live national coverage.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Button size="lg" onClick={() => document.getElementById('case-map')?.scrollIntoView({ behavior: 'smooth' })}>
                    Enter case map
                    <ArrowIcon />
                  </Button>
                  <Button variant="ghost" size="lg" onClick={() => (window.location.href = '/about')}>
                    Review mission brief
                  </Button>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.08, ease: 'easeOut' }}
              >
                <KidnappingCounter />
              </motion.div>
            </div>

            <motion.div
              id="case-map"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.16, ease: 'easeOut' }}
              className="mt-7"
            >
              <div className="rounded-[1.65rem] border border-white/10 bg-black/20 p-2">
                {error ? (
                  <div className="flex min-h-[620px] flex-col items-center justify-center rounded-[1.4rem] border border-mission-primary/15 bg-mission-primary/8 px-6 text-center">
                    <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-mission-gray-400">Connection issue</p>
                    <h3 className="mt-4 font-display text-3xl font-semibold tracking-[-0.05em] text-white">
                      Case-map data is temporarily unavailable.
                    </h3>
                    <p className="mt-4 max-w-md text-sm leading-6 text-mission-gray-300">
                      Refresh to retry loading the curated U.S. case field.
                    </p>
                    <Button className="mt-6" onClick={() => window.location.reload()}>
                      Reload feed
                    </Button>
                  </div>
                ) : loading ? (
                  <div className="min-h-[620px] rounded-[1.4rem] bg-black/30">
                    <LoadingState type="map" message="Rendering the U.S. missing-persons case field..." className="py-24" />
                  </div>
                ) : (
                  <MultiViewMap persons={filteredPersons} onPersonSelect={handleViewDetails} className="h-[620px]" />
                )}
              </div>
            </motion.div>
          </div>
        </section>

        <section className="mt-6 grid gap-6 lg:grid-cols-[1.08fr_0.92fr] lg:items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="panel-surface-strong signal-frame rounded-[2rem] p-7 md:p-10"
          >
            <span className="eyebrow">Curated U.S. public-case dataset</span>
            <div className="mt-8 max-w-2xl">
              <h1 className="text-5xl font-semibold leading-[0.95] tracking-[-0.06em] text-white md:text-7xl">
                Public missing-person case visibility with cited context.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-mission-gray-300 md:text-xl">
                A data-first awareness platform built to surface public case coverage, geographic concentration,
                and sourced U.S. context without sacrificing trust.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => document.getElementById('case-map')?.scrollIntoView({ behavior: 'smooth' })}>
                Explore case map
                <ArrowIcon />
              </Button>
              <Button variant="ghost" size="lg" onClick={() => (window.location.href = '/about')}>
                Review mission brief
              </Button>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {[
                { label: 'Indexed cases', value: personsData.length || 0, suffix: '' },
                { label: 'Active investigations', value: activeCases, suffix: '' },
                { label: 'State coverage', value: statesCovered, suffix: ' states' },
              ].map((stat) => (
                <div key={stat.label} className="rounded-[1.4rem] border border-white/10 bg-white/[0.04] px-5 py-4">
                  <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-mission-gray-400">{stat.label}</p>
                  <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.05em] text-white">
                    {stat.value.toLocaleString()}
                    <span className="text-base text-mission-gray-400">{stat.suffix}</span>
                  </p>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
            className="hero-network panel-surface-strong data-grid relative rounded-[2rem] px-7 py-8 md:px-8"
          >
            <div className="absolute inset-0 rounded-[2rem] bg-[radial-gradient(circle_at_top,rgba(255,59,92,0.2),transparent_48%)]" />
            <div className="relative z-10 flex h-full flex-col justify-between">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-mission-gray-400">Signal mesh</p>
                  <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.05em] text-white">
                    Case density. Movement. Urgency.
                  </h2>
                </div>
                <div className="rounded-full border border-mission-primary/20 bg-mission-primary/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.24em] text-mission-gray-200">
                  Futuristic concept
                </div>
              </div>

              <div className="mt-10 grid gap-4 sm:grid-cols-2">
                <div className="rounded-[1.4rem] border border-white/10 bg-black/20 p-5 backdrop-blur-xl">
                  <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-mission-gray-500">Children</p>
                  <p className="mt-3 font-display text-4xl font-semibold tracking-[-0.06em] text-white">{childCases}</p>
                  <p className="mt-2 text-sm leading-6 text-mission-gray-300">
                    Youth cases remain visible within the same case-review surface instead of being buried in static lists.
                  </p>
                </div>
                <div className="rounded-[1.4rem] border border-white/10 bg-black/20 p-5 backdrop-blur-xl">
                  <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-mission-gray-500">Dataset mode</p>
                  <p className="mt-3 flex items-center gap-3 font-display text-4xl font-semibold tracking-[-0.06em] text-white">
                    <span className="inline-flex h-3 w-3 rounded-full bg-mission-primary shadow-glow-red animate-signal-pulse" />
                    Curated
                  </p>
                  <p className="mt-2 text-sm leading-6 text-mission-gray-300">
                    Background caching and monitored public-case data create a command-center feel without implying nationwide live ingestion.
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-[1.4rem] border border-white/10 bg-black/20 p-5 backdrop-blur-xl">
                <div className="grid gap-4 sm:grid-cols-3">
                  {[
                    ['Geographic awareness', 'Map-led discovery'],
                    ['Pattern review', 'Search and filters'],
                    ['Community spread', 'Shareable cases'],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-mission-gray-500">{label}</p>
                      <p className="mt-2 text-base font-medium text-white">{value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        <section className="mt-6 grid gap-6 lg:grid-cols-[0.75fr_1.25fr]">
          <Card variant="glass" className="rounded-[1.75rem] border-white/10">
            <CardHeader>
              <span className="eyebrow">Search console</span>
              <CardTitle className="mt-5 text-2xl">Filter the active case field.</CardTitle>
              <CardDescription>
                Search by person, location, or case terms, then narrow the field to the cohorts that matter most.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="relative block">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mission-gray-400">
                  <SearchIcon />
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search by name, location, or signal term"
                  className="w-full rounded-2xl border border-white/10 bg-black/20 py-3 pl-11 pr-4 text-white outline-none transition focus:border-mission-primary/40 focus:bg-black/30"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <select
                  className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none transition focus:border-mission-primary/40 focus:bg-black/30"
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                >
                  <option value="">All case categories</option>
                  <option value="Missing Adults">Missing adults</option>
                  <option value="Missing Children">Missing children</option>
                  <option value="Missing Veterans">Missing veterans</option>
                </select>
                <select
                  className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none transition focus:border-mission-primary/40 focus:bg-black/30"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option value="">All statuses</option>
                  <option value="Active">Active</option>
                  <option value="Cold Case">Cold case</option>
                </select>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-mission-gray-500">Visible results</p>
                  <p className="mt-1 text-sm text-mission-gray-200">
                    {filteredPersons.length} of {personsData.length} cases
                  </p>
                </div>
                {(searchQuery || categoryFilter || statusFilter) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSearchQuery('')
                      setCategoryFilter('')
                      setStatusFilter('')
                    }}
                  >
                    Reset
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Card variant="elevated" className="rounded-[1.75rem]">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="eyebrow">Platform posture</span>
                <CardTitle className="mt-5 text-2xl">Built to feel like a mission-control layer.</CardTitle>
                <CardDescription>
                  The redesign pulls the product away from generic dark-mode cards and toward a controlled intelligence aesthetic.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-3">
              {[
                {
                  title: 'High-trust surfaces',
                  copy: 'Structured panels, disciplined contrast, and restrained glow keep the product serious.',
                },
                {
                  title: 'Signal-first hierarchy',
                  copy: 'Critical data and case counts surface before secondary content or marketing language.',
                },
                {
                  title: 'Humanitarian intelligence',
                  copy: 'The visual direction is cinematic, but the interface remains readable and operational.',
                },
              ].map((item) => (
                <div key={item.title} className="rounded-[1.35rem] border border-white/10 bg-black/20 p-5">
                  <p className="font-display text-xl font-semibold tracking-[-0.04em] text-white">{item.title}</p>
                  <p className="mt-3 text-sm leading-6 text-mission-gray-300">{item.copy}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>

        {selectedPerson && (
          <section className="mt-6">
            <Card variant="glass" className="rounded-[1.75rem]">
              <CardContent className="p-4">
                <SocialShareOptimizer
                  person={selectedPerson}
                  onShare={(platform, success) => {
                    console.log(`Shared ${selectedPerson.name} on ${platform}:`, success)
                  }}
                />
              </CardContent>
            </Card>
          </section>
        )}

        <section className="mt-6">
          <Card variant="elevated" className="rounded-[2rem]">
            <CardHeader className="gap-5 md:flex-row md:items-end md:justify-between">
              <div>
                <span className="eyebrow">Case feed</span>
                <CardTitle className="mt-5 text-3xl">Recent visible cases</CardTitle>
                <CardDescription>
                  The new case grid is cleaner, more readable, and more aligned with the platform’s intelligence aesthetic.
                </CardDescription>
              </div>
              <div className="flex gap-3">
                <Button variant="ghost" size="sm" onClick={() => (window.location.href = '/analysis')}>
                  Open signal preview
                </Button>
                <Button variant="secondary" size="sm" onClick={() => (window.location.href = '/about')}>
                  Help resources
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {!loading && !error && featuredCases.length > 0 ? (
                <>
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {featuredCases.map((person) => (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() => handleViewDetails(person)}
                        className="group rounded-[1.5rem] border border-white/10 bg-black/20 p-5 text-left transition-all duration-200 hover:-translate-y-1 hover:border-white/20 hover:bg-black/30"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="font-display text-2xl font-semibold tracking-[-0.05em] text-white transition-colors group-hover:text-mission-gray-100">
                              {person.name}
                            </p>
                            <p className="mt-2 text-sm text-mission-gray-300">{person.location || 'Location pending'}</p>
                          </div>
                          <span className={`rounded-full border px-3 py-1 text-[11px] font-medium uppercase tracking-[0.2em] ${getStatusTone(person.status)}`}>
                            {person.status || 'Case'}
                          </span>
                        </div>

                        <div className="mt-6 grid gap-3 sm:grid-cols-2">
                          <div>
                            <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-mission-gray-500">Category</p>
                            <p className="mt-2 text-sm font-medium text-white">{formatCategoryLabel(person.category)}</p>
                          </div>
                          <div>
                            <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-mission-gray-500">Reported</p>
                            <p className="mt-2 text-sm font-medium text-white">{person.reportedMissing || person.date || 'Pending'}</p>
                          </div>
                        </div>

                        <div className="mt-6 flex items-center justify-between border-t border-white/8 pt-4">
                          <span className="text-sm text-mission-gray-300">Open case brief</span>
                          <span className="text-mission-primary transition-transform duration-200 group-hover:translate-x-1">
                            <ArrowIcon />
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>

                  {filteredPersons.length > 6 && (
                    <div className="mt-6 flex justify-center">
                      <Button variant="ghost" size="lg" onClick={() => setShowAllCases((value) => !value)}>
                        {showAllCases ? 'Show fewer cases' : `Show ${Math.min(filteredPersons.length, 12)} cases`}
                      </Button>
                    </div>
                  )}
                </>
              ) : !loading && !error ? (
                <div className="rounded-[1.6rem] border border-white/10 bg-black/20 px-6 py-16 text-center">
                  <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-mission-gray-500">No matches</p>
                  <h3 className="mt-4 font-display text-3xl font-semibold tracking-[-0.05em] text-white">
                    No cases match the current filter set.
                  </h3>
                  <p className="mt-4 text-sm leading-6 text-mission-gray-300">
                    Reset the console filters to restore the full case field.
                  </p>
                  <Button
                    className="mt-6"
                    onClick={() => {
                      setSearchQuery('')
                      setCategoryFilter('')
                      setStatusFilter('')
                    }}
                  >
                    Reset filters
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </section>

        <section className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <Card variant="glass" className="rounded-[1.75rem]">
            <CardHeader>
              <span className="eyebrow">Why this redesign works</span>
              <CardTitle className="mt-5 text-2xl">Serious, cinematic, and easier to trust.</CardTitle>
              <CardDescription>
                The site now leans into a controlled intelligence aesthetic rather than default dark-mode app styling.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-3">
              {[
                'One dominant accent color creates stronger brand memory.',
                'Data panels, grids, and mono labels make the interface feel intentional.',
                'The homepage now has a focal point instead of floating cards in empty space.',
              ].map((line) => (
                <div key={line} className="rounded-[1.35rem] border border-white/10 bg-black/20 p-5 text-sm leading-6 text-mission-gray-300">
                  {line}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card variant="elevated" className="rounded-[1.75rem]">
            <CardHeader>
              <span className="eyebrow">Next design passes</span>
              <CardTitle className="mt-5 text-2xl">Apply this system product-wide.</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                'Rebuild auth pages with the same visual language and tighter form presentation.',
                'Align dashboard and profile with the new command-center surfaces.',
                'Restyle pricing and donate pages so paused features still look intentional.',
              ].map((item) => (
                <div key={item} className="flex gap-3 rounded-[1.25rem] border border-white/10 bg-black/20 p-4">
                  <span className="mt-1 h-2.5 w-2.5 rounded-full bg-mission-primary shadow-glow-red" />
                  <p className="text-sm leading-6 text-mission-gray-300">{item}</p>
                </div>
              ))}
              <div className="flex gap-3 pt-2">
                <Button size="sm" onClick={() => (window.location.href = '/auth/signin')}>
                  Review auth
                </Button>
                <Button variant="ghost" size="sm" onClick={() => (window.location.href = '/dashboard')}>
                  Review dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>
      </main>

      <CaseDetailModal
        person={selectedPerson}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onShare={(platform) => {
          console.log(`Shared ${selectedPerson?.name} on ${platform}`)
        }}
        onReport={(person) => {
          setSelectedPerson(person)
          setIsModalOpen(true)
        }}
      />
    </div>
  )
}
