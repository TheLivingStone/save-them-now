export interface Age {
  /** Whole years. For a range this is the youngest age, so a child is never sorted as an adult. */
  years?: number
  /** How to show it, such as "34", "25 to 39" or "under 1" */
  text?: string
}

const OLDEST = 120

/** Sources write ages as "34 Years", "25 - 39 Years" or "< 1 Year". */
export function readAge(value: unknown): Age {
  const written = String(value ?? '').trim()
  const [low, high] = (written.match(/\d+/g) ?? []).map(Number)

  if (low === undefined || low > OLDEST) return {}
  if (/^(<|under|less than)/i.test(written)) return { years: Math.max(low - 1, 0), text: `under ${low}` }
  if (/month|week|day/i.test(written)) return { years: 0, text: 'under 1' }
  if (high !== undefined && high > low && high <= OLDEST) return { years: low, text: `${low} to ${high}` }
  return { years: low, text: String(low) }
}
