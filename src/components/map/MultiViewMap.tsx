'use client'

import React, { useMemo, useState } from 'react'
import { Circle, CircleMarker, MapContainer, Marker, TileLayer, Tooltip } from 'react-leaflet'
import L from 'leaflet'
import { MissingPerson } from '@/types/missing-person'
import 'leaflet/dist/leaflet.css'

delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
})

interface MultiViewMapProps {
  persons: MissingPerson[]
  onPersonSelect?: (person: MissingPerson) => void
  className?: string
}

type MapView = 'standard' | 'heatmap' | 'cluster'

interface ClusterZone {
  lat: number
  lng: number
  count: number
  radius: number
  color: string
  opacity: number
  persons: MissingPerson[]
}

const createLaserIcon = (category: string) => {
  const variant =
    category?.includes('Children') ? 'child' :
    category?.includes('Veterans') ? 'veteran' :
    'adult'

  return L.divIcon({
    html: `
      <div class="laser-marker laser-marker--${variant}">
        <span class="laser-marker__beam"></span>
        <span class="laser-marker__ring"></span>
        <span class="laser-marker__core"></span>
      </div>
    `,
    className: 'laser-marker-icon',
    iconSize: [24, 34],
    iconAnchor: [12, 28],
  })
}

export default function MultiViewMap({ persons, onPersonSelect, className = '' }: MultiViewMapProps) {
  const [activeView, setActiveView] = useState<MapView>('standard')

  const personsWithCoords = useMemo(() => {
    return persons.filter(
      (person) =>
        person.latitude &&
        person.longitude &&
        !isNaN(person.latitude) &&
        !isNaN(person.longitude) &&
        person.latitude >= -90 &&
        person.latitude <= 90 &&
        person.longitude >= -180 &&
        person.longitude <= 180
    )
  }, [persons])

  const mapCenter = useMemo((): [number, number] => {
    return [39.6, -98.7]
  }, [])

  const clusterZones = useMemo((): ClusterZone[] => {
    if (personsWithCoords.length === 0) return []

    const gridSize = 0.7
    const zones = new Map<string, ClusterZone>()

    personsWithCoords.forEach((person) => {
      const gridLat = Math.floor(person.latitude! / gridSize) * gridSize
      const gridLng = Math.floor(person.longitude! / gridSize) * gridSize
      const key = `${gridLat},${gridLng}`

      if (zones.has(key)) {
        const zone = zones.get(key)!
        zone.count += 1
        zone.persons.push(person)
      } else {
        zones.set(key, {
          lat: gridLat + gridSize / 2,
          lng: gridLng + gridSize / 2,
          count: 1,
          radius: 12000,
          color: '#7dd3fc',
          opacity: 0.3,
          persons: [person],
        })
      }
    })

    const counts = Array.from(zones.values()).map((zone) => zone.count)
    const maxCount = Math.max(...counts)

    return Array.from(zones.values())
      .map((zone) => {
        const intensity = zone.count / maxCount
        let color = '#5cc8ff'

        if (zone.count >= 100) color = '#ff3b5c'
        else if (zone.count >= 50) color = '#fb7185'
        else if (zone.count >= 25) color = '#f97316'

        return {
          ...zone,
          color,
          opacity: 0.08 + intensity * 0.18,
          radius: 7000 + Math.log(zone.count + 1) * 3800,
        }
      })
      .sort((a, b) => a.count - b.count)
  }, [personsWithCoords])

  const getMarkerColor = (category: string) => {
    if (category?.includes('Children')) return '#ff3b5c'
    if (category?.includes('Veterans')) return '#ffb347'
    return '#5cc8ff'
  }

  return (
    <div className={`relative min-h-[620px] overflow-hidden rounded-[1.5rem] bg-[#07090f] ${className}`}>
      <div className="pointer-events-none absolute inset-0 z-[250] bg-[radial-gradient(circle_at_top,rgba(255,59,92,0.12),transparent_34%),linear-gradient(180deg,rgba(6,8,14,0.18),rgba(6,8,14,0.52))]" />
      <div className="pointer-events-none absolute inset-0 z-[260] bg-[linear-gradient(rgba(255,59,92,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,59,92,0.05)_1px,transparent_1px)] bg-[size:32px_32px] opacity-40" />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[270] h-28 bg-[linear-gradient(180deg,rgba(7,9,15,0.8),transparent)]" />

      <div className="absolute left-4 top-4 z-[500] flex flex-wrap gap-2">
        {[
          ['standard', 'Field'],
          ['heatmap', 'Density'],
          ['cluster', 'Clusters'],
        ].map(([view, label]) => (
          <button
            key={view}
            onClick={() => setActiveView(view as MapView)}
            className={`rounded-full border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] transition-all duration-200 backdrop-blur-md ${
              activeView === view
                ? 'border-mission-primary/40 bg-mission-primary/18 text-white shadow-glow-red'
                : 'border-white/12 bg-black/45 text-mission-gray-300 hover:bg-black/65'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <MapContainer
        center={mapCenter}
        zoom={4}
        style={{
          height: '620px',
          width: '100%',
          borderRadius: '24px',
          zIndex: 1,
        }}
        scrollWheelZoom={true}
        className="missing-persons-map"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          className="map-tiles-dark"
          maxZoom={19}
        />

        {activeView === 'standard' &&
          personsWithCoords.map((person) => {
            const color = getMarkerColor(person.category)

            return (
              <React.Fragment key={`marker-${person.id}`}>
                <CircleMarker
                  center={[person.latitude!, person.longitude!]}
                  radius={8}
                  pathOptions={{
                    fillColor: color,
                    fillOpacity: 0.05,
                    color: 'transparent',
                    weight: 0,
                  }}
                />
                <Marker
                  position={[person.latitude!, person.longitude!]}
                  icon={createLaserIcon(person.category)}
                  eventHandlers={{
                    click: () => onPersonSelect?.(person),
                    mouseover: (event) => {
                      const element = event.target.getElement()
                      if (element) element.classList.add('laser-marker-icon--active')
                    },
                    mouseout: (event) => {
                      const element = event.target.getElement()
                      if (element) element.classList.remove('laser-marker-icon--active')
                    },
                  }}
                >
                  <Tooltip direction="top" offset={[0, -10]} opacity={0.95} className="custom-tooltip">
                    <div className="text-sm">
                      <div className="mb-1 font-bold text-white">{person.name}</div>
                      {person.age && <div className="text-xs text-gray-200">Age: {person.age}</div>}
                      <div className="text-xs text-gray-200">{person.location}</div>
                      <div className="mt-1 text-xs text-gray-300">{person.reportedMissing || person.date}</div>
                      <div className="mt-1 text-xs font-medium text-rose-300">Open case brief →</div>
                    </div>
                  </Tooltip>
                </Marker>
              </React.Fragment>
            )
          })}

        {activeView === 'heatmap' &&
          personsWithCoords.map((person) => (
            <CircleMarker
              key={`heat-${person.id}`}
              center={[person.latitude!, person.longitude!]}
              radius={4}
              pathOptions={{
                fillColor: '#ff3b5c',
                fillOpacity: 0.56,
                color: '#3f0a15',
                weight: 1,
                opacity: 0.8,
              }}
              eventHandlers={{
                click: () => onPersonSelect?.(person),
              }}
            >
              <Tooltip direction="top" offset={[0, -5]} opacity={0.95}>
                <div className="text-xs">
                  <div className="font-bold text-white">{person.name}</div>
                  <div className="text-gray-200">{person.location}</div>
                </div>
              </Tooltip>
            </CircleMarker>
          ))}

        {activeView === 'cluster' && (
          <>
            {clusterZones.map((zone, index) => (
              <React.Fragment key={`cluster-${index}`}>
                <Circle
                  center={[zone.lat, zone.lng]}
                  radius={zone.radius * 1.2}
                  pathOptions={{
                    fillColor: zone.color,
                    fillOpacity: 0.025,
                    color: 'transparent',
                    weight: 0,
                  }}
                  className="cluster-glow"
                />
                <Circle
                  center={[zone.lat, zone.lng]}
                  radius={zone.radius}
                  pathOptions={{
                    fillColor: zone.color,
                    fillOpacity: zone.opacity,
                    color: '#ffffff',
                    weight: 1,
                    opacity: 0.45,
                  }}
                  eventHandlers={{
                    mouseover: (event) => {
                      event.target.setStyle({
                        fillOpacity: zone.opacity + 0.08,
                        weight: 2,
                      })
                    },
                    mouseout: (event) => {
                      event.target.setStyle({
                        fillOpacity: zone.opacity,
                        weight: 1,
                      })
                    },
                  }}
                >
                  <Tooltip permanent direction="center" className="cluster-tooltip-small">
                    <div className="text-center">
                      <div className="text-base font-bold" style={{ color: zone.color, filter: 'brightness(1.5)' }}>
                        {zone.count}
                      </div>
                    </div>
                  </Tooltip>
                </Circle>
              </React.Fragment>
            ))}
          </>
        )}
      </MapContainer>

      <div className="absolute bottom-4 left-4 z-[400] rounded-[1rem] border border-white/10 bg-black/52 px-4 py-3 text-white backdrop-blur-md">
        <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-mission-gray-500">Visible on map</div>
        <div className="mt-2 text-sm font-semibold">{personsWithCoords.length.toLocaleString()} plotted cases</div>
        {personsWithCoords.length !== persons.length && (
          <div className="mt-1 text-xs text-mission-gray-400">{persons.length - personsWithCoords.length} without coordinates</div>
        )}
        <div className="mt-2 text-xs text-mission-gray-500">
          Mode: {activeView === 'standard' ? 'Field' : activeView === 'heatmap' ? 'Density' : 'Clusters'}
        </div>
      </div>

      {activeView === 'standard' && (
        <div className="absolute right-4 top-4 z-[400] rounded-[1rem] border border-white/10 bg-black/52 px-4 py-3 text-white backdrop-blur-md">
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-mission-gray-500">Legend</div>
          <div className="mt-2 space-y-1 text-xs">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full border border-black bg-[#ff3b5c]" />
              <span>Children</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full border border-black bg-[#ffb347]" />
              <span>Veterans</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full border border-black bg-[#7dd3fc]" />
              <span>Adults and other</span>
            </div>
          </div>
          <div className="mt-2 border-t border-white/10 pt-2 text-xs text-mission-gray-400">
            Hover or tap markers for a case brief
          </div>
        </div>
      )}

      {activeView === 'heatmap' && (
        <div className="absolute right-4 top-4 z-[400] rounded-[1rem] border border-white/10 bg-black/52 px-4 py-3 text-white backdrop-blur-md">
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-mission-gray-500">Density view</div>
          <div className="mt-2 text-xs leading-relaxed text-mission-gray-300">
            Brighter red fields indicate heavier case concentration across the continental US.
          </div>
        </div>
      )}

      {activeView === 'cluster' && (
        <div className="absolute right-4 top-4 z-[400] rounded-[1rem] border border-white/10 bg-black/52 px-4 py-3 text-white shadow-2xl backdrop-blur-md">
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-mission-gray-500">Cluster scale</div>
          <div className="mt-2 space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <div className="h-5 w-5 rounded-full border-2 border-white/50 bg-gradient-to-br from-[#ff3b5c] to-[#fb7185] shadow-lg" />
              <span className="font-medium">High concentration</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-5 w-5 rounded-full border-2 border-white/50 bg-gradient-to-br from-[#fb7185] to-[#f97316]" />
              <span className="font-medium">Medium concentration</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-4 w-4 rounded-full border-2 border-white/50 bg-gradient-to-br from-[#5cc8ff] to-[#38bdf8]" />
              <span>Lower concentration</span>
            </div>
          </div>
          <div className="mt-3 border-t border-white/10 pt-2 text-[10px] text-mission-gray-400">
            Bubble size reflects case concentration
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute bottom-4 right-4 z-[400] rounded-[1rem] border border-white/10 bg-black/52 px-4 py-3 text-white backdrop-blur-md">
        <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-mission-gray-500">US field</div>
        <div className="mt-2 text-sm font-semibold">Curated public-case visibility</div>
        <div className="mt-1 text-xs leading-5 text-mission-gray-400">
          U.S. public-case awareness layer with category-coded markers and density views.
        </div>
      </div>

      {persons.length === 0 && (
        <div className="absolute inset-0 z-[500] flex items-center justify-center rounded-[1.5rem] bg-black/60 backdrop-blur-sm">
          <div className="text-center text-white">
            <div className="mb-2 font-display text-3xl font-semibold tracking-[-0.05em]">Loading case-map data</div>
            <div className="text-sm text-mission-gray-400">Preparing the U.S. public-case field</div>
          </div>
        </div>
      )}

      {persons.length > 0 && personsWithCoords.length === 0 && (
        <div className="absolute inset-0 z-[500] flex items-center justify-center rounded-[1.5rem] bg-black/60 backdrop-blur-sm">
          <div className="max-w-md text-center text-white">
            <div className="mb-2 font-display text-3xl font-semibold tracking-[-0.05em]">No geographic data available</div>
            <div className="text-sm text-mission-gray-400">
              The {persons.length} loaded cases do not include coordinates. This is likely a data-source issue.
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
