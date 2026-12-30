/** The pace of the current game in milliseconds. */
export function beatLength() {
  const beat = getComputedStyle(document.documentElement).getPropertyValue('--beat').trim()
  const value = Number.parseFloat(beat) || 0
  return beat.endsWith('ms') ? value : value * 1000
}

/** The player asked their phone for less motion. */
export const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
