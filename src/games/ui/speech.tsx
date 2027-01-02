import { cn } from 'cn'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import { chooseRemark, type Remark, type Talked } from '#/games/chatter'
import type { Said } from '#/games/table-protocol'
import { beatLength } from '#/lib/beat'
import { matNow } from '#/lib/mat'
import { isDealing, whenDealt, whenStill } from '#/lib/motion'

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time))
/**
 * A bubble that comes or goes while cards are moving would stop them. And nobody talks before they
 * have picked up their cards and had a look at them.
 */
async function pause(time: number) {
  await wait(time)
  if (isDealing()) {
    await whenDealt()
    await wait(300)
  }
  await whenStill()
}

/** What the others at the table are saying. They talk now and then, never on every move. */
export function useSpeech(first: readonly Said[] = []) {
  const [said, setSaid] = useState<readonly Said[]>([])
  /** Counts what is said, so older words never come back or cut off newer ones. */
  const turn = useRef(0)
  const last = useRef<Talked>({ at: -Infinity, lines: [] })

  /** The words come after what the move does, so they never cover it. */
  async function speak(next: readonly Said[], delay = beatLength() * 4) {
    turn.current += 1
    const own = turn.current
    last.current = {
      at: performance.now() + delay,
      lines: [...last.current.lines, ...next.map(({ text }) => text)].slice(-6),
    }
    await pause(delay)
    if (own !== turn.current) return
    setSaid(next)
    await pause(2200 + Math.max(0, ...next.map(({ text }) => text.length)) * 55)
    if (own === turn.current) setSaid([])
  }
  function hear(remarks: readonly Remark[]) {
    const choice = chooseRemark(remarks, last.current, performance.now())
    if (!choice) return
    const { seat, lines } = remarks[choice.remark]!
    void speak([{ seat, text: lines[choice.line]! }])
  }
  function hush() {
    turn.current += 1
    setSaid([])
  }

  const start = useRef({ first, speak })
  useEffect(() => {
    const { first: words, speak: begin } = start.current
    if (words.length > 0) void begin(words, 1400)
    const own = turn
    return () => {
      own.current += 1
    }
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
    if (!own) return
    // A tablet that is turned gets another table. Its old seat shrinks to nothing, which calls this too.
    const watcher = new ResizeObserver(() => place())
    let watched: Element | null = null
    const place = () => {
      const speaker = document.querySelector(`[data-voice="${CSS.escape(name)}"]`)
      if (!speaker) return
      if (speaker !== watched) watcher.observe((watched = speaker))
      const seat = speaker.getBoundingClientRect()
      const frame = own.parentElement?.parentElement?.getBoundingClientRect()
      if (narrow) own.style.maxWidth = `${seat.width}px`
      // Close to the edge it would measure too narrow.
      own.style.left = '0'
      const { offsetWidth: width, offsetHeight: height } = own
      // At the top it covers the title of the game. Further down it hangs below the name.
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
      // On a play mat there is always something to see below a seat, such as the hand or a royal.
      const onMat = !!matNow() && !!own.closest('[data-mat]')
      const high = onMat || (seat.top < 8.5 * rem && seat.top - height - 8 >= 4)
      const right = (frame?.right ?? window.innerWidth) - width - 8
      const left = Math.max(8, Math.min(seat.left + (narrow ? 0 : 4), right))
      own.style.left = `${left}px`
      own.style.top = `${high ? Math.max(4, seat.top - height - 6) : seat.bottom + 8}px`
      const tail = seat.left + Math.min(24, seat.width / 2) - left
      own.style.setProperty('--tail', `${Math.max(14, Math.min(tail, width - 26))}px`)
      own.style.visibility = 'visible'
      setAbove(high)
    }
    place()
    window.addEventListener('resize', place)
    return () => {
      watcher.disconnect()
      window.removeEventListener('resize', place)
    }
  }, [name, narrow])
  return (
    <p
      ref={bubble}
      style={{ visibility: 'hidden', viewTransitionName: `says-${name}` }}
      className={cn(
        'pointer-events-none fixed z-20 max-w-64 mat:max-w-xl animate-speak rounded-card bg-paper px-3 py-1.5 text-lg leading-tight font-bold text-ink shadow-lift',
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
