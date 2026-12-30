import assert from 'node:assert/strict'
import { test } from 'node:test'
import { filterCases, filtersFromQuery, filtersToQuery, NO_FILTERS } from '../src/lib/cases/filter.ts'
import { daysBetween, formatDuration, missingLabel, toDay } from '../src/lib/cases/format.ts'
import { findNearby, milesBetween } from '../src/lib/cases/nearby.ts'
import { findGaps, summarise, timeline } from '../src/lib/cases/summary.ts'
import type { CaseRecord } from '../src/lib/cases/types.ts'
import { safeReturnPath } from '../src/lib/auth/return-path.ts'
import { readAge } from '../src/lib/missing-persons/age.ts'

const make = (changes: Partial<CaseRecord> = {}): CaseRecord => ({
  id: 'one',
  caseNumber: 'SAMPLE-0001',
  name: 'Sample Person One',
  initials: '01',
  isSample: true,
  status: 'Active',
  category: 'Adult',
  place: 'Memphis, TN',
  city: 'Memphis',
  state: 'TN',
  lat: 35.15,
  lon: -90.05,
  lastContact: '2026-05-19',
  daysMissing: 225,
  sourceName: 'Made-up sample data',
  sourceUrl: '/about',
  ...changes
})

test('dates: both styles are read, and impossible days are refused', () => {
  assert.equal(toDay('3/4/2026'), '2026-03-04')
  assert.equal(toDay('2026-03-04T10:00:00Z'), '2026-03-04')
  for (const bad of ['02/30/2026', '13/01/2026', 'soon', '', undefined]) assert.equal(toDay(bad), undefined)
  assert.equal(daysBetween('2026-02-27', '2026-03-02'), 3)
})

test('time missing: wording, and none for a resolved case', () => {
  assert.equal(formatDuration(1), '1 day')
  assert.equal(formatDuration(364), '364 days')
  assert.equal(formatDuration(365), '1 yr')
  assert.equal(formatDuration(800), '2 yr 70 d')
  assert.equal(formatDuration(-3), 'Not known')
  assert.equal(missingLabel(make({ status: 'Resolved' })), 'No longer missing')
  assert.equal(missingLabel(make({ daysMissing: undefined })), 'Date not known')
})

test('search: every word must match, and filters add up', () => {
  const cases = [
    make(),
    make({ id: 'two', name: 'Sample Person Two', place: 'El Paso, TX', state: 'TX', status: 'Cold case', lastContact: '2024-01-01' }),
    make({ id: 'three', name: 'Sample Person Three', place: 'Miami, FL', state: 'FL', category: 'Child', lastContact: undefined })
  ]
  const ids = (filters: object) => filterCases(cases, { ...NO_FILTERS, ...filters }).map((record) => record.id)
  assert.deepEqual(ids({ q: 'el PASO' }), ['two'])
  assert.deepEqual(ids({ q: 'person miami' }), ['three'])
  assert.deepEqual(ids({ state: 'TX', status: 'Active' }), [])
  assert.deepEqual(ids({}), ['one', 'two', 'three'], 'newest first, no date last')
  assert.deepEqual(ids({ sort: 'Longest missing' }), ['two', 'one', 'three'])
})

test('page address: filters survive a round trip, and junk is ignored', () => {
  const filters = { q: 'el paso', category: 'Veteran', status: 'Cold case', state: 'TX', sort: 'Longest missing' as const }
  assert.deepEqual(filtersFromQuery(new URLSearchParams(filtersToQuery(filters))), filters)
  assert.equal(filtersToQuery(NO_FILTERS), '')
  assert.deepEqual(filtersFromQuery(new URLSearchParams('category=Robots&state=<b>&sort=x')), NO_FILTERS)
})

test('summary: repeats the record and lists what is missing', () => {
  const lines = summarise(make({ age: 34, ageText: '34', agency: 'Sample Police Department' })).join(' ')
  assert.match(lines, /Sample Person One, 34, was last in contact on 19 May 2026 in Memphis, TN\./)
  assert.doesNotMatch(lines, /undefined|null|NaN/)
  assert.ok(findGaps(make()).includes('There is no photo.'))
  assert.doesNotMatch(summarise(make({ status: 'Resolved' })).join(' '), /since last contact/)
  assert.deepEqual(timeline(make({ reported: '2026-05-22' })).map((entry) => entry.day), ['2026-05-19', '2026-05-22'])
})

test('nearby: closest first, without this case or resolved ones', () => {
  assert.ok(Math.abs(milesBetween({ lat: 33.749, lon: -84.388 }, { lat: 25.762, lon: -80.192 }) - 604) < 10)
  const found = findNearby(make(), [
    make(),
    make({ id: 'far', lat: 47.6, lon: -117.4 }),
    make({ id: 'near', lat: 33.75, lon: -84.39 }),
    make({ id: 'done', lat: 35.2, lon: -90, status: 'Resolved' }),
    make({ id: 'nowhere', lat: undefined })
  ])
  assert.deepEqual(found.map((item) => item.record.id), ['near', 'far'])
})

test('sign-in only returns to pages on this site', () => {
  assert.equal(safeReturnPath('/cases/one?x=1'), '/cases/one?x=1')
  for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', '', null]) {
    assert.equal(safeReturnPath(bad), '/dashboard')
  }
})

test('ages: ranges, babies and nonsense are read as written', () => {
  assert.deepEqual(readAge('34 Years'), { years: 34, text: '34' })
  assert.deepEqual(readAge('25 - 39 Years'), { years: 25, text: '25 to 39' })
  assert.deepEqual(readAge('< 1 Year'), { years: 0, text: 'under 1' })
  assert.deepEqual(readAge('8 Months'), { years: 0, text: 'under 1' })
  assert.deepEqual(readAge(16), { years: 16, text: '16' })
  assert.deepEqual(readAge(2539), {})
  assert.deepEqual(readAge(''), {})
})
