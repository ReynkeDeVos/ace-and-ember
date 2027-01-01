import type { ReactNode } from 'react'

import { SuitShape, SUIT_GLOW } from '#/components/suit-shape'
import { suitName, type AnySuit } from '#/games/cards'

export function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h3 className="text-2xl text-light">{title}</h3>
      <div className="mt-1.5 space-y-2 text-lg text-pretty">{children}</div>
    </section>
  )
}
export function SuitRule({ suit, children }: { suit: AnySuit; children: ReactNode }) {
  return (
    <p className="flex gap-3">
      <SuitShape suit={suit} className={`mt-0.5 size-6 ${SUIT_GLOW[suit]}`} />
      <span>
        <strong>{suitName(suit)}:</strong> {children}
      </span>
    </p>
  )
}
/** A list of cards and what each one does. */
export function CardRules({
  rules,
}: {
  rules: readonly (readonly [card: string, rule: string])[]
}) {
  return (
    <dl className="grid grid-cols-[fit-content(35%)_1fr] gap-x-3 gap-y-2">
      {rules.map(([card, rule]) => (
        <div key={card} className="contents">
          <dt className="font-extrabold">{card}</dt>
          <dd>{rule}</dd>
        </div>
      ))}
    </dl>
  )
}
