'use client'

import { geoDistance, geoGraticule10, geoOrthographic, geoPath } from 'd3-geo'
import type { Feature, FeatureCollection } from 'geojson'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import { ageAndSex, missingLabel } from '@/lib/cases/format'
import { STATUS_COLOR, type CaseCardData } from '@/lib/cases/types'
import { useMapFile } from './useMapFile'

const START: [number, number] = [96, -36]
const SWAY_DEGREES = 26
const SWAY_MS = 46_000

async function loadWorld(): Promise<FeatureCollection> {
  const file = (await import('world-atlas/countries-110m.json')).default as unknown as Topology<{
    countries: GeometryCollection<{ name: string }>
  }>
  return feature(file, file.objects.countries)
}

const isUsa = (item: Feature) => item.properties?.name === 'United States of America'

interface Near {
  record: CaseCardData
  x: number
  y: number
}

/** The turning globe on the home page. It sways over the United States, and stops when someone drags it. */
export default function CaseGlobe({ cases }: { cases: CaseCardData[] }) {
  const router = useRouter()
  const { data: world, failed } = useMapFile(loadWorld)
  const canvas = useRef<HTMLCanvasElement>(null)
  const turn = useRef<[number, number]>([...START])
  const spots = useRef<Near[]>([])
  const draw = useRef<() => void>(() => {})
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const [turning, setTurning] = useState(false)
  const [near, setNear] = useState<Near | null>(null)

  useEffect(() => {
    setTurning(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  }, [])

  useEffect(() => {
    const element = canvas.current
    const context = element?.getContext('2d')
    if (!element || !context || !world) return

    const projection = geoOrthographic().precision(0.5)
    const path = geoPath(projection, context)
    const grid = geoGraticule10()
    const usa = world.features.filter(isUsa)
    const others: FeatureCollection = { type: 'FeatureCollection', features: world.features.filter((item) => !isUsa(item)) }
    const placed = cases.filter((record) => record.lat !== undefined && record.lon !== undefined)
    let size = 0

    draw.current = () => {
      if (!size) return
      projection.rotate([turn.current[0], turn.current[1], 0])
      context.clearRect(0, 0, size, size)

      const sea = context.createRadialGradient(size * 0.4, size * 0.34, 0, size / 2, size / 2, size / 2)
      sea.addColorStop(0, '#1F1915')
      sea.addColorStop(1, '#0D0A09')
      const shape = (item: Parameters<typeof path>[0], fill?: string | CanvasGradient, line?: string, width = 0.7) => {
        context.beginPath()
        path(item)
        if (fill) {
          context.fillStyle = fill
          context.fill()
        }
        if (line) {
          context.strokeStyle = line
          context.lineWidth = width
          context.stroke()
        }
      }
      shape({ type: 'Sphere' }, sea, 'rgba(226,96,60,.28)', 1.2)
      shape(grid, undefined, 'rgba(245,239,232,.045)', 0.6)
      shape(others, '#241E1A', '#3A312B')
      usa.forEach((item) => shape(item, '#3A2A21', '#8A5A45', 0.9))

      const centre: [number, number] = [-turn.current[0], -turn.current[1]]
      spots.current = []
      const dot = placed.length > 200 ? 2 : 4
      for (const record of placed) {
        const point: [number, number] = [record.lon!, record.lat!]
        if (geoDistance(point, centre) > 1.5) continue
        const at = projection(point)
        if (!at) continue
        spots.current.push({ record, x: at[0], y: at[1] })
        context.fillStyle = STATUS_COLOR[record.status]
        if (dot > 2) {
          context.globalAlpha = 0.24
          context.beginPath()
          context.arc(at[0], at[1], dot * 2.3, 0, 7)
          context.fill()
        }
        context.globalAlpha = 0.95
        context.beginPath()
        context.arc(at[0], at[1], dot, 0, 7)
        context.fill()
        context.globalAlpha = 1
      }
    }

    const fit = () => {
      size = element.clientWidth
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      element.width = size * ratio
      element.height = size * ratio
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      projection.scale(size / 2 - 4).translate([size / 2, size / 2])
      draw.current()
    }
    const watcher = new ResizeObserver(fit)
    watcher.observe(element)
    fit()
    return () => {
      watcher.disconnect()
      draw.current = () => {}
    }
  }, [world, cases])

  const paused = !turning || near !== null
  useEffect(() => {
    if (!world || paused) return
    // Pick the sway up from wherever the globe is now
    const offset = Math.max(-1, Math.min(1, (turn.current[0] - START[0]) / SWAY_DEGREES))
    const began = performance.now() - (Math.asin(offset) / (2 * Math.PI)) * SWAY_MS
    let frame = 0
    const step = (now: number) => {
      turn.current[0] = START[0] + Math.sin(((now - began) / SWAY_MS) * 2 * Math.PI) * SWAY_DEGREES
      draw.current()
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [world, paused])

  const find = (event: React.PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - box.left
    const y = event.clientY - box.top
    let best: Near | null = null
    let distance = event.pointerType === 'mouse' ? 14 : 24
    for (const spot of spots.current) {
      const away = Math.hypot(spot.x - x, spot.y - y)
      if (away < distance) {
        best = spot
        distance = away
      }
    }
    return best
  }

  if (failed) return <p className="py-20 text-center text-stn-mute">The globe did not load. The map and list still work.</p>

  return (
    <div className="mx-auto w-full max-w-[600px]">
      <div className="relative aspect-square rounded-full shadow-[0_0_0_12px_rgba(226,96,60,.04),0_0_110px_rgba(226,96,60,.14)]">
        <canvas
          ref={canvas}
          role="img"
          aria-label="Globe with a dot for each case. The same cases are in the list below."
          className={`h-full w-full touch-pan-y ${near ? 'cursor-pointer' : 'cursor-grab'}`}
          onPointerDown={(event) => {
            drag.current = { x: event.clientX, y: event.clientY, moved: false }
            event.currentTarget.setPointerCapture(event.pointerId)
          }}
          onPointerMove={(event) => {
            const start = drag.current
            if (!start) {
              const found = find(event)
              if (found?.record.id !== near?.record.id) setNear(found)
              return
            }
            const dx = event.clientX - start.x
            const dy = event.clientY - start.y
            if (!start.moved && Math.hypot(dx, dy) < 5) return
            start.moved = true
            start.x = event.clientX
            start.y = event.clientY
            setTurning(false)
            setNear(null)
            turn.current[0] += dx * 0.28
            turn.current[1] = Math.max(-72, Math.min(72, turn.current[1] - dy * 0.28))
            draw.current()
          }}
          onPointerUp={(event) => {
            const wasDrag = drag.current?.moved
            drag.current = null
            if (wasDrag) return
            const found = find(event)
            // A first tap on a phone shows the name, and a second one opens the case
            if (found && (event.pointerType === 'mouse' || near?.record.id === found.record.id)) router.push(`/cases/${found.record.id}`)
            else setNear(found)
          }}
          onPointerCancel={() => {
            drag.current = null
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === 'mouse' && !drag.current) setNear(null)
          }}
        />
        {near && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-10 w-[210px] rounded-2xl border border-stn-edge bg-stn-band/95 p-4 shadow-xl"
            style={{
              left: near.x,
              top: near.y,
              transform: `translate(${near.x > (canvas.current?.clientWidth ?? 0) / 2 ? 'calc(-100% - 14px)' : '14px'}, -50%)`
            }}
          >
            <p className="font-serif text-[18px] font-semibold leading-tight">{near.record.name}</p>
            <p className="mt-1 text-[13.5px] text-stn-mute">{ageAndSex(near.record)}</p>
            <p className="text-[13.5px] text-stn-mute">{near.record.place}</p>
            <p className="mt-2 text-[13px] font-semibold" style={{ color: STATUS_COLOR[near.record.status] }}>
              {near.record.status} · {missingLabel(near.record)}
            </p>
          </div>
        )}
      </div>
      <div className="mt-6 flex items-center justify-center gap-3 text-[14px] text-stn-mute">
        <span>Drag to turn. Pick a dot for the name.</span>
        <button type="button" className="chip" onClick={() => setTurning(!turning)}>
          {turning ? 'Pause' : 'Turn'}
        </button>
      </div>
    </div>
  )
}
