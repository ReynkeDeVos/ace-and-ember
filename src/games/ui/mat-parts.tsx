import { cn } from 'cn'
import type { ComponentProps, ReactNode } from 'react'

/** A named place on the play mat. It is cut into the table, so everything that lies there stands out. */
export function Field({
  title,
  aside,
  className,
  children,
  ...props
}: Omit<ComponentProps<'section'>, 'title'> & {
  title: ReactNode
  /** A short fact across from the name, such as a count. */
  aside?: ReactNode
}) {
  return (
    <section
      {...props}
      className={cn(
        'flex min-h-0 min-w-0 flex-col gap-1.5 rounded-card bg-black/30 px-2.5 pt-2 pb-2.5 outline-1 -outline-offset-1 outline-paper/12',
        className,
      )}
    >
      <FieldName aside={aside}>{title}</FieldName>
      {children}
    </section>
  )
}

/** What is printed above a place. */
export const FieldName = ({ aside, children }: { aside?: ReactNode; children: ReactNode }) => (
  <span className="flex shrink-0 items-center justify-between gap-2 leading-none">
    <span className="min-w-0 truncate py-0.5 font-display text-xl leading-none text-paper-dim">
      {children}
    </span>
    {aside && <span className="shrink-0 text-base lining-nums">{aside}</span>}
  </span>
)
