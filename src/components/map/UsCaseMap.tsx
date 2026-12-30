'use client'

import { geoAlbersUsa, geoPath } from 'd3-geo'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { feature } from 'topojson-client'
import type { FeatureCollection, Geometry } from 'geojson'
import type { GeometryCollection, Topology } from 'topojson-specification'
import { ageAndSex, missingLabel } from '@/lib/cases/format'
import { stateCode } from '@/lib/cases/states'
import { STATUS_COLOR, type CaseCardData } from '@/lib/cases/types'
import { useMapFile } from './useMapFile'

// The map file is already drawn at this size, so points must use the same projection
const WIDTH = 975
const HEIGHT = 610
const project = geoAlbersUsa().scale(1300).translate([WIDTH / 2, HEIGHT / 2])
const drawPath = geoPath()

/** Above this many places, dots are drawn as plain shapes to keep the page quick */
const MAX_BUTTONS = 150

type StateShapes = FeatureCollection<Geometry, { name: string }>

async function loadStates(): Promise<StateShapes> {
  const file = (await import('us-atlas/states-albers-10m.json')).default as unknown as Topology<{
    states: GeometryCollection<{ name: string }>
  }>
  return feature(file, file.objects.states)
}

interface Place {
  key: string
  x: number
  y: number
  cases: CaseCardData[]
}

export function placesOnMap(cases: CaseCardData[]): Place[] {
  const places = new Map<string, Place>()
  for (const record of cases) {
    if (record.lat === undefined || record.lon === undefined) continue
    const key = `${record.lat},${record.lon}`
    const known = places.get(key)
    if (known) {
      known.cases.push(record)
      continue
    }
    // Places outside the 50 states and DC have no spot on this map
    const point = project([record.lon, record.lat])
    if (point) places.set(key, { key, x: point[0], y: point[1], cases: [record] })
  }
  return Array.from(places.values())
}

interface UsCaseMapProps {
  cases: CaseCardData[]
  /** Two-letter code of the state to zoom to */
  state?: string
  onPickState?: (code?: string) => void
  onPickPlace?: (place: string) => void
  label: string
}

export default function UsCaseMap({ cases, state, onPickState, onPickPlace, label }: UsCaseMapProps) {
  const router = useRouter()
  const { data: states, failed } = useMapFile(loadStates)
  const [near, setNear] = useState<Place | null>(null)
  const places = useMemo(() => placesOnMap(cases), [cases])

  const view = useMemo(() => {
    const shape = state && states?.features.find((item) => stateCode(item.properties.name) === state)
    if (!shape) return { k: 1, x: 0, y: 0 }
    const [[left, top], [right, bottom]] = drawPath.bounds(shape)
    const k = Math.min(8, 0.8 / Math.max((right - left) / WIDTH, (bottom - top) / HEIGHT))
    return { k, x: WIDTH / 2 - (k * (left + right)) / 2, y: HEIGHT / 2 - (k * (top + bottom)) / 2 }
  }, [state, states])

  const spot = (place: Place) => ({
    left: `${((place.x * view.k + view.x) / WIDTH) * 100}%`,
    top: `${((place.y * view.k + view.y) / HEIGHT) * 100}%`
  })
  const open = (place: Place) => {
    if (place.cases.length === 1 || !onPickPlace) router.push(`/cases/${place.cases[0].id}`)
    else onPickPlace(place.cases[0].city ?? '')
  }
  const placeLabel = (place: Place) =>
    place.cases.length === 1
      ? `${place.cases[0].name}, ${place.cases[0].place}, ${place.cases[0].status}`
      : `${place.cases.length} cases in ${place.cases[0].place}`

  if (failed) {
    return <p className="p-8 text-center text-stn-mute">The map did not load. The list still works.</p>
  }

  const crowded = places.length > MAX_BUTTONS

  return (
    <div role="group" aria-label={label} className="relative w-full overflow-hidden" style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
        <g
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`, transformOrigin: '0 0', transition: 'transform .5s ease' }}
        >
          {states?.features.map((item) => {
            const code = stateCode(item.properties.name)
            const picked = Boolean(code) && code === state
            return (
              <path
                key={item.properties.name}
                d={drawPath(item) ?? undefined}
                className={`map-state ${onPickState ? 'map-state--open' : ''} ${picked ? 'map-state--picked' : ''}`}
                onClick={onPickState && code ? () => onPickState(picked ? undefined : code) : undefined}
              />
            )
          })}
          {crowded &&
            places.map((place) => (
              <circle
                key={place.key}
                cx={place.x}
                cy={place.y}
                r={Math.min(9, 2.4 + Math.sqrt(place.cases.length) * 0.7) / Math.sqrt(view.k)}
                fill={STATUS_COLOR[place.cases[0].status]}
                fillOpacity={0.75}
                className="cursor-pointer"
                onClick={() => open(place)}
                onPointerEnter={() => setNear(place)}
                onPointerLeave={() => setNear(null)}
              />
            ))}
        </g>
      </svg>

      {!crowded &&
        places.map((place) => (
          <button
            key={place.key}
            type="button"
            className="map-dot"
            style={{ ...spot(place), ['--dot' as string]: STATUS_COLOR[place.cases[0].status] }}
            aria-label={placeLabel(place)}
            onClick={() => open(place)}
            onPointerEnter={() => setNear(place)}
            onPointerLeave={() => setNear(null)}
            onFocus={() => setNear(place)}
            onBlur={() => setNear(null)}
          />
        ))}

      {near && <MapCard place={near} spot={spot(near)} />}
      {!states && <p className="absolute inset-0 grid place-items-center text-[14px] text-stn-dim">Loading the map…</p>}
    </div>
  )
}

function MapCard({ place, spot }: { place: Place; spot: { left: string; top: string } }) {
  const record = place.cases[0]
  const right = parseFloat(spot.left) > 55
  const low = parseFloat(spot.top) > 55
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute z-10 w-[220px] rounded-2xl border border-stn-edge bg-stn-band/95 p-4 shadow-xl"
      style={{ ...spot, transform: `translate(${right ? 'calc(-100% - 18px)' : '18px'}, ${low ? 'calc(-100% + 14px)' : '-14px'})` }}
    >
      {place.cases.length > 1 ? (
        <>
          <p className="font-serif text-[18px] font-semibold leading-tight">{place.cases.length} cases</p>
          <p className="mt-1 text-[13.5px] text-stn-mute">{record.place}</p>
        </>
      ) : (
        <>
          <p className="font-serif text-[18px] font-semibold leading-tight">{record.name}</p>
          <p className="mt-1 text-[13.5px] text-stn-mute">{ageAndSex(record)}</p>
          <p className="text-[13.5px] text-stn-mute">{record.place}</p>
          <p className="mt-2 flex flex-wrap justify-between gap-x-3 text-[13px] font-semibold">
            <span style={{ color: STATUS_COLOR[record.status] }}>{record.status}</span>
            <span className="text-stn-dim">{missingLabel(record)}</span>
          </p>
        </>
      )}
    </div>
  )
}
