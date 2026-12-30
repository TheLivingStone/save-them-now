import type { CaseRecord } from './types.ts'

const EARTH_MILES = 3959
const radians = (degrees: number) => (degrees * Math.PI) / 180

/** Straight-line distance between two places (the haversine formula) */
export function milesBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const dLat = radians(b.lat - a.lat)
  const dLon = radians(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_MILES * Math.asin(Math.sqrt(h))
}

export function findNearby(record: CaseRecord, cases: CaseRecord[], count = 3) {
  const { lat, lon } = record
  if (lat === undefined || lon === undefined) return []
  return cases
    .flatMap((other) => {
      if (other.id === record.id || other.status === 'Resolved' || other.lat === undefined || other.lon === undefined) return []
      return [{ record: other, miles: Math.round(milesBetween({ lat, lon }, { lat: other.lat, lon: other.lon })) }]
    })
    .sort((a, b) => a.miles - b.miles)
    .slice(0, count)
}
