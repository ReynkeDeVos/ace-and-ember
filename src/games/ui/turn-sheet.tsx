import { cn } from 'cn'
import type { ReactNode } from 'react'

import { PaperEdge } from '#/components/paper-edge'

/**
 * The front paper of one person, when several play on the same device. Whoever is on turn has a light
 * sheet in front of them. It slides away when the turn goes on, and comes up in front of the next one.
 * Its height never changes, so the board between two sheets lies still.
 */
export function TurnSheet({
  lit,
  across,
  picture,
  name,
  title,
  hint,
  children,
}: {
  /** It is this person who is on turn, or who has won. */
  lit: boolean
  /**
   * At which end of the device they sit. The sheet at the far end is upside down for everybody else.
   * Null while all look from the same side.
   */
  across: 'near' | 'far' | null
  /** Their figure on the board. */
  picture: string
  name: string
  title: string
  hint?: ReactNode
  /** The moves, when a tap on the board is not enough. They take the place of the title. */
  children?: ReactNode
}) {
  const far = across === 'far'
  return (
    <section
      aria-label={name}
      aria-current={lit}
      className={cn(
        'relative z-10 shrink-0 transition-colors duration-300',
        lit ? 'text-ink' : 'text-paper-dim',
        far ? 'rotate-180' : 'mt-auto',
      )}
    >
      {/* What slides away is gone at the end of the paper, and never makes the page longer. */}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -top-2 left-1/2 w-screen -translate-x-1/2 overflow-clip',
          far ? '-bottom-2' : 'bottom-0',
        )}
      >
        <Sheet cut={far} className="text-panel" />
        <Sheet
          cut={far}
          className={cn(
            'text-paper transition-[translate] duration-300 ease-paper starting:translate-y-[110%]',
            !lit && 'translate-y-[110%]',
          )}
        />
      </span>
      <div
        className={cn(
          'relative mx-auto flex max-w-lg items-center gap-3 px-4 pt-4.5',
          far ? 'pb-4.5' : 'pb-safe',
        )}
      >
        <span className="grid w-18 shrink-0 justify-items-center text-base leading-tight font-bold">
          <img src={picture} alt="" className="h-16 object-contain short:h-12" />
          {/* The title does not say it to whoever it speaks to. */}
          {across && name}
        </span>
        <div
          aria-live={lit ? 'polite' : 'off'}
          className="grid min-h-24 min-w-0 flex-1 content-center gap-1 short:min-h-20"
        >
          {!children && (
            <strong className="font-display text-3xl leading-none font-normal">{title}</strong>
          )}
          {hint && <p className="text-lg leading-tight font-bold text-pretty">{hint}</p>}
          {children && <div className="grid auto-cols-fr grid-flow-col gap-1.5">{children}</div>}
        </div>
      </div>
    </section>
  )
}

/** Cut at the near end too, where it does not reach the end of the screen. */
const Sheet = ({ cut, className }: { cut: boolean; className: string }) => (
  <span
    className={cn(
      'absolute inset-x-0 top-2 flex flex-col',
      cut ? 'bottom-2' : 'bottom-0',
      className,
    )}
  >
    <PaperEdge />
    <span className="flex-1 bg-current" />
    {cut && <PaperEdge className="-mt-px rotate-180" />}
  </span>
)
