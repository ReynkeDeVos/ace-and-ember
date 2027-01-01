import type { TableGame } from '#/games/catalog'
import { collapsiViewSchema } from '#/games/collapsi'
import { crownViewSchema } from '#/games/crown'
import { cuttleViewSchema } from '#/games/cuttle'
import { duel52ViewSchema } from '#/games/duel52'
import { duelsViewSchema } from '#/games/duels'
import { duelInCup } from '#/games/follow'
import { ginForAll } from '#/games/gin-teams'
import { infernoViewSchema, newsOf as infernoNews } from '#/games/inferno'
import { regicideViewSchema } from '#/games/regicide'
import { isOver } from '#/games/tables'
import { t } from '#/lib/language'

import { newsOf as collapsiTale } from './collapsi-board'
import { newsOf as crownTale } from './crown-board'
import { newsOf as cuttleTale } from './cuttle-board'
import { newsOf as duel52Tale } from './duel52-board'
import { newsOf as duelsTale } from './duels-board'
import { newsOf as ginTale } from './gin-board'
import { describe as describeInferno } from './inferno-board'
import { describe as describeRegicide } from './regicide-board'
import { does, tut, you } from './table-parts'

type NameOf = (seat: number) => string
/** Whoever plays both sides has a side to bet on, but no seat. */
const sideOf: NameOf = (seat) => t(`Side ${seat + 1}`, `Seite ${seat + 1}`)

/** What led from one view of a table to the next, in the words of its board. */
export function tableTale(
  game: TableGame,
  before: unknown,
  after: unknown,
  nameOf: NameOf,
): string | null {
  const duel = duelInCup(after)
  if (duel) {
    // A new duel does not go on from how the last one ended.
    const old = duelInCup(before)
    const goesOn = old?.n === duel.n && !isOver(old.view)
    return tableTale(game, goesOn ? old.view : null, duel.view, (seat) =>
      nameOf(duel.at[seat] ?? seat),
    )
  }
  if (isCup(after)) return t('Your duel is over.', 'Dein Duell ist vorbei.')
  switch (game) {
    case 'regicide': {
      const view = regicideViewSchema.safeParse(after).data
      if (!view) return null
      // Who goes on after a Jester is chosen without an event.
      return before && view.events.length === 0
        ? isNext(nameOf(view.turn))
        : describeRegicide(view.events, nameOf)
    }
    case 'inferno': {
      const view = infernoViewSchema.safeParse(after).data
      return view
        ? describeInferno(infernoNews(infernoViewSchema.safeParse(before).data, view), nameOf)
        : null
    }
    case 'cuttle': {
      const view = cuttleViewSchema.safeParse(after).data
      return view ? cuttleTale(view, nameOf, cuttleViewSchema.safeParse(before).data) : null
    }
    case 'duel52': {
      const view = duel52ViewSchema.safeParse(after).data
      if (!view) return null
      return duel52Tale(
        view,
        view.options.solo ? sideOf : nameOf,
        duel52ViewSchema.safeParse(before).data,
      )
    }
    case 'duels': {
      const view = duelsViewSchema.safeParse(after).data
      if (!view) return null
      const turn = duelsViewSchema.safeParse(before).data?.turn
      return (
        duelsTale(view, nameOf) ||
        (turn !== undefined && turn !== view.turn
          ? t(
              `${does(nameOf(turn), 'end')} the turn.`,
              `${tut(nameOf(turn), 'beendest', 'beendet')} den Zug.`,
            )
          : t('The duel goes on.', 'Das Duell geht weiter.'))
      )
    }
    case 'collapsi': {
      const view = collapsiViewSchema.safeParse(after).data
      return view ? collapsiTale(view, nameOf, collapsiViewSchema.safeParse(before).data) : null
    }
    case 'crown': {
      const view = crownViewSchema.safeParse(after).data
      return view ? crownTale(crownViewSchema.safeParse(before).data, view, nameOf) : null
    }
    case 'gin': {
      const view = ginForAll.viewSchema.safeParse(after).data
      if (!view) return null
      const old = ginForAll.viewSchema.safeParse(before).data
      return 'teams' in view
        ? ginTale(
            view.hand,
            (seat) => nameOf(view.at[seat] ?? seat),
            old && 'teams' in old ? old.hand : null,
          )
        : ginTale(view, nameOf, old && !('teams' in old) ? old : null)
    }
  }
}

const isNext = (name: string) =>
  name === you()
    ? t('You go next.', 'Du bist als Nächstes dran.')
    : t(`${name} goes next.`, `${name} ist als Nächstes dran.`)
/** The duel or the hand of whoever looks, without the other table. */
function ownPart(view: unknown) {
  if (isCup(view)) return duelInCup(view)?.view ?? null
  return typeof view === 'object' && view !== null && 'teams' in view && 'hand' in view
    ? view.hand
    : view
}
const isCup = (view: unknown) => typeof view === 'object' && view !== null && 'cup' in view
/** Who has answered a question. */
const ASIDE = new Set(['signals', 'ready', 'waiting'])
/** What of a table is looked at again: the own duel, without answers to a question. */
const essence = (view: unknown) =>
  JSON.stringify(ownPart(view), (key, value: unknown) => (ASIDE.has(key) ? undefined : value))
/** An answer to a question, or a move in another duel, is no move here. */
export const looksSame = (a: unknown, b: unknown) => essence(a) === essence(b)
