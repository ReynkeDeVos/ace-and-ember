import { cn } from 'cn'

const CUTS = {
  free: 'M0 14V8l22-3 19 3 31-5 26 4 17-2 35 5 28-6 24 3 33-4 21 5 29-3 24 3 36-6 18 4 27-2v10z',
  /** The same on the left and on the right, so the edges of neighbours meet at one height. */
  even: 'M0 14V7l22-3 19 3 31-5 26 4 17-2 35 4 28-5 17 1 17-1 28 5 35-4 17 2 26-4 31 5 19-3 22 3v7z',
  /** Lies behind an even edge and disappears behind it on both sides. */
  behind: 'M0 14l30-7 18-3 26 2 33-4 24 3 21-2 25 3 18-3 18 3 25-3 21 2 24-3 33 4 26-2 18 3 30 7z',
}

/** The hand-cut upper edge of a paper layer. Takes the colour of the text. */
export function PaperEdge({
  cut = 'free',
  className,
}: {
  cut?: keyof typeof CUTS
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 390 14"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn('paper-shadow pointer-events-none -mb-px block h-3.5 w-full', className)}
    >
      <path fill="currentColor" d={CUTS[cut]} />
    </svg>
  )
}
