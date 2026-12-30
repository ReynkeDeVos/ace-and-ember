import { cn } from 'cn'

/** The hand-cut upper edge of a paper layer. Takes the colour of the text. */
export function PaperEdge({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 390 14"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn('paper-shadow pointer-events-none -mb-px block h-3.5 w-full', className)}
    >
      <path
        fill="currentColor"
        d="M0 14V8l22-3 19 3 31-5 26 4 17-2 35 5 28-6 24 3 33-4 21 5 29-3 24 3 36-6 18 4 27-2v10z"
      />
    </svg>
  )
}
