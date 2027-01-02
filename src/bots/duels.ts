import { copyOf, range } from '#/games/cards'
import { duels, effectAt, mostAt, totalOf, type DuelsAction, type DuelsState } from '#/games/duels'
import { HEROES } from '#/games/duels-heroes'

import type { Level } from './levels'
import { anySeed, mix, shuffled } from './mix'
import { pick, type Random } from './search'

/** Tables it imagines, and moves it thinks through to the end of its turn. */
const WORLDS = 5
/** How far off a guess about the table may be. */
const BLUR: Record<Level, number> = { beginner: 0.3, easy: 0.08, strong: 0.001 }
const SHORTLIST = 10

/** The cards that still stand between a fighter and the end, and what they have built. */
function vigorOf(state: DuelsState, seat: number) {
  const fighter = state.players[seat]!
  const { deck, discard, hand, slots, level, saved, hero } = fighter
  const built = slots.reduce((sum, cards, slot) => {
    if (cards.length === 0) return sum
    // The use that these cards are closest to.
    const goal = range(cards.length, mostAt(fighter, slot)).find((at) =>
      effectAt(fighter, slot, at),
    )
    const { damage = 0, heal = 0 } = (goal && effectAt(fighter, slot, goal)) || {}
    return sum + (0.7 * (damage + heal * 0.6) * cards.length) / (goal ?? cards.length + 1)
  }, 0)
  const next = hero && HEROES()[hero].levels[level]
  // Half a level is worth less than half.
  const nearly = next && !fighter.nemesis ? 2.5 * Math.min(1, totalOf(saved) / next.sum) : 0
  return deck.length + discard.length + hand.length * 2.1 + built + level * 4 + nearly
}

/** From 0 (lost) to 1 (won). */
function rate(state: DuelsState, seat: number): number {
  const end = duels.outcomeFor(state, seat)
  if (end) return end === 'won' ? 1 : 0
  const [mine, theirs] = [vigorOf(state, seat), vigorOf(state, 1 - seat)]
  return Math.min(0.98, Math.max(0.02, 0.5 + ((mine - theirs) / (mine + theirs)) * 1.2))
}

/** The table as this seat sees it, with every card it cannot see dealt anew. */
export function imagineDuel(state: DuelsState, seat: number, random: Random): DuelsState {
  const table = { ...copyOf(state), rng: anySeed(random) }
  const [mine, theirs] = [table.players[seat]!, table.players[1 - seat]!]
  mine.deck = shuffled(mine.deck, random)
  mix(
    theirs.open ? [theirs.deck] : [theirs.deck, theirs.hand],
    theirs.slots.flat().filter(({ wild }) => wild),
    random,
  )
  return table
}

/** Every move worth a thought. A crystal may also throw away one more card, or all of them. */
const ideas = (state: DuelsState, seat: number) =>
  duels.movesOf(state).flatMap((move): DuelsAction[] => {
    if (move.type !== 'crystal') return [move]
    const rest = state.players[seat]!.hand.map(({ id }) => id).filter((id) => id !== move.cardId)
    return [[], ...rest.map((id) => [id]), ...(rest.length > 1 ? [rest] : [])].map((cardIds) => ({
      type: 'crystal',
      cardId: move.cardId,
      cardIds,
    }))
  })

/** The table after a move, as if the other one took all the damage. */
function after(state: DuelsState, seat: number, move: DuelsAction): DuelsState | null {
  const result = duels.play(state, seat, move)
  if (!result.ok) return null
  const turn = duels.turnOf(result.state)
  if (turn === null || turn === seat || result.state.step !== 'defend') return result.state
  const hit = duels.play(result.state, turn, { type: 'defend', cardIds: [] })
  return hit.ok ? hit.state : null
}
/** An action that is given away is worth something. */
const value = (state: DuelsState | null, seat: number, move: DuelsAction) =>
  state ? rate(state, seat) - (move.type === 'end' ? 0.05 : 0) : -1

/**
 * A turn has more than a hundred ways to begin, too many to play on at random. So it looks at
 * what each of them leaves on the table, and thinks the best ones through to the end of the turn.
 */
export function duelsMove(state: DuelsState, level: Level, random: Random): DuelsAction | null {
  const careful = level === 'strong'
  const seat = duels.turnOf(state)
  const moves = seat === null ? [] : ideas(state, seat)
  if (seat === null || moves.length <= 1) return moves[0] ?? null
  if (state.step === 'pick') return pick(moves, random)
  const worlds = range(1, careful ? WORLDS : 1).map(() => imagineDuel(state, seat, random))
  const mean = (of: (world: DuelsState) => number) =>
    worlds.reduce((sum, world) => sum + of(world), 0) / worlds.length

  const ranked = moves
    .map((move) => ({
      move,
      // Without much practice one misjudges the table a little, or a lot.
      worth: mean((world) => value(after(world, seat, move), seat, move)) + random() * BLUR[level],
    }))
    .toSorted((a, b) => b.worth - a.worth)
  if (!careful || state.step !== 'act') return ranked[0]!.move

  const thought = ranked.slice(0, SHORTLIST).map(({ move }) => ({
    move,
    worth: mean((world) => {
      const next = after(world, seat, move)
      if (!next || next.step !== 'act' || duels.turnOf(next) !== seat)
        return value(next, seat, move)
      return Math.max(
        ...ideas(next, seat).map((then) => value(after(next, seat, then), seat, then)),
      )
    }),
  }))
  return thought.reduce((best, other) => (other.worth > best.worth ? other : best)).move
}
