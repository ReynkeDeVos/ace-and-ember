import { cn } from 'cn'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import type { Remark } from '#/games/chatter'
import { beatLength } from '#/lib/beat'

export interface Said {
  seat: number
  text: string
}

/** How often a remark is made, and how long it has to be quiet before it, by weight. */
const CHANCE = [0, 0.25, 0.5, 0.85]
const QUIET = [0, 25_000, 14_000, 7000]

/** What the others at the table are saying. They talk now and then, never on every move. */
export function useSpeech(first: readonly Said[] = []) {
  const [said, setSaid] = useState<readonly Said[]>([])
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const last = useRef({ at: -Infinity, lines: [] as string[] })

  function speak(next: readonly Said[], wait = beatLength() * 2) {
    timers.current.forEach(clearTimeout)
    last.current = {
      at: performance.now() + wait,
      lines: [...last.current.lines, ...next.map(({ text }) => text)].slice(-6),
    }
    const length = Math.max(0, ...next.map(({ text }) => text.length))
    timers.current = [
      setTimeout(() => setSaid(next), wait),
      setTimeout(() => setSaid([]), wait + 2200 + length * 55),
    ]
  }
  function hear(remarks: readonly Remark[]) {
    const quiet = performance.now() - last.current.at
    const [best] = remarks.toSorted((a, b) => b.weight - a.weight)
    if (!best || quiet < QUIET[best.weight]! || Math.random() > CHANCE[best.weight]!) return
    const fresh = best.lines.filter((line) => !last.current.lines.includes(line))
    const text = fresh[Math.floor(Math.random() * fresh.length)]
    if (text) speak([{ seat: best.seat, text }])
  }
  function hush() {
    timers.current.forEach(clearTimeout)
    setSaid([])
  }

  const start = useRef({ first, speak })
  useEffect(() => {
    const { first: words, speak: begin } = start.current
    if (words.length > 0) begin(words, 1400)
    const own = timers
    return () => own.current.forEach(clearTimeout)
  }, [])
  return { said, speak, hear, hush }
}

/** Speech bubbles beside the names. They never take a touch, and they leave by themselves. */
export function Speeches({ said, names }: { said: readonly Said[]; names: readonly string[] }) {
  return (
    <div aria-live="polite">
      {said.map(({ seat, text }) => (
        <Bubble
          key={`${seat} ${text}`}
          name={names[seat] ?? ''}
          text={text}
          narrow={said.length > 1}
        />
      ))}
    </div>
  )
}

function Bubble({
  name,
  text,
  narrow,
}: {
  name: string
  text: string
  /** Several speak at once, so each keeps to the width of their name. */
  narrow: boolean
}) {
  const bubble = useRef<HTMLParagraphElement>(null)
  const [above, setAbove] = useState(false)
  useLayoutEffect(() => {
    const own = bubble.current
    const speaker = document.querySelector(`[data-voice="${CSS.escape(name)}"]`)
    if (!own || !speaker) return
    const place = () => {
      const seat = speaker.getBoundingClientRect()
      const frame = own.parentElement?.parentElement?.getBoundingClientRect()
      if (narrow) own.style.maxWidth = `${seat.width}px`
      const { offsetWidth: width, offsetHeight: height } = own
      // At the top it covers the title of the game. Further down it hangs below the name.
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
      const high = seat.top < 8.5 * rem && seat.top - height - 8 >= 4
      const right = (frame?.right ?? window.innerWidth) - width - 8
      const left = Math.max(8, Math.min(seat.left + (narrow ? 0 : 4), right))
      own.style.left = `${left}px`
      own.style.top = `${high ? seat.top - height - 6 : seat.bottom + 8}px`
      own.style.setProperty('--tail', `${Math.max(14, seat.left + 24 - left)}px`)
      own.style.visibility = 'visible'
      setAbove(high)
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [name, narrow])
  return (
    <p
      ref={bubble}
      style={{ visibility: 'hidden', viewTransitionName: `says-${name}` }}
      className={cn(
        'pointer-events-none fixed z-20 max-w-64 animate-speak rounded-card bg-paper px-3 py-1.5 text-lg leading-tight font-bold text-ink shadow-lift',
        above ? 'origin-bottom-left' : 'origin-top-left',
      )}
    >
      <span className="sr-only">{name}: </span>
      {text}
      <span
        aria-hidden="true"
        className={cn(
          'absolute left-(--tail) size-3 rotate-45 bg-paper',
          above ? '-bottom-1' : '-top-1',
        )}
      />
    </p>
  )
}
