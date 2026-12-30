/** The pace of the current game in milliseconds. */
export function beatLength() {
  const beat = getComputedStyle(document.documentElement).getPropertyValue('--beat').trim()
  const value = Number.parseFloat(beat) || 0
  return beat.endsWith('ms') ? value : value * 1000
}
