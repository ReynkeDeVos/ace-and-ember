import { defeatedCount, ENEMIES, infernoViewSchema, newsOf } from '#/games/inferno'

import { captionOf, describe, InfernoBoard, lastWords } from './inferno-board'
import { lookOf, OldPage, type DuelTableProps } from './look-parts'
import { royalsBeaten, teamEnding } from './royal-parts'

function InfernoTable({ view: seen, final, moves: _moves, actions, ...props }: DuelTableProps) {
  const view = infernoViewSchema.safeParse(seen).data
  const end = infernoViewSchema.safeParse(final).data
  if (!view || !end) return <OldPage />
  return (
    <InfernoBoard
      {...props}
      view={view}
      result={teamEnding({
        game: 'inferno',
        view: end,
        beaten: royalsBeaten(defeatedCount(end), ENEMIES),
        last: lastWords(end),
        notice: props.notice,
        actions,
      })}
    />
  )
}

export const look = lookOf({
  viewSchema: infernoViewSchema,
  Table: InfernoTable,
  tell: (before, view, nameOf) => describe(newsOf(before, view), nameOf),
  caption: captionOf,
})
