import { defeatedCount, ENEMIES, regicideViewSchema } from '#/games/regicide'
import { t } from '#/lib/language'

import { lookOf, OldPage, type DuelTableProps } from './look-parts'
import { captionOf, describe, lastWords, RegicideBoard } from './regicide-board'
import { royalsBeaten, teamEnding } from './royal-parts'
import { you } from './table-parts'

function RegicideTable({ view: seen, final, moves: _moves, actions, ...props }: DuelTableProps) {
  const view = regicideViewSchema.safeParse(seen).data
  const end = regicideViewSchema.safeParse(final).data
  if (!view || !end) return <OldPage />
  return (
    <RegicideBoard
      {...props}
      view={view}
      result={teamEnding({
        game: 'regicide',
        view: end,
        beaten: royalsBeaten(defeatedCount(end), ENEMIES),
        last: lastWords(end),
        notice: props.notice,
        actions,
      })}
    />
  )
}

const isNext = (name: string) =>
  name === you()
    ? t('You go next.', 'Du bist als Nächstes dran.')
    : t(`${name} goes next.`, `${name} ist als Nächstes dran.`)

export const look = lookOf({
  viewSchema: regicideViewSchema,
  Table: RegicideTable,
  tell: (before, view, nameOf) =>
    // Who goes on after a Jester is chosen without an event.
    before && view.events.length === 0 ? isNext(nameOf(view.turn)) : describe(view.events, nameOf),
  caption: captionOf,
})
